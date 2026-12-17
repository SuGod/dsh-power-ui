/**
 * Sidebar Title Context enhancer:
 * Prepends non-destructive `MM-DD` (and workspace prefix in flat mode) via CSS `::before`
 * (`data-dsh-pui-title-prefix`), skipping inline rename inputs and cleaning up completely on disable/dispose.
 */

import type { DshBridge } from '../bridge.ts';
import type { ClientStore } from '../store.ts';

export interface TitleContextEnhancer {
  sync(): void;
  dispose(): void;
}

const PREFIX_ATTR = 'data-dsh-pui-title-prefix';
const MAX_PROJECT_CHARS = 18;

export function formatDatePrefix(createdAtMs: number): string {
  if (!Number.isFinite(createdAtMs) || createdAtMs <= 0) return '';
  const d = new Date(createdAtMs);
  if (Number.isNaN(d.getTime())) return '';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${mm}-${dd}`;
}

function clampWorkspaceLabel(name: string | undefined): string {
  const trimmed = (name ?? '').trim();
  if (!trimmed) return '';
  const chars = Array.from(trimmed);
  if (chars.length <= MAX_PROJECT_CHARS) return trimmed;
  return `${chars.slice(0, MAX_PROJECT_CHARS).join('').trimEnd()}…`;
}

function rowIsInsideWorkspaceGroup(row: HTMLElement): boolean {
  if (row.closest('[data-row-key^="workspace:"]')) return true;
  const parent = row.parentElement;
  if (!parent) return false;
  return Boolean(parent.querySelector(':scope > [data-row-key^="workspace:"]'));
}

export function findTitleAnchorElement(row: HTMLElement): HTMLElement | null {
  if (row.querySelector('input, textarea')) return null;

  for (const child of [...row.children]) {
    const el = child as HTMLElement;
    if (el.hasAttribute('data-dsh-pui-sb-layer')) continue;
    // Skip leading status slot (contains StateDot or role="img" only)
    if (el.querySelector('[data-state]')) continue;
    // Skip trailing resting timestamp / actions container
    const cls = typeof el.className === 'string' ? el.className : '';
    if (/rowResting|rowActions|slot|time/i.test(cls)) continue;
    if (el.querySelector('button[aria-haspopup]')) continue;
    const text = (el.textContent ?? '').trim();
    if (!text) continue;
    // Descend single inline span wrapper if MarqueeText wraps text in an inner span
    let target: Element = el;
    while (
      target.children.length === 1 &&
      target.firstElementChild &&
      target.firstElementChild.tagName === 'SPAN' &&
      !target.firstElementChild.hasAttribute('data-dsh-pui-sb-layer')
    ) {
      target = target.firstElementChild;
    }
    return target as HTMLElement;
  }
  return null;
}

export function createTitleContextEnhancer({
  store,
  bridge,
  doc = typeof document !== 'undefined' ? document : undefined,
}: {
  store: ClientStore;
  bridge: DshBridge;
  doc?: Document;
}): TitleContextEnhancer {
  let disposed = false;
  let scheduled = false;
  let observer: MutationObserver | null = null;
  let activeTargets = new Set<HTMLElement>();

  function clearAll(): void {
    for (const el of activeTargets) {
      try {
        el.removeAttribute(PREFIX_ATTR);
      } catch {
        // Ignore DOM errors.
      }
    }
    activeTargets.clear();
    if (doc) {
      for (const stale of doc.querySelectorAll<HTMLElement>(`[${PREFIX_ATTR}]`)) {
        stale.removeAttribute(PREFIX_ATTR);
      }
    }
  }

  function sync(): void {
    scheduled = false;
    if (disposed || !doc) return;

    const { settings } = store.getSnapshot();
    if (!settings.enabled || !settings.sidebarTitleContext) {
      clearAll();
      return;
    }

    const snap = bridge.getSnapshot();
    const rows = doc.querySelectorAll<HTMLElement>('[data-row-key^="session:"]');
    const nextTargets = new Set<HTMLElement>();

    for (const row of rows) {
      const rowKey = row.getAttribute('data-row-key');
      if (!rowKey || !rowKey.startsWith('session:')) continue;
      const sessionId = rowKey.slice('session:'.length);
      const rec = snap.sessionsById.get(sessionId);
      if (!rec) continue;

      const dateStr = formatDatePrefix(rec.createdAtMs || rec.updatedAtMs);
      if (!dateStr) continue;

      const titleEl = findTitleAnchorElement(row);
      if (!titleEl) continue;

      const inWorkspaceGroup = rowIsInsideWorkspaceGroup(row);
      const wsLabel = !inWorkspaceGroup ? clampWorkspaceLabel(rec.workspaceName) : '';
      const prefix = wsLabel ? `${dateStr} ${wsLabel}` : dateStr;

      if (titleEl.getAttribute(PREFIX_ATTR) !== prefix) {
        titleEl.setAttribute(PREFIX_ATTR, prefix);
      }
      nextTargets.add(titleEl);
    }

    for (const prevEl of activeTargets) {
      if (!nextTargets.has(prevEl) || !prevEl.isConnected) {
        try {
          prevEl.removeAttribute(PREFIX_ATTR);
        } catch {
          // Ignore DOM cleanup errors.
        }
      }
    }
    if (doc) {
      for (const stale of doc.querySelectorAll<HTMLElement>(`[${PREFIX_ATTR}]`)) {
        if (!nextTargets.has(stale)) {
          stale.removeAttribute(PREFIX_ATTR);
        }
      }
    }
    activeTargets = nextTargets;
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

  const unsubStore = store.subscribe(scheduleSync);
  const unsubBridge = bridge.subscribe(scheduleSync);

  const MutationObserverCtor =
    doc?.defaultView?.MutationObserver ??
    (typeof MutationObserver === 'function' ? MutationObserver : undefined);
  if (MutationObserverCtor && doc?.body) {
    observer = new MutationObserverCtor((records) => {
      for (const rec of records) {
        if (rec.type === 'attributes' && rec.attributeName === PREFIX_ATTR) continue;
        scheduleSync();
        return;
      }
    });
    observer.observe(doc.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-row-key'],
    });
  }

  sync();

  return {
    sync,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      unsubStore();
      unsubBridge();
      observer?.disconnect();
      observer = null;
      clearAll();
    },
  };
}
