import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import * as esbuild from 'esbuild';
import { JSDOM } from 'jsdom';

import { createDshBridge } from '../src/client/bridge.ts';
import { RUNTIME_CSS } from '../src/client/enhancers/global-styles.ts';
import { createLayoutOverridesEnhancer } from '../src/client/enhancers/layout-overrides.ts';
import { createClientStore } from '../src/client/store.ts';
import { DEFAULT_SETTINGS } from '../src/shared/settings.ts';
import { PLUGIN_VERSION } from '../src/shared/version.ts';

function flushMicrotasks() {
  return new Promise((resolve) => setTimeout(resolve, 10));
}

test('layoutOverrides manages root attributes, keepOverviewOpen sync/async transitions, and cleans up cleanly', async () => {
  const dom = new JSDOM(`
    <!doctype html>
    <html>
      <body>
        <button id="dsh-session-panel-toggle-s1" aria-expanded="false"></button>
      </body>
    </html>
  `);
  const doc = dom.window.document;
  const root = doc.documentElement;
  const t1 = doc.getElementById('dsh-session-panel-toggle-s1');

  let t1Clicks = 0;
  let t2Clicks = 0;
  t1.addEventListener('click', () => {
    t1Clicks += 1;
    t1.setAttribute('aria-expanded', t1.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
  });

  const store = createClientStore({}, { skipInitialFetch: true });
  await store.update({
    enabled: true,
    keepTurnOutline: true,
    keepOverviewOpen: true,
    pinOverview: true,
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
  assert.equal(t2Clicks, 0);

  // User manually opens s1's overview panel
  t1.click();
  await flushMicrotasks();
  assert.equal(t1.getAttribute('aria-expanded'), 'true');

  // Switch bridge to s2 BEFORE s2's toggle exists in DOM (real React async render race)
  bridge.setSessionsSnapshot({
    phase: 'ready',
    ids: ['s1', 's2'],
    byId: {
      s1: { id: 's1', title: 'S1', updatedAt: 100 },
      s2: { id: 's2', title: 'S2', retainedBy: { mainView: 1 }, updatedAt: 110 },
    },
  });
  await flushMicrotasks();

  // Mount #dsh-session-panel-toggle-s2 asynchronously -> enhancer must still restore open state!
  const t2 = doc.createElement('button');
  t2.id = 'dsh-session-panel-toggle-s2';
  t2.setAttribute('aria-expanded', 'false');
  t2.addEventListener('click', () => {
    t2Clicks += 1;
    t2.setAttribute('aria-expanded', t2.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
  });
  doc.body.appendChild(t2);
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
  bridge.dispose();
  store.dispose();
});

test('global runtime CSS uses valid DSH elevation/layer tokens and effort-slider internals stay clean', () => {
  assert.doesNotMatch(RUNTIME_CSS, /var\(--dsw-alias-bg-elevated,\s*var\(--dsw-alias-bg-card\)\)/);
  assert.match(RUNTIME_CSS, /--dsw-alias-bg-layer-1/);
  assert.match(RUNTIME_CSS, /--dsw-elevation-panel/);

  const built = esbuild.buildSync({
    entryPoints: [path.resolve('src/client/effort-slider.ts')],
    write: false,
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    external: ['react', 'react-dom'],
  });
  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', built.outputFiles[0].text);
  fn(
    (id) => {
      if (id === 'react') return { createElement: () => null };
      if (id === 'react-dom') return { createPortal: (n) => n };
      throw new Error(`Unexpected require: ${id}`);
    },
    mod,
    mod.exports,
  );
  const { effortSliderInternals } = mod.exports;

  assert.equal(typeof effortSliderInternals.energyFor, 'function');
  assert.equal(effortSliderInternals.energyFor(0), 0);
  assert.equal(effortSliderInternals.energyFor(1), 1);
  assert.equal(effortSliderInternals.detentTargetIndex(1.4, 1, 4, effortSliderInternals.DETENT_THIRD), 2);
  assert.equal(effortSliderInternals.detentTargetIndex(1.2, 1, 4, effortSliderInternals.DETENT_THIRD), 1);
  assert.equal('installSettingsUi' in effortSliderInternals, false);
  assert.equal('openSettingsPanel' in effortSliderInternals, false);
  assert.doesNotMatch(effortSliderInternals.CSS, /右键滑条|dsh-pui-ces-set|dsh-pui-ces-hint/);
});

test('dist/client.js registers Phase 3 slots, toggles EffortSlider on enabled=false, mounts RunningGroup on flat list-area, and disposes cleanly', async () => {
  const clientCode = readFileSync(path.resolve('dist/client.js'), 'utf8');
  const dom = new JSDOM(
    `<!doctype html><html><body>
      <div data-sidebar-list-area="true"><div data-row-key="session:s1">S1</div></div>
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
    effortEffectMeteor: true,
    effortEffectDepth: true,
    effortEffectTwinkle: true,
    effortEffectBurst: true,
  };
  dom.window.__DSH_POWER_UI_BOOT__ = {
    version: PLUGIN_VERSION,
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
    inject(services, cb) {
      if (services.includes('modelDirectories')) {
        return cb({
          slots: ctxMock.slots,
          sessions: {},
          modelDirectories: { directoryFor: () => null },
          remote: {},
        });
      }
      return () => {};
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
  assert.equal(activeRegistrations.has('conversation.input.right:codex-effort-slider'), true);

  // RunningGroup falls back cleanly to [data-sidebar-list-area] when no workspace header exists
  const runMount = doc.querySelector('[data-dsh-pui-running-group-mount="true"]');
  assert.ok(runMount);
  assert.equal(runMount.parentElement?.getAttribute('data-sidebar-list-area'), 'true');

  // Inspect SettingsSection -> EffortSliderDemo VDOM for energy/twinkle/meteor/burst structure
  const walkVdom = (node, out = []) => {
    if (!node || typeof node === 'boolean') return out;
    if (Array.isArray(node)) {
      node.forEach((n) => walkVdom(n, out));
      return out;
    }
    if (typeof node === 'object') {
      out.push(node);
      if (typeof node.type === 'function') {
        walkVdom(node.type({ ...(node.props ?? {}), children: node.children }), out);
      } else if (node.children) {
        walkVdom(node.children, out);
      }
    }
    return out;
  };
  stateIdx = 0;
  states.clear();
  const settingsNodes = walkVdom(activeRegistrations.get('settings.section:dsh-power-ui').component({}));
  const demoRoot = settingsNodes.find((n) => n.props?.['data-testid'] === 'dsh-pui-effort-demo-root');
  assert.ok(demoRoot);
  assert.equal(demoRoot.props['data-energy'], '1');
  assert.equal(demoRoot.props['data-twinkle'], '1');
  assert.ok(settingsNodes.some((n) => n.props?.['data-dsh-pui-ces-part'] === 'meteor'));
  assert.ok(settingsNodes.some((n) => n.props?.className === 'dsh-pui-ces-burst'));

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

  // Verify disabling Power UI via settings switch tears down EffortSlider slot & style too
  stateIdx = 0;
  const enabledSwitch = settingsNodes.find((n) => n.props?.['data-testid'] === 'dsh-pui-switch-enabled');
  assert.ok(enabledSwitch);
  enabledSwitch.props.onClick();
  await flushMicrotasks();
  assert.equal(activeRegistrations.has('conversation.input.right:codex-effort-slider'), false);
  assert.equal(doc.head.querySelector('style[data-dsh-pui-style="effort-slider"]'), null);
  stateIdx = 0;
  states.clear();
  const settingsNodesDisabled = walkVdom(activeRegistrations.get('settings.section:dsh-power-ui').component({}));
  const enabledSwitch2 = settingsNodesDisabled.find((n) => n.props?.['data-testid'] === 'dsh-pui-switch-enabled');
  assert.ok(enabledSwitch2);
  assert.equal(String(enabledSwitch2.props['aria-checked']), 'false');
  enabledSwitch2.props.onClick();
  await flushMicrotasks();
  assert.equal(activeRegistrations.has('conversation.input.right:codex-effort-slider'), true);
  assert.ok(doc.head.querySelector('style[data-dsh-pui-style="effort-slider"]'));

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
  assert.equal(doc.head.querySelector('style[data-dsh-pui-style="effort-slider"]'), null);
  assert.equal(doc.querySelector('[data-dsh-pui-git-bar-mount]'), null);
  assert.equal(doc.querySelector('[data-dsh-pui-running-group-mount]'), null);
});
