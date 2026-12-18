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
  SETTINGS_SCHEMA_VERSION,
  extractLegacyEffortPatch,
  mergeSettingsPatch,
  normalizeSettings,
  parseSettingsJson,
  resetSettingsGroup,
  type PowerUiSettings,
  type SettingsResetGroup,
} from '../shared/settings.ts';
import {
  GITHUB_RELEASES_URL,
  parseSemver,
  PLUGIN_VERSION,
  sanitizeHttpsUrl,
  type UpdateCheckResult,
} from '../shared/version.ts';
import type { ClientContextLike, LocaleServiceLike } from './dsh-contracts.d.ts';

export const SETTINGS_STORAGE_KEY = 'dsh.power-ui.settings';
export const LEGACY_EFFORT_STORAGE_KEY = 'dsh-power-ui.settings';
export const LEGACY_EFFORT_HINT_KEY = 'dsh-power-ui.settings.right-click-hint';

export interface ClientStoreState {
  readonly version: string;
  readonly schemaVersion: number;
  readonly settings: PowerUiSettings;
  readonly resolvedLanguage: ResolvedLanguage;
  readonly syncing: boolean;
  readonly error: string | null;
  readonly beamPreview: boolean;
  readonly sidebarBeamPreview: boolean;
  readonly checkingUpdate: boolean;
  readonly updateCheck: UpdateCheckResult | null;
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
  dismissError(): void;
  retrySync(): Promise<void>;
  syncFromHost(): Promise<void>;
  checkForUpdates(): Promise<void>;
  dispose(): void;
}

export interface CreateClientStoreOptions {
  fetchImpl?: typeof fetch;
  skipInitialFetch?: boolean;
}

