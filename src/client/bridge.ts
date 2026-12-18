/**
 * Lightweight bridge subscribing to DSH runtime session status, sessions list,
 * workspaces, and active session context without importing `@deepseek-ai/*` packages at runtime.
 */

import type {
  ClientContextLike,
  ObservableSnapshotLike,
  SessionListStateLike,
  SessionStatusLike,
  SessionSummaryLike,
  UiWorkspaceServiceLike,
  WorkspaceSnapshotLike,
} from './dsh-contracts.d.ts';
import {
  equalBridgeSessionList,
  equalBridgeSessionStatuses,
  equalBridgeWorkspaceList,
  selectBridgeSessionList,
  selectBridgeSessionStatuses,
  selectBridgeWorkspaceList,
} from './bridge-selectors.ts';

export interface BridgeSessionStatus {
  readonly running: boolean;
  readonly waiting: boolean;
  readonly pendingInteraction: unknown;
  readonly completionUnread: boolean;
  readonly completionFailed: boolean;
  readonly activeSubagentCount: number;
}

export interface BridgeSessionRecord {
  readonly id: string;
  readonly title: string;
  readonly blank: boolean;
  readonly archived: boolean;
  readonly pinned: boolean;
  readonly createdAtMs: number;
  readonly updatedAtMs: number;
  readonly cwd?: string;
  readonly origin?: string;
  readonly parentId?: string;
  readonly workspaceId?: string;
  readonly workspaceName?: string;
  readonly workspacePath?: string;
  readonly isMainView: boolean;
  readonly status: BridgeSessionStatus;
}

export interface BridgeSnapshot {
  readonly ready: boolean;
  readonly mainSessionId: string | undefined;
  readonly sessionsById: ReadonlyMap<string, BridgeSessionRecord>;
  readonly workspaceOrder: readonly string[];
  readonly workspaceSessionCounts: ReadonlyMap<string, number>;
  readonly signature: string;
}

export interface ComposerProbeReport {
  sessionId?: string;
  running?: boolean;
  pendingInteraction?: unknown;
  workspacePath?: string;
  isBlank?: boolean;
}

export interface DshBridge {
  getSnapshot(): BridgeSnapshot;
  subscribe(listener: () => void): () => void;
  setSessionsSnapshot(snapshot: SessionListStateLike): void;
  setWorkspacesSnapshot(snapshot: WorkspaceSnapshotLike): void;
  setSessionStatuses(statuses: ReadonlyMap<string, SessionStatusLike>): void;
  reportComposerSession(report: ComposerProbeReport | null): void;
  openSession(sessionId: string): boolean;
  dispose(): void;
}

function toTimestampMs(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value;
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return fallback;
}

function basenameOfPath(targetPath: string | undefined): string {
  if (!targetPath) return '';
  const cleaned = targetPath.replace(/[\\/]+$/, '');
  const idx = Math.max(cleaned.lastIndexOf('/'), cleaned.lastIndexOf('\\'));
  return idx >= 0 ? cleaned.slice(idx + 1) : cleaned;
}

function countSubagentsForSession(
  sessionId: string,
  summary: SessionSummaryLike,
  runningSubagentCounts: ReadonlyMap<string, number>,
): number {
  let count = 0;
  const catalog = summary.projectionValues?.subagentCatalog;
  if (Array.isArray(catalog)) {
    for (const item of catalog) {
      if (item && item.running) count += 1;
    }
    if (count > 0) return count;
  }
  return runningSubagentCounts.get(sessionId) ?? 0;
}

function resolveMainRowSessionId(
  byId: Readonly<Record<string, SessionSummaryLike>>,
  probeReport: ComposerProbeReport | null,
): string | undefined {
  let current = Object.values(byId).find((row) => (row.retainedBy?.mainView ?? 0) > 0);
  const visited = new Set<string>();
  while (
    current &&
    (current.origin === 'subagent' || current.origin === 'side') &&
    current.parentId &&
    !visited.has(current.id)
  ) {
    visited.add(current.id);
    const parent = byId[current.parentId];
    if (!parent) break;
    current = parent;
  }
  return current?.id ?? probeReport?.sessionId;
}

function safeGet<T>(ctx: ClientContextLike | undefined, name: string): T | undefined {
  if (!ctx) return undefined;
  try {
    if (typeof ctx.get === 'function') {
      const val = ctx.get<T>(name);
      if (val !== undefined) return val;
    }
  } catch {
    // Cordis throws when reading an un-injected service property directly.
  }
  try {
    return (ctx as unknown as Record<string, unknown>)[name] as T | undefined;
  } catch {
    return undefined;
  }
}

