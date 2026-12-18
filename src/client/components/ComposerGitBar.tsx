/**
 * Composer Worktree & Git Branch Bar (`composerGitBar`):
 * Mounts immediately above `[data-composer-card]`, probes `/__pui/git/context`,
 * lets users open the folder natively (`/git/open-folder`), and switches branches safely
 * via a `body`-portaled searchable branch popover (`/git/branches`, `/git/switch`).
 */

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type {
  GitBranchEntry,
  GitBranchesResponse,
  GitInspectResponse,
  GitSwitchResponse,
  WorkspaceGitContext,
} from '../../host/git-context.ts';
import type { DshBridge } from '../bridge.ts';
import {
  equalBridgeSessionList,
  equalBridgeSessionStatuses,
  equalBridgeWorkspaceList,
  selectBridgeSessionList,
  selectBridgeSessionStatuses,
  selectBridgeWorkspaceList,
} from '../bridge-selectors.ts';
import type {
  SessionListStateLike,
  SessionScopedSlotProps,
  SessionStatusLike,
  WorkspaceSnapshotLike,
} from '../dsh-contracts.d.ts';
import { subscribeDomObserver } from '../dom-observer-hub.ts';
import { mountReactRoot, renderPortal, type ReactRootLike } from '../react-portal.ts';
import type { ClientStore } from '../store.ts';

export interface ComposerGitBarEnhancer {
  sync(): void;
  dispose(): void;
}

const MOUNT_ATTR = 'data-dsh-pui-git-bar-mount';

function FolderIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M2 4.2C2 3.54 2.54 3 3.2 3H6.1L7.5 4.5H12.8C13.46 4.5 14 5.04 14 5.7V11.8C14 12.46 13.46 13 12.8 13H3.2C2.54 13 2 12.46 2 11.8V4.2Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WorktreeIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="4.5" cy="3.75" r="1.5" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="4.5" cy="12.25" r="1.5" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="11.5" cy="7.5" r="1.5" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M4.5 5.25V10.75M4.5 7.5H10"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BranchIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="5" cy="4" r="1.6" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="5" cy="12" r="1.6" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="11.5" cy="6" r="1.6" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M5 5.6V10.4M11.5 7.6C11.5 9.5 9.5 10 6.6 10"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d="M3 4.5L6 7.5L9 4.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M10.5 10.5L13.5 13.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M13 8a5 5 0 1 1-1.46-3.54M13 2.8v2.9h-2.9"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.5 8.5L6.5 11.5L12.5 5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export async function fetchGitContext(
  targetPath: string,
  { force = false, fetchImpl = fetch }: { force?: boolean; fetchImpl?: typeof fetch } = {},
): Promise<WorkspaceGitContext | null> {
  if (!targetPath) return null;
  const qs = new URLSearchParams({ path: targetPath, ...(force ? { force: '1' } : {}) });
  const res = await fetchImpl(`/__pui/git/context?${qs.toString()}`, {
    method: 'GET',
    credentials: 'same-origin',
  });
  if (!res.ok) return null;
  const payload = (await res.json()) as GitInspectResponse;
  return payload?.git ?? null;
}

export async function fetchBranches(
  targetPath: string,
  { fetchImpl = fetch }: { fetchImpl?: typeof fetch } = {},
): Promise<GitBranchesResponse> {
  const qs = new URLSearchParams({ path: targetPath });
  const res = await fetchImpl(`/__pui/git/branches?${qs.toString()}`, {
    method: 'GET',
    credentials: 'same-origin',
  });
  return (await res.json()) as GitBranchesResponse;
}

export async function switchBranch(
  targetPath: string,
  branch: string,
  { fetchImpl = fetch }: { fetchImpl?: typeof fetch } = {},
): Promise<GitSwitchResponse> {
  const res = await fetchImpl('/__pui/git/switch', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ path: targetPath, branch }),
  });
  return (await res.json()) as GitSwitchResponse;
}

export async function openFolderOnHost(
  targetPath: string,
  { fetchImpl = fetch }: { fetchImpl?: typeof fetch } = {},
): Promise<{ ok: boolean; error?: string }> {
  if (!targetPath) return { ok: false };
  try {
    const res = await fetchImpl('/__pui/git/open-folder', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: targetPath }),
    });
    const payload = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!res.ok || payload?.ok === false) {
      return { ok: false, error: payload?.error };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : undefined };
  }
}

