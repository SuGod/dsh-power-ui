import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

import { createTranslator, resolveLanguage } from '../src/shared/i18n.ts';
import {
  buildAccentGlPalette,
  expandPaletteStops,
  getPaletteCssStops,
  resolveEffectiveSidebarPalette,
} from '../src/shared/palettes.ts';
import {
  ALL_SETTING_KEYS,
  BEAMS_EFFECTS_RESET_KEYS,
  BEAMS_SIDEBAR_RESET_KEYS,
  DEFAULT_SETTINGS,
  EFFORT_SLIDER_APPEARANCE_RESET_KEYS,
  EFFORT_SLIDER_RESET_KEYS,
  SETTINGS_SCHEMA_VERSION,
  clampBeamScale,
  extractLegacyEffortPatch,
  mergeSettingsPatch,
  migratePersistedSettings,
  normalizeEffortGlyph,
  normalizeSettings,
  parseSettingsJson,
  resetSettingsGroup,
  serializeSettingsDocument,
} from '../src/shared/settings.ts';
import {
  buildCliUpgradeCommand,
  buildReleaseTarballUrl,
  compareSemver,
  isUpdateAvailable,
  isValidSemver,
  parseSemver,
  PLUGIN_VERSION,
  sanitizeHttpsUrl,
} from '../src/shared/version.ts';
import { apply as hostApply } from '../src/host/index.ts';
import { createRoutesHandler } from '../src/host/routes.ts';
import { createSettingsStore } from '../src/host/settings-store.ts';
import { createUpdateChecker } from '../src/host/upgrade.ts';
import {
  createClientStore,
  LEGACY_EFFORT_HINT_KEY,
  LEGACY_EFFORT_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
} from '../src/client/store.ts';

function createTempDir(prefix = 'dsh-pui-test-') {
  return mkdtempSync(path.join(tmpdir(), prefix));
}

function createMockHttpPair({ method = 'GET', url = '/__pui/settings', body } = {}) {
  const req = new PassThrough();
  req.method = method;
  req.url = url;
  req.headers = { 'content-type': 'application/json' };
  if (body !== undefined) {
    req.end(typeof body === 'string' ? body : JSON.stringify(body));
  } else {
    req.end();
  }

  const headers = new Map();
  const chunks = [];
  let resolveDone;
  const done = new Promise((resolve) => {
    resolveDone = resolve;
  });

  const res = {
    statusCode: 200,
    headersSent: false,
    setHeader(name, value) {
      headers.set(String(name).toLowerCase(), value);
    },
    getHeader(name) {
      return headers.get(String(name).toLowerCase());
    },
    end(chunk) {
      res.headersSent = true;
      if (chunk !== undefined) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8'));
      }
      resolveDone({
        status: res.statusCode,
        headers: Object.fromEntries(headers.entries()),
        text: Buffer.concat(chunks).toString('utf8'),
        json() {
          return JSON.parse(Buffer.concat(chunks).toString('utf8'));
        },
      });
    },
  };

  return { req, res, done };
}