export function createDshBridge(ctx?: ClientContextLike): DshBridge {
  const listeners = new Set<() => void>();
  const cleanups: Array<() => void> = [];
  let disposed = false;

  let sessionsState: SessionListStateLike | undefined;
  let workspacesState: WorkspaceSnapshotLike | undefined;
  let statusesMap: ReadonlyMap<string, SessionStatusLike> | undefined;
  let composerProbe: ComposerProbeReport | null = null;

  let sessionsService = safeGet<{ list?: ObservableSnapshotLike<SessionListStateLike> }>(ctx, 'sessions');
  let workspacesService = safeGet<{ list?: ObservableSnapshotLike<WorkspaceSnapshotLike> }>(ctx, 'workspaces');
  let statusService =
    safeGet<ObservableSnapshotLike<ReadonlyMap<string, SessionStatusLike>>>(ctx, 'uiSession.sessionStatus') ??
    safeGet<{ sessionStatus?: ObservableSnapshotLike<ReadonlyMap<string, SessionStatusLike>> }>(ctx, 'uiSession')
      ?.sessionStatus;
  let uiWorkspace = safeGet<UiWorkspaceServiceLike>(ctx, 'uiWorkspace');

  const emptySnapshot: BridgeSnapshot = Object.freeze({
    ready: false,
    mainSessionId: undefined,
    sessionsById: new Map(),
    workspaceOrder: [],
    workspaceSessionCounts: new Map(),
    signature: '',
  });
  let snapshot: BridgeSnapshot = emptySnapshot;

  function buildSnapshot(): BridgeSnapshot {
    const byId = sessionsState?.byId ?? {};
    const workspaceItems = workspacesState?.items ?? [];
    const archivedSet = new Set(workspacesState?.archivedSessionIds ?? []);
    const pinnedSet = new Set(workspacesState?.pinnedSessionIds ?? []);

    const sessionToWorkspace = new Map<
      string,
      { workspaceId: string; title: string; path: string }
    >();
    const workspaceOrder: string[] = [];
    const workspaceSessionCounts = new Map<string, number>();
    for (const ws of workspaceItems) {
      workspaceOrder.push(ws.workspaceId);
      workspaceSessionCounts.set(ws.workspaceId, ws.sessionIds?.length ?? 0);
      const wsTitle = (ws.title && ws.title.trim()) || basenameOfPath(ws.path) || ws.workspaceId;
      for (const sid of ws.sessionIds ?? []) {
        sessionToWorkspace.set(sid, {
          workspaceId: ws.workspaceId,
          title: wsTitle,
          path: ws.path,
        });
      }
    }

    const mainSessionId = resolveMainRowSessionId(byId, composerProbe);
    const sessionsById = new Map<string, BridgeSessionRecord>();
    const sigParts: string[] = [`main=${mainSessionId ?? ''}`];
    // One pass builds the parent -> running-subagent count index. The old code
    // re-scanned all sessions for every id (O(N^2)) on every publish.
    const runningSubagentCounts = new Map<string, number>();
    for (const child of Object.values(byId)) {
      if (child && child.origin === 'subagent' && child.parentId && child.running) {
        runningSubagentCounts.set(child.parentId, (runningSubagentCounts.get(child.parentId) ?? 0) + 1);
      }
    }

    const allIds = new Set<string>([
      ...(sessionsState?.ids ?? []),
      ...Object.keys(byId),
      ...(statusesMap ? [...statusesMap.keys()] : []),
    ]);

    for (const id of allIds) {
      const summary = byId[id];
      // Skip subagent/side sessions as standalone rows; they aggregate into their parent session.
      if (summary?.origin === 'subagent' || summary?.origin === 'side') continue;

      const statusEntry = statusesMap?.get(id);
      const pendingInteraction =
        statusEntry?.pendingInteraction ??
        (composerProbe?.sessionId === id ? composerProbe.pendingInteraction : undefined);
      const waiting = pendingInteraction !== undefined;
      const running = Boolean(
        statusEntry?.running ??
          summary?.running ??
          (composerProbe?.sessionId === id ? composerProbe.running : false),
      );
      const completionUnread = Boolean(statusEntry?.completionUnread);
      const completionFailed = Boolean(statusEntry?.completionFailed);
      const activeSubagentCount = summary
        ? countSubagentsForSession(id, summary, runningSubagentCounts)
        : 0;

      const wsInfo = sessionToWorkspace.get(id);
      const workspacePath = wsInfo?.path ?? summary?.cwd ?? (composerProbe?.sessionId === id ? composerProbe.workspacePath : undefined);
      const workspaceName = wsInfo?.title ?? (workspacePath ? basenameOfPath(workspacePath) : undefined);

      const updatedAtMs = toTimestampMs(summary?.updatedAt, 0);
      const createdAtMs = toTimestampMs(
        summary?.createdAt ?? summary?.projectionValues?.createdAt,
        updatedAtMs,
      );
      const blank = Boolean(summary?.blank ?? (composerProbe?.sessionId === id ? composerProbe.isBlank : false));
      const title = (summary?.title ?? summary?.displayTitle ?? '').trim();
      const archived = archivedSet.has(id);
      const pinned = pinnedSet.has(id);
      const isMainView = id === mainSessionId || (summary?.retainedBy?.mainView ?? 0) > 0;

      const record: BridgeSessionRecord = {
        id,
        title,
        blank,
        archived,
        pinned,
        createdAtMs,
        updatedAtMs,
        cwd: summary?.cwd,
        origin: summary?.origin,
        parentId: summary?.parentId,
        workspaceId: wsInfo?.workspaceId,
        workspaceName,
        workspacePath,
        isMainView,
        status: {
          running,
          waiting,
          pendingInteraction,
          completionUnread,
          completionFailed,
          activeSubagentCount,
        },
      };
      sessionsById.set(id, record);

      if (running || waiting || completionUnread || activeSubagentCount > 0 || isMainView || title) {
        sigParts.push(
          `${id}:${running ? 1 : 0}${waiting ? 1 : 0}${completionUnread ? 1 : 0}${completionFailed ? 1 : 0}:${activeSubagentCount}:${createdAtMs}:${updatedAtMs}:${title}:${workspaceName ?? ''}:${archived ? 1 : 0}:${blank ? 1 : 0}`,
        );
      }
    }

    const ready = Boolean(sessionsState?.phase === 'ready' || sessionsById.size > 0);
    const signature = `${ready ? '1' : '0'}|${workspaceOrder.join(',')}|${sigParts.join('|')}`;
    return Object.freeze({
      ready,
      mainSessionId,
      sessionsById,
      workspaceOrder,
      workspaceSessionCounts,
      signature,
    });
  }

  /**
   * Compares the relevant fields against the stored light DTO and projects only on real
   * changes, so raw DSH snapshots (with projectionsBySession) are never retained and
   * projection-only frames allocate nothing.
   */
  function applySessionsSnapshot(raw: SessionListStateLike): void {
    if (sessionsState && equalBridgeSessionList(sessionsState, raw)) return;
    sessionsState = selectBridgeSessionList(raw);
    publishIfChanged();
  }

  function applyWorkspacesSnapshot(raw: WorkspaceSnapshotLike): void {
    if (workspacesState && equalBridgeWorkspaceList(workspacesState, raw)) return;
    workspacesState = selectBridgeWorkspaceList(raw);
    publishIfChanged();
  }

  function applySessionStatuses(raw: ReadonlyMap<string, SessionStatusLike>): void {
    if (statusesMap && equalBridgeSessionStatuses(statusesMap, raw)) return;
    statusesMap = selectBridgeSessionStatuses(raw);
    publishIfChanged();
  }

  function publishIfChanged(): void {
    if (disposed) return;
    const next = buildSnapshot();
    if (next.signature === snapshot.signature) return;
    snapshot = next;
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch {
        // Isolate subscriber failures.
      }
    }
  }

  const attachSessions = (svc: { list?: ObservableSnapshotLike<SessionListStateLike> } | undefined): (() => void) | void => {
    if (!svc?.list || disposed) return;
    try {
      const raw = svc.list.getSnapshot();
      if (raw) applySessionsSnapshot(raw);
      const unsub = svc.list.subscribe(() => {
        const next = svc.list?.getSnapshot();
        if (next) applySessionsSnapshot(next);
      });
      return unsub;
    } catch {
      return undefined;
    }
  };

  const attachWorkspaces = (svc: { list?: ObservableSnapshotLike<WorkspaceSnapshotLike> } | undefined): (() => void) | void => {
    if (!svc?.list || disposed) return;
    try {
      const raw = svc.list.getSnapshot();
      if (raw) applyWorkspacesSnapshot(raw);
      const unsub = svc.list.subscribe(() => {
        const next = svc.list?.getSnapshot();
        if (next) applyWorkspacesSnapshot(next);
      });
      return unsub;
    } catch {
      return undefined;
    }
  };

  const attachStatus = (svc: ObservableSnapshotLike<ReadonlyMap<string, SessionStatusLike>> | undefined): (() => void) | void => {
    if (!svc || disposed) return;
    try {
      const raw = svc.getSnapshot();
      if (raw) applySessionStatuses(raw);
      const unsub = svc.subscribe(() => {
        const next = svc.getSnapshot();
        if (next) applySessionStatuses(next);
      });
      return unsub;
    } catch {
      return undefined;
    }
  };

  const immediateSessionUnsub = attachSessions(sessionsService);
  if (immediateSessionUnsub) cleanups.push(immediateSessionUnsub);
  const immediateWsUnsub = attachWorkspaces(workspacesService);
  if (immediateWsUnsub) cleanups.push(immediateWsUnsub);
  const immediateStatusUnsub = attachStatus(statusService);
  if (immediateStatusUnsub) cleanups.push(immediateStatusUnsub);

  if (ctx?.inject) {
    try {
      if (!sessionsService) {
        cleanups.push(
          ctx.inject(['sessions'], (sub) => {
            sessionsService = safeGet<{ list?: ObservableSnapshotLike<SessionListStateLike> }>(sub, 'sessions');
            return attachSessions(sessionsService);
          }),
        );
      }
      if (!workspacesService) {
        cleanups.push(
          ctx.inject(['workspaces'], (sub) => {
            workspacesService = safeGet<{ list?: ObservableSnapshotLike<WorkspaceSnapshotLike> }>(sub, 'workspaces');
            return attachWorkspaces(workspacesService);
          }),
        );
      }
      if (!statusService) {
        cleanups.push(
          ctx.inject(['uiSession.sessionStatus'], (sub) => {
            statusService =
              safeGet<ObservableSnapshotLike<ReadonlyMap<string, SessionStatusLike>>>(sub, 'uiSession.sessionStatus') ??
              safeGet<{ sessionStatus?: ObservableSnapshotLike<ReadonlyMap<string, SessionStatusLike>> }>(sub, 'uiSession')?.sessionStatus;
            return attachStatus(statusService);
          }),
        );
      }
      if (!uiWorkspace) {
        cleanups.push(
          ctx.inject(['uiWorkspace'], (sub) => {
            uiWorkspace = safeGet<UiWorkspaceServiceLike>(sub, 'uiWorkspace');
          }),
        );
      }
    } catch {
      // Optional reactive service hooks.
    }
  }

  snapshot = buildSnapshot();

  return {
    getSnapshot(): BridgeSnapshot {
      return snapshot;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setSessionsSnapshot(next: SessionListStateLike): void {
      applySessionsSnapshot(next);
    },
    setWorkspacesSnapshot(next: WorkspaceSnapshotLike): void {
      applyWorkspacesSnapshot(next);
    },
    setSessionStatuses(next: ReadonlyMap<string, SessionStatusLike>): void {
      applySessionStatuses(next);
    },
    reportComposerSession(report: ComposerProbeReport | null): void {
      const same =
        composerProbe?.sessionId === report?.sessionId &&
        composerProbe?.running === report?.running &&
        composerProbe?.pendingInteraction === report?.pendingInteraction &&
        composerProbe?.workspacePath === report?.workspacePath &&
        composerProbe?.isBlank === report?.isBlank;
      if (same) return;
      composerProbe = report;
      publishIfChanged();
    },
    openSession(sessionId: string): boolean {
      if (!sessionId) return false;
      try {
        if (uiWorkspace?.openSession) {
          uiWorkspace.openSession(sessionId);
          return true;
        }
      } catch {
        // Fallback to DOM row click below.
      }
      if (typeof document !== 'undefined') {
        const escaped =
          typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
            ? CSS.escape(`session:${sessionId}`)
            : `session:${sessionId.replace(/"/g, '\\"')}`;
        const row = document.querySelector<HTMLElement>(`[data-row-key="${escaped}"]`);
        if (row) {
          row.click();
          return true;
        }
      }
      return false;
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      listeners.clear();
      for (const cleanup of cleanups) {
        try {
          cleanup();
        } catch {
          // Ignore teardown errors.
        }
      }
      cleanups.length = 0;
    },
  };
}
