/**
 * Pure state machine for the Sidebar Running Group monitor.
 * Handles arrival-order stabilization (`activeOrder`), unread retention (`keepUnread`),
 * viewed-session retention (`keepRead` up to 20 items), hover pointer freeze (`pointerInGroup`),
 * and anti-rebound dismissal tracking (`dismissed` up to 64 entries).
 */

import type { BridgeSessionRecord, BridgeSnapshot } from './bridge.ts';

export type RunningItemStatus = 'waiting' | 'running' | 'unread' | 'read';

export interface RunningGroupItem {
  readonly id: string;
  readonly title: string;
  readonly workspaceId?: string;
  readonly workspaceName?: string;
  readonly workspacePath?: string;
  readonly status: RunningItemStatus;
  readonly activeSubagents: number;
  readonly updatedAtMs: number;
  readonly createdAtMs: number;
  readonly isCurrent: boolean;
}

export interface RunningGroupOptions {
  readonly enabled: boolean;
  readonly sidebarRunningGroup: boolean;
  readonly sidebarRunningGroupKeepUnread: boolean;
  readonly sidebarRunningGroupKeepRead: boolean;
}

export interface RunningGroupView {
  readonly items: readonly RunningGroupItem[];
  readonly activeCount: number;
  readonly hasRunning: boolean;
  readonly hasUnread: boolean;
  readonly hasRead: boolean;
}

interface DismissedEntry {
  atMs: number;
  subagentCount: number;
  hard: boolean;
  fromActive: boolean;
}

interface RetainedEntry {
  item: RunningGroupItem;
  fromActive: boolean;
}

const MAX_RETAINED = 20;
const MAX_DISMISSED = 64;

function pruneOldest<K, V>(map: Map<K, V>, limit: number): void {
  while (map.size > limit) {
    const firstKey = map.keys().next().value;
    if (firstKey === undefined) break;
    map.delete(firstKey);
  }
}

function toRunningItem(
  record: BridgeSessionRecord,
  status: RunningItemStatus,
  mainSessionId: string | undefined,
): RunningGroupItem {
  return {
    id: record.id,
    title: record.title || record.id,
    workspaceId: record.workspaceId,
    workspaceName: record.workspaceName,
    workspacePath: record.workspacePath,
    status,
    activeSubagents: status === 'read' || status === 'unread' ? 0 : record.status.activeSubagentCount,
    updatedAtMs: record.updatedAtMs,
    createdAtMs: record.createdAtMs,
    isCurrent: record.id === mainSessionId,
  };
}

function statusRank(status: RunningItemStatus): number {
  switch (status) {
    case 'waiting':
      return 0;
    case 'unread':
    case 'read':
      return 1;
    case 'running':
      return 2;
  }
}

export class RunningGroupStateMachine {
  private readonly activeOrder = new Map<string, number>();
  private readonly retainedItems = new Map<string, RetainedEntry>();
  private readonly lastSeenUnread = new Map<string, { item: RunningGroupItem; viewed: boolean }>();
  private readonly lastSeenActive = new Map<string, RunningGroupItem>();
  private readonly viewedFinished = new Map<string, RunningGroupItem>();
  private readonly dismissed = new Map<string, DismissedEntry>();

  private nextOrder = 1;
  private pointerInGroup = false;
  private lastMainSessionId: string | undefined;

  isPointerInGroup(): boolean {
    return this.pointerInGroup;
  }

  /**
   * Updates hover pointer freeze state. When leaving while `keepRead` is off,
   * flushes non-current retained items and returns true if visibility changed.
   */
  setPointerInGroup(inside: boolean, keepRead: boolean): boolean {
    const wasIn = this.pointerInGroup;
    this.pointerInGroup = inside;
    if (!inside && wasIn && !keepRead) {
      return this.flushNonCurrentRetained();
    }
    return false;
  }

  flushNonCurrentRetained(): boolean {
    if (this.pointerInGroup || this.retainedItems.size === 0) return false;
    let changed = false;
    for (const [id] of [...this.retainedItems.entries()]) {
      if (id !== this.lastMainSessionId) {
        this.retainedItems.delete(id);
        changed = true;
      }
    }
    return changed;
  }

