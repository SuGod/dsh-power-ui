import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';

import { createDshBridge } from '../src/client/bridge.ts';
import { createProjectLimitEnhancer } from '../src/client/enhancers/project-limit.ts';
import { createTaskbarBadgeEnhancer, stripTitleBadge } from '../src/client/enhancers/taskbar-badge.ts';
import {
  createTitleContextEnhancer,
  formatDatePrefix,
} from '../src/client/enhancers/title-context.ts';
import { RunningGroupStateMachine } from '../src/client/running-group-state.ts';
import { createClientStore } from '../src/client/store.ts';
import { DEFAULT_SETTINGS } from '../src/shared/settings.ts';

function flushMicrotasks() {
  return new Promise((resolve) => setTimeout(resolve, 10));
}

function makeSnapshot({ mainSessionId = undefined, records = [] } = {}) {
  const sessionsById = new Map();
  for (const r of records) {
    sessionsById.set(r.id, {
      id: r.id,
      title: r.title ?? r.id,
      blank: Boolean(r.blank),
      archived: Boolean(r.archived),
      pinned: Boolean(r.pinned),
      createdAtMs: r.createdAtMs ?? 1700000000000,
      updatedAtMs: r.updatedAtMs ?? 1700000000000,
      workspaceId: r.workspaceId ?? 'ws1',
      workspaceName: r.workspaceName ?? 'repo',
      workspacePath: r.workspacePath ?? '/work/repo',
      isMainView: r.id === mainSessionId,
      status: {
        running: Boolean(r.running),
        waiting: Boolean(r.waiting),
        pendingInteraction: r.waiting ? { kind: 'approval' } : undefined,
        completionUnread: Boolean(r.completionUnread),
        completionFailed: false,
        activeSubagentCount: r.activeSubagentCount ?? 0,
      },
    });
  }
  return {
    ready: true,
    mainSessionId,
    sessionsById,
    workspaceOrder: ['ws1'],
    signature: `${mainSessionId ?? ''}:${records.map((r) => r.id).join(',')}`,
  };
}

