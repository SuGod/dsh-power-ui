/**
 * Sidebar Project Limit enhancer (`sidebarProjectLimit`: 0 | 1 | 2 | 3 | 4 | 5 | 10 | -1):
 * Operates non-destructively over DSH's workspace group containers & `overflow:<key>` buttons
 * without modifying DSH internals. Restores everything cleanly when set to 0 or disposed.
 */

import type { DshBridge } from '../bridge.ts';
import type { ClientStore } from '../store.ts';
import { subscribeDomObserver } from '../dom-observer-hub.ts';

export interface ProjectLimitEnhancer {
  sync(): void;
  dispose(): void;
}

const HIDDEN_ATTR = 'data-dsh-pui-limit-hidden';
const MORE_BTN_ATTR = 'data-dsh-pui-limit-more';

function isExemptFromLimit(row: HTMLElement, bridge?: DshBridge): boolean {
  if (row.getAttribute('aria-current') === 'page' || row.getAttribute('aria-selected') === 'true') {
    return true;
  }
  if (row.getAttribute('data-dsh-pui-sb-running') === 'true') {
    return true;
  }
  if (row.querySelector('[data-state="ongoing"], [data-state="warning"]')) {
    return true;
  }
  const key = row.getAttribute('data-row-key');
  if (bridge && key && key.startsWith('session:')) {
    const rec = bridge.getSnapshot().sessionsById.get(key.slice('session:'.length));
    if (rec) {
      if (
        rec.isMainView ||
        rec.status.running ||
        rec.status.waiting ||
        rec.status.completionUnread ||
        rec.status.activeSubagentCount > 0
      ) {
        return true;
      }
    }
  }
  return false;
}

