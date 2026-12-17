/**
 * Sidebar Running Monitor Group (`sidebarRunningGroup`):
 * Mounts via ReactDOM portal ahead of `[data-sidebar-workspace-header]`, respects rail collapse
 * (`width < 120px`), persists user-resized height (`localStorage['dsh.power-ui.monitorHeight']`),
 * freezes read/completed transitions on hover, and renders a single `body`-portaled HoverCard.
 */

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { mountReactRoot, renderPortal, type ReactRootLike } from '../react-portal.ts';
import type { DshBridge } from '../bridge.ts';
import {
  RunningGroupStateMachine,
  type RunningGroupItem,
  type RunningGroupOptions,
} from '../running-group-state.ts';
import type { ClientStore } from '../store.ts';

export const MONITOR_HEIGHT_STORAGE_KEY = 'dsh.power-ui.monitorHeight';
const MOUNT_ATTR = 'data-dsh-pui-running-group-mount';
const MIN_LIST_HEIGHT = 88;
const DEFAULT_LIST_HEIGHT = 212;
const RAIL_MIN_WIDTH = 120;

function getMaxListHeight(): number {
  const vh = typeof window !== 'undefined' && Number.isFinite(window.innerHeight) ? window.innerHeight : 800;
  return Math.max(240, Math.round(vh * 0.45));
}

export interface RunningGroupEnhancer {
  sync(): void;
  dispose(): void;
}

function readStoredMonitorHeight(): number | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(MONITOR_HEIGHT_STORAGE_KEY);
    if (!raw) return null;
    const num = Number(raw);
    if (!Number.isFinite(num) || num < MIN_LIST_HEIGHT) return null;
    return Math.min(getMaxListHeight(), Math.round(num));
  } catch {
    return null;
  }
}

function writeStoredMonitorHeight(height: number | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (height === null) {
      window.localStorage.removeItem(MONITOR_HEIGHT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(MONITOR_HEIGHT_STORAGE_KEY, String(height));
    }
  } catch {
    // Ignore storage failures.
  }
}

function ChevronIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      className="dsh-pui-run-chev"
      aria-hidden="true"
    >
      <path
        d="M4.25 2.5L7.75 6L4.25 9.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FolderMiniIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d="M1.5 3.25C1.5 2.83579 1.83579 2.5 2.25 2.5H4.55L5.65 3.75H9.75C10.1642 3.75 10.5 4.08579 10.5 4.5V8.75C10.5 9.16421 10.1642 9.5 9.75 9.5H2.25C1.83579 9.5 1.5 9.16421 1.5 8.75V3.25Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RunningSpinner() {
  return (
    <span
      className="dsh-pui-run-spinner"
      data-testid="dsh-pui-run-indicator-running"
      aria-hidden="true"
    >
      <span className="dsh-pui-run-spinner-dot" />
      <span className="dsh-pui-run-spinner-dot" />
      <span className="dsh-pui-run-spinner-dot" />
    </span>
  );
}

interface HoverCardState {
  item: RunningGroupItem;
  top: number;
  left: number;
}

export interface RunningGroupPanelProps {
  store: ClientStore;
  bridge: DshBridge;
  machine: RunningGroupStateMachine;
}