test('RunningGroupStateMachine maintains waiting > unread > running order, keepRead retention, pointer freeze, and anti-rebound', () => {
  const sm = new RunningGroupStateMachine();
  const baseOpts = {
    enabled: true,
    sidebarRunningGroup: true,
    sidebarRunningGroupKeepUnread: true,
    sidebarRunningGroupKeepRead: true,
  };

  // Step 1: waiting + two simultaneous running items + unread -> sorted waiting > unread/read > running
  let snap = makeSnapshot({
    mainSessionId: 's-cur',
    records: [
      { id: 's-run-old', title: 'Run old', running: true, updatedAtMs: 100 },
      { id: 's-run-new', title: 'Run new', running: true, updatedAtMs: 300, activeSubagentCount: 2 },
      { id: 's-wait', title: 'Needs approval', waiting: true, updatedAtMs: 200 },
      { id: 's-unread', title: 'Unread done', completionUnread: true, updatedAtMs: 250 },
    ],
  });

  let view = sm.computeVisible(snap, baseOpts, true);
  assert.deepEqual(
    view.items.map((x) => `${x.id}:${x.status}`),
    ['s-wait:waiting', 's-unread:unread', 's-run-new:running', 's-run-old:running'],
  );
  assert.equal(view.items[2].activeSubagents, 2);
  assert.equal(view.activeCount, 4);

  // Step 2: 's-run-new' becomes waiting — keep arrival order against non-waiting? No, rank Waiting=0 elevates it,
  // and 's-wait' arrived earlier in activeOrder so 's-wait' stays before 's-run-new'.
  snap = makeSnapshot({
    mainSessionId: 's-cur',
    records: [
      { id: 's-run-old', title: 'Run old', running: true, updatedAtMs: 999 },
      { id: 's-run-new', title: 'Run new', waiting: true, updatedAtMs: 300 },
      { id: 's-wait', title: 'Needs approval', waiting: true, updatedAtMs: 200 },
      { id: 's-unread', title: 'Unread done', completionUnread: true, updatedAtMs: 250 },
    ],
  });
  view = sm.computeVisible(snap, baseOpts, true);
  assert.deepEqual(
    view.items.map((x) => `${x.id}:${x.status}`),
    ['s-run-new:waiting', 's-wait:waiting', 's-unread:unread', 's-run-old:running'],
  );

  // Step 3: click 's-unread' -> read & viewed, then DSH clears completionUnread -> stays in keepRead!
  sm.noteOpenSession('s-unread', snap, baseOpts);
  snap = makeSnapshot({
    mainSessionId: 's-unread',
    records: [
      { id: 's-run-old', title: 'Run old', running: false, updatedAtMs: 1000 },
      { id: 's-run-new', title: 'Run new', running: false, updatedAtMs: 400 },
      { id: 's-wait', title: 'Needs approval', running: false, updatedAtMs: 300 },
      { id: 's-unread', title: 'Unread done', completionUnread: false, updatedAtMs: 250 },
    ],
  });
  view = sm.computeVisible(snap, baseOpts, true);
  assert.equal(
    view.items.some((x) => x.id === 's-unread' && x.status === 'read'),
    true,
  );
  assert.equal(view.hasRead, true);

  // Step 4: dismissRead prevents anti-rebound at same timestamp, re-admits only when timestamp advances with new activity
  assert.equal(sm.dismissRead('s-unread', snap), true);
  view = sm.computeVisible(snap, baseOpts, true);
  assert.equal(
    view.items.some((x) => x.id === 's-unread'),
    false,
  );
  // Simulate DSH re-emitting stale unread with same updatedAtMs=250 -> must stay dismissed!
  const staleSnap = makeSnapshot({
    mainSessionId: 's-other',
    records: [{ id: 's-unread', title: 'Unread done', completionUnread: true, updatedAtMs: 250 }],
  });
  assert.equal(sm.computeVisible(staleSnap, baseOpts, true).items.length, 0);
  // Newer updatedAtMs=500 -> re-admitted cleanly!
  const freshSnap = makeSnapshot({
    mainSessionId: 's-other',
    records: [{ id: 's-unread', title: 'Unread done', completionUnread: true, updatedAtMs: 500 }],
  });
  assert.equal(sm.computeVisible(freshSnap, baseOpts, true).items.length, 1);

  // Step 5: pointerInGroup freeze when keepRead=false + flush on leave
  const smHover = new RunningGroupStateMachine();
  const hoverOpts = {
    enabled: true,
    sidebarRunningGroup: true,
    sidebarRunningGroupKeepUnread: true,
    sidebarRunningGroupKeepRead: false,
  };
  let hSnap = makeSnapshot({
    mainSessionId: 'other',
    records: [{ id: 'u1', completionUnread: true, updatedAtMs: 100 }],
  });
  assert.equal(smHover.computeVisible(hSnap, hoverOpts, true).items.length, 1);
  smHover.setPointerInGroup(true, false);
  // User marks/opens u1 while hovered -> unread becomes cleared in DSH
  smHover.noteOpenSession('u1', hSnap, hoverOpts);
  hSnap = makeSnapshot({
    mainSessionId: 'other',
    records: [{ id: 'u1', completionUnread: false, updatedAtMs: 100 }],
  });
  // While hovered, stays retained
  assert.equal(smHover.computeVisible(hSnap, hoverOpts, true).items.length, 1);
  // Leaving flushes non-current retained item
  const changed = smHover.setPointerInGroup(false, false);
  assert.equal(changed, true);
  assert.equal(smHover.computeVisible(hSnap, hoverOpts, true).items.length, 0);
});

test('RunningGroupStateMachine enforces keepRead max 20 retained items', () => {
  const sm = new RunningGroupStateMachine();
  const opts = {
    enabled: true,
    sidebarRunningGroup: true,
    sidebarRunningGroupKeepUnread: false,
    sidebarRunningGroupKeepRead: true,
  };

  const catalog = [];
  for (let i = 1; i <= 25; i++) {
    const rec = { id: `s-${i}`, running: true, updatedAtMs: 1000 + i };
    catalog.push(rec);
    sm.computeVisible(makeSnapshot({ mainSessionId: `s-${i}`, records: catalog }), opts, true);
    rec.running = false;
    sm.computeVisible(makeSnapshot({ mainSessionId: `s-${i}`, records: catalog }), opts, true);
  }
  const finalView = sm.computeVisible(
    makeSnapshot({ mainSessionId: 's-25', records: catalog }),
    opts,
    true,
  );
  assert.equal(finalView.items.length, 20);
});

