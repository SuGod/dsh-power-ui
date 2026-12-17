import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

import { createDshBridge } from '../src/client/bridge.ts';
import { createLayoutOverridesEnhancer } from '../src/client/enhancers/layout-overrides.ts';
import { createClientStore } from '../src/client/store.ts';
import { DEFAULT_SETTINGS } from '../src/shared/settings.ts';

function flushMicrotasks() {
  return new Promise((resolve) => setTimeout(resolve, 10));
}

test('layoutOverrides manages root attributes, keepOverviewOpen transitions, and cleans up cleanly', async () => {
  const dom = new JSDOM(`
    <!doctype html>
    <html>
      <body>
        <button id="dsh-session-panel-toggle-s1" aria-expanded="false"></button>
        <button id="dsh-session-panel-toggle-s2" aria-expanded="false"></button>
      </body>
    </html>
  `);
  const doc = dom.window.document;
  const root = doc.documentElement;
  const t1 = doc.getElementById('dsh-session-panel-toggle-s1');
  const t2 = doc.getElementById('dsh-session-panel-toggle-s2');

  let t1Clicks = 0;
  let t2Clicks = 0;
  t1.addEventListener('click', () => {
    t1Clicks += 1;
    t1.setAttribute('aria-expanded', t1.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
  });
  t2.addEventListener('click', () => {
    t2Clicks += 1;
    t2.setAttribute('aria-expanded', t2.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
  });

  const store = createClientStore({}, { skipInitialFetch: true });
  await store.update({
    enabled: true,
    keepTurnOutline: true,
    keepOverviewOpen: true,
    pinOverview: true,
    composerHideVoiceButton: true,
  });

  const bridge = createDshBridge();
  bridge.setSessionsSnapshot({
    phase: 'ready',
    ids: ['s1', 's2'],
    byId: {
      s1: { id: 's1', title: 'S1', retainedBy: { mainView: 1 }, updatedAt: 100 },
      s2: { id: 's2', title: 'S2', updatedAt: 90 },
    },
  });

  const enhancer = createLayoutOverridesEnhancer({ store, bridge, doc });
  await flushMicrotasks();

  assert.equal(root.getAttribute('data-dsh-pui-keep-outline'), 'true');
  assert.equal(root.getAttribute('data-dsh-pui-pin-overview'), 'true');
  assert.equal(root.getAttribute('data-dsh-pui-hide-voice'), 'true');
  assert.equal(t2Clicks, 0);

  // User manually opens s1's overview panel
  t1.click();
  await flushMicrotasks();
  assert.equal(t1.getAttribute('aria-expanded'), 'true');

  // Switching to s2 automatically clicks s2's collapsed toggle to preserve open state
  bridge.setSessionsSnapshot({
    phase: 'ready',
    ids: ['s1', 's2'],
    byId: {
      s1: { id: 's1', title: 'S1', updatedAt: 100 },
      s2: { id: 's2', title: 'S2', retainedBy: { mainView: 1 }, updatedAt: 110 },
    },
  });
  await flushMicrotasks();
  assert.equal(t2Clicks, 1);
  assert.equal(t2.getAttribute('aria-expanded'), 'true');

  // User manually closes s2 -> switching back to s1 stays closed (respects explicit close)
  t1.setAttribute('aria-expanded', 'false');
  t2.click();
  await flushMicrotasks();
  assert.equal(t2.getAttribute('aria-expanded'), 'false');

  bridge.setSessionsSnapshot({
    phase: 'ready',
    ids: ['s1', 's2'],
    byId: {
      s1: { id: 's1', title: 'S1', retainedBy: { mainView: 1 }, updatedAt: 120 },
      s2: { id: 's2', title: 'S2', updatedAt: 110 },
    },
  });
  await flushMicrotasks();
  assert.equal(t1Clicks, 1);
  assert.equal(t1.getAttribute('aria-expanded'), 'false');

  enhancer.dispose();
  assert.equal(root.getAttribute('data-dsh-pui-keep-outline'), null);
  assert.equal(root.getAttribute('data-dsh-pui-pin-overview'), null);
  assert.equal(root.getAttribute('data-dsh-pui-hide-voice'), null);
  bridge.dispose();
  store.dispose();
});

test('dist/client.js registers Phase 3 slots (OverviewPinButton, ComposerDockProbe), renders ComposerGitBar, and disposes cleanly', async () => {
  const clientCode = readFileSync(path.resolve('dist/client.js'), 'utf8');
  const dom = new JSDOM(
    `<!doctype html><html><body>
      <div data-sidebar-workspace-header="true"></div>
      <div id="composer-wrap"><div data-composer-card="true"></div></div>
    </body></html>`,
    { url: 'http://127.0.0.1:3000/' },
  );
  const doc = dom.window.document;

  let loadedDef = null;
  dom.window.__ModuleLoader__ = {
    load(def) {
      loadedDef = def;
    },
  };
  let serverSettings = {
    ...DEFAULT_SETTINGS,
    enabled: true,
    pinOverview: false,
    composerGitBar: true,
    sidebarRunningGroup: true,
  };
  dom.window.__DSH_POWER_UI_BOOT__ = {
    version: '1.0.0',
    settings: serverSettings,
  };

  const contextified = vm.createContext({
    window: dom.window,
    document: doc,
    navigator: dom.window.navigator,
    localStorage: dom.window.localStorage,
    MutationObserver: dom.window.MutationObserver,
    AbortController: globalThis.AbortController,
    URLSearchParams,
    queueMicrotask,
    console,
    setTimeout,
    clearTimeout,
    fetch: async (url, init) => {
      if (String(url).startsWith('/__pui/settings') && init?.method === 'PATCH') {
        const parsed = JSON.parse(init.body);
        serverSettings = { ...serverSettings, ...(parsed.patch ?? {}) };
      }
      return {
        ok: true,
        json: async () => ({ ok: true, settings: serverSettings }),
      };
    },
  });
  new vm.Script(clientCode).runInContext(contextified);
  assert.equal(loadedDef?.id, 'dsh-power-ui');

  let stateIdx = 0;
  const states = new Map();
  const reactMock = {
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children };
    },
    Fragment: Symbol('Fragment'),
    useId: () => 'p3',
    useState(init) {
      const idx = stateIdx++;
      if (!states.has(idx)) states.set(idx, typeof init === 'function' ? init() : init);
      return [states.get(idx), (v) => states.set(idx, v)];
    },
    useEffect: () => {},
    useLayoutEffect: () => {},
    useCallback: (fn) => fn,
    useRef: (init) => ({ current: init }),
    useSyncExternalStore: (_sub, getSnap) => getSnap(),
  };
  const reactDomMock = {
    createPortal: (node) => node,
  };
  let renderedRootNodes = [];
  const reactDomClientMock = {
    createRoot: () => ({
      render(node) {
        renderedRootNodes.push(node);
      },
      unmount() {},
    }),
  };

  const pluginExports = loadedDef.factory((mod) => {
    if (mod === 'react') return reactMock;
    if (mod === 'react-dom') return reactDomMock;
    if (mod === 'react-dom/client') return reactDomClientMock;
    throw new Error(`Unexpected client require: ${mod}`);
  });

  const activeRegistrations = new Map();
  const ctxMock = {
    slots: {
      inject(_name, factory) {
        const dispose = factory();
        return () => dispose?.();
      },
      register(options, component) {
        activeRegistrations.set(`${options.name}:${options.id}`, { options, component });
        return () => activeRegistrations.delete(`${options.name}:${options.id}`);
      },
    },
  };

  const disposePlugin = pluginExports.apply(ctxMock);
  assert.equal(activeRegistrations.has('settings.section:dsh-power-ui'), true);
  assert.equal(activeRegistrations.has('settings.section.icon:dsh-power-ui'), true);
  assert.equal(activeRegistrations.has('conversation.input.overlay:dsh-power-ui-composer-beam'), true);
  assert.equal(activeRegistrations.has('conversation.composer.dock:dsh-power-ui-composer-probe'), true);
  assert.equal(
    activeRegistrations.has('conversation.session.header.utilities:dsh-power-ui-overview-pin'),
    true,
  );

  // Verify OverviewPinButton toggles pinOverview -> sets html[data-dsh-pui-pin-overview="true"]
  const pinEntry = activeRegistrations.get(
    'conversation.session.header.utilities:dsh-power-ui-overview-pin',
  );
  const renderVNode = (v) => {
    let cur = v;
    while (cur && typeof cur === 'object' && typeof cur.type === 'function') {
      cur = cur.type({ ...(cur.props ?? {}), children: cur.children });
    }
    return cur;
  };
  const pinBtnNode = renderVNode(pinEntry.component({ sessionId: 's1' }));
  assert.equal(pinBtnNode.props['data-testid'], 'dsh-pui-overview-pin-button');
  assert.equal(pinBtnNode.props['aria-pressed'], 'false');
  pinBtnNode.props.onClick();
  await flushMicrotasks();
  assert.equal(doc.documentElement.getAttribute('data-dsh-pui-pin-overview'), 'true');
  const pinBtnNodeAfter = renderVNode(pinEntry.component({ sessionId: 's1' }));
  assert.equal(pinBtnNodeAfter.props['aria-pressed'], 'true');

  // Verify ComposerDockProbe accepts DSH hooks without crashing and exposes GitBar mount when path resolves
  const dockEntry = activeRegistrations.get('conversation.composer.dock:dsh-power-ui-composer-probe');
  const dockEffectRuns = [];
  const origUseEffect = reactMock.useEffect;
  reactMock.useEffect = (fn) => {
    const clean = fn();
    dockEffectRuns.push(clean);
  };
  const mockSessions = {
    phase: 'ready',
    ids: ['s1'],
    byId: { s1: { id: 's1', title: 'S1', cwd: '/work/repo', retainedBy: { mainView: 1 } } },
  };
  const mockWorkspaces = { items: [] };
  const mockStatuses = new Map([['s1', { running: false }]]);
  const dockResult = renderVNode(dockEntry.component({
    sessionId: 's1',
    useSessions: (sel) => (typeof sel === 'function' ? sel(mockSessions) : mockSessions),
    useWorkspaces: (sel) => (typeof sel === 'function' ? sel(mockWorkspaces) : mockWorkspaces),
    useSessionStatus: (sel) => (typeof sel === 'function' ? sel(mockStatuses) : mockStatuses),
  }));
  reactMock.useEffect = origUseEffect;
  assert.equal(dockResult, null);
  assert.ok(doc.querySelector('[data-dsh-pui-git-bar-mount="true"]'));
  assert.ok(renderedRootNodes.length > 0);

  disposePlugin();
  assert.equal(activeRegistrations.size, 0);
  assert.equal(doc.documentElement.getAttribute('data-dsh-pui-pin-overview'), null);
  assert.equal(doc.head.querySelector('style[data-dsh-pui-style="runtime"]'), null);
  assert.equal(doc.head.querySelector('style[data-dsh-pui-style="settings"]'), null);
  assert.equal(doc.querySelector('[data-dsh-pui-git-bar-mount]'), null);
  assert.equal(doc.querySelector('[data-dsh-pui-running-group-mount]'), null);
});