export function createProjectLimitEnhancer({
  store,
  bridge,
  doc = typeof document !== 'undefined' ? document : undefined,
}: {
  store: ClientStore;
  bridge?: DshBridge;
  doc?: Document;
}): ProjectLimitEnhancer {
  let disposed = false;
  let scheduled = false;
  let unsubscribeObserver: (() => void) | null = null;
  const userExpandedGroups = new Set<string>();
  // Survives host rerenders that replace the overflow button DOM node.
  const autoExpandedGroups = new Set<string>();
  const suppressedNativeOverflows = new Set<HTMLElement>();

  function clearAll(): void {
    if (!doc) return;
    for (const row of doc.querySelectorAll<HTMLElement>(`[${HIDDEN_ATTR}]`)) {
      row.removeAttribute(HIDDEN_ATTR);
    }
    for (const btn of doc.querySelectorAll<HTMLElement>(`[${MORE_BTN_ATTR}]`)) {
      btn.remove();
    }
    for (const nativeBtn of [...suppressedNativeOverflows]) {
      nativeBtn.removeAttribute(HIDDEN_ATTR);
      suppressedNativeOverflows.delete(nativeBtn);
    }
  }

  function restoreNativeOverflow(overflowBtn: HTMLElement | null): void {
    if (!overflowBtn) return;
    overflowBtn.removeAttribute(HIDDEN_ATTR);
    suppressedNativeOverflows.delete(overflowBtn);
  }

  function sync(): void {
    scheduled = false;
    if (disposed || !doc) return;
    // A suppressed native button can be removed by a host rerender without us seeing
    // it via restoreNativeOverflow; do not let the Set retain detached DOM nodes.
    for (const nativeBtn of [...suppressedNativeOverflows]) {
      if (!nativeBtn.isConnected) suppressedNativeOverflows.delete(nativeBtn);
    }

    const { settings } = store.getSnapshot();
    const limit = settings.enabled ? settings.sidebarProjectLimit : 0;

    if (limit === 0) {
      userExpandedGroups.clear();
      clearAll();
      return;
    }

    const wsHeaders = doc.querySelectorAll<HTMLElement>('[data-row-key^="workspace:"]');
    const seenButtons = new Set<HTMLElement>();

    for (const wsRow of wsHeaders) {
      const groupKey = wsRow.getAttribute('data-row-key') ?? '';
      const container = wsRow.parentElement;
      if (!groupKey || !container) continue;

      const sessionRows = [...container.children].filter((el): el is HTMLElement =>
        el.matches?.('[data-row-key^="session:"]'),
      );
      const nativeOverflowBtn =
        ([...container.children].find((el): el is HTMLElement =>
          el.matches?.('button[data-row-key^="overflow:"]'),
        ) ?? null);

      // -1: Show all — automatically click any collapsed native overflow button until all revealed
      if (limit === -1) {
        for (const r of sessionRows) r.removeAttribute(HIDDEN_ATTR);
        container.querySelector(`:scope > [${MORE_BTN_ATTR}]`)?.remove();
        restoreNativeOverflow(nativeOverflowBtn);
        if (
          nativeOverflowBtn &&
          nativeOverflowBtn.getAttribute('aria-expanded') === 'false' &&
          !autoExpandedGroups.has(groupKey)
        ) {
          autoExpandedGroups.add(groupKey);
          nativeOverflowBtn.click();
        }
        continue;
      }

      // 10: Advance DSH watermark once (5 -> 10) if collapsed, and clamp >10 locally
      if (limit === 10 && nativeOverflowBtn) {
        const isCollapsed = nativeOverflowBtn.getAttribute('aria-expanded') === 'false';
        if (isCollapsed && !autoExpandedGroups.has(groupKey) && sessionRows.length < 10) {
          autoExpandedGroups.add(groupKey);
          nativeOverflowBtn.click();
        }
      }

      if (sessionRows.length <= limit) {
        for (const r of sessionRows) r.removeAttribute(HIDDEN_ATTR);
        container.querySelector(`:scope > [${MORE_BTN_ATTR}]`)?.remove();
        restoreNativeOverflow(nativeOverflowBtn);
        continue;
      }

      const expanded = userExpandedGroups.has(groupKey);
      let hiddenCount = 0;

      sessionRows.forEach((row, index) => {
        if (!expanded && index >= limit && !isExemptFromLimit(row, bridge)) {
          row.setAttribute(HIDDEN_ATTR, 'true');
          hiddenCount += 1;
        } else {
          row.removeAttribute(HIDDEN_ATTR);
        }
      });
      if (limit >= 1 && limit <= 4 && nativeOverflowBtn && !expanded) {
        const workspaceId = groupKey.startsWith('workspace:') ? groupKey.slice('workspace:'.length) : groupKey;
        const totalWorkspaceSessions = bridge?.getSnapshot().workspaceSessionCounts?.get(workspaceId);
        if (totalWorkspaceSessions !== undefined && totalWorkspaceSessions > sessionRows.length) {
          hiddenCount += totalWorkspaceSessions - sessionRows.length;
        }
      }

      if (hiddenCount === 0 && !expanded) {
        container.querySelector(`:scope > [${MORE_BTN_ATTR}]`)?.remove();
        restoreNativeOverflow(nativeOverflowBtn);
        continue;
      }

      // Suppress duplicate native DSH overflow button when our own toggle controls expansion
      if (nativeOverflowBtn && !expanded) {
        nativeOverflowBtn.setAttribute(HIDDEN_ATTR, 'true');
        suppressedNativeOverflows.add(nativeOverflowBtn);
      } else {
        restoreNativeOverflow(nativeOverflowBtn);
      }

      let moreBtn = container.querySelector<HTMLButtonElement>(`:scope > [${MORE_BTN_ATTR}]`);
      if (!moreBtn) {
        moreBtn = doc.createElement('button');
        moreBtn.type = 'button';
        moreBtn.className = 'dsh-pui-limit-more';
        moreBtn.setAttribute(MORE_BTN_ATTR, 'true');
        moreBtn.setAttribute('data-testid', 'dsh-pui-limit-more');
        moreBtn.addEventListener('click', () => {
          if (userExpandedGroups.has(groupKey)) {
            userExpandedGroups.delete(groupKey);
          } else {
            userExpandedGroups.add(groupKey);
            const liveNativeBtn = [...container.children].find((el): el is HTMLElement =>
              el.matches?.('button[data-row-key^="overflow:"]'),
            );
            if (liveNativeBtn && liveNativeBtn.getAttribute('aria-expanded') === 'false') {
              liveNativeBtn.click();
            }
          }
          sync();
        });
        if (nativeOverflowBtn && nativeOverflowBtn.parentElement === container) {
          container.insertBefore(moreBtn, nativeOverflowBtn);
        } else {
          container.appendChild(moreBtn);
        }
      }

      const nextExpandedAttr = expanded ? 'true' : 'false';
      if (moreBtn.getAttribute('aria-expanded') !== nextExpandedAttr) {
        moreBtn.setAttribute('aria-expanded', nextExpandedAttr);
      }
      const nextLabel = expanded
        ? store.t('limit.collapse')
        : store.t('limit.showMore', { count: hiddenCount });
      if (moreBtn.textContent !== nextLabel) {
        moreBtn.textContent = nextLabel;
      }
      seenButtons.add(moreBtn);
    }

    for (const staleBtn of doc.querySelectorAll<HTMLElement>(`[${MORE_BTN_ATTR}]`)) {
      if (!seenButtons.has(staleBtn)) {
        staleBtn.remove();
      }
    }
  }

  function scheduleSync(): void {
    if (disposed || scheduled) return;
    scheduled = true;
    const run = () => {
      if (!disposed) sync();
    };
    if (typeof queueMicrotask === 'function') queueMicrotask(run);
    else void Promise.resolve().then(run);
  }

  const unsub = store.subscribe(scheduleSync);
  const unsubBridge = bridge?.subscribe(scheduleSync);
  unsubscribeObserver = subscribeDomObserver(doc, (records) => {
      for (const rec of records) {
        const target = rec.target as Element | null;
        if (target?.hasAttribute?.(MORE_BTN_ATTR)) continue;
        if (rec.type === 'attributes') {
          const attr = rec.attributeName ?? '';
          if (attr.startsWith('data-dsh-pui-')) continue;
        }
        if (rec.type === 'childList') {
          const onlyOwn =
            [...rec.addedNodes].every((n) => (n as Element).hasAttribute?.(MORE_BTN_ATTR)) &&
            [...rec.removedNodes].every((n) => (n as Element).hasAttribute?.(MORE_BTN_ATTR));
          if (onlyOwn) continue;
        }
        scheduleSync();
        return;
      }
    });

  sync();

  return {
    sync,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      unsub();
      unsubBridge?.();
      unsubscribeObserver?.();
      unsubscribeObserver = null;
      userExpandedGroups.clear();
      autoExpandedGroups.clear();
      clearAll();
    },
  };
}
