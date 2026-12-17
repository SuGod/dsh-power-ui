/**
 * Taskbar Unread Badge enhancer:
 * Prefixes `document.title` with `(N) ` when background/unfocused sessions finish unread or await user approval.
 * Uses a `titleSyncing` mutex and `<title>` `MutationObserver` so DSH title updates preserve the badge without feedback loops.
 */

import type { DshBridge } from '../bridge.ts';
import type { ClientStore } from '../store.ts';

export interface TaskbarBadgeEnhancer {
  sync(): void;
  dispose(): void;
}

const BADGE_PREFIX_RE = /^\(\d+\)\s+/;

export function stripTitleBadge(title: string): string {
  return String(title || '').replace(BADGE_PREFIX_RE, '');
}

export function createTaskbarBadgeEnhancer({
  store,
  bridge,
  doc = typeof document !== 'undefined' ? document : undefined,
  win = typeof window !== 'undefined' ? window : globalThis,
}: {
  store: ClientStore;
  bridge: DshBridge;
  doc?: Document;
  win?: Window | typeof globalThis;
}): TaskbarBadgeEnhancer {
  let disposed = false;
  let titleSyncing = false;
  let lastAppliedTitle: string | null = null;
  let titleObserver: MutationObserver | null = null;
  let lastActiveRunningId = '';
  const unfocusedFinishedIds = new Set<string>();

  const isWindowFocused = (): boolean => {
    try {
      if (doc?.hidden) return false;
      if (typeof doc?.hasFocus === 'function') {
        return doc.hasFocus();
      }
    } catch {
      // Assume focused if query throws.
    }
    return true;
  };

  function writeDocumentTitle(nextTitle: string): void {
    if (!doc || typeof doc.title !== 'string') return;
    if (doc.title === nextTitle) return;
    titleSyncing = true;
    lastAppliedTitle = nextTitle;
    try {
      doc.title = nextTitle;
    } finally {
      const clearFlag = () => {
        titleSyncing = false;
      };
      if (typeof queueMicrotask === 'function') queueMicrotask(clearFlag);
      else void Promise.resolve().then(clearFlag);
    }
  }

  function sync(): void {
    if (disposed || !doc) return;

    const { settings } = store.getSnapshot();
    const snap = bridge.getSnapshot();
    const mainId = snap.mainSessionId ?? '';
    const focused = isWindowFocused();

    if (focused && mainId) {
      unfocusedFinishedIds.delete(mainId);
    }

    // Detect transition from running -> finished on the currently opened session while blurred
    if (mainId) {
      const mainRecord = snap.sessionsById.get(mainId);
      const isRunningNow = Boolean(
        mainRecord &&
          (mainRecord.status.running ||
            mainRecord.status.waiting ||
            mainRecord.status.activeSubagentCount > 0),
      );
      if (isRunningNow) {
        lastActiveRunningId = mainId;
      } else if (lastActiveRunningId === mainId) {
        lastActiveRunningId = '';
        if (!focused && mainRecord && !mainRecord.archived) {
          unfocusedFinishedIds.add(mainId);
        }
      }
    }

    // Drop archived/deleted or re-started sessions from unfocusedFinishedIds
    for (const sid of [...unfocusedFinishedIds]) {
      const rec = snap.sessionsById.get(sid);
      if (!rec || rec.archived || rec.status.running || rec.status.activeSubagentCount > 0) {
        unfocusedFinishedIds.delete(sid);
      }
    }

    let badgeCount = 0;
    if (settings.enabled && settings.taskbarBadge) {
      const unreadOrWaitingIds = new Set<string>(unfocusedFinishedIds);
      for (const rec of snap.sessionsById.values()) {
        if (rec.archived || rec.blank) continue;
        if (rec.status.completionUnread || rec.status.waiting) {
          // Don't nag with a badge for the currently open & focused session unless waiting for approval while blurred.
          if (focused && rec.id === mainId) continue;
          unreadOrWaitingIds.add(rec.id);
        }
      }
      badgeCount = unreadOrWaitingIds.size;
    }

    if (typeof doc.title === 'string' && doc.title.length > 0) {
      const clean = stripTitleBadge(doc.title);
      const nextTitle = badgeCount > 0 ? `(${badgeCount}) ${clean}` : clean;
      writeDocumentTitle(nextTitle);
    }
  }

  const onFocusOrVisibility = (): void => {
    sync();
  };

  const unsubStore = store.subscribe(sync);
  const unsubBridge = bridge.subscribe(sync);

  const titleEl = doc?.querySelector?.('title') ?? null;
  const MutationObserverCtor =
    doc?.defaultView?.MutationObserver ??
    (typeof MutationObserver === 'function' ? MutationObserver : undefined);
  if (MutationObserverCtor && titleEl) {
    titleObserver = new MutationObserverCtor(() => {
      if (titleSyncing && doc?.title === lastAppliedTitle) return;
      sync();
    });
    titleObserver.observe(titleEl, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }

  win?.addEventListener?.('focus', onFocusOrVisibility);
  win?.addEventListener?.('blur', onFocusOrVisibility);
  doc?.addEventListener?.('visibilitychange', onFocusOrVisibility);

  sync();

  return {
    sync,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      unsubStore();
      unsubBridge();
      titleObserver?.disconnect();
      titleObserver = null;
      win?.removeEventListener?.('focus', onFocusOrVisibility);
      win?.removeEventListener?.('blur', onFocusOrVisibility);
      doc?.removeEventListener?.('visibilitychange', onFocusOrVisibility);
      unfocusedFinishedIds.clear();
      if (doc && typeof doc.title === 'string' && doc.title.length > 0) {
        writeDocumentTitle(stripTitleBadge(doc.title));
      }
    },
  };
}
