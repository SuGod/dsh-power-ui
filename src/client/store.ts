/**
 * Client-side synchronized settings store (`useSyncExternalStore`-compatible)
 * with boot snapshot hydration, host HTTP/IPC sync, localStorage cache, and transient preview state.
 */

import {
  createTranslator,
  resolveLanguage,
  type I18nKey,
  type ResolvedLanguage,
} from '../shared/i18n.ts';
import {
  DEFAULT_SETTINGS,
  mergeSettingsPatch,
  normalizeSettings,
  parseSettingsJson,
  resetSettingsGroup,
  type PowerUiSettings,
  type SettingsResetGroup,
} from '../shared/settings.ts';
import type { ClientContextLike, LocaleServiceLike } from './dsh-contracts.d.ts';

export const SETTINGS_STORAGE_KEY = 'dsh.power-ui.settings';

export interface ClientStoreState {
  readonly settings: PowerUiSettings;
  readonly resolvedLanguage: ResolvedLanguage;
  readonly syncing: boolean;
  readonly error: string | null;
  readonly beamPreview: boolean;
  readonly sidebarBeamPreview: boolean;
}

export interface ClientStore {
  getSnapshot(): ClientStoreState;
  subscribe(listener: () => void): () => void;
  t(key: I18nKey, params?: Record<string, string | number>): string;
  update(patch: Partial<PowerUiSettings>): Promise<void>;
  resetGroup(group: SettingsResetGroup): Promise<void>;
  setBeamPreview(active: boolean): void;
  setSidebarBeamPreview(active: boolean): void;
  clearPreviews(): void;
  syncFromHost(): Promise<void>;
  dispose(): void;
}

export interface CreateClientStoreOptions {
  fetchImpl?: typeof fetch;
  skipInitialFetch?: boolean;
}

function readBootSettings(): PowerUiSettings | null {
  try {
    if (typeof window === 'undefined') return null;
    const boot = window.__DSH_POWER_UI_BOOT__;
    if (boot && typeof boot.settings === 'object' && boot.settings !== null) {
      return normalizeSettings(boot.settings);
    }
  } catch {
    // Ignore restricted window access.
  }
  return null;
}

function readCachedSettings(): PowerUiSettings | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    return parseSettingsJson(raw);
  } catch {
    return null;
  }
}

function writeCachedSettings(settings: PowerUiSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or sandbox failures.
  }
}

function readDshLocaleTag(localeService?: LocaleServiceLike): string {
  try {
    const active = localeService?.getSnapshot?.()?.active;
    if (typeof active === 'string' && active.length > 0) return active;
  } catch {
    // Ignore missing locale snapshot.
  }
  try {
    if (typeof document !== 'undefined' && document.documentElement?.lang) {
      return document.documentElement.lang;
    }
  } catch {
    // Ignore DOM access issues.
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.language) {
      return navigator.language;
    }
  } catch {
    // Ignore navigator issues.
  }
  return 'en';
}

function safeGetService<T>(ctx: ClientContextLike | undefined, key: string): T | undefined {
  if (!ctx) return undefined;
  try {
    if (typeof ctx.get === 'function') {
      const val = ctx.get<T>(key);
      if (val !== undefined) return val;
    }
  } catch {
    // Cordis throws when accessing un-injected service keys directly.
  }
  try {
    return (ctx as unknown as Record<string, unknown>)[key] as T | undefined;
  } catch {
    return undefined;
  }
}

