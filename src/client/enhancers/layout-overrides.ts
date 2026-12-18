/**
 * Layout overrides enhancer:
 * - `keepTurnOutline`: root `data-dsh-pui-keep-outline="true"`
 * - `pinOverview`: root `data-dsh-pui-pin-overview="true"`
 * - `keepOverviewOpen`: preserves open Session panel across conversation switches in narrow windows
 *   via `#dsh-session-panel-toggle-<sessionId>` without overriding explicit user close actions.
 */

import type { DshBridge } from '../bridge.ts';
import type { ClientStore } from '../store.ts';
import { subscribeDomObserver } from '../dom-observer-hub.ts';

export interface LayoutOverridesEnhancer {
  sync(): void;
  dispose(): void;
}

const OUTLINE_ATTR = 'data-dsh-pui-keep-outline';
const PIN_OVERVIEW_ATTR = 'data-dsh-pui-pin-overview';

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
  let pendingRestoreSessionId = '';
  let followScheduled = false;
  let unsubscribeObserver: (() => void) | null = null;
  const appliedForSession = new Set<string>();
  const MAX_APPLIED_SESSIONS = 64;

  function markApplied(sessionId: string): void {
    // Bounded LRU-ish set: the enhancer lives for the whole window session, so a plain
    // Set would retain one string per session visited forever.
    appliedForSession.delete(sessionId);
    appliedForSession.add(sessionId);
    while (appliedForSession.size > MAX_APPLIED_SESSIONS) {
      const oldest = appliedForSession.values().next().value;
      if (oldest === undefined) break;
      appliedForSession.delete(oldest);
    }
  }

  function clearRootAttrs(): void {
    const root = doc?.documentElement ?? null;
    toggleRootAttr(root, OUTLINE_ATTR, false);
    toggleRootAttr(root, PIN_OVERVIEW_ATTR, false);
  }

  function tryRestorePanelForSession(sessionId: string): void {
    if (disposed || !doc || !sessionId) {
      pendingRestoreSessionId = '';
      return;
    }
    const { settings } = store.getSnapshot();
    if (!settings.enabled || !settings.keepOverviewOpen || !lastOpenState || appliedForSession.has(sessionId)) {
      pendingRestoreSessionId = '';
      return;
    }

    const toggle = getToggleButtonForSession(doc, sessionId);
    if (!toggle) {
      // Wait for async React mount of `#dsh-session-panel-toggle-<sessionId>` without clobbering `lastOpenState`.
      pendingRestoreSessionId = sessionId;
      return;
    }

    pendingRestoreSessionId = '';
    markApplied(sessionId);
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

    if (!active || !settings.keepOverviewOpen) {
      lastSessionId = bridge.getSnapshot().mainSessionId ?? '';
      lastOpenState = lastSessionId ? isPanelCurrentlyOpen(doc, lastSessionId) : false;
      pendingRestoreSessionId = '';
      appliedForSession.clear();
      return;
    }

    const currentSessionId = bridge.getSnapshot().mainSessionId ?? '';
    if (!currentSessionId) return;

    if (currentSessionId !== lastSessionId) {
      if (lastSessionId) {
        appliedForSession.delete(currentSessionId);
      }
      lastSessionId = currentSessionId;
      pendingRestoreSessionId = lastOpenState ? currentSessionId : '';
      tryRestorePanelForSession(currentSessionId);
    } else if (pendingRestoreSessionId === currentSessionId) {
      tryRestorePanelForSession(currentSessionId);
    } else {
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
    pendingRestoreSessionId = '';
    markApplied(sid);
  };

  doc?.addEventListener?.('click', onDocumentClick, true);

  const unsubStore = store.subscribe(scheduleSync);
  const unsubBridge = bridge.subscribe(scheduleSync);

  unsubscribeObserver = subscribeDomObserver(doc, () => {
    const { settings } = store.getSnapshot();
    if (!settings.enabled || !settings.keepOverviewOpen) return;
    // Also react when the panel closes itself (Escape / overlay / inner close
    // button) so `lastOpenState` cannot stay stale for the next session.
    scheduleSync();
  });

  sync();

  return {
    sync,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      doc?.removeEventListener?.('click', onDocumentClick, true);
      unsubStore();
      unsubBridge();
      unsubscribeObserver?.();
      unsubscribeObserver = null;
      pendingRestoreSessionId = '';
      appliedForSession.clear();
      clearRootAttrs();
    },
  };
}
