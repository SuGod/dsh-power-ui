import assert from 'node:assert/strict';
import test from 'node:test';

import {
  equalBridgeSessionList,
  equalBridgeSessionStatuses,
  equalBridgeWorkspaceList,
  selectBridgeSessionList,
  selectBridgeSessionStatuses,
  selectBridgeWorkspaceList,
} from '../src/client/bridge-selectors.ts';
import { createDshBridge } from '../src/client/bridge.ts';
import { RunningGroupStateMachine } from '../src/client/running-group-state.ts';

test('bridge selectors drop full projections and compare projected DTOs by value', () => {
  const huge = 'x'.repeat(200000);
  const snapshot = {
    phase: 'ready',
    ids: ['s1'],
    byId: {
      s1: {
        id: 's1',
        title: 'S1',
        cwd: '/work/repo',
        retainedBy: { mainView: 1 },
        updatedAt: 100,
        projectionValues: {
          createdAt: 90,
          subagentCatalog: [{ running: true, huge }, { running: false, huge }],
          hugePayload: huge,
        },
      },
    },
  };
  const selected = selectBridgeSessionList(snapshot);
  assert.equal('hugePayload' in selected.byId.s1.projectionValues, false);
  assert.deepEqual(selected.byId.s1.projectionValues.subagentCatalog, [
    { running: true },
    { running: false },
  ]);
  // A fresh snapshot with the same relevant values compares equal -> no bridge publish work.
  assert.equal(equalBridgeSessionList(selected, selectBridgeSessionList(structuredClone(snapshot))), true);
  // A projection-only change is invisible after selection.
  assert.equal(equalBridgeSessionList(selected, selectBridgeSessionList(snapshot)), true);
  const changed = structuredClone(snapshot);
  changed.byId.s1.projectionValues.subagentCatalog[0].running = false;
  assert.equal(equalBridgeSessionList(selected, selectBridgeSessionList(changed)), false);

  const workspaces = {
    items: [{ workspaceId: 'w1', path: '/w', title: 'W', sessionIds: ['s1'], hugePayload: huge }],
    archivedSessionIds: ['s2'],
    pinnedSessionIds: [],
  };
  const ws = selectBridgeWorkspaceList(workspaces);
  assert.equal('hugePayload' in ws.items[0], false);
  assert.equal(equalBridgeWorkspaceList(ws, selectBridgeWorkspaceList(structuredClone(workspaces))), true);

  const statuses = new Map([['s1', { running: true, completionUnread: false, hugePayload: huge }]]);
  const projected = selectBridgeSessionStatuses(statuses);
  assert.equal('hugePayload' in projected.get('s1'), false);
  assert.equal(equalBridgeSessionStatuses(projected, selectBridgeSessionStatuses(new Map(statuses))), true);
});