export function RunningGroupPanel({ store, bridge, machine }: RunningGroupPanelProps) {
  const storeSnap = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const bridgeSnap = useSyncExternalStore(bridge.subscribe, bridge.getSnapshot, bridge.getSnapshot);

  const [collapsed, setCollapsed] = useState(false);
  const [listMaxHeight, setListMaxHeight] = useState<number>(
    () => readStoredMonitorHeight() ?? DEFAULT_LIST_HEIGHT,
  );
  const [isResizing, setIsResizing] = useState(false);
  const [hoverCard, setHoverCard] = useState<HoverCardState | null>(null);
  const [revision, setRevision] = useState(0);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | 0>(0);
  const resizeCleanupRef = useRef<(() => void) | null>(null);

  const bumpRevision = useCallback(() => setRevision((r) => r + 1), []);

  useEffect(() => {
    const win = typeof window !== 'undefined' ? window : undefined;
    const onFocusChange = () => bumpRevision();
    win?.addEventListener?.('focus', onFocusChange);
    win?.addEventListener?.('blur', onFocusChange);
    document.addEventListener?.('visibilitychange', onFocusChange);
    return () => {
      win?.removeEventListener?.('focus', onFocusChange);
      win?.removeEventListener?.('blur', onFocusChange);
      document.removeEventListener?.('visibilitychange', onFocusChange);
    };
  }, [bumpRevision]);

  const hideHover = useCallback((delayed = false) => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = 0;
    }
    if (!delayed) {
      setHoverCard(null);
      return;
    }
    hoverTimerRef.current = setTimeout(() => {
      hoverTimerRef.current = 0;
      setHoverCard(null);
    }, 100);
  }, []);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      resizeCleanupRef.current?.();
    };
  }, []);

  const updateListHeight = useCallback((next: number | null, persist = true) => {
    if (next === null) {
      setListMaxHeight(DEFAULT_LIST_HEIGHT);
      if (persist) writeStoredMonitorHeight(null);
      return;
    }
    const clamped = Math.max(MIN_LIST_HEIGHT, Math.min(getMaxListHeight(), Math.round(next)));
    setListMaxHeight(clamped);
    if (persist) writeStoredMonitorHeight(clamped);
  }, []);

  const startResize = useCallback(
    (startEvent: React.PointerEvent | React.MouseEvent) => {
      startEvent.preventDefault();
      resizeCleanupRef.current?.();

      const startY = startEvent.clientY;
      const startH = listMaxHeight;
      setIsResizing(true);
      let latestH = startH;

      const onMove = (ev: MouseEvent | PointerEvent) => {
        latestH = Math.max(
          MIN_LIST_HEIGHT,
          Math.min(getMaxListHeight(), Math.round(startH + (ev.clientY - startY))),
        );
        setListMaxHeight(latestH);
      };

      const finish = () => {
        resizeCleanupRef.current = null;
        setIsResizing(false);
        writeStoredMonitorHeight(latestH);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('mouseup', finish);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('mouseup', finish);
      resizeCleanupRef.current = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('mouseup', finish);
      };
    },
    [listMaxHeight],
  );

  // Trigger revision reference read so linter keeps focus reactivity wired
  void revision;

  const { settings, sidebarBeamPreview } = storeSnap;
  const opts: RunningGroupOptions = {
    enabled: settings.enabled,
    sidebarRunningGroup: settings.sidebarRunningGroup,
    sidebarRunningGroupKeepUnread: settings.sidebarRunningGroupKeepUnread,
    sidebarRunningGroupKeepRead: settings.sidebarRunningGroupKeepRead,
  };

  if (!opts.enabled || !opts.sidebarRunningGroup) {
    return null;
  }

  const focused = typeof document !== 'undefined' ? document.hasFocus?.() !== false : true;
  const view = machine.computeVisible(bridgeSnap, opts, focused);

  const items: Array<RunningGroupItem & { preview?: boolean }> = [...view.items];
  if (items.length === 0 && sidebarBeamPreview) {
    items.push({
      id: '__preview__',
      title: store.t('effects.sidebarStage.sample'),
      workspaceName: 'dsh-power-ui',
      status: 'running',
      activeSubagents: 0,
      updatedAtMs: Date.now(),
      createdAtMs: Date.now(),
      isCurrent: false,
      preview: true,
    });
  }

  if (items.length === 0) {
    return null;
  }

  const hasRead = view.hasRead;
  const groupTitle =
    view.hasUnread && !view.hasRunning
      ? hasRead && view.activeCount === 0
        ? store.t('monitor.title.read')
        : store.t('monitor.title.unread')
      : view.hasUnread && view.hasRunning
        ? store.t('monitor.title.mixed')
        : store.t('monitor.title.running');

  const scheduleHover = (item: RunningGroupItem & { preview?: boolean }, anchor: HTMLElement) => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = 0;
    }
    const rect = anchor.getBoundingClientRect?.();
    if (!rect) return;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const left = Math.min(Math.max(8, rect.right + 8), Math.max(8, vw - 272));
    const top = Math.min(Math.max(8, rect.top), Math.max(8, vh - 120));
    hoverTimerRef.current = setTimeout(() => {
      hoverTimerRef.current = 0;
      setHoverCard({ item, top, left });
    }, 180);
  };

  const statusBadge = (item: RunningGroupItem & { preview?: boolean }) => {
    if (item.preview) {
      return (
        <span className="dsh-pui-run-status-wrap">
          <span className="dsh-pui-run-badge" data-testid="dsh-pui-run-badge-preview">
            {store.t('monitor.preview')}
          </span>
          <RunningSpinner />
        </span>
      );
    }
    if (item.status === 'waiting') {
      return (
        <span className="dsh-pui-run-badge" data-tone="waiting" data-testid="dsh-pui-run-badge-waiting">
          {store.t('monitor.waiting')}
        </span>
      );
    }
    if (item.status === 'read') return null;
    if (item.status === 'unread') {
      return (
        <span
          className="dsh-pui-run-unread-dot"
          role="img"
          aria-label={store.t('monitor.title.unread')}
          data-testid="dsh-pui-run-badge-unread"
        />
      );
    }
    return (
      <span className="dsh-pui-run-status-wrap">
        {item.activeSubagents > 0 ? (
          <span className="dsh-pui-run-badge" data-tone="subagent" data-testid="dsh-pui-run-badge-subagents">
            {store.t('monitor.subtasks', { count: item.activeSubagents })}
          </span>
        ) : null}
        <RunningSpinner />
      </span>
    );
  };

  const portalBody =
    hoverCard && typeof document !== 'undefined' && document.body
      ? renderPortal(
          <div
            className="dsh-pui-run-hc"
            data-dsh-pui-hover-card="true"
            role="tooltip"
            style={{ top: `${hoverCard.top}px`, left: `${hoverCard.left}px` }}
          >
            <div className="dsh-pui-run-hc-title">{hoverCard.item.title}</div>
            {hoverCard.item.workspacePath ? (
              <div className="dsh-pui-run-hc-path">{hoverCard.item.workspacePath}</div>
            ) : null}
            <div className="dsh-pui-run-hc-meta">
              <span>{hoverCard.item.workspaceName ?? ''}</span>
              <span>
                {hoverCard.item.status === 'waiting'
                  ? store.t('monitor.waiting')
                  : hoverCard.item.activeSubagents > 0
                    ? store.t('monitor.subtasks', { count: hoverCard.item.activeSubagents })
                    : hoverCard.item.status}
              </span>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <section
        className="dsh-pui-run-group"
        data-testid="dsh-pui-sidebar-running-group"
        aria-label={store.t('monitor.aria')}
        onPointerEnter={() => {
          machine.setPointerInGroup(true, opts.sidebarRunningGroupKeepRead);
        }}
        onMouseEnter={() => {
          machine.setPointerInGroup(true, opts.sidebarRunningGroupKeepRead);
        }}
        onPointerLeave={() => {
          hideHover(true);
          if (machine.setPointerInGroup(false, opts.sidebarRunningGroupKeepRead)) {
            bumpRevision();
          }
        }}
        onMouseLeave={() => {
          hideHover(true);
          if (machine.setPointerInGroup(false, opts.sidebarRunningGroupKeepRead)) {
            bumpRevision();
          }
        }}
      >
        <div className="dsh-pui-run-head">
          <button
            type="button"
            className="dsh-pui-run-toggle"
            aria-expanded={!collapsed}
            data-testid="dsh-pui-running-toggle"
            onClick={() => setCollapsed((c) => !c)}
          >
            <ChevronIcon />
            <span>{groupTitle}</span>
            <span className="dsh-pui-run-count" data-testid="dsh-pui-running-count">
              {view.activeCount || items.length}
            </span>
          </button>
          {hasRead ? (
            <button
              type="button"
              className="dsh-pui-run-clear-read"
              data-testid="dsh-pui-running-clear-read"
              onClick={(e) => {
                hideHover(false);
                e.currentTarget.parentElement?.querySelector<HTMLElement>('.dsh-pui-run-toggle')?.focus();
                machine.clearAllRead(bridgeSnap);
                bumpRevision();
              }}
            >
              {store.t('monitor.clearRead')}
            </button>
          ) : null}
        </div>

        {!collapsed ? (
          <div
            className="dsh-pui-run-list"
            role="list"
            data-testid="dsh-pui-running-list"
            style={{ maxHeight: `${listMaxHeight}px` }}
            onScroll={() => hideHover(false)}
          >
            {items.map((item) => {
              const rowButton = (
                <button
                  key={item.preview ? undefined : item.id}
                  type="button"
                  role="listitem"
                  className="dsh-pui-run-item"
                  aria-current={item.isCurrent ? 'page' : undefined}
                  data-testid="dsh-pui-running-item"
                  data-dsh-pui-session-id={item.id}
                  data-status={item.status}
                  onPointerEnter={(e) => scheduleHover(item, e.currentTarget)}
                  onMouseEnter={(e) => scheduleHover(item, e.currentTarget)}
                  onPointerLeave={() => hideHover(true)}
                  onMouseLeave={() => hideHover(true)}
                  onFocus={(e) => scheduleHover(item, e.currentTarget)}
                  onBlur={() => hideHover(false)}
                  onClick={() => {
                    if (item.preview) return;
                    hideHover(false);
                    machine.noteOpenSession(item.id, bridgeSnap, opts);
                    bridge.openSession(item.id);
                    bumpRevision();
                  }}
                >
                  <div className="dsh-pui-run-top">
                    <span className="dsh-pui-run-title">{item.title}</span>
                    {statusBadge(item)}
                  </div>
                  {item.workspaceName ? (
                    <div className="dsh-pui-run-meta">
                      <span className="dsh-pui-run-proj">
                        <FolderMiniIcon />
                        <span>{item.workspaceName}</span>
                      </span>
                    </div>
                  ) : null}
                </button>
              );

              if (settings.sidebarRunningGroupKeepRead && item.status === 'read' && !item.preview) {
                return (
                  <div key={item.id} className="dsh-pui-run-row">
                    {rowButton}
                    <button
                      type="button"
                      className="dsh-pui-run-dismiss"
                      title={store.t('monitor.dismiss')}
                      aria-label={store.t('monitor.dismiss')}
                      data-testid="dsh-pui-running-dismiss-read"
                      onClick={(e) => {
                        e.stopPropagation();
                        hideHover(false);
                        machine.dismissRead(item.id, bridgeSnap);
                        bumpRevision();
                      }}
                    >
                      ×
                    </button>
                  </div>
                );
              }

              return rowButton;
            })}
          </div>
        ) : null}

        {!collapsed ? (
          <div
            className="dsh-pui-run-resize"
            role="separator"
            tabIndex={0}
            aria-orientation="horizontal"
            aria-label={store.t('monitor.resizeAria')}
            aria-valuemin={MIN_LIST_HEIGHT}
            aria-valuemax={getMaxListHeight()}
            aria-valuenow={listMaxHeight}
            title={store.t('monitor.resizeTip')}
            data-testid="dsh-pui-running-resize"
            data-resizing={isResizing ? 'true' : undefined}
            onPointerDown={startResize}
            onDoubleClick={(e) => {
              e.preventDefault();
              updateListHeight(null, true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                updateListHeight(listMaxHeight + 24, true);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                updateListHeight(listMaxHeight - 24, true);
              } else if (e.key === 'Home' || e.key === '0') {
                e.preventDefault();
                updateListHeight(null, true);
              }
            }}
          >
            <span className="dsh-pui-run-resize-bar" aria-hidden="true" />
          </div>
        ) : null}
      </section>
      {portalBody}
    </>
  );
}