  noteOpenSession(sessionId: string, snapshot: BridgeSnapshot, opts: RunningGroupOptions): void {
    if (!sessionId || !opts.enabled || !opts.sidebarRunningGroup) return;
    const record = snapshot.sessionsById.get(sessionId);
    if (!record || record.archived || record.blank) return;

    const keepRead = Boolean(opts.sidebarRunningGroupKeepRead);
    const keepUnread = Boolean(opts.sidebarRunningGroupKeepUnread);
    if (!keepRead && !keepUnread) return;
    if (this.dismissed.get(sessionId)?.hard) return;

    const isLiveRunning =
      record.status.waiting || record.status.running || record.status.activeSubagentCount > 0;
    if (isLiveRunning) return;

    if (record.status.completionUnread) {
      this.dismissed.delete(sessionId);
      const item = toRunningItem(record, 'read', snapshot.mainSessionId);
      if (keepRead) {
        this.lastSeenUnread.set(sessionId, { item, viewed: true });
      } else if (keepUnread) {
        this.rememberRead(item, false, false);
      }
    }
  }

  noteViewedFinished(sessionId: string, snapshot: BridgeSnapshot, opts: RunningGroupOptions): boolean {
    if (!sessionId || !opts.enabled || !opts.sidebarRunningGroup || !opts.sidebarRunningGroupKeepRead) {
      return false;
    }
    if (this.dismissed.has(sessionId)) return false;
    const record = snapshot.sessionsById.get(sessionId);
    if (record && record.archived) return false;
    const fallback =
      this.lastSeenActive.get(sessionId) ??
      this.lastSeenUnread.get(sessionId)?.item ??
      (record ? toRunningItem(record, 'read', snapshot.mainSessionId) : undefined);
    if (!fallback) return false;
    this.viewedFinished.set(sessionId, fallback);
    pruneOldest(this.viewedFinished, MAX_DISMISSED);
    return true;
  }

  dismissRead(sessionId: string, snapshot: BridgeSnapshot): boolean {
    if (!sessionId) return false;
    const prevRetained = this.retainedItems.get(sessionId);
    const removedRetained = this.retainedItems.delete(sessionId);
    const prevSeenActive = this.lastSeenActive.get(sessionId);
    const prevUnread = this.lastSeenUnread.get(sessionId)?.item;
    const removedTransient =
      this.lastSeenUnread.delete(sessionId) || this.viewedFinished.delete(sessionId);
    this.lastSeenActive.delete(sessionId);

    const record = snapshot.sessionsById.get(sessionId);
    const atMs = Math.max(
      prevRetained?.item.updatedAtMs ?? 0,
      prevSeenActive?.updatedAtMs ?? 0,
      prevUnread?.updatedAtMs ?? 0,
      record?.updatedAtMs ?? 0,
    );
    const subagentCount = Math.max(
      prevRetained?.item.activeSubagents ?? 0,
      prevSeenActive?.activeSubagents ?? 0,
      record?.status.activeSubagentCount ?? 0,
    );

    this.recordDismissed(sessionId, {
      atMs,
      subagentCount,
      hard: false,
      fromActive: Boolean(prevSeenActive || prevRetained?.fromActive),
    });

    return removedRetained || removedTransient;
  }

  clearAllRead(snapshot: BridgeSnapshot): number {
    let cleared = 0;
    for (const [id, entry] of [...this.retainedItems.entries()]) {
      this.recordDismissed(id, {
        atMs: Math.max(entry.item.updatedAtMs, snapshot.sessionsById.get(id)?.updatedAtMs ?? 0),
        subagentCount: entry.item.activeSubagents,
        hard: false,
        fromActive: entry.fromActive,
      });
      cleared += 1;
    }
    for (const [id, seen] of [...this.lastSeenUnread.entries()]) {
      if (seen.viewed) {
        seen.viewed = false;
        this.recordDismissed(id, {
          atMs: Math.max(seen.item.updatedAtMs, snapshot.sessionsById.get(id)?.updatedAtMs ?? 0),
          subagentCount: 0,
          hard: false,
          fromActive: false,
        });
        cleared += 1;
      }
    }
    for (const [id, fallback] of [...this.viewedFinished.entries()]) {
      this.recordDismissed(id, {
        atMs: Math.max(fallback.updatedAtMs, snapshot.sessionsById.get(id)?.updatedAtMs ?? 0),
        subagentCount: fallback.activeSubagents,
        hard: this.lastSeenActive.has(id) ? false : false,
        fromActive: this.lastSeenActive.has(id),
      });
      cleared += 1;
    }
    this.retainedItems.clear();
    this.viewedFinished.clear();
    return cleared;
  }

  clearAll(): void {
    this.activeOrder.clear();
    this.retainedItems.clear();
    this.lastSeenUnread.clear();
    this.lastSeenActive.clear();
    this.viewedFinished.clear();
    this.dismissed.clear();
    this.pointerInGroup = false;
  }

