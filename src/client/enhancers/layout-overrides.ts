/**
 * Layout overrides enhancer:
 * - `keepTurnOutline`: root `data-dsh-pui-keep-outline="true"`
 * - `pinOverview`: root `data-dsh-pui-pin-overview="true"`
 * - `composerHideVoiceButton`: root `data-dsh-pui-hide-voice="true"`
 * - `keepOverviewOpen`: preserves open Session panel across conversation switches in narrow windows
 *   via `#dsh-session-panel-toggle-<sessionId>` without overriding explicit user close actions.
 */

import type { DshBridge } from '../bridge.ts';
import type { ClientStore } from '../store.ts';

export interface LayoutOverridesEnhancer {
  sync(): void;
  dispose(): void;
}

const OUTLINE_ATTR = 'data-dsh-pui-keep-outline';
const PIN_OVERVIEW_ATTR = 'data-dsh-pui-pin-overview';
const HIDE_VOICE_ATTR = 'data-dsh-pui-hide-voice';

function toggleRootAttr(root: Element | null, attr: string, active: boolean): void {
  if (!root) return;
  if (active) {
    if (root.getAttribute(attr) !== 'true') {
      root.setAttribute(attr, 'true');
    }
  } else {
    root.removeAttribute(attr);
  }
}

function getToggleButtonForSession(doc: Document, sessionId: string): HTMLButtonElement | null {
  if (!sessionId) return null;
  const byId = doc.getElementById(`dsh-session-panel-toggle-${sessionId}`);
  if (byId && byId.tagName === 'BUTTON') return byId as HTMLButtonElement;
  return null;
}

function isPanelCurrentlyOpen(doc: Document, sessionId: string): boolean {
  const toggle = getToggleButtonForSession(doc, sessionId);
  if (toggle) {
    return toggle.getAttribute('aria-expanded') === 'true';
  }
  const panel = doc.querySelector<HTMLElement>('[data-session-panel]');
  if (!panel) return false;
  const mode = panel.getAttribute('data-session-panel');
  return mode === 'docked' || mode === 'overlay';
}

export function createLayoutOverridesEnhancer({
  store,
  bridge,
  doc = typeof document !== 'undefined' ? document : undefined,
}: {
  store: ClientStore;
  bridge: DshBridge;
  doc?: Document;
}): LayoutOverridesEnhancer {
  let disposed = false;
  let lastSessionId = '';
  let lastOpenState = false;
  let followScheduled = false;
  let observer: MutationObserver | null = null;
  const appliedForSession = new Set<string>();

  function clearRootAttrs(): void {
    const root = doc?.documentElement ?? null;
    toggleRootAttr(root, OUTLINE_ATTR, false);
    toggleRootAttr(root, PIN_OVERVIEW_ATTR, false);
    toggleRootAttr(root, HIDE_VOICE_ATTR, false);
  }

  function tryRestorePanelForSession(sessionId: string): void {
    if (disposed || !doc || !sessionId) return;
    const { settings } = store.getSnapshot();
    if (!settings.enabled || !settings.keepOverviewOpen) return;
    if (!lastOpenState || appliedForSession.has(sessionId)) return;

    const toggle = getToggleButtonForSession(doc, sessionId);
    if (!toggle) return;

    appliedForSession.add(sessionId);
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    const visiblePanel = doc.querySelector<HTMLElement>('[data-session-panel]');
    const mode = visiblePanel?.getAttribute('data-session-panel');
    const isAlreadyShown = expanded || mode === 'docked' || mode === 'overlay';
    if (!isAlreadyShown && !toggle.disabled) {
      toggle.click();
    }
  }

  function sync(): void {
    followScheduled = false;
    if (disposed || !doc) return;

    const { settings } = store.getSnapshot();
    const root = doc.documentElement;
    const active = settings.enabled;

    toggleRootAttr(root, OUTLINE_ATTR, Boolean(active && settings.keepTurnOutline));
    toggleRootAttr(root, PIN_OVERVIEW_ATTR, Boolean(active && settings.pinOverview));
    toggleRootAttr(root, HIDE_VOICE_ATTR, Boolean(active && settings.composerHideVoiceButton));

    if (!active || !settings.keepOverviewOpen) {
      lastSessionId = bridge.getSnapshot().mainSessionId ?? '';
      lastOpenState = lastSessionId ? isPanelCurrentlyOpen(doc, lastSessionId) : false;
      appliedForSession.clear();
      return;
    }

    const currentSessionId = bridge.getSnapshot().mainSessionId ?? '';
    if (!currentSessionId) return;

    if (currentSessionId !== lastSessionId) {
      // Transitioning from previous session to a new session: capture carry state
      if (lastSessionId) {
        appliedForSession.delete(currentSessionId);
      }
      lastSessionId = currentSessionId;
      tryRestorePanelForSession(currentSessionId);
    } else {
      // Same session: track live open state when panel is present
      const currentOpen = isPanelCurrentlyOpen(doc, currentSessionId);
      if (currentOpen || getToggleButtonForSession(doc, currentSessionId)) {
        lastOpenState = currentOpen;
      }
    }
  }

  function scheduleSync(): void {
    if (disposed || followScheduled) return;
    followScheduled = true;
    const run = () => {
      if (!disposed) sync();
    };
    if (typeof queueMicrotask === 'function') queueMicrotask(run);
    else void Promise.resolve().then(run);
  }

  // Track manual clicks on Session panel toggles so explicit close disables carry-over immediately.
  const onDocumentClick = (event: Event): void => {
    if (disposed || !doc) return;
    const target = event.target as Element | null;
    const btn = target?.closest?.('[id^="dsh-session-panel-toggle-"]');
    if (!btn) return;
    const toggleId = btn.id;
    const sid = toggleId.slice('dsh-session-panel-toggle-'.length);
    const prevExpanded = btn.getAttribute('aria-expanded') === 'true';
    lastSessionId = sid;
    lastOpenState = !prevExpanded;
    appliedForSession.add(sid);
  };

  doc?.addEventListener?.('click', onDocumentClick, true);

  const unsubStore = store.subscribe(scheduleSync);
  const unsubBridge = bridge.subscribe(scheduleSync);

  const MutationObserverCtor =
    doc?.defaultView?.MutationObserver ??
    (typeof MutationObserver === 'function' ? MutationObserver : undefined);
  if (MutationObserverCtor && doc?.body) {
    observer = new MutationObserverCtor(() => {
      const { settings } = store.getSnapshot();
      if (!settings.enabled || !settings.keepOverviewOpen) return;
      const currentSessionId = bridge.getSnapshot().mainSessionId ?? '';
      if (currentSessionId && lastOpenState && !appliedForSession.has(currentSessionId)) {
        scheduleSync();
      }
    });
    observer.observe(doc.body, {
      childList: true,
      subtree: true,
    });
  }

  sync();

  return {
    sync,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      doc?.removeEventListener?.('click', onDocumentClick, true);
      unsubStore();
      unsubBridge();
      observer?.disconnect();
      observer = null;
      appliedForSession.clear();
      clearRootAttrs();
    },
  };
}