function readBootVersion(): string {
  try {
    if (typeof window === 'undefined') return PLUGIN_VERSION;
    const raw = window.__DSH_POWER_UI_BOOT__?.version;
    const parsed = parseSemver(raw);
    return parsed ? parsed.raw : PLUGIN_VERSION;
  } catch {
    return PLUGIN_VERSION;
  }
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

function consumeLegacyEffortPatch(): Partial<PowerUiSettings> | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LEGACY_EFFORT_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_EFFORT_HINT_KEY);
    if (!raw) return null;
    window.localStorage.removeItem(LEGACY_EFFORT_STORAGE_KEY);
    const parsed: unknown = JSON.parse(raw);
    return extractLegacyEffortPatch(parsed);
  } catch {
    return null;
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
  let pendingLegacyPatch = consumeLegacyEffortPatch();
  const baseInitialSettings = readBootSettings() ?? readCachedSettings() ?? { ...DEFAULT_SETTINGS };
  const initialSettings = pendingLegacyPatch
    ? mergeSettingsPatch(baseInitialSettings, pendingLegacyPatch)
    : baseInitialSettings;
  if (pendingLegacyPatch) {
    writeCachedSettings(initialSettings);
  }
  let dshLocaleTag = readDshLocaleTag(localeService);

  let state: ClientStoreState = Object.freeze({
    version: readBootVersion(),
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    settings: initialSettings,
    resolvedLanguage: resolveLanguage(dshLocaleTag),
    syncing: false,
    error: null,
    beamPreview: false,
    sidebarBeamPreview: false,
    checkingUpdate: false,
    updateCheck: null,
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
    const nextResolved = resolveLanguage(dshLocaleTag);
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

  // Cross-window / cross-tab settings sync: localStorage writes from another window
  // emit a `storage` event in this window without a page reload.
  const onStorage = (event: Event): void => {
    if (disposed) return;
    const storageEvent = event as StorageEvent;
    if (storageEvent.key !== SETTINGS_STORAGE_KEY || typeof storageEvent.newValue !== 'string') return;
    const incoming = parseSettingsJson(storageEvent.newValue);
    if (!incoming) return;
    localMutationSeq += 1;
    setState((prev) => ({
      ...prev,
      settings: incoming,
      resolvedLanguage: resolveLanguage(dshLocaleTag),
      error: null,
      ...(incoming.enabled ? {} : { beamPreview: false, sidebarBeamPreview: false }),
      ...(incoming.composerWorkingBeam ? {} : { beamPreview: false }),
      ...(incoming.sidebarRunningBeam ? {} : { sidebarBeamPreview: false }),
    }));
  };
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', onStorage);
    cleanupCallbacks.push(() => window.removeEventListener('storage', onStorage));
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
      const legacyPatch = pendingLegacyPatch;
      pendingLegacyPatch = null;
      const normalized = normalizeSettings(payload.settings);
      const reconciled = legacyPatch ? mergeSettingsPatch(normalized, legacyPatch) : normalized;
      writeCachedSettings(reconciled);
      setState((prev) => ({
        ...prev,
        settings: reconciled,
        resolvedLanguage: resolveLanguage(dshLocaleTag),
        error: null,
      }));
      if (legacyPatch) {
        void update(legacyPatch);
      }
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
      resolvedLanguage: resolveLanguage(dshLocaleTag),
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
            resolvedLanguage: resolveLanguage(dshLocaleTag),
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
      resolvedLanguage: resolveLanguage(dshLocaleTag),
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
            resolvedLanguage: resolveLanguage(dshLocaleTag),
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
    dismissError(): void {
      if (state.error === null) return;
      setState((prev) => ({ ...prev, error: null }));
    },
    retrySync(): Promise<void> {
      return update(state.settings);
    },
    syncFromHost,
    async checkForUpdates(): Promise<void> {
      if (disposed || state.checkingUpdate) return;
      if (!fetchFn) {
        setState((prev) => ({
          ...prev,
          checkingUpdate: false,
          updateCheck: {
            ok: false,
            currentVersion: state.version,
            updateAvailable: false,
            releaseUrl: GITHUB_RELEASES_URL,
            code: 'UPDATE_CHECK_FAILED',
            error: 'Fetch API unavailable',
            checkedAt: new Date().toISOString(),
          },
        }));
        return;
      }

      setState((prev) => ({ ...prev, checkingUpdate: true }));
      try {
        const response = await fetchFn('/__pui/version/check', {
          method: 'GET',
          credentials: 'same-origin',
          signal: abortController.signal,
        });
        const payload = (await response.json()) as Partial<UpdateCheckResult> | null;
        if (disposed || !payload || typeof payload !== 'object') return;
        const normalizedResult: UpdateCheckResult = {
          ok: Boolean(payload.ok),
          currentVersion: typeof payload.currentVersion === 'string' ? payload.currentVersion : state.version,
          ...(typeof payload.latestVersion === 'string' ? { latestVersion: payload.latestVersion } : {}),
          updateAvailable: Boolean(payload.updateAvailable),
          releaseUrl: sanitizeHttpsUrl(payload.releaseUrl, GITHUB_RELEASES_URL),
          ...(typeof payload.tarballUrl === 'string'
            ? { tarballUrl: sanitizeHttpsUrl(payload.tarballUrl, GITHUB_RELEASES_URL) }
            : {}),
          ...(typeof payload.cliUpgradeCommand === 'string'
            ? { cliUpgradeCommand: payload.cliUpgradeCommand }
            : {}),
          ...(typeof payload.publishedAt === 'string' || payload.publishedAt === null
            ? { publishedAt: payload.publishedAt }
            : {}),
          code: payload.code ?? (payload.ok ? 'UP_TO_DATE' : 'UPDATE_CHECK_FAILED'),
          ...(typeof payload.error === 'string' ? { error: payload.error } : {}),
          checkedAt: typeof payload.checkedAt === 'string' ? payload.checkedAt : new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          checkingUpdate: false,
          updateCheck: normalizedResult,
        }));
      } catch (err) {
        if (disposed || (err instanceof Error && err.name === 'AbortError')) return;
        setState((prev) => ({
          ...prev,
          checkingUpdate: false,
          updateCheck: {
            ok: false,
            currentVersion: state.version,
            updateAvailable: false,
            releaseUrl: GITHUB_RELEASES_URL,
            code: 'UPDATE_CHECK_FAILED',
            error: err instanceof Error ? err.message : String(err),
            checkedAt: new Date().toISOString(),
          },
        }));
      }
    },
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