  computeVisible(
    snapshot: BridgeSnapshot,
    opts: RunningGroupOptions,
    isWindowFocused = true,
  ): RunningGroupView {
    this.lastMainSessionId = snapshot.mainSessionId;

    if (!opts.enabled || !opts.sidebarRunningGroup) {
      this.clearAll();
      return {
        items: [],
        activeCount: 0,
        hasRunning: false,
        hasUnread: false,
        hasRead: false,
      };
    }

    const keepUnread = Boolean(opts.sidebarRunningGroupKeepUnread);
    const keepRead = Boolean(opts.sidebarRunningGroupKeepRead);
    const activeId = snapshot.mainSessionId ?? '';

    const runningById = new Map<string, RunningGroupItem>();
    const unreadById = new Map<string, RunningGroupItem>();

    for (const record of snapshot.sessionsById.values()) {
      if (record.archived || record.blank) continue;
      if (record.status.waiting) {
        runningById.set(record.id, toRunningItem(record, 'waiting', snapshot.mainSessionId));
      } else if (record.status.running || record.status.activeSubagentCount > 0) {
        runningById.set(record.id, toRunningItem(record, 'running', snapshot.mainSessionId));
      } else if ((keepUnread || keepRead) && record.status.completionUnread) {
        unreadById.set(record.id, toRunningItem(record, 'unread', snapshot.mainSessionId));
      }
    }

    const isLive = (id: string) => runningById.has(id) || unreadById.has(id);

    // Maintain stable arrival order for active items.
    for (const id of [...this.activeOrder.keys()]) {
      if (!runningById.has(id)) {
        this.activeOrder.delete(id);
      }
    }
    const arrivals: RunningGroupItem[] = [];
    for (const [id, item] of runningById) {
      if (!this.activeOrder.has(id)) {
        arrivals.push(item);
      }
    }
    if (arrivals.length > 1) {
      arrivals.sort(
        (a, b) => b.updatedAtMs - a.updatedAtMs || a.id.localeCompare(b.id),
      );
    }
    for (const item of arrivals) {
      this.activeOrder.set(item.id, this.nextOrder++);
    }

    // Reconcile dismissed anti-rebound cache: re-admit only when new activity or newer timestamp occurs.
    for (const [id, entry] of [...this.dismissed.entries()]) {
      const liveRun = runningById.get(id);
      if (liveRun) {
        if (!entry.fromActive || !this.isActiveDismissed(entry, liveRun)) {
          this.dismissed.delete(id);
        }
        continue;
      }
      const liveUnread = unreadById.get(id);
      if (liveUnread) {
        const advanced = !entry.fromActive && liveUnread.updatedAtMs > entry.atMs;
        if (advanced) {
          this.dismissed.delete(id);
        } else {
          entry.fromActive = false;
          entry.atMs = Math.max(entry.atMs, liveUnread.updatedAtMs);
        }
      }
    }

    if (!keepUnread && !keepRead) {
      this.retainedItems.clear();
      this.lastSeenUnread.clear();
      this.lastSeenActive.clear();
      this.viewedFinished.clear();
      this.dismissed.clear();
    } else {
      if (!keepRead) {
        this.lastSeenActive.clear();
        this.viewedFinished.clear();
        this.dismissed.clear();
      }

      // Transition unread items that were cleared/read into retained read state when applicable.
      for (const [id, seen] of [...this.lastSeenUnread.entries()]) {
        if (isLive(id)) continue;
        this.lastSeenUnread.delete(id);
        const confirmed = this.viewedFinished.delete(id);
        if (this.dismissed.has(id)) continue;
        const rec = snapshot.sessionsById.get(id);
        if (rec?.archived) continue;
        if (id === activeId || (!keepRead && this.pointerInGroup) || (keepRead && (seen.viewed || confirmed))) {
          this.rememberRead(seen.item, keepRead, false);
        }
      }

      if (keepRead) {
        // Active sessions finishing directly while focused & viewed enter retained 'read' state.
        for (const [id, prevActiveItem] of [...this.lastSeenActive.entries()]) {
          if (runningById.has(id)) continue;
          this.lastSeenActive.delete(id);
          if (unreadById.has(id) || this.dismissed.has(id)) continue;
          const rec = snapshot.sessionsById.get(id);
          if (!rec || rec.archived) {
            this.viewedFinished.delete(id);
            continue;
          }
          if (this.viewedFinished.delete(id) || (id === activeId && isWindowFocused)) {
            this.rememberRead(prevActiveItem, true, true);
          }
        }

        for (const [id, fallback] of [...this.viewedFinished.entries()]) {
          if (isLive(id)) continue;
          this.viewedFinished.delete(id);
          const rec = snapshot.sessionsById.get(id);
          if (this.dismissed.has(id) || !rec || rec.archived) continue;
          this.rememberRead(fallback, true, false);
        }
      }

      const retainedHitUnread = new Set<string>();
      for (const [id] of [...this.retainedItems.entries()]) {
        const rec = snapshot.sessionsById.get(id);
        const invalidated = !rec || rec.archived;
        if (keepRead && !invalidated && unreadById.has(id)) {
          retainedHitUnread.add(id);
        }
        if (isLive(id) || invalidated || (!keepRead && !this.pointerInGroup && id !== activeId)) {
          this.retainedItems.delete(id);
        }
      }

      if (keepRead) {
        for (const [id, item] of runningById) {
          if (!this.dismissed.has(id)) {
            this.lastSeenActive.set(id, item);
          }
        }
      }

      for (const [id, item] of unreadById) {
        if (this.dismissed.has(id)) {
          this.lastSeenUnread.delete(id);
          continue;
        }
        const prev = this.lastSeenUnread.get(id);
        const viewed = Boolean(keepRead && (prev?.viewed || retainedHitUnread.has(id) || this.viewedFinished.delete(id)));
        this.lastSeenUnread.set(id, { item, viewed });
      }
    }

    if (keepRead) {
      pruneOldest(this.retainedItems, MAX_RETAINED);
    }

    const seenIds = new Set<string>();
    const merged: RunningGroupItem[] = [];

    for (const item of runningById.values()) {
      seenIds.add(item.id);
      merged.push(item);
    }
    if (keepUnread) {
      for (const item of unreadById.values()) {
        if (seenIds.has(item.id) || this.dismissed.has(item.id)) continue;
        seenIds.add(item.id);
        merged.push(item);
      }
    }
    for (const [id, entry] of this.retainedItems) {
      if (seenIds.has(id) || this.dismissed.has(id)) continue;
      seenIds.add(id);
      const fresh = snapshot.sessionsById.get(id);
      const hydrated = fresh
        ? toRunningItem(fresh, 'read', snapshot.mainSessionId)
        : { ...entry.item, status: 'read' as const, isCurrent: id === activeId };
      merged.push(hydrated);
    }

    merged.sort((a, b) => {
      const rankDiff = statusRank(a.status) - statusRank(b.status);
      if (rankDiff !== 0) return rankDiff;
      if (a.status === 'waiting' || a.status === 'running') {
        const orderDiff = (this.activeOrder.get(a.id) ?? 0) - (this.activeOrder.get(b.id) ?? 0);
        if (orderDiff !== 0) return orderDiff;
      }
      return b.updatedAtMs - a.updatedAtMs || a.id.localeCompare(b.id);
    });

    const hasRunning = merged.some((it) => it.status === 'running' || it.status === 'waiting');
    const hasUnread = merged.some((it) => it.status === 'unread' || it.status === 'read');
    const hasRead = keepRead && merged.some((it) => it.status === 'read');
    const activeCount = merged.filter((it) => it.status !== 'read').length;

    return {
      items: merged,
      activeCount,
      hasRunning,
      hasUnread,
      hasRead,
    };
  }

  private rememberRead(item: RunningGroupItem, capToLimit: boolean, fromActive: boolean): void {
    const entry: RetainedEntry = {
      item: { ...item, status: 'read', activeSubagents: 0 },
      fromActive,
    };
    this.retainedItems.set(item.id, entry);
    if (capToLimit) {
      pruneOldest(this.retainedItems, MAX_RETAINED);
    }
  }

  private recordDismissed(id: string, entry: DismissedEntry): void {
    const prev = this.dismissed.get(id);
    this.dismissed.set(id, {
      atMs: Math.max(prev?.atMs ?? 0, entry.atMs),
      subagentCount: Math.max(prev?.subagentCount ?? 0, entry.subagentCount),
      hard: Boolean(entry.hard || prev?.hard),
      fromActive: entry.fromActive,
    });
    pruneOldest(this.dismissed, MAX_DISMISSED);
  }

  private isActiveDismissed(entry: DismissedEntry, item: RunningGroupItem): boolean {
    if (!entry.fromActive) return false;
    if (item.updatedAtMs > entry.atMs || item.activeSubagents > entry.subagentCount) {
      return false;
    }
    return true;
  }
}
