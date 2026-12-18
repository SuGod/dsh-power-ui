import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

import {
  ACCENT_CSS_COLORS,
  BEAM_PALETTE_GL,
  BEAM_PALETTE_HEX,
  WAITING_PALETTE_GL,
  buildAccentGlPalette,
  expandPaletteStops,
  getPaletteCssStops,
  getPaletteSwatch,
  resolveEffectiveSidebarPalette,
} from '../src/shared/palettes.ts';
import { DEFAULT_SETTINGS } from '../src/shared/settings.ts';
import { PLUGIN_VERSION } from '../src/shared/version.ts';
import { createDshBridge } from '../src/client/bridge.ts';
import { createGlobalStylesEnhancer, RUNTIME_CSS, RUNTIME_STYLE_NAME } from '../src/client/enhancers/global-styles.ts';
import { createSidebarBeamEnhancer } from '../src/client/enhancers/sidebar-beam.ts';
import { createMotionController } from '../src/client/motion.ts';
import { createClientStore } from '../src/client/store.ts';

function flushMicrotasks() {
  return new Promise((resolve) => setTimeout(resolve, 10));
}

test('palette stops expand to 6 stops and handle accent / waiting / sync', () => {
  assert.equal(expandPaletteStops([]).length, 6);
  assert.deepEqual(expandPaletteStops(['#123456']), [
    '#123456',
    '#123456',
    '#123456',
    '#123456',
    '#123456',
    '#123456',
  ]);

  const geminiStops = getPaletteCssStops('gemini');
  assert.equal(geminiStops.length, 6);
  assert.equal(geminiStops[0], BEAM_PALETTE_HEX.gemini[0]);
  assert.equal(geminiStops[5], BEAM_PALETTE_HEX.gemini[5]);

  const neonStops = getPaletteCssStops('neon');
  assert.equal(neonStops.length, 6);
  assert.equal(neonStops[0], BEAM_PALETTE_HEX.neon[0]);
  assert.match(neonStops[1], /^color-mix\(in srgb,/);

  const accentStops = getPaletteCssStops('accent');
  assert.equal(accentStops.length, 6);
  assert.equal(accentStops[0], ACCENT_CSS_COLORS[0]);

  const glAccent = buildAccentGlPalette([0.2, 0.4, 0.8]);
  assert.equal(glAccent.length, 4);
  assert.equal(glAccent[0][3], 0.32);
  assert.equal(glAccent[1][3], 1);
  assert.ok(glAccent[2][0] > 0.2 && glAccent[2][2] <= 1);

  assert.equal(resolveEffectiveSidebarPalette('sync', 'aurora'), 'aurora');
  assert.equal(resolveEffectiveSidebarPalette('neon', 'aurora'), 'neon');
  assert.match(getPaletteSwatch('colorful'), /^conic-gradient\(/);
  assert.match(getPaletteSwatch('accent'), /--dsw-alias-state-business-primary/);
  assert.equal(BEAM_PALETTE_GL.aurora.length, 4);
  assert.equal(WAITING_PALETTE_GL.length, 6);
});

test('motion controller throttles plugin animations, honors visibility, and restores on dispose', async () => {
  let hidden = false;
  let now = 100;
  let rafSeq = 0;
  const rafQueue = new Map();
  const listeners = new Map();

  const createMockAnim = (animationName, iterations = Infinity) => ({
    animationName,
    playState: 'running',
    pending: false,
    currentTime: 120,
    playbackRate: 1,
    pausedCount: 0,
    playedCount: 0,
    effect: {
      target: { isConnected: true },
      getTiming: () => ({ iterations }),
    },
    pause() {
      this.playState = 'paused';
      this.pausedCount += 1;
    },
    play() {
      this.playState = 'running';
      this.playedCount += 1;
    },
  });

  const pluginAnim = createMockAnim('dsh-pui-sb-sweep', Infinity);
  const foreignAnim = createMockAnim('dsh-native-spinner', Infinity);
  const finiteAnim = createMockAnim('dsh-pui-one-shot', 1);

  const mockDoc = {
    get hidden() {
      return hidden;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    getAnimations() {
      return [pluginAnim, foreignAnim, finiteAnim];
    },
  };

  const mockWin = {
    performance: { now: () => now },
    requestAnimationFrame(cb) {
      const id = ++rafSeq;
      rafQueue.set(id, cb);
      return id;
    },
    cancelAnimationFrame(id) {
      rafQueue.delete(id);
    },
  };

  const motion = createMotionController(mockDoc, mockWin);
  assert.equal(motion.active, false);

  motion.sync(true, 30);
  assert.equal(motion.active, true);
  assert.equal(pluginAnim.playState, 'paused');
  assert.equal(pluginAnim.pausedCount, 1);
  assert.equal(foreignAnim.playState, 'running');
  assert.equal(finiteAnim.playState, 'running');

  let calledAt = null;
  const cancelFrameReq = motion.requestFrame((t) => {
    calledAt = t;
  });
  assert.equal(rafQueue.size, 1);

  // Trigger the scheduled rAF
  const [firstId, firstCb] = [...rafQueue.entries()][0];
  rafQueue.delete(firstId);
  now = 140;
  firstCb(now);
  assert.equal(calledAt, 140);
  assert.ok(pluginAnim.currentTime > 120);

  // Hide document -> suspends loop
  hidden = true;
  for (const fn of listeners.get('visibilitychange') ?? []) fn();
  assert.equal(rafQueue.size, 0);

  // Show document again -> resumes
  hidden = false;
  for (const fn of listeners.get('visibilitychange') ?? []) fn();
  cancelFrameReq();

  // Turn off -> restores playState
  motion.dispose();
  assert.equal(motion.active, false);
  assert.equal(pluginAnim.playState, 'running');
  assert.equal(pluginAnim.playedCount, 1);
});

test('sidebar beam decorates running/waiting rows, hides native ongoing spinner, supports preview, and cleans up', async () => {
  const dom = new JSDOM(`
    <!doctype html>
    <html>
      <body>
        <aside>
          <div data-row-key="session:s1">
            <span data-state="ongoing" data-testid="native-ongoing-1"></span>
            <span data-testid="title">Running task</span>
          </div>
          <div data-row-key="session:s2">
            <span data-state="warning" data-testid="native-warning-2"></span>
            <span data-testid="title">Waiting approval</span>
          </div>
          <div data-row-key="session:s3">
            <span data-state="done" data-testid="native-done-3"></span>
            <span data-testid="title">Idle task</span>
          </div>
        </aside>
      </body>
    </html>
  `);

  let currentSettings = {
    ...DEFAULT_SETTINGS,
    enabled: true,
    sidebarRunningBeam: true,
    sidebarRunningBeamStyle: 'sweep',
    sidebarRunningBeamPalette: 'aurora',
    sidebarRunningBeamSpeed: 125,
    sidebarHideNativeSpinner: true,
  };

  const store = createClientStore(
    {},
    {
      skipInitialFetch: true,
      fetchImpl: async (_url, init) => {
        if (init?.method === 'PATCH' && typeof init.body === 'string') {
          const parsed = JSON.parse(init.body);
          currentSettings = { ...currentSettings, ...(parsed.patch ?? parsed) };
        }
        return {
          ok: true,
          json: async () => ({ ok: true, settings: currentSettings }),
        };
      },
    },
  );
  await store.update(currentSettings);

  const bridge = createDshBridge();
  bridge.setSessionsSnapshot({
    phase: 'ready',
    ids: ['s1', 's2', 's3'],
    byId: {
      s1: { id: 's1', title: 'Running task', running: true, updatedAt: 100 },
      s2: { id: 's2', title: 'Waiting approval', running: false, updatedAt: 90 },
      s3: { id: 's3', title: 'Idle task', running: false, updatedAt: 80 },
    },
  });
  bridge.setSessionStatuses(
    new Map([
      ['s1', { running: true, completionUnread: false, completionFailed: false }],
      ['s2', { running: false, pendingInteraction: { kind: 'approval' }, completionUnread: false, completionFailed: false }],
      ['s3', { running: false, completionUnread: false, completionFailed: false }],
    ]),
  );

  const globalStyles = createGlobalStylesEnhancer({ store, doc: dom.window.document });
  const sidebarBeam = createSidebarBeamEnhancer({ store, bridge, doc: dom.window.document });

  const doc = dom.window.document;
  const root = doc.documentElement;
  const row1 = doc.querySelector('[data-row-key="session:s1"]');
  const row2 = doc.querySelector('[data-row-key="session:s2"]');
  const row3 = doc.querySelector('[data-row-key="session:s3"]');
  const spinner1 = doc.querySelector('[data-testid="native-ongoing-1"]');
  const warning2 = doc.querySelector('[data-testid="native-warning-2"]');

  assert.equal(root.getAttribute('data-dsh-pui-sb-style'), 'sweep');
  assert.equal(root.getAttribute('data-dsh-pui-sb-palette'), 'aurora');
  assert.equal(root.getAttribute('data-dsh-pui-sb-hide-spinner'), 'true');
  assert.equal(root.style.getPropertyValue('--dsh-pui-sb-speed'), '1.25');
  assert.equal(root.style.getPropertyValue('--dsh-pui-stop-0'), BEAM_PALETTE_HEX.aurora[0]);

  assert.equal(row1.getAttribute('data-dsh-pui-sb-running'), 'true');
  assert.equal(row1.getAttribute('data-dsh-pui-sb-state'), 'running');
  assert.ok(row1.querySelector(':scope > .dsh-pui-sb-layer'));
  assert.equal(spinner1.getAttribute('data-dsh-pui-native-spinner'), 'true');

  assert.equal(row2.getAttribute('data-dsh-pui-sb-running'), 'true');
  assert.equal(row2.getAttribute('data-dsh-pui-sb-state'), 'waiting');
  assert.ok(row2.querySelector(':scope > .dsh-pui-sb-layer'));
  // Warning dot must NOT be hidden as ongoing native spinner
  assert.equal(warning2.getAttribute('data-dsh-pui-native-spinner'), null);

  assert.equal(row3.getAttribute('data-dsh-pui-sb-running'), null);
  assert.equal(row3.querySelector('.dsh-pui-sb-layer'), null);

  // Switch style and palette -> root attributes update cleanly
  await store.update({
    sidebarRunningBeamStyle: 'pulse-outside',
    sidebarRunningBeamPalette: 'sync',
    composerWorkingBeamPalette: 'neon',
  });
  await flushMicrotasks();
  assert.equal(root.getAttribute('data-dsh-pui-sb-style'), 'pulse-outside');
  assert.equal(root.getAttribute('data-dsh-pui-sb-palette'), 'neon');

  // Stop all running tasks, activate idle preview -> first row glows in preview mode
  bridge.setSessionStatuses(
    new Map([
      ['s1', { running: false }],
      ['s2', { running: false }],
      ['s3', { running: false }],
    ]),
  );
  bridge.setSessionsSnapshot({
    phase: 'ready',
    ids: ['s1', 's2', 's3'],
    byId: {
      s1: { id: 's1', title: 'Running task', running: false, updatedAt: 100 },
      s2: { id: 's2', title: 'Waiting approval', running: false, updatedAt: 90 },
      s3: { id: 's3', title: 'Idle task', running: false, updatedAt: 80 },
    },
  });
  spinner1.removeAttribute('data-state');
  await flushMicrotasks();
  assert.equal(row1.getAttribute('data-dsh-pui-sb-running'), null);

  store.setSidebarBeamPreview(true);
  await flushMicrotasks();
  assert.equal(row1.getAttribute('data-dsh-pui-sb-running'), 'true');
  assert.equal(row1.getAttribute('data-dsh-pui-sb-preview'), 'true');
  assert.ok(row1.querySelector('.dsh-pui-sb-layer'));

  // Global CSS properly targets body[data-ds-dark-theme] after html[...]
  assert.doesNotMatch(RUNTIME_CSS, /body\[data-ds-dark-theme\]\s+html\[/);
  assert.ok(doc.head.querySelector(`style[data-dsh-pui-style="${RUNTIME_STYLE_NAME}"]`));

  // Dispose removes all layers, attributes, style tags, and CSS custom props
  sidebarBeam.dispose();
  globalStyles.dispose();
  bridge.dispose();
  store.dispose();

  assert.equal(doc.querySelector('.dsh-pui-sb-layer'), null);
  assert.equal(row1.getAttribute('data-dsh-pui-sb-running'), null);
  assert.equal(spinner1.getAttribute('data-dsh-pui-native-spinner'), null);
  assert.equal(root.getAttribute('data-dsh-pui-sb-style'), null);
  assert.equal(root.style.getPropertyValue('--dsh-pui-stop-0'), '');
  assert.equal(doc.head.querySelector(`style[data-dsh-pui-style="${RUNTIME_STYLE_NAME}"]`), null);
});

test('dist/client.js registers conversation.input.overlay ComposerBeam SVG fallback cleanly in vm', async () => {
  const clientCode = readFileSync(path.resolve('dist/client.js'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div data-composer-card="true"></div></body></html>', {
    url: 'http://127.0.0.1:3000/',
  });
  const doc = dom.window.document;
  const composerCard = doc.querySelector('[data-composer-card="true"]');
  composerCard.getBoundingClientRect = () => ({ width: 520, height: 84, top: 400, left: 200, bottom: 484, right: 720 });
  dom.window.getComputedStyle = () => ({
    borderRadius: '20px',
    color: 'rgb(77, 107, 254)',
    getPropertyValue: () => '',
  });
  Object.defineProperty(dom.window, 'innerWidth', { value: 1280, configurable: true });
  Object.defineProperty(dom.window, 'innerHeight', { value: 800, configurable: true });

  // Force WebGL failure so ComposerBeam switches to SVG fallback
  const origCreateElement = doc.createElement.bind(doc);
  doc.createElement = (tagName, ...rest) => {
    const el = origCreateElement(tagName, ...rest);
    if (String(tagName).toLowerCase() === 'canvas') {
      el.getContext = () => null;
    }
    return el;
  };

  let loadedDef = null;
  dom.window.__ModuleLoader__ = {
    load(def) {
      loadedDef = def;
    },
  };
  dom.window.__DSH_POWER_UI_BOOT__ = {
    version: PLUGIN_VERSION,
    settings: {
      ...DEFAULT_SETTINGS,
      enabled: true,
      composerWorkingBeam: true,
      composerWorkingBeamPalette: 'neon',
      composerWorkingBeamSpeed: 150,
      composerWorkingBeamThickness: 120,
    },
  };

  const contextified = vm.createContext({
    window: dom.window,
    document: doc,
    navigator: dom.window.navigator,
    localStorage: dom.window.localStorage,
    MutationObserver: dom.window.MutationObserver,
    getComputedStyle: dom.window.getComputedStyle,
    AbortController: globalThis.AbortController,
    console,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: (cb) => setTimeout(() => cb(Date.now()), 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
    fetch: async () => ({
      ok: true,
      json: async () => ({
        ok: true,
        settings: dom.window.__DSH_POWER_UI_BOOT__.settings,
      }),
    }),
  });
  new vm.Script(clientCode).runInContext(contextified);
  assert.equal(loadedDef?.id, 'dsh-power-ui');

  const effectCleanups = [];
  let stateSlotIndex = 0;
  let refSlotIndex = 0;
  const stateValues = new Map();
  const refValues = new Map();
  const reactMock = {
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children };
    },
    Fragment: Symbol('Fragment'),
    useId: () => 'u1',
    useState(init) {
      const idx = stateSlotIndex++;
      if (!stateValues.has(idx)) {
        stateValues.set(idx, typeof init === 'function' ? init() : init);
      }
      return [
        stateValues.get(idx),
        (next) => {
          const val = typeof next === 'function' ? next(stateValues.get(idx)) : next;
          stateValues.set(idx, val);
        },
      ];
    },
    useEffect: (fn) => {
      const c = fn();
      if (typeof c === 'function') effectCleanups.push(c);
    },
    useLayoutEffect: () => {},
    useCallback: (fn) => fn,
    useRef(init) {
      const idx = refSlotIndex++;
      if (!refValues.has(idx)) {
        refValues.set(idx, { current: init });
      }
      return refValues.get(idx);
    },
    useSyncExternalStore: (_sub, getSnap) => getSnap(),
  };
  const reactDomMock = {
    createPortal: (node) => node,
  };
  const reactDomClientMock = {
    createRoot: () => ({ render() {}, unmount() {} }),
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
  assert.equal(activeRegistrations.has('conversation.input.overlay:dsh-power-ui-composer-beam'), true);

  const overlayEntry = activeRegistrations.get('conversation.input.overlay:dsh-power-ui-composer-beam');

  const renderPass = (statusOverride) => {
    stateSlotIndex = 0;
    refSlotIndex = 0;
    const statuses = statusOverride ?? new Map([['sess-live', { running: true }]]);
    const sessions = {
      phase: 'ready',
      ids: ['sess-live'],
      byId: { 'sess-live': { id: 'sess-live', running: !statusOverride } },
    };
    const workspaces = { items: [] };
    const tree = overlayEntry.component({
      sessionId: 'sess-live',
      useSessionStatus: (sel) => (typeof sel === 'function' ? sel(statuses) : statuses),
      useSessions: (sel) => (typeof sel === 'function' ? sel(sessions) : sessions),
      useWorkspaces: (sel) => (typeof sel === 'function' ? sel(workspaces) : workspaces),
    });
    const out = [];
    const walkVdom = (node) => {
      if (!node || typeof node === 'boolean') return;
      if (Array.isArray(node)) {
        node.forEach(walkVdom);
        return;
      }
      if (typeof node === 'object') {
        out.push(node);
        if (typeof node.type === 'function') {
          walkVdom(node.type({ ...(node.props ?? {}), children: node.children }));
        } else if (node.children) {
          walkVdom(node.children);
        }
      }
    };
    walkVdom(tree);
    return out;
  };

  // Pass 1: mount marker, simulate attaching markerRef inside [data-composer-card] so frame resolves
  const firstNodes = renderPass();
  const markerNode = firstNodes.find((n) => n.props?.['data-dsh-pui-composer-marker'] === 'true');
  assert.ok(markerNode);
  const markerDom = doc.createElement('span');
  composerCard.appendChild(markerDom);
  markerNode.props.ref.current = markerDom;
  stateValues.clear();
  stateValues.set(0, composerCard); // frame state inside ComposerOverlaySlotComponent
  stateValues.set(1, false); // fallback inside ComposerWorkingBeam
  stateValues.set(2, { w: 520, h: 84, r: 20 }); // box inside ComposerWorkingBeam

  // Pass 2: ComposerWorkingBeam mounts <canvas>, attach a real DOM canvas onto persistent ref
  const secondNodes = renderPass();
  const canvasNode = secondNodes.find((n) => n.type === 'canvas');
  assert.ok(canvasNode);
  assert.equal(canvasNode.props['data-active'], 'true');
  assert.equal(canvasNode.props['data-palette'], 'neon');
  assert.equal(canvasNode.props['data-speed'], '150');
  assert.equal(canvasNode.props['data-thickness'], '120');

  // Pending interaction while running=false keeps ComposerWorkingBeam active
  const waitingNodes = renderPass(
    new Map([['sess-live', { running: false, pendingInteraction: { kind: 'approval' } }]]),
  );
  const waitingCanvas = waitingNodes.find((n) => n.type === 'canvas');
  assert.equal(waitingCanvas?.props['data-active'], 'true');

  // Attach canvas element onto the persistent ref and re-run render pass so effect runs initBeamGl -> fallback=true
  canvasNode.props.ref.current = doc.createElement('canvas');
  while (effectCleanups.length) effectCleanups.pop()();
  renderPass();
  // Next render picks up fallback=true and outputs SVG dash arc
  const thirdNodes = renderPass();
  const svgNode = thirdNodes.find((n) => n.type === 'svg');
  assert.ok(svgNode);
  assert.equal(svgNode.props.className, 'dsh-pui-composer-beam-svg');
  assert.equal(svgNode.props['data-active'], 'true');
  assert.equal(svgNode.props['data-palette'], 'neon');
  const pathNode = thirdNodes.find((n) => n.type === 'path' && n.props.className === 'dsh-pui-composer-beam-arc');
  assert.ok(pathNode);
  assert.equal(pathNode.props.pathLength, 100);
  assert.equal(pathNode.props.strokeDasharray, '32 68');

  while (effectCleanups.length) effectCleanups.pop()();
  disposePlugin();
  assert.equal(activeRegistrations.has('conversation.input.overlay:dsh-power-ui-composer-beam'), false);
  assert.equal(doc.head.querySelector('style[data-dsh-pui-style="runtime"]'), null);
});