function formatBranchDisplay(git: WorkspaceGitContext): string {
  if (git.detached) {
    return git.headSha ? `@${git.headSha}` : 'HEAD';
  }
  return git.branch || '';
}

export interface ComposerGitBarViewProps {
  store: ClientStore;
  bridge: DshBridge;
  fetchImpl?: typeof fetch;
}

export function ComposerGitBarView({ store, bridge, fetchImpl = fetch }: ComposerGitBarViewProps) {
  const storeSnap = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const bridgeSnap = useSyncExternalStore(bridge.subscribe, bridge.getSnapshot, bridge.getSnapshot);

  const [git, setGit] = useState<WorkspaceGitContext | null>(null);
  const [branchOpen, setBranchOpen] = useState(false);
  const [branches, setBranches] = useState<GitBranchEntry[] | null>(null);
  const [loadingBranches, setLoadingBranches] = useState(false);
  const [switching, setSwitching] = useState('');
  const [query, setQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [popoverCoords, setPopoverCoords] = useState({ top: 0, left: 0, openAbove: false });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const { settings } = storeSnap;
  const activeRecord = bridgeSnap.mainSessionId
    ? bridgeSnap.sessionsById.get(bridgeSnap.mainSessionId)
    : undefined;
  const activePath = activeRecord?.workspacePath ?? activeRecord?.cwd ?? '';
  const enabled = Boolean(settings.enabled && settings.composerGitBar && activePath && !activeRecord?.blank);

  const refreshContext = useCallback(
    async (force = false) => {
      if (!enabled || !activePath) {
        if (mountedRef.current) setGit(null);
        return;
      }
      try {
        const next = await fetchGitContext(activePath, { force, fetchImpl });
        if (mountedRef.current) {
          setGit(next);
        }
      } catch {
        // Keep last known snapshot cleanly on transient network errors.
      }
    },
    [enabled, activePath, fetchImpl],
  );

  useEffect(() => {
    setBranchOpen(false);
    setBranches(null);
    setErrorMsg('');
    void refreshContext(false);
  }, [activePath, enabled, refreshContext]);

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        if (!document.hidden) void refreshContext(true);
      }, 180);
    };
    const win = typeof window !== 'undefined' ? window : undefined;
    win?.addEventListener?.('focus', scheduleRefresh);
    document.addEventListener?.('visibilitychange', scheduleRefresh);
    return () => {
      if (timer) clearTimeout(timer);
      win?.removeEventListener?.('focus', scheduleRefresh);
      document.removeEventListener?.('visibilitychange', scheduleRefresh);
    };
  }, [enabled, refreshContext]);

  const loadBranchList = useCallback(async () => {
    if (!activePath) return;
    setLoadingBranches(true);
    setErrorMsg('');
    try {
      const res = await fetchBranches(activePath, { fetchImpl });
      if (!mountedRef.current) return;
      if (res.ok && Array.isArray(res.branches)) {
        setBranches(res.branches);
        if (res.git) setGit(res.git);
      } else {
        setBranches([]);
        setErrorMsg(res.error ?? store.t('git.switchFailed'));
      }
    } catch {
      if (mountedRef.current) {
        setBranches([]);
        setErrorMsg(store.t('git.switchFailed'));
      }
    } finally {
      if (mountedRef.current) setLoadingBranches(false);
    }
  }, [activePath, fetchImpl, store]);

  const updatePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const width = popoverRef.current?.offsetWidth || 292;
    const estimatedHeight = popoverRef.current?.offsetHeight || 320;
    const left = Math.max(8, Math.min(rect.left, vw - width - 8));
    const openAbove =
      rect.bottom + 4 + estimatedHeight > vh - 12 && rect.top - 4 - estimatedHeight >= 12;
    const preferredTop = openAbove ? rect.bottom + 4 : rect.top - 4 - estimatedHeight;
    const top = Math.max(8, Math.min(preferredTop, Math.max(8, vh - estimatedHeight - 8)));
    setPopoverCoords({ top, left, openAbove });
  }, []);

  useLayoutEffect(() => {
    if (branchOpen) updatePopoverPosition();
  }, [branchOpen, branches, loadingBranches, errorMsg, updatePopoverPosition]);

  useEffect(() => {
    if (!branchOpen) return;
    setQuery('');
    setActiveIndex(-1);
    setErrorMsg('');
    updatePopoverPosition();
    void loadBranchList();
    const t = setTimeout(() => {
      searchRef.current?.focus?.();
    }, 10);

    const onPointerDown = (ev: Event) => {
      const target = ev.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setBranchOpen(false);
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        setBranchOpen(false);
        triggerRef.current?.focus?.();
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', updatePopoverPosition);

    return () => {
      clearTimeout(t);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', updatePopoverPosition);
    };
  }, [branchOpen, loadBranchList, updatePopoverPosition]);

  if (!enabled || !git) {
    return null;
  }

  const folderLabel = git.isWorktree
    ? git.worktreeName || git.folderName || git.repoName
    : git.folderName || git.repoName;
  const branchLabel = formatBranchDisplay(git);
  if (!folderLabel && !branchLabel) {
    return null;
  }

  const formatSwitchError = (res: GitSwitchResponse): string => {
    if (res.code === 'CHECKOUT_CONFLICT') {
      return res.error ? `${store.t('git.conflict')}: ${res.error}` : store.t('git.conflict');
    }
    if (res.code === 'OPERATION_IN_PROGRESS') {
      return store.t('git.operationActive', { op: res.operation ?? git.operation ?? 'git' });
    }
    if (res.code === 'CHECKED_OUT_IN_WORKTREE') {
      return store.t('git.occupiedIn', { path: res.checkedOutPath ?? '' });
    }
    return res.error ?? store.t('git.switchFailed');
  };

  const handleSelectBranch = async (item: GitBranchEntry) => {
    if (!item || item.checkedOutPath || switching || git.operation) return;
    if (item.current) {
      setBranchOpen(false);
      return;
    }
    setSwitching(item.name);
    setErrorMsg('');
    try {
      const res = await switchBranch(git.path, item.name, { fetchImpl });
      if (!mountedRef.current) return;
      if (res.ok) {
        if (res.git) setGit(res.git);
        setBranchOpen(false);
        void refreshContext(true);
      } else {
        setErrorMsg(formatSwitchError(res));
        void loadBranchList();
      }
    } catch {
      if (mountedRef.current) setErrorMsg(store.t('git.switchFailed'));
    } finally {
      if (mountedRef.current) setSwitching('');
    }
  };

  const q = query.trim().toLowerCase();
  const filteredBranches = (branches ?? []).filter(
    (b) =>
      !q ||
      b.name.toLowerCase().includes(q) ||
      (b.checkedOutPath && b.checkedOutPath.toLowerCase().includes(q)),
  );

  const branchOptionId = (optionIndex: number): string => `dsh-pui-git-branch-option-${optionIndex}`;
  const isBranchDisabled = (item: GitBranchEntry): boolean =>
    Boolean(item.checkedOutPath) || Boolean(switching) || Boolean(git.operation && !item.current);
  const selectableIndexes = filteredBranches
    .map((item, optionIndex) => (isBranchDisabled(item) ? -1 : optionIndex))
    .filter((optionIndex) => optionIndex >= 0);

  const moveBranchActive = (delta: number): void => {
    if (!selectableIndexes.length) {
      setActiveIndex(-1);
      return;
    }
    const currentPosition = selectableIndexes.indexOf(activeIndex);
    const nextPosition =
      currentPosition < 0
        ? delta > 0
          ? 0
          : selectableIndexes.length - 1
        : (currentPosition + delta + selectableIndexes.length) % selectableIndexes.length;
    const nextIndex = selectableIndexes[nextPosition]!;
    setActiveIndex(nextIndex);
    const option = document.getElementById(branchOptionId(nextIndex));
    option?.scrollIntoView?.({ block: 'nearest' });
  };

  const onBranchSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveBranchActive(event.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (event.key === 'Enter' && activeIndex >= 0) {
      const activeBranch = filteredBranches[activeIndex];
      if (activeBranch && !isBranchDisabled(activeBranch)) {
        event.preventDefault();
        void handleSelectBranch(activeBranch);
      }
    }
  };

  const popoverNode =
    branchOpen && typeof document !== 'undefined' && document.body
      ? renderPortal(
          <div
            ref={popoverRef}
            className="dsh-pui-git-pop"
            role="dialog"
            aria-label={store.t('git.switchBranch')}
            data-testid="dsh-pui-composer-git-popover"
            data-dsh-pui-git-popover="true"
            data-placement={popoverCoords.openAbove ? 'top' : 'bottom'}
            style={{
              left: `${popoverCoords.left}px`,
              top: `${popoverCoords.top}px`,
            }}
          >
            <div className="dsh-pui-git-pop-search">
              <SearchIcon />
              <input
                ref={searchRef}
                type="text"
                value={query}
                data-testid="dsh-pui-composer-git-search"
                placeholder={store.t('git.searchBranches')}
                aria-label={store.t('git.searchBranches')}
                aria-activedescendant={
                  activeIndex >= 0 && filteredBranches[activeIndex]
                    ? branchOptionId(activeIndex)
                    : undefined
                }
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(-1);
                }}
                onKeyDown={onBranchSearchKeyDown}
              />
            </div>

            <div className="dsh-pui-git-pop-meta">
              <span className="dsh-pui-git-pop-count" data-testid="dsh-pui-composer-git-count">
                {store.t('git.branchCount', {
                  count: filteredBranches.length,
                  total: (branches ?? []).length,
                })}
              </span>
              {git.dirty ? (
                <span className="dsh-pui-git-dirty-summary" data-testid="dsh-pui-composer-git-dirty-summary">
                  {store.t('git.dirtySummary')}
                </span>
              ) : null}
              <button
                type="button"
                className="dsh-pui-git-refresh"
                data-testid="dsh-pui-composer-git-refresh"
                disabled={loadingBranches}
                aria-label={store.t('git.refreshBranches')}
                title={store.t('git.refreshBranches')}
                onClick={() => {
                  void loadBranchList();
                  void refreshContext(true);
                }}
              >
                <RefreshIcon />
              </button>
            </div>

            <div className="dsh-pui-git-pop-body" role="listbox" aria-label={store.t('git.switchBranch')}>
              {git.repoName ? (
                <div className="dsh-pui-git-pop-repo">
                  <FolderIcon />
                  <span title={git.gitRootPath || git.path}>{git.repoName}</span>
                </div>
              ) : null}

              {git.operation ? (
                <div className="dsh-pui-git-pop-notice">
                  {store.t('git.operationActive', { op: git.operation })}
                </div>
              ) : null}

              {errorMsg ? (
                <div
                  className="dsh-pui-git-pop-notice"
                  data-tone="error"
                  role="alert"
                  data-testid="dsh-pui-composer-git-error"
                >
                  {errorMsg}
                </div>
              ) : null}

              {loadingBranches && branches === null ? (
                <div className="dsh-pui-git-pop-empty">{store.t('git.branchesLoading')}</div>
              ) : null}

              {!loadingBranches && branches !== null && filteredBranches.length === 0 ? (
                <div className="dsh-pui-git-pop-empty">{store.t('git.noBranches')}</div>
              ) : null}

              {filteredBranches.map((item, optionIndex) => {
                const occupied = Boolean(item.checkedOutPath);
                const busy = switching === item.name;
                const disabled = isBranchDisabled(item);
                return (
                  <button
                    key={item.name}
                    id={branchOptionId(optionIndex)}
                    type="button"
                    role="option"
                    aria-selected={item.current ? 'true' : 'false'}
                    disabled={disabled}
                    className="dsh-pui-git-branch-row"
                    data-current={item.current ? 'true' : 'false'}
                    data-active={optionIndex === activeIndex ? 'true' : 'false'}
                    data-testid={`dsh-pui-composer-git-branch-${item.name}`}
                    onMouseEnter={() => {
                      if (!disabled) setActiveIndex(optionIndex);
                    }}
                    onClick={() => void handleSelectBranch(item)}
                  >
                    <BranchIcon />
                    <span className="dsh-pui-git-branch-main">
                      <span className="dsh-pui-git-branch-title" title={item.name}>
                        {item.name}
                      </span>
                      {occupied ? (
                        <span className="dsh-pui-git-branch-sub" title={item.checkedOutPath}>
                          {store.t('git.occupiedIn', { path: item.checkedOutPath })}
                        </span>
                      ) : null}
                    </span>
                    {busy ? (
                      <span className="dsh-pui-git-branch-right">{store.t('git.switching')}</span>
                    ) : item.current ? (
                      <span className="dsh-pui-git-branch-right">
                        <CheckIcon />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="dsh-pui-git-pill" data-testid="dsh-pui-composer-git-pill">
      {folderLabel ? (
        <button
          type="button"
          className={`dsh-pui-git-item${git.missing ? '' : ' dsh-pui-git-item-btn'}`}
          disabled={git.missing}
          title={git.missing ? git.path : `${git.path} — ${store.t('git.openFolder')}`}
          aria-label={`${folderLabel} — ${store.t('git.openFolder')}`}
          data-testid="dsh-pui-composer-git-folder"
          onClick={() => {
            if (!git.missing) {
              setErrorMsg('');
              void openFolderOnHost(git.path, { fetchImpl }).then((res) => {
                if (!res.ok && mountedRef.current) {
                  setErrorMsg(res.error ?? store.t('git.openFolderFailed'));
                }
              });
            }
          }}
        >
          {git.isWorktree ? <WorktreeIcon /> : <FolderIcon />}
          <span className="dsh-pui-git-name">{folderLabel}</span>
          {git.isWorktree ? (
            <span className="dsh-pui-git-tag" data-testid="dsh-pui-composer-git-wt-tag">
              {store.t('git.worktree')}
            </span>
          ) : null}
          {git.missing ? (
            <span className="dsh-pui-git-tag" data-tone="error">
              {store.t('git.missing')}
            </span>
          ) : null}
        </button>
      ) : null}

      {git.available && branchLabel ? (
        <button
          ref={triggerRef}
          type="button"
          className="dsh-pui-git-trigger"
          aria-expanded={branchOpen ? 'true' : 'false'}
          aria-label={store.t('git.switchBranch')}
          data-testid="dsh-pui-composer-git-trigger"
          onClick={() => setBranchOpen((o) => !o)}
        >
          <BranchIcon />
          <span className="dsh-pui-git-branch" title={branchLabel}>
            {branchLabel}
          </span>
          {git.dirty ? (
            <span
              className="dsh-pui-git-dirty-dot"
              title={store.t('git.dirty')}
              data-testid="dsh-pui-composer-git-dirty"
            />
          ) : null}
          {git.ahead > 0 ? (
            <span className="dsh-pui-git-tag" title={store.t('git.ahead', { count: git.ahead })}>
              ↑{git.ahead}
            </span>
          ) : null}
          {git.behind > 0 ? (
            <span className="dsh-pui-git-tag" title={store.t('git.behind', { count: git.behind })}>
              ↓{git.behind}
            </span>
          ) : null}
          {git.operation ? (
            <span className="dsh-pui-git-tag" data-tone="warn">
              {git.operation}
            </span>
          ) : null}
          <ChevronDownIcon />
        </button>
      ) : null}

      {!branchOpen && errorMsg ? (
        <span className="dsh-pui-git-tag" data-tone="error" role="status" title={errorMsg}>
          {errorMsg}
        </span>
      ) : null}

      {popoverNode}
    </div>
  );
}

/**
 * Light telemetry probe registered in `conversation.composer.dock` to capture active session context.
 *
 * The DSH SessionListState includes every session's full `projectionsBySession` map. Passing
 * the identity selector here made the probe hold that whole object and re-render on every
 * projection frame. Select only the scalar fields the bridge consumes and compare the
 * projected DTO by value so unrelated projection noise does not reach the bridge.
 */
export function createComposerDockProbeComponent({
  bridge,
}: {
  bridge: DshBridge;
}): React.ComponentType<SessionScopedSlotProps> {
  return function ComposerDockProbeComponent(props: SessionScopedSlotProps) {
    const sessionsCacheRef = useRef<SessionListStateLike | undefined>(undefined);
    const workspacesCacheRef = useRef<WorkspaceSnapshotLike | undefined>(undefined);
    const statusesCacheRef = useRef<ReadonlyMap<string, SessionStatusLike> | undefined>(undefined);

    // Reuse the previously selected light DTO when the relevant fields are unchanged, so
    // projection-only DSH frames do not allocate a new projected snapshot.
    const selectSessions = useCallback((raw: SessionListStateLike): SessionListStateLike => {
      const prev = sessionsCacheRef.current;
      if (prev && equalBridgeSessionList(prev, raw)) return prev;
      const next = selectBridgeSessionList(raw);
      sessionsCacheRef.current = next;
      return next;
    }, []);
    const selectWorkspaces = useCallback((raw: WorkspaceSnapshotLike): WorkspaceSnapshotLike => {
      const prev = workspacesCacheRef.current;
      if (prev && equalBridgeWorkspaceList(prev, raw)) return prev;
      const next = selectBridgeWorkspaceList(raw);
      workspacesCacheRef.current = next;
      return next;
    }, []);
    const selectStatuses = useCallback(
      (raw: ReadonlyMap<string, SessionStatusLike>): ReadonlyMap<string, SessionStatusLike> => {
        const prev = statusesCacheRef.current;
        if (prev && equalBridgeSessionStatuses(prev, raw)) return prev;
        const next = selectBridgeSessionStatuses(raw);
        statusesCacheRef.current = next;
        return next;
      },
      [],
    );

    const sessionsSnap = props.useSessions?.(selectSessions, equalBridgeSessionList);
    const workspacesSnap = props.useWorkspaces?.(selectWorkspaces, equalBridgeWorkspaceList);
    const statusesMap = props.useSessionStatus?.(selectStatuses, equalBridgeSessionStatuses);

    useEffect(() => {
      if (sessionsSnap) bridge.setSessionsSnapshot(sessionsSnap);
    }, [sessionsSnap]);

    useEffect(() => {
      if (workspacesSnap) bridge.setWorkspacesSnapshot(workspacesSnap);
    }, [workspacesSnap]);

    useEffect(() => {
      if (statusesMap) bridge.setSessionStatuses(statusesMap);
    }, [statusesMap]);

    return null;
  };
}

export function createComposerGitBarEnhancer({
  store,
  bridge,
  doc = typeof document !== 'undefined' ? document : undefined,
}: {
  store: ClientStore;
  bridge: DshBridge;
  doc?: Document;
}): ComposerGitBarEnhancer {
  let disposed = false;
  let mountContainer: HTMLElement | null = null;
  let reactRoot: ReactRootLike | null = null;
  let unsubscribeObserver: (() => void) | null = null;
  let syncScheduled = false;

  function scheduleSync(): void {
    if (disposed || syncScheduled) return;
    syncScheduled = true;
    const run = () => {
      syncScheduled = false;
      if (!disposed) sync();
    };
    if (typeof queueMicrotask === 'function') queueMicrotask(run);
    else void Promise.resolve().then(run);
  }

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
        // Ignore DOM removal errors.
      }
      mountContainer = null;
    }
  }

  function sync(): void {
    if (disposed || !doc) return;

    const { settings } = store.getSnapshot();
    const snap = bridge.getSnapshot();
    const record = snap.mainSessionId ? snap.sessionsById.get(snap.mainSessionId) : undefined;
    const hasPath = Boolean((record?.workspacePath ?? record?.cwd) && !record?.blank);

    if (!settings.enabled || !settings.composerGitBar || !hasPath) {
      unmountPortal();
      return;
    }

    const card = doc.querySelector<HTMLElement>('[data-composer-card]');
    const parent = card?.parentElement;
    if (!card || !parent) {
      unmountPortal();
      return;
    }

    if (!mountContainer || mountContainer.parentElement !== parent || mountContainer.nextElementSibling !== card) {
      unmountPortal();
      mountContainer = doc.createElement('div');
      mountContainer.setAttribute(MOUNT_ATTR, 'true');
      parent.insertBefore(mountContainer, card);
    }

    if (!reactRoot) {
      reactRoot = mountReactRoot(mountContainer);
    }
    if (reactRoot) {
      reactRoot.render(
        React.createElement(ComposerGitBarView, {
          store,
          bridge,
        }),
      );
    }
  }

  const unsubStore = store.subscribe(sync);
  const unsubBridge = bridge.subscribe(sync);

  unsubscribeObserver = subscribeDomObserver(doc, (records) => {
    const relevant = records.some((r) => {
      const target = r.target as Element | null;
      return (
        !target?.hasAttribute?.(MOUNT_ATTR) &&
        !target?.closest?.(`[${MOUNT_ATTR}="true"]`) &&
        !target?.hasAttribute?.('data-dsh-pui-git-popover')
      );
    });
    if (relevant) scheduleSync();
  });

  sync();

  return {
    sync,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      unsubStore();
      unsubBridge();
      unsubscribeObserver?.();
      unsubscribeObserver = null;
      unmountPortal();
      if (doc) {
        for (const stale of doc.querySelectorAll(`[${MOUNT_ATTR}="true"]`)) {
          stale.remove();
        }
        for (const stalePop of doc.querySelectorAll('[data-dsh-pui-git-popover="true"]')) {
          stalePop.remove();
        }
      }
    },
  };
}