export function createClientStore(
  ctx?: ClientContextLike,
  options: CreateClientStoreOptions = {},
): ClientStore {
  const fetchFn: typeof fetch | undefined =
    options.fetchImpl ?? (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : undefined);

  let localeService = safeGetService<LocaleServiceLike>(ctx, 'locale');
  const initialSettings = readBootSettings() ?? readCachedSettings() ?? { ...DEFAULT_SETTINGS };
  let dshLocaleTag = readDshLocaleTag(localeService);

  let state: ClientStoreState = Object.freeze({
    settings: initialSettings,
    resolvedLanguage: resolveLanguage(initialSettings.language, dshLocaleTag),
    syncing: false,
    error: null,
    beamPreview: false,
    sidebarBeamPreview: false,
  });

  const listeners = new Set<() => void>();
  const abortController = new AbortController();
  let disposed = false;
  let localMutationSeq = 0;
  let writeChain: Promise<void> = Promise.resolve();
  let translator = createTranslator(state.resolvedLanguage);

  const emit = (): void => {
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch {
        // Isolate subscriber failures.
      }
    }
  };

  const setState = (updater: (prev: ClientStoreState) => ClientStoreState): void => {
    if (disposed) return;
    const next = updater(state);
    if (next === state) return;
    if (next.resolvedLanguage !== state.resolvedLanguage) {
      translator = createTranslator(next.resolvedLanguage);
    }
    state = Object.freeze(next);
    emit();
  };

  const refreshLocale = (): void => {
    const nextTag = readDshLocaleTag(localeService);
    if (nextTag === dshLocaleTag) return;
    dshLocaleTag = nextTag;
    const nextResolved = resolveLanguage(state.settings.language, dshLocaleTag);
    if (nextResolved !== state.resolvedLanguage) {
      setState((prev) => ({
        ...prev,
        resolvedLanguage: nextResolved,
      }));
    }
  };

  const cleanupCallbacks: Array<() => void> = [];

  if (localeService?.subscribe) {
    try {
      cleanupCallbacks.push(localeService.subscribe(refreshLocale));
    } catch {
      // Ignore locale subscribe errors.
    }
  } else if (ctx?.inject) {
    try {
      const offLocaleInject = ctx.inject(['locale'], (sub) => {
        localeService = safeGetService<LocaleServiceLike>(sub, 'locale');
        refreshLocale();
        return localeService?.subscribe?.(refreshLocale);
      });
      if (typeof offLocaleInject === 'function') {
        cleanupCallbacks.push(offLocaleInject);
      }
    } catch {
      // Optional locale injection may not be present in test harnesses.
    }
  }

  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && document.documentElement) {
    const langObserver = new MutationObserver((records) => {
      for (const rec of records) {
        if (rec.attributeName === 'lang') {
          refreshLocale();
          break;
        }
      }
    });
    langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    cleanupCallbacks.push(() => langObserver.disconnect());
  }

  const enqueueSync = (task: () => Promise<void>): Promise<void> => {
    const run = writeChain.then(task);
    writeChain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };

  const syncFromHost = async (): Promise<void> => {
    if (!fetchFn || disposed || abortController.signal.aborted) return;
    const seqBefore = localMutationSeq;
    try {
      const response = await fetchFn('/__pui/settings', {
        method: 'GET',
        credentials: 'same-origin',
        signal: abortController.signal,
      });
      if (!response.ok) return;
      const payload = (await response.json()) as { ok?: boolean; settings?: unknown };
      if (!payload?.ok || !payload.settings || disposed || localMutationSeq !== seqBefore) return;
      const normalized = normalizeSettings(payload.settings);
      writeCachedSettings(normalized);
      setState((prev) => ({
        ...prev,
        settings: normalized,
        resolvedLanguage: resolveLanguage(normalized.language, dshLocaleTag),
        error: null,
      }));
    } catch {
      // Initial host reconciliation is fail-open (offline/preview/jsdom environments).
    }
  };

  const update = (patch: Partial<PowerUiSettings>): Promise<void> => {
    localMutationSeq += 1;
    const optimistic = mergeSettingsPatch(state.settings, patch);
    writeCachedSettings(optimistic);
    setState((prev) => ({
      ...prev,
      settings: optimistic,
      resolvedLanguage: resolveLanguage(optimistic.language, dshLocaleTag),
      error: null,
      ...(optimistic.enabled ? {} : { beamPreview: false, sidebarBeamPreview: false }),
      ...(optimistic.composerWorkingBeam ? {} : { beamPreview: false }),
      ...(optimistic.sidebarRunningBeam ? {} : { sidebarBeamPreview: false }),
    }));

    if (!fetchFn) return Promise.resolve();

    return enqueueSync(async () => {
      if (disposed || abortController.signal.aborted) return;
      setState((prev) => ({ ...prev, syncing: true }));
      try {
        const response = await fetchFn('/__pui/settings', {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ patch }),
          signal: abortController.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload = (await response.json()) as { ok?: boolean; settings?: unknown };
        if (payload?.ok && payload.settings && !disposed) {
          const synced = normalizeSettings(payload.settings);
          writeCachedSettings(synced);
          setState((prev) => ({
            ...prev,
            settings: synced,
            resolvedLanguage: resolveLanguage(synced.language, dshLocaleTag),
            syncing: false,
            error: null,
          }));
          return;
        }
        throw new Error('Invalid host response');
      } catch (err) {
        if (disposed || (err instanceof Error && err.name === 'AbortError')) return;
        setState((prev) => ({
          ...prev,
          syncing: false,
          error: translator('common.syncError'),
        }));
      }
    });
  };

  const resetGroup = (group: SettingsResetGroup): Promise<void> => {
    localMutationSeq += 1;
    const optimistic = resetSettingsGroup(state.settings, group);
    writeCachedSettings(optimistic);
    setState((prev) => ({
      ...prev,
      settings: optimistic,
      resolvedLanguage: resolveLanguage(optimistic.language, dshLocaleTag),
      error: null,
      ...(group === 'effects' || group === 'all' ? { beamPreview: false, sidebarBeamPreview: false } : {}),
    }));

    if (!fetchFn) return Promise.resolve();

    return enqueueSync(async () => {
      if (disposed || abortController.signal.aborted) return;
      setState((prev) => ({ ...prev, syncing: true }));
      try {
        const response = await fetchFn('/__pui/settings/reset', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ group }),
          signal: abortController.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload = (await response.json()) as { ok?: boolean; settings?: unknown };
        if (payload?.ok && payload.settings && !disposed) {
          const synced = normalizeSettings(payload.settings);
          writeCachedSettings(synced);
          setState((prev) => ({
            ...prev,
            settings: synced,
            resolvedLanguage: resolveLanguage(synced.language, dshLocaleTag),
            syncing: false,
            error: null,
          }));
          return;
        }
        throw new Error('Invalid host response');
      } catch (err) {
        if (disposed || (err instanceof Error && err.name === 'AbortError')) return;
        setState((prev) => ({
          ...prev,
          syncing: false,
          error: translator('common.syncError'),
        }));
      }
    });
  };

  if (!options.skipInitialFetch) {
    void syncFromHost();
  }

  return {
    getSnapshot(): ClientStoreState {
      return state;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    t(key: I18nKey, params?: Record<string, string | number>): string {
      return translator(key, params);
    },
    update,
    resetGroup,
    setBeamPreview(active: boolean): void {
      const next = Boolean(active);
      if (state.beamPreview === next) return;
      setState((prev) => ({ ...prev, beamPreview: next }));
    },
    setSidebarBeamPreview(active: boolean): void {
      const next = Boolean(active);
      if (state.sidebarBeamPreview === next) return;
      setState((prev) => ({ ...prev, sidebarBeamPreview: next }));
    },
    clearPreviews(): void {
      if (!state.beamPreview && !state.sidebarBeamPreview) return;
      setState((prev) => ({ ...prev, beamPreview: false, sidebarBeamPreview: false }));
    },
    syncFromHost,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      abortController.abort();
      listeners.clear();
      for (const cleanup of cleanupCallbacks) {
        try {
          cleanup();
        } catch {
          // Ignore teardown errors.
        }
      }
    },
  };
}