test('bridge projects raw DSH snapshots and ignores projection-only churn on every input path', () => {
  const huge = 'x'.repeat(100000);
  const makeRawState = (frame, title = 'S1') => ({
    phase: 'ready',
    ids: ['s1', 'child'],
    byId: {
      s1: {
        id: 's1',
        title,
        cwd: '/work/repo',
        retainedBy: { mainView: 1 },
        updatedAt: 100,
        projectionValues: {
          createdAt: 90,
          subagentCatalog: [{ running: false, huge }],
          hugePayload: { frame, huge },
        },
      },
      child: {
        id: 'child',
        title: 'subagent',
        origin: 'subagent',
        parentId: 's1',
        running: true,
        updatedAt: 90,
      },
    },
    projectionsBySession: { s1: { values: { hugePayload: { frame, huge } } } },
  });

  // Probe/setter path: raw snapshots are projected before being stored.
  const setterBridge = createDshBridge();
  let setterNotifies = 0;
  setterBridge.subscribe(() => {
    setterNotifies += 1;
  });
  setterBridge.setSessionsSnapshot(makeRawState(1));
  assert.equal(setterNotifies, 1);
  const first = setterBridge.getSnapshot();
  assert.equal(first.mainSessionId, 's1');
  assert.equal(first.sessionsById.get('s1').status.activeSubagentCount, 1);
  assert.equal('projectionsBySession' in first, false);
  assert.equal('projectionValues' in first.sessionsById.get('s1'), false);

  // Projection-only frame: fresh object + new huge payload, same relevant fields.
  setterBridge.setSessionsSnapshot(makeRawState(2));
  assert.equal(setterNotifies, 1);
  assert.equal(setterBridge.getSnapshot(), first);
  setterBridge.setSessionsSnapshot(makeRawState(3, 'Renamed'));
  assert.equal(setterNotifies, 2);
  assert.equal(setterBridge.getSnapshot().sessionsById.get('s1').title, 'Renamed');
  setterBridge.dispose();

  // Direct ctx.sessions.list path (attached in DSH runtime).
  let rawState = makeRawState(0);
  const listeners = new Set();
  const list = {
    getSnapshot: () => rawState,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
  const ctx = {
    get: (name) => (name === 'sessions' ? { list } : undefined),
  };
  const directBridge = createDshBridge(ctx);
  let directNotifies = 0;
  directBridge.subscribe(() => {
    directNotifies += 1;
  });
  const directFirst = directBridge.getSnapshot();
  assert.equal(directFirst.mainSessionId, 's1');
  for (let frame = 1; frame <= 5; frame += 1) {
    rawState = makeRawState(frame);
    for (const fn of [...listeners]) fn();
  }
  assert.equal(directNotifies, 0);
  assert.equal(directBridge.getSnapshot(), directFirst);
  rawState = makeRawState(6, 'Changed');
  for (const fn of [...listeners]) fn();
  assert.equal(directNotifies, 1);
  assert.equal(directBridge.getSnapshot().sessionsById.get('s1').title, 'Changed');
  directBridge.dispose();
});

test('bridge snapshot build does not rescan all sessions per session (no O(N^2) enumeration)', () => {
  const N = 50;
  let ownKeysCalls = 0;
  const makeState = (frame, rename) => {
    const byId = {};
    for (let i = 0; i < N; i += 1) {
      byId[`s${i}`] = {
        id: `s${i}`,
        title: i === 0 && rename ? 'Renamed' : `Session ${i}`,
        cwd: '/work/repo',
        updatedAt: 100,
        projectionValues: { hugePayload: { frame, bytes: 'x'.repeat(1000) } },
      };
    }
    const proxiedById = new Proxy(byId, {
      ownKeys(target) {
        ownKeysCalls += 1;
        return Reflect.ownKeys(target);
      },
    });
    return {
      phase: 'ready',
      ids: Array.from({ length: N }, (_, i) => `s${i}`),
      byId: proxiedById,
      projectionsBySession: { frame },
    };
  };

  const bridge = createDshBridge();
  let notifies = 0;
  bridge.subscribe(() => {
    notifies += 1;
  });

  bridge.setSessionsSnapshot(makeState(0));
  assert.equal(notifies, 1);

  // Projection-only frames: value equality rejects each frame with a fixed number of
  // `Object.keys` scans (independent of N) and never rebuilds the snapshot.
  ownKeysCalls = 0;
  for (let frame = 1; frame <= 5; frame += 1) {
    bridge.setSessionsSnapshot(makeState(frame));
  }
  assert.equal(notifies, 1);
  assert.ok(
    ownKeysCalls <= 12,
    `projection-only churn enumerated byId ${ownKeysCalls} times (expected O(1) per frame)`,
  );

  // A real change rebuilds the snapshot once; the old implementation enumerated all
  // sessions again for every row (>= N extra ownKeys calls).
  ownKeysCalls = 0;
  bridge.setSessionsSnapshot(makeState(6, true));
  assert.equal(notifies, 2);
  assert.equal(bridge.getSnapshot().sessionsById.get('s0').title, 'Renamed');
  assert.ok(
    ownKeysCalls <= 10,
    `snapshot build enumerated byId ${ownKeysCalls} times (expected O(1), not O(N))`,
  );
  bridge.dispose();
});

test('RunningGroupStateMachine caps retained items in the keepRead=false pointer path', () => {
  const sm = new RunningGroupStateMachine();
  const opts = {
    enabled: true,
    sidebarRunningGroup: true,
    sidebarRunningGroupKeepUnread: true,
    sidebarRunningGroupKeepRead: false,
  };
  const snapshot = (unreadId) => {
    const sessionsById = new Map();
    for (let i = 0; i < 30; i += 1) {
      const id = `s-${i}`;
      sessionsById.set(id, {
        id,
        title: id,
        blank: false,
        archived: false,
        pinned: false,
        createdAtMs: 1,
        updatedAtMs: 1,
        status: {
          running: false,
          waiting: false,
          pendingInteraction: undefined,
          completionUnread: id === unreadId,
          completionFailed: false,
          activeSubagentCount: 0,
        },
      });
    }
    return {
      ready: true,
      mainSessionId: 'current',
      workspaceOrder: [],
      workspaceSessionCounts: new Map(),
      signature: String(unreadId),
      sessionsById,
    };
  };
  sm.setPointerInGroup(true, false);
  for (let i = 0; i < 30; i += 1) {
    const id = `s-${i}`;
    const unread = snapshot(id);
    sm.computeVisible(unread, opts, true);
    sm.noteOpenSession(id, unread, opts);
    sm.computeVisible(snapshot(undefined), opts, true);
  }
  const final = sm.computeVisible(snapshot(undefined), opts, true);
  assert.equal(final.items.length, 20);
});