test('TitleContext injects only an MM-DD date prefix, skips inline inputs, and cleans up', async () => {
  const createdMs = new Date(2026, 2, 9, 14, 0, 0).getTime(); // 03-09
  assert.equal(formatDatePrefix(createdMs), '03-09');
  assert.equal(formatDatePrefix(0), '');

  const dom = new JSDOM(`
    <!doctype html>
    <html>
      <body>
        <div data-testid="grouped">
          <div data-row-key="workspace:ws1">Repo</div>
          <div data-row-key="session:s1">
            <span class="slot"><span data-state="done"></span></span>
            <span class="titleText"><span class="titleInner">Fix login bug</span></span>
            <span class="rowResting">2m</span>
          </div>
          <div data-row-key="session:s2">
            <span class="slot"><span data-state="idle"></span></span>
            <div class="titleWrap"><input value="Renaming" /></div>
          </div>
        </div>
        <div data-testid="flat">
          <div data-row-key="session:s3">
            <span class="slot"><span data-state="done"></span></span>
            <span class="titleText"><span class="titleInner">Flat chat</span></span>
          </div>
        </div>
      </body>
    </html>
  `);

  const store = createClientStore({}, { skipInitialFetch: true });
  await store.update({ enabled: true, sidebarTitleContext: true });

  const bridge = createDshBridge();
  bridge.setWorkspacesSnapshot({
    items: [{ workspaceId: 'ws1', path: '/work/awesome-project', title: 'Awesome Project', sessionIds: ['s1', 's2', 's3'] }],
  });
  bridge.setSessionsSnapshot({
    phase: 'ready',
    ids: ['s1', 's2', 's3'],
    byId: {
      s1: { id: 's1', title: 'Fix login bug', createdAt: createdMs, updatedAt: createdMs },
      s2: { id: 's2', title: 'Renaming', createdAt: createdMs, updatedAt: createdMs },
      s3: { id: 's3', title: 'Flat chat', createdAt: createdMs, updatedAt: createdMs },
    },
  });

  const enhancer = createTitleContextEnhancer({ store, bridge, doc: dom.window.document });
  await flushMicrotasks();

  const groupedTitle = dom.window.document.querySelector('[data-row-key="session:s1"] .titleText');
  const renamingRow = dom.window.document.querySelector('[data-row-key="session:s2"]');
  const flatTitle = dom.window.document.querySelector('[data-row-key="session:s3"] .titleText');

  assert.equal(groupedTitle.getAttribute('data-dsh-pui-title-prefix'), '03-09');
  assert.equal(dom.window.document.querySelector('[data-row-key="session:s1"] .titleInner').hasAttribute('data-dsh-pui-title-prefix'), false);
  assert.equal(renamingRow.querySelector('[data-dsh-pui-title-prefix]'), null);
  assert.equal(flatTitle.getAttribute('data-dsh-pui-title-prefix'), '03-09');

  enhancer.dispose();
  assert.equal(dom.window.document.querySelector('[data-dsh-pui-title-prefix]'), null);
  bridge.dispose();
  store.dispose();
});