test('settings schema covers exact 37 unified keys, defaults, clamping, and enum guards', () => {
  assert.equal(ALL_SETTING_KEYS.length, 37);
  assert.equal(BEAMS_EFFECTS_RESET_KEYS.length, 10);
  assert.equal(BEAMS_SIDEBAR_RESET_KEYS.length, 10);
  assert.equal(EFFORT_SLIDER_RESET_KEYS.length, 16);
  assert.equal(EFFORT_SLIDER_APPEARANCE_RESET_KEYS.length, 12);

  assert.equal('composerQuotaHalo' in DEFAULT_SETTINGS, false);
  assert.equal('composerHideVoiceButton' in DEFAULT_SETTINGS, false);

  assert.equal(DEFAULT_SETTINGS.enabled, true);
  assert.equal(DEFAULT_SETTINGS.animationFps, 0);
  assert.equal(DEFAULT_SETTINGS.composerWorkingBeam, false);
  assert.equal(DEFAULT_SETTINGS.composerWorkingBeamPalette, 'gemini');
  assert.equal(DEFAULT_SETTINGS.composerWorkingBeamSpeed, 100);
  assert.equal(DEFAULT_SETTINGS.composerWorkingBeamThickness, 100);
  assert.equal(DEFAULT_SETTINGS.sidebarRunningBeamStyle, 'sweep');
  assert.equal(DEFAULT_SETTINGS.sidebarRunningBeamPalette, 'sync');
  assert.equal(DEFAULT_SETTINGS.sidebarHideNativeSpinner, true);
  assert.equal(DEFAULT_SETTINGS.sidebarProjectLimit, 0);
  assert.equal(DEFAULT_SETTINGS.taskbarBadge, true);
  assert.equal(DEFAULT_SETTINGS.keepTurnOutline, true);
  assert.equal(DEFAULT_SETTINGS.keepOverviewOpen, true);
  assert.equal(DEFAULT_SETTINGS.pinOverview, false);
  assert.equal(DEFAULT_SETTINGS.composerGitBar, false);

  assert.equal(DEFAULT_SETTINGS.effortMotion, 'full');
  assert.equal(DEFAULT_SETTINGS.effortCarryEffort, true);
  assert.equal(DEFAULT_SETTINGS.effortShowOff, false);
  assert.equal(DEFAULT_SETTINGS.effortWheelTrack, false);
  assert.equal(DEFAULT_SETTINGS.effortReachedTicks, 'hidden');
  assert.equal(DEFAULT_SETTINGS.effortComposerBar, true);
  assert.equal(DEFAULT_SETTINGS.effortCustomPalette, false);
  assert.equal(DEFAULT_SETTINGS.effortStartColor, '#4d93f8');
  assert.equal(DEFAULT_SETTINGS.effortParticleShape, 'dot');
  assert.equal(DEFAULT_SETTINGS.effortParticleGlyph, '✦');

  assert.equal(clampBeamScale(5), 25);
  assert.equal(clampBeamScale(340), 200);
  assert.equal(clampBeamScale(112.4), 112);
  assert.equal(clampBeamScale(Number.NaN), 100);
  assert.equal(clampBeamScale('150'), 100);
  assert.equal(normalizeEffortGlyph('  ★abc '), '★');
  assert.equal(normalizeEffortGlyph('   '), '✦');

  const normalized = normalizeSettings({
    enabled: 'yes',
    animationFps: 120,
    composerWorkingBeamPalette: 'quota',
    composerWorkingBeamSpeed: 10,
    composerWorkingBeamThickness: 280,
    sidebarRunningBeamStyle: 'invalid-style',
    sidebarRunningBeamPalette: 'quota',
    sidebarRunningBeamSpeed: 155,
    sidebarProjectLimit: 99,
    effortMotion: 'bogus',
    effortStartColor: '#AABBCC',
    effortMidColor: 'not-a-hex',
    effortParticleShape: 'triangle',
    effortParticleGlyph: '  ◆extra ',
  });

  assert.equal(normalized.enabled, true);
  assert.equal(normalized.animationFps, 0);
  assert.equal(normalized.composerWorkingBeamPalette, 'gemini');
  assert.equal(normalized.composerWorkingBeamSpeed, 25);
  assert.equal(normalized.composerWorkingBeamThickness, 200);
  assert.equal(normalized.sidebarRunningBeamStyle, 'sweep');
  assert.equal(normalized.sidebarRunningBeamPalette, 'sync');
  assert.equal(normalized.sidebarRunningBeamSpeed, 155);
  assert.equal(normalized.sidebarProjectLimit, 0);
  assert.equal(normalized.effortMotion, 'full');
  assert.equal(normalized.effortStartColor, '#aabbcc');
  assert.equal(normalized.effortMidColor, '#9333ea');
  assert.equal(normalized.effortParticleShape, 'dot');
  assert.equal(normalized.effortParticleGlyph, '◆');
});

test('mergeSettingsPatch and resetSettingsGroup preserve isolation and resist invalid inputs', () => {
  const custom = mergeSettingsPatch(DEFAULT_SETTINGS, {
    enabled: false,
    animationFps: 30,
    composerWorkingBeam: true,
    composerWorkingBeamPalette: 'neon',
    sidebarProjectLimit: 10,
    pinOverview: true,
    unknownKey: 'ignored',
  });

  assert.equal(custom.enabled, false);
  assert.equal(custom.animationFps, 30);
  assert.equal(custom.composerWorkingBeam, true);
  assert.equal(custom.composerWorkingBeamPalette, 'neon');
  assert.equal(custom.sidebarProjectLimit, 10);
  assert.equal(custom.pinOverview, true);
  assert.equal('unknownKey' in custom, false);

  // Invalid patch field must not clobber existing valid value
  const kept = mergeSettingsPatch(custom, { animationFps: 999, composerWorkingBeamSpeed: 180 });
  assert.equal(kept.animationFps, 30);
  assert.equal(kept.composerWorkingBeamSpeed, 180);

  // Reset effects only
  const afterEffectsReset = resetSettingsGroup(kept, 'effects');
  assert.equal(afterEffectsReset.animationFps, 0);
  assert.equal(afterEffectsReset.composerWorkingBeam, false);
  assert.equal(afterEffectsReset.composerWorkingBeamPalette, 'gemini');
  assert.equal(afterEffectsReset.composerWorkingBeamSpeed, 100);
  assert.equal(afterEffectsReset.enabled, false);
  assert.equal(afterEffectsReset.sidebarProjectLimit, 10);
  assert.equal(afterEffectsReset.pinOverview, true);

  // Reset sidebar only
  const afterSidebarReset = resetSettingsGroup(kept, 'sidebar');
  assert.equal(afterSidebarReset.sidebarProjectLimit, 0);
  assert.equal(afterSidebarReset.pinOverview, false);
  assert.equal(afterSidebarReset.animationFps, 30);
  assert.equal(afterSidebarReset.composerWorkingBeamPalette, 'neon');

  // Reset effortAppearance vs effort
  const customEffort = mergeSettingsPatch(DEFAULT_SETTINGS, {
    effortMotion: 'fast',
    effortShowOff: true,
    effortCustomPalette: true,
    effortStartColor: '#112233',
    effortEffectMeteor: true,
  });
  const afterEffortAppearance = resetSettingsGroup(customEffort, 'effortAppearance');
  assert.equal(afterEffortAppearance.effortMotion, 'fast');
  assert.equal(afterEffortAppearance.effortShowOff, true);
  assert.equal(afterEffortAppearance.effortCustomPalette, false);
  assert.equal(afterEffortAppearance.effortStartColor, '#4d93f8');
  assert.equal(afterEffortAppearance.effortEffectMeteor, false);

  const afterEffortReset = resetSettingsGroup(customEffort, 'effort');
  assert.equal(afterEffortReset.effortMotion, 'full');
  assert.equal(afterEffortReset.effortShowOff, false);

  // Legacy effort migration helper
  const migrated = extractLegacyEffortPatch({
    motion: 'smooth',
    startColor: '#224466',
    effectBurst: true,
    ignoredField: 123,
  });
  assert.deepEqual(migrated, {
    effortMotion: 'smooth',
    effortStartColor: '#224466',
    effortEffectBurst: true,
  });

  // Invalid JSON fallback
  assert.deepEqual(parseSettingsJson('{broken json'), DEFAULT_SETTINGS);
  assert.deepEqual(parseSettingsJson('[1,2,3]'), DEFAULT_SETTINGS);
});