export function createRunningGroupEnhancer({
  store,
  bridge,
  doc = typeof document !== 'undefined' ? document : undefined,
}: {
  store: ClientStore;
  bridge: DshBridge;
  doc?: Document;
}): RunningGroupEnhancer {
  const machine = new RunningGroupStateMachine();
  let disposed = false;
  let mountContainer: HTMLElement | null = null;
  let reactRoot: ReactRootLike | null = null;
  let observer: MutationObserver | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let observedParent: HTMLElement | null = null;

  function unmountPortal(): void {
    if (reactRoot) {
      try {
        reactRoot.unmount();
      } catch {
        // Ignore unmount errors.
      }
      reactRoot = null;
    }
    if (mountContainer) {
      try {
        mountContainer.remove();
      } catch {
        // Ignore DOM errors.
      }
      mountContainer = null;
    }
    resizeObserver?.disconnect();
    resizeObserver = null;
    observedParent = null;
  }

  function sync(): void {
    if (disposed || !doc) return;

    const { settings } = store.getSnapshot();
    if (!settings.enabled || !settings.sidebarRunningGroup) {
      machine.clearAll();
      unmountPortal();
      return;
    }

    const header = doc.querySelector<HTMLElement>('[data-sidebar-workspace-header]');
    const listArea = doc.querySelector<HTMLElement>('[data-sidebar-list-area]');
    const parent = header?.parentElement ?? listArea;
    if (!parent) {
      unmountPortal();
      return;
    }

    const anchorNode = header ?? parent.firstElementChild;
    const rect = parent.getBoundingClientRect?.();
    const isRailNarrow = Boolean(rect && rect.width > 0 && rect.width < RAIL_MIN_WIDTH);
    if (isRailNarrow) {
      unmountPortal();
      return;
    }

    if (parent !== observedParent) {
      resizeObserver?.disconnect();
      observedParent = parent;
      if (typeof ResizeObserver === 'function') {
        resizeObserver = new ResizeObserver(sync);
        resizeObserver.observe(parent);
      }
    }

    const expectedNext = header ?? (mountContainer?.parentElement === parent ? mountContainer.nextElementSibling : parent.firstElementChild);
    if (!mountContainer || mountContainer.parentElement !== parent || (header && mountContainer.nextElementSibling !== header)) {
      unmountPortal();
      mountContainer = doc.createElement('div');
      mountContainer.setAttribute(MOUNT_ATTR, 'true');
      parent.insertBefore(mountContainer, anchorNode ?? null);
    } else if (!header && mountContainer !== parent.firstElementChild) {
      parent.insertBefore(mountContainer, parent.firstElementChild);
    }
    void expectedNext;

    if (!reactRoot) {
      reactRoot = mountReactRoot(mountContainer);
    }

    if (reactRoot) {
      reactRoot.render(
        React.createElement(RunningGroupPanel, {
          store,
          bridge,
          machine,
        }),
      );
    }
  }

  const unsubStore = store.subscribe(sync);
  if (typeof MutationObserver === 'function' && doc?.body) {
    observer = new MutationObserver((records) => {
      const relevant = records.some((r) => {
        const target = r.target as Element | null;
        return !target?.hasAttribute?.(MOUNT_ATTR) && !target?.closest?.(`[${MOUNT_ATTR}="true"]`);
      });
      if (relevant) sync();
    });
    observer.observe(doc.body, { childList: true, subtree: true });
  }

  sync();

  return {
    sync,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      unsubStore();
      observer?.disconnect();
      observer = null;
      machine.clearAll();
      unmountPortal();
      if (doc) {
        for (const stale of doc.querySelectorAll(`[${MOUNT_ATTR}="true"]`)) {
          stale.remove();
        }
        for (const staleHc of doc.querySelectorAll('[data-dsh-pui-hover-card="true"]')) {
          staleHc.remove();
        }
      }
    },
  };
}