test('ProjectLimit clamps groups with Show more toggle and expands DSH overflow cleanly', async () => {
  const dom = new JSDOM(`
    <!doctype html>
    <html>
      <body>
        <div id="group1">
          <div data-row-key="workspace:ws1">Project One</div>
          <div data-row-key="session:a1">S1</div>
          <div data-row-key="session:a2">S2</div>
          <div data-row-key="session:a3">S3</div>
          <div data-row-key="session:a4">S4</div>
          <div data-row-key="session:a5">S5</div>
          <button type="button" data-row-key="overflow:ws1" aria-expanded="false">Show 3 more</button>
        </div>
      </body>
    </html>
  `);

  const doc = dom.window.document;
  const nativeOverflow = doc.querySelector('[data-row-key="overflow:ws1"]');
  let nativeClicks = 0;
  nativeOverflow.addEventListener('click', () => {
    nativeClicks += 1;
    nativeOverflow.setAttribute('aria-expanded', 'true');
  });

  let current = { ...DEFAULT_SETTINGS, enabled: true, sidebarProjectLimit: 2 };
  const store = createClientStore(
    {},
    {
      skipInitialFetch: true,
      fetchImpl: async (_url, init) => {
        if (init?.method === 'PATCH') {
          current = { ...current, ...JSON.parse(init.body).patch };
        }
        return { ok: true, json: async () => ({ ok: true, settings: current }) };
      },
    },
  );
  await store.update({ enabled: true, sidebarProjectLimit: 2 });

  const enhancer = createProjectLimitEnhancer({ store, doc });
  await flushMicrotasks();

  assert.equal(doc.querySelectorAll('[data-dsh-pui-limit-hidden="true"]').length, 4); // a3, a4, a5 + suppressed native overflow
  const moreBtn = doc.querySelector('[data-testid="dsh-pui-limit-more"]');
  assert.ok(moreBtn);
  assert.match(moreBtn.textContent, /3/);

  // Active/running rows beyond limit must stay visible (exempt from limit)
  const a4 = doc.querySelector('[data-row-key="session:a4"]');
  a4.setAttribute('aria-current', 'page');
  enhancer.sync();
  assert.equal(a4.getAttribute('data-dsh-pui-limit-hidden'), null);
  assert.match(moreBtn.textContent, /2/);
  a4.removeAttribute('aria-current');
  enhancer.sync();

  moreBtn.click();
  await flushMicrotasks();
  assert.equal(doc.querySelectorAll('[data-row-key^="session:"][data-dsh-pui-limit-hidden="true"]').length, 0);
  assert.equal(nativeClicks, 1);

  // Switch to -1 (Show all): clears hidden attrs and clicks collapsed native overflows
  nativeOverflow.setAttribute('aria-expanded', 'false');
  await store.update({ sidebarProjectLimit: -1 });
  await flushMicrotasks();
  assert.equal(nativeClicks, 2);
  assert.equal(doc.querySelector('[data-testid="dsh-pui-limit-more"]'), null);

  enhancer.dispose();
  assert.equal(doc.querySelector('[data-dsh-pui-limit-hidden]'), null);
  store.dispose();
});

test('TaskbarBadge maintains (N) prefix via titleSyncing lock without feedback loops and strips on dispose', async () => {
  const dom = new JSDOM('<!doctype html><html><head><title>Fix bug — DeepSeek Harness</title></head><body></body></html>');
  const doc = dom.window.document;
  Object.defineProperty(doc, 'hidden', { configurable: true, get: () => true });
  doc.hasFocus = () => false;

  const store = createClientStore({}, { skipInitialFetch: true });
  await store.update({ enabled: true, taskbarBadge: true });

  const bridge = createDshBridge();
  bridge.setSessionsSnapshot({
    phase: 'ready',
    ids: ['s1', 's2'],
    byId: {
      s1: { id: 's1', title: 'One', updatedAt: 100 },
      s2: { id: 's2', title: 'Two', updatedAt: 90 },
    },
  });
  bridge.setSessionStatuses(
    new Map([
      ['s1', { running: false, completionUnread: true }],
      ['s2', { running: false, pendingInteraction: { kind: 'approval' } }],
    ]),
  );

  const badge = createTaskbarBadgeEnhancer({ store, bridge, doc, win: dom.window });
  assert.equal(doc.title, '(2) Fix bug — DeepSeek Harness');
  assert.equal(stripTitleBadge(doc.title), 'Fix bug — DeepSeek Harness');

  // External DSH title mutation re-applies badge cleanly
  doc.title = 'New Session — DeepSeek Harness';
  await flushMicrotasks();
  assert.equal(doc.title, '(2) New Session — DeepSeek Harness');

  badge.dispose();
  assert.equal(doc.title, 'New Session — DeepSeek Harness');
  bridge.dispose();
  store.dispose();
});