test('palettes and i18n produce exact stops, sync resolution, and bilingual copy', () => {
  const stops = expandPaletteStops(['#000000', '#FFFFFF']);
  assert.equal(stops.length, 6);
  assert.equal(stops[0], '#000000');
  assert.equal(stops[5], '#FFFFFF');
  assert.match(stops[1], /^color-mix\(in srgb, #000000 80%, #FFFFFF 20%\)$/);

  assert.equal(resolveEffectiveSidebarPalette('sync', 'aurora'), 'aurora');
  assert.equal(resolveEffectiveSidebarPalette('neon', 'aurora'), 'neon');
  assert.equal(getPaletteCssStops('accent').length, 6);
  assert.equal(buildAccentGlPalette([0.5, 0.5, 0.5]).length, 4);

  assert.equal(resolveLanguage('zh-CN'), 'zh-CN');
  assert.equal(resolveLanguage('zh'), 'zh-CN');
  assert.equal(resolveLanguage('en-US'), 'en');
  assert.equal(resolveLanguage(undefined), 'en');

  const tZh = createTranslator('zh-CN');
  const tEn = createTranslator('en');
  assert.equal(tZh('effects.group'), '流光与动效');
  assert.equal(tEn('effects.group'), 'Beams & halos');
  assert.equal(tEn('effects.animationFps.fps', { fps: 45 }), '45 FPS');
  assert.equal(tEn('effort.group'), 'Reasoning effort slider');
  assert.equal(tZh('effort.group'), '推理等级滑条');
  assert.equal(tEn('effort.motion.fast'), 'Fast · Stepped');
  assert.equal(tZh('effort.motion.fast'), '快速 · 档位');
});

test('host settings store merges baseline precedence, recovers from corrupt JSON, and serializes atomic writes', async () => {
  const dir = createTempDir();
  try {
    const filePath = path.join(dir, 'power-ui', 'settings.json');
    // Corrupt JSON on disk fails open cleanly
    const corruptStore = createSettingsStore(filePath, {
      composerWorkingBeam: true,
      composerWorkingBeamSpeed: 140,
    });
    assert.equal(corruptStore.get().composerWorkingBeam, true);
    assert.equal(corruptStore.get().composerWorkingBeamSpeed, 140);

    // Concurrent patches serialize cleanly via writeQueue without temp file leftovers
    await Promise.all([
      corruptStore.patch({ animationFps: 45 }),
      corruptStore.patch({ composerWorkingBeamPalette: 'aurora' }),
      corruptStore.patch({ pinOverview: true }),
    ]);
    await corruptStore.flush();

    const saved = JSON.parse(readFileSync(filePath, 'utf8'));
    assert.equal(saved.$schemaVersion, SETTINGS_SCHEMA_VERSION);
    assert.equal(saved.$pluginVersion, PLUGIN_VERSION);
    assert.equal(saved.animationFps, 45);
    assert.equal(saved.composerWorkingBeamPalette, 'aurora');
    assert.equal(saved.pinOverview, true);
    assert.equal(saved.composerWorkingBeam, true);

    const files = readdirSync(path.dirname(filePath));
    assert.deepEqual(files, ['settings.json']);

    // Persisted settings override initialConfig on next boot, while missing fields fall back to initialConfig
    const reloaded = createSettingsStore(filePath, { taskbarBadge: false });
    assert.equal(reloaded.get().animationFps, 45);
    assert.equal(reloaded.get().composerWorkingBeamPalette, 'aurora');

    // Corrupt persisted file resets gracefully on load
    writeFileSync(filePath, '{{{corrupt', 'utf8');
    const recovered = createSettingsStore(filePath, { composerGitBar: true });
    assert.equal(recovered.get().composerGitBar, true);
    assert.equal(recovered.get().animationFps, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('host routes enforce auth, validation, size caps, and settings persistence', async () => {
  const dir = createTempDir();
  try {
    const store = createSettingsStore(path.join(dir, 'settings.json'));
    const handler = createRoutesHandler({ store, requireOwner: true });
    const owner = { principal: { kind: 'owner' } };
    const guest = { principal: { kind: 'guest' } };

    // 403 for non-owner
    const denied = createMockHttpPair({ method: 'GET', url: '/__pui/settings' });
    await handler(denied.req, denied.res, guest);
    const deniedRes = await denied.done;
    assert.equal(deniedRes.status, 403);

    // GET /__pui/settings
    const getPair = createMockHttpPair({ method: 'GET', url: '/__pui/settings' });
    await handler(getPair.req, getPair.res, owner);
    const getRes = await getPair.done;
    assert.equal(getRes.status, 200);
    assert.equal(getRes.json().ok, true);
    assert.equal(getRes.json().settings.animationFps, 0);

    // PATCH /__pui/settings
    const patchPair = createMockHttpPair({
      method: 'PATCH',
      url: '/__pui/settings',
      body: { patch: { composerWorkingBeam: true, composerWorkingBeamSpeed: 165 } },
    });
    await handler(patchPair.req, patchPair.res, owner);
    const patchRes = await patchPair.done;
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.json().settings.composerWorkingBeam, true);
    assert.equal(patchRes.json().settings.composerWorkingBeamSpeed, 165);

    // POST /__pui/settings/reset
    const resetPair = createMockHttpPair({
      method: 'POST',
      url: '/__pui/settings/reset',
      body: { group: 'effects' },
    });
    await handler(resetPair.req, resetPair.res, owner);
    const resetRes = await resetPair.done;
    assert.equal(resetRes.status, 200);
    assert.equal(resetRes.json().settings.composerWorkingBeam, false);
    assert.equal(resetRes.json().settings.composerWorkingBeamSpeed, 100);

    // POST /__pui/settings/reset (effort & effortAppearance)
    const effortPatch = createMockHttpPair({
      method: 'PATCH',
      url: '/__pui/settings',
      body: { patch: { effortMotion: 'fast', effortStartColor: '#123456', effortCustomPalette: true } },
    });
    await handler(effortPatch.req, effortPatch.res, owner);
    const effortPatchRes = await effortPatch.done;
    assert.equal(effortPatchRes.status, 200);
    assert.equal(effortPatchRes.json().settings.effortMotion, 'fast');
    assert.equal(effortPatchRes.json().settings.effortStartColor, '#123456');

    const resetAppearance = createMockHttpPair({
      method: 'POST',
      url: '/__pui/settings/reset',
      body: { group: 'effortAppearance' },
    });
    await handler(resetAppearance.req, resetAppearance.res, owner);
    const resetAppearanceRes = await resetAppearance.done;
    assert.equal(resetAppearanceRes.status, 200);
    assert.equal(resetAppearanceRes.json().settings.effortMotion, 'fast');
    assert.equal(resetAppearanceRes.json().settings.effortStartColor, '#4d93f8');

    // 400 invalid reset group
    const badReset = createMockHttpPair({
      method: 'POST',
      url: '/__pui/settings/reset',
      body: { group: 'unknown' },
    });
    await handler(badReset.req, badReset.res, owner);
    assert.equal((await badReset.done).status, 400);

    // 413 oversized payload (>256 KiB)
    const oversized = createMockHttpPair({
      method: 'PATCH',
      url: '/__pui/settings',
      body: 'x'.repeat(260 * 1024),
    });
    await handler(oversized.req, oversized.res, owner);
    assert.equal((await oversized.done).status, 413);

    // 405 wrong method
    const badMethod = createMockHttpPair({ method: 'DELETE', url: '/__pui/settings' });
    await handler(badMethod.req, badMethod.res, owner);
    assert.equal((await badMethod.done).status, 405);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('host apply() is fail-open in CLI mode and wires webServer + index-inject + settings.configure', () => {
  const dir = createTempDir();
  const prevHome = process.env.DSH_HOME;
  process.env.DSH_HOME = dir;
  try {
    // 1. CLI / headless mode (never calls inject callbacks for webServer/settings)
    const listeners = new Map();
    hostApply({
      logger: { info() {}, warn() {} },
      on(event, fn) {
        listeners.set(event, fn);
      },
      inject() {
        // Simulates headless profile where optional webServer/settings never become ready
      },
    });
    const table = [];
    listeners.get('webserver/index-inject')?.(table);
    assert.equal(table.length, 1);
    assert.equal(table[0].kind, 'global');
    assert.equal(table[0].name, '__DSH_POWER_UI_BOOT__');
    assert.equal(table[0].value.settings.enabled, true);

    // 2. Full web profile mode
    const registeredRoutes = [];
    let unregistered = false;
    let configuredAuto;
    let configuredDisposed = false;
    const effectCleanups = [];

    hostApply({
      fiber: { id: 'dsh-power-ui' },
      logger: { info() {}, warn() {} },
      on() {},
      inject(services, cb) {
        if (services.includes('webServer')) {
          cb({
            effect(fn) {
              effectCleanups.push(fn());
            },
            webServer: {
              register(route) {
                registeredRoutes.push(route);
                return () => {
                  unregistered = true;
                };
              },
            },
          });
        }
        if (services.includes('settings')) {
          cb({
            effect(fn) {
              effectCleanups.push(fn());
            },
            settings: {
              configure(opts) {
                configuredAuto = opts.auto;
                return () => {
                  configuredDisposed = true;
                };
              },
            },
          });
        }
      },
    });

    assert.equal(registeredRoutes.length, 1);
    assert.equal(registeredRoutes[0].kind, 'prefix');
    assert.equal(registeredRoutes[0].path, '/__pui');
    assert.equal(registeredRoutes[0].auth, 'required');
    assert.equal(configuredAuto, false);

    for (const cleanup of effectCleanups) cleanup?.();
    assert.equal(unregistered, true);
    assert.equal(configuredDisposed, true);
  } finally {
    if (prevHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = prevHome;
    rmSync(dir, { recursive: true, force: true });
  }
});

test('dist/client.js loads via __ModuleLoader__, registers settings slots, syncs store, and disposes cleanly in jsdom', async () => {
  const dom = new JSDOM('<!doctype html><html lang="zh-CN"><head></head><body></body></html>', {
    url: 'http://127.0.0.1:3080/',
  });

  const prevGlobals = {
    window: globalThis.window,
    document: globalThis.document,
    navigatorDesc: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
    MutationObserver: globalThis.MutationObserver,
  };

  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: dom.window.navigator,
  });
  globalThis.MutationObserver = dom.window.MutationObserver;

  try {
    // 1. Test compiled dist/client.js bundle loading via __ModuleLoader__
    const clientBundlePath = path.resolve('dist/client.js');
    assert.equal(existsSync(clientBundlePath), true);
    const clientCode = readFileSync(clientBundlePath, 'utf8');

    let loadedDef;
    dom.window.__ModuleLoader__ = {
      load(def) {
        loadedDef = def;
      },
    };
    dom.window.__DSH_POWER_UI_BOOT__ = {
      version: PLUGIN_VERSION,
      settings: {
        composerWorkingBeam: true,
        composerWorkingBeamPalette: 'aurora',
        sidebarRunningBeam: true,
        sidebarRunningGroup: true,
      },
    };

    const scriptFn = new vm.Script(clientCode);
    const contextified = vm.createContext({
      window: dom.window,
      document: dom.window.document,
      navigator: dom.window.navigator,
      localStorage: dom.window.localStorage,
      MutationObserver: dom.window.MutationObserver,
      AbortController: globalThis.AbortController,
      console,
      setTimeout,
      clearTimeout,
      fetch: async () => ({
        ok: true,
        json: async () => ({
          ok: true,
          settings: { ...DEFAULT_SETTINGS, composerWorkingBeam: true, composerWorkingBeamPalette: 'aurora' },
        }),
      }),
    });
    scriptFn.runInContext(contextified);

    assert.equal(loadedDef?.id, 'dsh-power-ui');
    assert.equal(typeof loadedDef?.factory, 'function');

    const reactMock = {
      createElement(type, props, ...children) {
        return { type, props: props ?? {}, children };
      },
      Fragment: Symbol('Fragment'),
      useId: () => 'id-1',
      useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
      useEffect: () => {},
      useLayoutEffect: () => {},
      useCallback: (fn) => fn,
      useRef: (init) => ({ current: init }),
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

    assert.deepEqual([...pluginExports.inject], ['slots']);
    assert.equal(typeof pluginExports.apply, 'function');

    // Top-level bundle load must not inject effort-slider style before apply()
    assert.equal(dom.window.document.head.querySelector('style[data-dsh-pui-style="effort-slider"]'), null);
    assert.equal(dom.window.document.head.querySelector('style[data-plugin-css="dsh-power-ui"]'), null);

    const activeRegistrations = new Map();
    const ctxMock = {
      slots: {
        inject(slotName, factory) {
          const disposeReg = factory();
          return () => disposeReg?.();
        },
        register(options, component) {
          const key = `${options.name}:${options.id}`;
          activeRegistrations.set(key, { options, component });
          return () => {
            activeRegistrations.delete(key);
          };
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
    assert.equal(
      Boolean(dom.window.document.head.querySelector('style[data-dsh-pui-style="settings"]')),
      true,
    );
    assert.equal(
      Boolean(dom.window.document.head.querySelector('style[data-dsh-pui-style="effort-slider"]')),
      true,
    );
    assert.equal(activeRegistrations.has('settings.section:dsh-power-ui'), true);
    assert.equal(activeRegistrations.has('settings.section.icon:dsh-power-ui'), true);
    assert.equal(activeRegistrations.has('conversation.input.right:codex-effort-slider'), true);

    const sectionEntry = activeRegistrations.get('settings.section:dsh-power-ui');
    assert.equal(sectionEntry.options.order, 80);
    assert.equal(sectionEntry.options.label(), 'Power UI');

    // Render component element and verify rendered VDOM tree contains key controls & effort slider settings
    const renderTree = (node) => {
      if (node == null || typeof node === 'boolean') return '';
      if (typeof node === 'string' || typeof node === 'number') return String(node);
      if (Array.isArray(node)) return node.map(renderTree).join(' ');
      if (typeof node.type === 'function') {
        return renderTree(node.type({ ...node.props, children: node.children }));
      }
      const tid = node.props?.['data-testid'] ? `[${node.props['data-testid']}]` : '';
      return `${tid} ${renderTree(node.children)}`;
    };
    const rendered = renderTree(sectionEntry.component({}));
    assert.match(rendered, /dsh-pui-row-enabled/);
    assert.match(rendered, /dsh-pui-drawer-composerWorkingBeam/);
    assert.match(rendered, /dsh-pui-drawer-sidebarRunningBeam/);
    assert.match(rendered, /dsh-pui-drawer-sidebarRunningGroup/);
    assert.match(rendered, /dsh-pui-reset-effects/);
    assert.match(rendered, /dsh-pui-reset-sidebar/);
    assert.match(rendered, /dsh-pui-effort-settings/);
    assert.match(rendered, /dsh-pui-effort-motion/);
    assert.match(rendered, /dsh-pui-effort-reset-all/);
    assert.match(rendered, /dsh-pui-effort-reset-appearance/);
    assert.match(rendered, /dsh-pui-effort-demo/);
    assert.match(rendered, /dsh-pui-row-version/);
    assert.match(rendered, /dsh-pui-btn-check-updates/);

    const iconEntry = activeRegistrations.get('settings.section.icon:dsh-power-ui');
    const iconVNode = iconEntry.component({ size: 16, active: true });
    assert.ok(iconVNode);

    // Switching document lang to en-US while active renders English SettingsSection & EffortSliderSettings cleanly
    dom.window.document.documentElement.lang = 'en-US';
    await new Promise((r) => setTimeout(r, 15));
    const extractText = (node) => {
      if (node == null || typeof node === 'boolean') return '';
      if (typeof node === 'string' || typeof node === 'number') return String(node);
      if (Array.isArray(node)) return node.map(extractText).join(' ');
      if (typeof node.type === 'function') {
        return extractText(node.type({ ...node.props, children: node.children }));
      }
      return extractText(node.children);
    };
    const enSettingsText = extractText(sectionEntry.component({}));
    assert.match(enSettingsText, /Reasoning effort slider/);
    assert.match(enSettingsText, /Drag feel/);
    assert.match(enSettingsText, new RegExp(`Installed version v${PLUGIN_VERSION.replace(/\./g, '\\.')}`));
    assert.doesNotMatch(enSettingsText, /[\u4e00-\u9fff]/);
    dom.window.document.documentElement.lang = 'zh-CN';
    await new Promise((r) => setTimeout(r, 15));

    // Dispose cleans up injected styles (including effort-slider) and slot registrations completely
    disposePlugin();
    assert.equal(
      dom.window.document.head.querySelector('style[data-dsh-pui-style="settings"]'),
      null,
    );
    assert.equal(
      dom.window.document.head.querySelector('style[data-dsh-pui-style="effort-slider"]'),
      null,
    );
    assert.equal(activeRegistrations.size, 0);

    // 3.4: EffortSliderDemo styles must exist even when modelDirectories never becomes ready.
    const noModelRegistrations = new Map();
    const noModelCtx = {
      slots: {
        inject(slotName, factory) {
          const disposeReg = factory();
          return () => disposeReg?.();
        },
        register(options, component) {
          noModelRegistrations.set(`${options.name}:${options.id}`, { options, component });
          return () => noModelRegistrations.delete(`${options.name}:${options.id}`);
        },
      },
      inject() {
        return () => {};
      },
    };
    const disposeNoModel = pluginExports.apply(noModelCtx);
    assert.equal(
      Boolean(dom.window.document.head.querySelector('style[data-dsh-pui-style="effort-slider"]')),
      true,
    );
    assert.equal(noModelRegistrations.has('conversation.input.right:codex-effort-slider'), false);
    disposeNoModel();
    assert.equal(
      dom.window.document.head.querySelector('style[data-dsh-pui-style="effort-slider"]'),
      null,
    );

    // 2. Test ClientStore optimistic update, legacy effort migration, host error surfacing, reset, and language auto-tracking
    dom.window.localStorage.setItem(
      LEGACY_EFFORT_STORAGE_KEY,
      JSON.stringify({ motion: 'fast', startColor: '#113355', effectTwinkle: true }),
    );
    dom.window.localStorage.setItem(LEGACY_EFFORT_HINT_KEY, '1');

    const calls = [];
    let shouldFailNext = false;
    const store = createClientStore(undefined, {
      skipInitialFetch: true,
      fetchImpl: async (url, init) => {
        calls.push({ url, method: init?.method, body: init?.body ? JSON.parse(init.body) : undefined });
        if (shouldFailNext) {
          return { ok: false, status: 500, json: async () => ({ ok: false }) };
        }
        if (url === '/__pui/settings' && init?.method === 'PATCH') {
          return {
            ok: true,
            json: async () => ({
              ok: true,
              settings: mergeSettingsPatch(DEFAULT_SETTINGS, init?.body ? JSON.parse(init.body).patch : {}),
            }),
          };
        }
        return {
          ok: true,
          json: async () => ({ ok: true, settings: DEFAULT_SETTINGS }),
        };
      },
    });

    assert.equal(store.getSnapshot().resolvedLanguage, 'zh-CN');
    assert.equal(store.getSnapshot().settings.composerWorkingBeamPalette, 'aurora');
    assert.equal(store.getSnapshot().settings.effortMotion, 'fast');
    assert.equal(store.getSnapshot().settings.effortStartColor, '#113355');
    assert.equal(store.getSnapshot().settings.effortEffectTwinkle, true);
    assert.equal(dom.window.localStorage.getItem(LEGACY_EFFORT_STORAGE_KEY), null);
    assert.equal(dom.window.localStorage.getItem(LEGACY_EFFORT_HINT_KEY), null);

    // Sync from host preserves migrated legacy patch and pushes it up (without calling update check automatically)
    await store.syncFromHost();
    assert.equal(calls.some((c) => c.method === 'PATCH' && c.body?.patch?.effortMotion === 'fast'), true);
    assert.equal(calls.some((c) => c.url === '/__pui/version/check'), false);

    // Manual update check updates store snapshot cleanly
    await store.checkForUpdates();
    assert.equal(calls.some((c) => c.url === '/__pui/version/check'), true);
    assert.equal(store.getSnapshot().checkingUpdate, false);
    assert.equal(store.getSnapshot().updateCheck?.ok, true);

    store.setBeamPreview(true);
    store.setSidebarBeamPreview(true);
    assert.equal(store.getSnapshot().beamPreview, true);
    assert.equal(store.getSnapshot().sidebarBeamPreview, true);

    await store.update({ animationFps: 60 });
    assert.equal(store.getSnapshot().settings.animationFps, 60);
    assert.equal(calls.at(-1)?.url, '/__pui/settings');
    assert.equal(JSON.parse(dom.window.localStorage.getItem(SETTINGS_STORAGE_KEY)).animationFps, 60);

    shouldFailNext = true;
    await store.update({ pinOverview: true });
    assert.equal(store.getSnapshot().settings.pinOverview, true);
    assert.ok(store.getSnapshot().error);

    shouldFailNext = false;
    await store.resetGroup('effects');
    assert.equal(store.getSnapshot().error, null);
    assert.equal(store.getSnapshot().beamPreview, false);
    assert.equal(store.getSnapshot().sidebarBeamPreview, false);

    dom.window.document.documentElement.lang = 'en-US';
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(store.getSnapshot().resolvedLanguage, 'en');

    store.dispose();
  } finally {
    globalThis.window = prevGlobals.window;
    globalThis.document = prevGlobals.document;
    if (prevGlobals.navigatorDesc) {
      Object.defineProperty(globalThis, 'navigator', prevGlobals.navigatorDesc);
    }
    globalThis.MutationObserver = prevGlobals.MutationObserver;
    dom.window.close();
  }
});

test('version utilities, schema migrations, update checker, and /__pui/version routes work cleanly', async () => {
  const pkg = JSON.parse(readFileSync(path.resolve('package.json'), 'utf8'));
  assert.equal(PLUGIN_VERSION, pkg.version);
  assert.equal(PLUGIN_VERSION, '0.1.0');
  assert.equal(isValidSemver(PLUGIN_VERSION), true);
  assert.equal(isValidSemver('not-semver'), false);

  assert.equal(parseSemver('v0.1.0-rc.2+build9')?.raw, '0.1.0-rc.2');
  assert.equal(compareSemver('0.1.0-alpha.1', '0.1.0-alpha.2'), -1);
  assert.equal(compareSemver('0.1.0-rc.1', '0.1.0'), -1);
  assert.equal(compareSemver('0.2.0', '0.1.9'), 1);
  assert.equal(compareSemver('1.0.0', '0.10.0'), 1);
  assert.equal(isUpdateAvailable('0.1.0', '0.1.0'), false);
  assert.equal(isUpdateAvailable('0.1.0', '0.2.0'), true);
  assert.equal(isUpdateAvailable('0.2.0-rc.1', '0.2.0'), true);
  assert.equal(isUpdateAvailable('0.2.0', '0.2.0-rc.1'), false);

  assert.equal(
    buildReleaseTarballUrl('0.2.0'),
    'https://github.com/SuGod/dsh-power-ui/releases/download/v0.2.0/dsh-power-ui-0.2.0.tgz',
  );
  assert.match(
    buildCliUpgradeCommand('https://github.com/SuGod/dsh-power-ui/releases/download/v0.2.0/dsh-power-ui-0.2.0.tgz'),
    /^dsh plugin --profile web remove dsh-power-ui && dsh plugin --profile web add https:\/\//,
  );
  assert.equal(sanitizeHttpsUrl('javascript:alert(1)'), 'https://github.com/SuGod/dsh-power-ui/releases');
  assert.equal(sanitizeHttpsUrl('https://github.com/SuGod/dsh-power-ui/releases/tag/v0.2.0'), 'https://github.com/SuGod/dsh-power-ui/releases/tag/v0.2.0');

  // Schema migration v0 -> v1 preserves valid keys, migrates legacy keys, strips retired keys
  const migrated = migratePersistedSettings({
    composerWorkingBeam: true,
    composerWorkingBeamPalette: 'quota',
    composerQuotaHalo: true,
    composerHideVoiceButton: true,
    language: 'en',
    motion: 'fast',
    pinOverview: true,
  });
  assert.equal(migrated.migrated, true);
  assert.equal(migrated.previousSchemaVersion, 0);
  assert.equal(migrated.schemaVersion, SETTINGS_SCHEMA_VERSION);
  assert.equal(migrated.downgradedFromFutureSchema, false);
  assert.equal(migrated.settings.composerWorkingBeam, true);
  assert.equal(migrated.settings.composerWorkingBeamPalette, 'gemini');
  assert.equal(migrated.settings.effortMotion, 'fast');
  assert.equal(migrated.settings.pinOverview, true);
  assert.equal(Object.keys(migrated.settings).length, 37);

  // Future schema (downgrade tolerance) fails open while keeping compatible keys
  const futureDoc = migratePersistedSettings({
    $schemaVersion: 99,
    $pluginVersion: '9.0.0',
    settings: {
      animationFps: 30,
      futureExperimentalFlag: true,
    },
  });
  assert.equal(futureDoc.downgradedFromFutureSchema, true);
  assert.equal(futureDoc.previousPluginVersion, '9.0.0');
  assert.equal(futureDoc.settings.animationFps, 30);

  const serializedDoc = serializeSettingsDocument(DEFAULT_SETTINGS, PLUGIN_VERSION);
  assert.equal(serializedDoc.$schemaVersion, SETTINGS_SCHEMA_VERSION);
  assert.equal(serializedDoc.$pluginVersion, PLUGIN_VERSION);

  // Update checker & host /__pui/version* routes
  const dir = createTempDir();
  try {
    const store = createSettingsStore(path.join(dir, 'settings.json'));
    let remoteCalls = 0;
    let mockMode = 'update';
    const checker = createUpdateChecker({
      currentVersion: '0.1.0',
      getMigrationInfo: () => store.getMigrationInfo(),
      fetchImpl: async (url) => {
        remoteCalls += 1;
        if (mockMode === 'timeout') {
          const err = new Error('Timed out');
          err.name = 'TimeoutError';
          throw err;
        }
        if (mockMode === 'ratelimit-fallback') {
          if (String(url).includes('api.github.com')) {
            return { status: 403, ok: false, json: async () => ({}) };
          }
          return {
            status: 200,
            ok: true,
            url: 'https://github.com/SuGod/dsh-power-ui/releases/tag/v0.3.0',
          };
        }
        if (mockMode === 'ratelimit') {
          return { status: 429, ok: false, json: async () => ({}) };
        }
        return {
          status: 200,
          ok: true,
          json: async () => ({
            tag_name: 'v0.2.0',
            html_url: 'https://github.com/SuGod/dsh-power-ui/releases/tag/v0.2.0',
            published_at: '2026-12-20T00:00:00Z',
            assets: [
              {
                name: 'dsh-power-ui-0.2.0.tgz',
                browser_download_url: 'https://github.com/SuGod/dsh-power-ui/releases/download/v0.2.0/dsh-power-ui-0.2.0.tgz',
              },
            ],
          }),
        };
      },
    });

    const handler = createRoutesHandler({ store, updateChecker: checker, requireOwner: true });
    const owner = { principal: { kind: 'owner' } };

    // GET /__pui/version does NOT trigger remote fetch
    const verPair = createMockHttpPair({ method: 'GET', url: '/__pui/version' });
    await handler(verPair.req, verPair.res, owner);
    const verRes = await verPair.done;
    assert.equal(verRes.status, 200);
    assert.equal(verRes.json().version, '0.1.0');
    assert.equal(verRes.json().schemaVersion, SETTINGS_SCHEMA_VERSION);
    assert.equal(remoteCalls, 0);

    // Concurrent GET /__pui/version/check deduplicates into single upstream call
    const [chk1, chk2] = [
      createMockHttpPair({ method: 'GET', url: '/__pui/version/check' }),
      createMockHttpPair({ method: 'GET', url: '/__pui/version/check' }),
    ];
    await Promise.all([
      handler(chk1.req, chk1.res, owner),
      handler(chk2.req, chk2.res, owner),
    ]);
    const chkRes1 = await chk1.done;
    const chkRes2 = await chk2.done;
    assert.equal(chkRes1.status, 200);
    assert.equal(chkRes1.json().updateAvailable, true);
    assert.equal(chkRes1.json().latestVersion, '0.2.0');
    assert.equal(chkRes2.json().latestVersion, '0.2.0');
    assert.equal(remoteCalls, 1);

    mockMode = 'timeout';
    const timeoutPair = createMockHttpPair({ method: 'GET', url: '/__pui/version/check' });
    await handler(timeoutPair.req, timeoutPair.res, owner);
    const timeoutRes = await timeoutPair.done;
    assert.equal(timeoutRes.status, 504);
    assert.equal(timeoutRes.json().code, 'UPDATE_CHECK_TIMEOUT');

    mockMode = 'ratelimit';
    const limitPair = createMockHttpPair({ method: 'GET', url: '/__pui/version/check' });
    await handler(limitPair.req, limitPair.res, owner);
    const limitRes = await limitPair.done;
    assert.equal(limitRes.status, 429);
    assert.equal(limitRes.json().code, 'RATE_LIMITED');

    mockMode = 'ratelimit-fallback';
    const fallbackPair = createMockHttpPair({ method: 'GET', url: '/__pui/version/check' });
    await handler(fallbackPair.req, fallbackPair.res, owner);
    const fallbackRes = await fallbackPair.done;
    assert.equal(fallbackRes.status, 200);
    assert.equal(fallbackRes.json().updateAvailable, true);
    assert.equal(fallbackRes.json().latestVersion, '0.3.0');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
