/**
 * Narrow selectors for the ComposerDockProbe -> DshBridge feed.
 *
 * DSH's `SessionListState` carries `projectionsBySession` for every session. It is fine
 * for React hooks that select only the field they need, but copying the whole state into
 * the bridge made every projection change rebuild every bridge record (and kept the full
 * projection payload alive in the bridge closure). These selectors return plain, minimal
 * DTOs and provide equality so irrelevant projection updates do not re-render the probe.
 */

import type {
  SessionListStateLike,
  SessionStatusLike,
  SessionSummaryLike,
  WorkspaceSnapshotLike,
  WorkspaceViewLike,
} from './dsh-contracts.d.ts';

function projectSummary(summary: SessionSummaryLike): SessionSummaryLike {
  const projectionValues = summary.projectionValues;
  const catalog = projectionValues?.subagentCatalog;
  return {
    id: summary.id,
    title: summary.title,
    displayTitle: summary.displayTitle,
    cwd: summary.cwd,
    origin: summary.origin,
    parentId: summary.parentId,
    running: summary.running,
    blank: summary.blank,
    retainedBy: summary.retainedBy ? { mainView: summary.retainedBy.mainView } : undefined,
    updatedAt: summary.updatedAt,
    createdAt: summary.createdAt,
    projectionValues:
      projectionValues?.createdAt !== undefined || catalog !== undefined
        ? {
            createdAt: projectionValues?.createdAt,
            subagentCatalog:
              catalog === undefined
                ? undefined
                : catalog.map((entry) => ({ running: entry?.running })),
          }
        : undefined,
  };
}

export function selectBridgeSessionList(snapshot: SessionListStateLike): SessionListStateLike {
  const byId: Record<string, SessionSummaryLike> = {};
  for (const key of Object.keys(snapshot.byId ?? {})) {
    const summary = snapshot.byId[key];
    if (summary) byId[key] = projectSummary(summary);
  }
  return {
    phase: snapshot.phase,
    ids: snapshot.ids ? [...snapshot.ids] : [],
    byId,
  };
}

function sameNumberOrString(a: unknown, b: unknown): boolean {
  return a === b;
}

function sameSummary(a: SessionSummaryLike, b: SessionSummaryLike): boolean {
  const ac = a.projectionValues?.subagentCatalog;
  const bc = b.projectionValues?.subagentCatalog;
  if ((ac === undefined) !== (bc === undefined)) return false;
  if (ac !== undefined && bc !== undefined) {
    if (ac.length !== bc.length) return false;
    for (let i = 0; i < ac.length; i += 1) {
      if (Boolean(ac[i]?.running) !== Boolean(bc[i]?.running)) return false;
    }
  }
  return (
    a.id === b.id &&
    a.title === b.title &&
    a.displayTitle === b.displayTitle &&
    a.cwd === b.cwd &&
    a.origin === b.origin &&
    a.parentId === b.parentId &&
    a.running === b.running &&
    a.blank === b.blank &&
    a.retainedBy?.mainView === b.retainedBy?.mainView &&
    a.updatedAt === b.updatedAt &&
    sameNumberOrString(a.createdAt, b.createdAt) &&
    sameNumberOrString(a.projectionValues?.createdAt, b.projectionValues?.createdAt)
  );
}

export function equalBridgeSessionList(a: SessionListStateLike, b: SessionListStateLike): boolean {
  if (a === b) return true;
  if (a.phase !== b.phase || a.ids.length !== b.ids.length) return false;
  for (let i = 0; i < a.ids.length; i += 1) {
    if (a.ids[i] !== b.ids[i]) return false;
  }
  const aKeys = Object.keys(a.byId);
  const bKeys = Object.keys(b.byId);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    const aSummary = a.byId[key];
    const bSummary = b.byId[key];
    if (!aSummary || !bSummary || !sameSummary(aSummary, bSummary)) return false;
  }
  return true;
}

function projectWorkspace(workspace: WorkspaceViewLike): WorkspaceViewLike {
  return {
    workspaceId: workspace.workspaceId,
    path: workspace.path,
    title: workspace.title,
    sessionIds: workspace.sessionIds ? [...workspace.sessionIds] : undefined,
  };
}

export function selectBridgeWorkspaceList(snapshot: WorkspaceSnapshotLike): WorkspaceSnapshotLike {
  return {
    items: (snapshot.items ?? []).map(projectWorkspace),
    archivedSessionIds: snapshot.archivedSessionIds
      ? [...snapshot.archivedSessionIds]
      : undefined,
    pinnedSessionIds: snapshot.pinnedSessionIds ? [...snapshot.pinnedSessionIds] : undefined,
  };
}

function sameOptionalStringArray(a: readonly string[] | undefined, b: readonly string[] | undefined): boolean {
  const left = a ?? [];
  const right = b ?? [];
  if (left.length !== right.length) return false;
  for (let i = 0; i < left.length; i += 1) if (left[i] !== right[i]) return false;
  return true;
}

export function equalBridgeWorkspaceList(a: WorkspaceSnapshotLike, b: WorkspaceSnapshotLike): boolean {
  if (a === b) return true;
  if (!sameOptionalStringArray(a.archivedSessionIds, b.archivedSessionIds)) return false;
  if (!sameOptionalStringArray(a.pinnedSessionIds, b.pinnedSessionIds)) return false;
  if (a.items.length !== b.items.length) return false;
  for (let i = 0; i < a.items.length; i += 1) {
    const left = a.items[i];
    const right = b.items[i];
    if (!left || !right) return false;
    if (
      left.workspaceId !== right.workspaceId ||
      left.path !== right.path ||
      left.title !== right.title ||
      !sameOptionalStringArray(left.sessionIds, right.sessionIds)
    ) {
      return false;
    }
  }
  return true;
}

function projectStatus(status: SessionStatusLike): SessionStatusLike {
  return {
    running: status.running,
    pendingInteraction: status.pendingInteraction,
    completionUnread: status.completionUnread,
    completionFailed: status.completionFailed,
  };
}

export function selectBridgeSessionStatuses(
  statuses: ReadonlyMap<string, SessionStatusLike>,
): ReadonlyMap<string, SessionStatusLike> {
  const next = new Map<string, SessionStatusLike>();
  for (const [id, status] of statuses) {
    if (status) next.set(id, projectStatus(status));
  }
  return next;
}

export function equalBridgeSessionStatuses(
  a: ReadonlyMap<string, SessionStatusLike>,
  b: ReadonlyMap<string, SessionStatusLike>,
): boolean {
  if (a === b) return true;
  if (a.size !== b.size) return false;
  for (const [id, left] of a) {
    const right = b.get(id);
    if (
      !right ||
      left.running !== right.running ||
      left.pendingInteraction !== right.pendingInteraction ||
      left.completionUnread !== right.completionUnread ||
      left.completionFailed !== right.completionFailed
    ) {
      return false;
    }
  }
  return true;
}
