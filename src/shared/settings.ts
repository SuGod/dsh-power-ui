/**
 * Shared configuration schema, defaults, boundary normalization, and partial reset helpers
 * for `dsh-power-ui` (shared by host store, client store, and node:test suites).
 */

import { PLUGIN_VERSION, isValidSemver } from './version.ts';

export const SETTINGS_SCHEMA_VERSION = 1;

export type AnimationFps = 15 | 24 | 30 | 45 | 60 | 0;
export type ComposerBeamPalette = 'gemini' | 'aurora' | 'colorful' | 'neon' | 'accent';
export type SidebarBeamStyle = 'sweep' | 'pulse-inner' | 'pulse-outside';
export type SidebarBeamPalette = 'sync' | ComposerBeamPalette;
export type SidebarProjectLimit = 0 | 1 | 2 | 3 | 4 | 5 | 10 | -1;

export type EffortMotionMode = 'fast' | 'smooth' | 'quick' | 'full';
export type EffortReachedTicks = 'highlight' | 'dim' | 'hidden';
export type EffortParticleShape = 'dot' | 'diamond' | 'spark' | 'glyph';

export type SettingsResetGroup = 'effects' | 'sidebar' | 'effort' | 'effortAppearance' | 'all';

export interface PowerUiSettings {
  // Base controls
  enabled: boolean;

  // Beams & halos (beams-effects)
  animationFps: AnimationFps;
  composerWorkingBeam: boolean;
  composerWorkingBeamPalette: ComposerBeamPalette;
  composerWorkingBeamSpeed: number;
  composerWorkingBeamThickness: number;
  sidebarRunningBeam: boolean;
  sidebarRunningBeamStyle: SidebarBeamStyle;
  sidebarRunningBeamPalette: SidebarBeamPalette;
  sidebarRunningBeamSpeed: number;
  sidebarHideNativeSpinner: boolean;

  // Sidebar & layout (beams-sidebar)
  sidebarTitleContext: boolean;
  sidebarRunningGroup: boolean;
  sidebarRunningGroupKeepUnread: boolean;
  sidebarRunningGroupKeepRead: boolean;
  sidebarProjectLimit: SidebarProjectLimit;
  taskbarBadge: boolean;
  keepTurnOutline: boolean;
  keepOverviewOpen: boolean;
  pinOverview: boolean;
  composerGitBar: boolean;

  // Reasoning effort slider
  effortMotion: EffortMotionMode;
  effortCarryEffort: boolean;
  effortShowOff: boolean;
  effortWheelTrack: boolean;
  effortReachedTicks: EffortReachedTicks;
  effortComposerBar: boolean;
  effortCustomPalette: boolean;
  effortStartColor: string;
  effortMidColor: string;
  effortEndColor: string;
  effortParticleShape: EffortParticleShape;
  effortParticleGlyph: string;
  effortEffectMeteor: boolean;
  effortEffectDepth: boolean;
  effortEffectTwinkle: boolean;
  effortEffectBurst: boolean;
}

export const ANIMATION_FPS_OPTIONS = [15, 24, 30, 45, 60, 0] as const satisfies readonly AnimationFps[];
export const COMPOSER_BEAM_PALETTES = [
  'gemini',
  'aurora',
  'colorful',
  'neon',
  'accent',
] as const satisfies readonly ComposerBeamPalette[];
export const SIDEBAR_BEAM_STYLES = [
  'sweep',
  'pulse-inner',
  'pulse-outside',
] as const satisfies readonly SidebarBeamStyle[];
export const SIDEBAR_BEAM_PALETTES = [
  'sync',
  'gemini',
  'aurora',
  'colorful',
  'neon',
  'accent',
] as const satisfies readonly SidebarBeamPalette[];
export const SIDEBAR_PROJECT_LIMIT_OPTIONS = [
  0,
  1,
  2,
  3,
  4,
  5,
  10,
  -1,
] as const satisfies readonly SidebarProjectLimit[];

export const EFFORT_MOTION_OPTIONS = [
  'fast',
  'smooth',
  'quick',
  'full',
] as const satisfies readonly EffortMotionMode[];
export const EFFORT_REACHED_TICKS_OPTIONS = [
  'highlight',
  'dim',
  'hidden',
] as const satisfies readonly EffortReachedTicks[];
export const EFFORT_PARTICLE_SHAPES = [
  'dot',
  'diamond',
  'spark',
  'glyph',
] as const satisfies readonly EffortParticleShape[];

export const BEAM_SCALE_MIN = 25;
export const BEAM_SCALE_MAX = 200;
export const BEAM_SCALE_STEP = 5;

export const DEFAULT_SETTINGS: Readonly<PowerUiSettings> = Object.freeze({
  enabled: true,

  animationFps: 0,
  composerWorkingBeam: false,
  composerWorkingBeamPalette: 'gemini',
  composerWorkingBeamSpeed: 100,
  composerWorkingBeamThickness: 100,
  sidebarRunningBeam: false,
  sidebarRunningBeamStyle: 'sweep',
  sidebarRunningBeamPalette: 'sync',
  sidebarRunningBeamSpeed: 100,
  sidebarHideNativeSpinner: true,

  sidebarTitleContext: false,
  sidebarRunningGroup: false,
  sidebarRunningGroupKeepUnread: false,
  sidebarRunningGroupKeepRead: false,
  sidebarProjectLimit: 0,
  taskbarBadge: true,
  keepTurnOutline: true,
  keepOverviewOpen: true,
  pinOverview: false,
  composerGitBar: false,

  effortMotion: 'full',
  effortCarryEffort: true,
  effortShowOff: false,
  effortWheelTrack: false,
  effortReachedTicks: 'hidden',
  effortComposerBar: true,
  effortCustomPalette: false,
  effortStartColor: '#4d93f8',
  effortMidColor: '#9333ea',
  effortEndColor: '#4c1d95',
  effortParticleShape: 'dot',
  effortParticleGlyph: '✦',
  effortEffectMeteor: false,
  effortEffectDepth: false,
  effortEffectTwinkle: false,
  effortEffectBurst: false,
});

export const BEAMS_EFFECTS_RESET_KEYS = [
  'animationFps',
  'composerWorkingBeam',
  'composerWorkingBeamPalette',
  'composerWorkingBeamSpeed',
  'composerWorkingBeamThickness',
  'sidebarRunningBeam',
  'sidebarRunningBeamStyle',
  'sidebarRunningBeamPalette',
  'sidebarRunningBeamSpeed',
  'sidebarHideNativeSpinner',
] as const satisfies readonly (keyof PowerUiSettings)[];

export const BEAMS_SIDEBAR_RESET_KEYS = [
  'sidebarTitleContext',
  'sidebarRunningGroup',
  'sidebarRunningGroupKeepUnread',
  'sidebarRunningGroupKeepRead',
  'sidebarProjectLimit',
  'taskbarBadge',
  'keepTurnOutline',
  'keepOverviewOpen',
  'pinOverview',
  'composerGitBar',
] as const satisfies readonly (keyof PowerUiSettings)[];

export const EFFORT_SLIDER_APPEARANCE_RESET_KEYS = [
  'effortCustomPalette',
  'effortReachedTicks',
  'effortComposerBar',
  'effortStartColor',
  'effortMidColor',
  'effortEndColor',
  'effortParticleShape',
  'effortParticleGlyph',
  'effortEffectMeteor',
  'effortEffectDepth',
  'effortEffectTwinkle',
  'effortEffectBurst',
] as const satisfies readonly (keyof PowerUiSettings)[];

export const EFFORT_SLIDER_RESET_KEYS = [
  'effortMotion',
  'effortCarryEffort',
  'effortShowOff',
  'effortWheelTrack',
  ...EFFORT_SLIDER_APPEARANCE_RESET_KEYS,
] as const satisfies readonly (keyof PowerUiSettings)[];

export const ALL_SETTING_KEYS = Object.keys(DEFAULT_SETTINGS) as readonly (keyof PowerUiSettings)[];

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isOneOf<T extends string | number>(value: unknown, allowed: readonly T[]): value is T {
  return allowed.includes(value as T);
}

function normalizeBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function normalizeHexColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed.toLowerCase() : fallback;
}

/** Normalizes a custom particle glyph to a single grapheme cluster (falling back cleanly on blank input). */
export function normalizeEffortGlyph(value: unknown, fallback = DEFAULT_SETTINGS.effortParticleGlyph): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  const capped = trimmed.slice(0, 32);
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const first = new Intl.Segmenter().segment(capped)[Symbol.iterator]().next().value;
    if (first?.segment) return first.segment;
  }
  const firstCodePoint = Array.from(capped)[0];
  return firstCodePoint || fallback;
}

/** Clamps beam speed/thickness percentages into the integer [25, 200] interval. */
export function clampBeamScale(value: unknown, fallback = 100): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(BEAM_SCALE_MIN, Math.min(BEAM_SCALE_MAX, Math.round(value)));
}

function normalizeComposerPalette(value: unknown): ComposerBeamPalette {
  if (value === 'quota') return DEFAULT_SETTINGS.composerWorkingBeamPalette;
  return isOneOf(value, COMPOSER_BEAM_PALETTES) ? value : DEFAULT_SETTINGS.composerWorkingBeamPalette;
}

function normalizeSidebarPalette(value: unknown): SidebarBeamPalette {
  if (value === 'quota') return DEFAULT_SETTINGS.sidebarRunningBeamPalette;
  return isOneOf(value, SIDEBAR_BEAM_PALETTES) ? value : DEFAULT_SETTINGS.sidebarRunningBeamPalette;
}

/**
 * Validates and normalizes an untrusted settings object into a complete `PowerUiSettings` snapshot.
 * Invalid fields individually fall back to `DEFAULT_SETTINGS`.
 */
export function normalizeSettings(input: unknown): PowerUiSettings {
  const raw = isPlainRecord(input) ? input : {};

  return {
    enabled: normalizeBoolean(raw.enabled, DEFAULT_SETTINGS.enabled),

    animationFps: isOneOf(raw.animationFps, ANIMATION_FPS_OPTIONS)
      ? raw.animationFps
      : DEFAULT_SETTINGS.animationFps,
    composerWorkingBeam: normalizeBoolean(raw.composerWorkingBeam, DEFAULT_SETTINGS.composerWorkingBeam),
    composerWorkingBeamPalette: normalizeComposerPalette(raw.composerWorkingBeamPalette),
    composerWorkingBeamSpeed: clampBeamScale(
      raw.composerWorkingBeamSpeed,
      DEFAULT_SETTINGS.composerWorkingBeamSpeed,
    ),
    composerWorkingBeamThickness: clampBeamScale(
      raw.composerWorkingBeamThickness,
      DEFAULT_SETTINGS.composerWorkingBeamThickness,
    ),
    sidebarRunningBeam: normalizeBoolean(raw.sidebarRunningBeam, DEFAULT_SETTINGS.sidebarRunningBeam),
    sidebarRunningBeamStyle: isOneOf(raw.sidebarRunningBeamStyle, SIDEBAR_BEAM_STYLES)
      ? raw.sidebarRunningBeamStyle
      : DEFAULT_SETTINGS.sidebarRunningBeamStyle,
    sidebarRunningBeamPalette: normalizeSidebarPalette(raw.sidebarRunningBeamPalette),
    sidebarRunningBeamSpeed: clampBeamScale(
      raw.sidebarRunningBeamSpeed,
      DEFAULT_SETTINGS.sidebarRunningBeamSpeed,
    ),
    sidebarHideNativeSpinner: normalizeBoolean(
      raw.sidebarHideNativeSpinner,
      DEFAULT_SETTINGS.sidebarHideNativeSpinner,
    ),

    sidebarTitleContext: normalizeBoolean(raw.sidebarTitleContext, DEFAULT_SETTINGS.sidebarTitleContext),
    sidebarRunningGroup: normalizeBoolean(raw.sidebarRunningGroup, DEFAULT_SETTINGS.sidebarRunningGroup),
    sidebarRunningGroupKeepUnread: normalizeBoolean(
      raw.sidebarRunningGroupKeepUnread,
      DEFAULT_SETTINGS.sidebarRunningGroupKeepUnread,
    ),
    sidebarRunningGroupKeepRead: normalizeBoolean(
      raw.sidebarRunningGroupKeepRead,
      DEFAULT_SETTINGS.sidebarRunningGroupKeepRead,
    ),
    sidebarProjectLimit: isOneOf(raw.sidebarProjectLimit, SIDEBAR_PROJECT_LIMIT_OPTIONS)
      ? raw.sidebarProjectLimit
      : DEFAULT_SETTINGS.sidebarProjectLimit,
    taskbarBadge: normalizeBoolean(raw.taskbarBadge, DEFAULT_SETTINGS.taskbarBadge),
    keepTurnOutline: normalizeBoolean(raw.keepTurnOutline, DEFAULT_SETTINGS.keepTurnOutline),
    keepOverviewOpen: normalizeBoolean(raw.keepOverviewOpen, DEFAULT_SETTINGS.keepOverviewOpen),
    pinOverview: normalizeBoolean(raw.pinOverview, DEFAULT_SETTINGS.pinOverview),
    composerGitBar: normalizeBoolean(raw.composerGitBar, DEFAULT_SETTINGS.composerGitBar),

    effortMotion: isOneOf(raw.effortMotion, EFFORT_MOTION_OPTIONS)
      ? raw.effortMotion
      : DEFAULT_SETTINGS.effortMotion,
    effortCarryEffort: normalizeBoolean(raw.effortCarryEffort, DEFAULT_SETTINGS.effortCarryEffort),
    effortShowOff: normalizeBoolean(raw.effortShowOff, DEFAULT_SETTINGS.effortShowOff),
    effortWheelTrack: normalizeBoolean(raw.effortWheelTrack, DEFAULT_SETTINGS.effortWheelTrack),
    effortReachedTicks: isOneOf(raw.effortReachedTicks, EFFORT_REACHED_TICKS_OPTIONS)
      ? raw.effortReachedTicks
      : DEFAULT_SETTINGS.effortReachedTicks,
    effortComposerBar: normalizeBoolean(raw.effortComposerBar, DEFAULT_SETTINGS.effortComposerBar),
    effortCustomPalette: normalizeBoolean(raw.effortCustomPalette, DEFAULT_SETTINGS.effortCustomPalette),
    effortStartColor: normalizeHexColor(raw.effortStartColor, DEFAULT_SETTINGS.effortStartColor),
    effortMidColor: normalizeHexColor(raw.effortMidColor, DEFAULT_SETTINGS.effortMidColor),
    effortEndColor: normalizeHexColor(raw.effortEndColor, DEFAULT_SETTINGS.effortEndColor),
    effortParticleShape: isOneOf(raw.effortParticleShape, EFFORT_PARTICLE_SHAPES)
      ? raw.effortParticleShape
      : DEFAULT_SETTINGS.effortParticleShape,
    effortParticleGlyph: normalizeEffortGlyph(raw.effortParticleGlyph, DEFAULT_SETTINGS.effortParticleGlyph),
    effortEffectMeteor: normalizeBoolean(raw.effortEffectMeteor, DEFAULT_SETTINGS.effortEffectMeteor),
    effortEffectDepth: normalizeBoolean(raw.effortEffectDepth, DEFAULT_SETTINGS.effortEffectDepth),
    effortEffectTwinkle: normalizeBoolean(raw.effortEffectTwinkle, DEFAULT_SETTINGS.effortEffectTwinkle),
    effortEffectBurst: normalizeBoolean(raw.effortEffectBurst, DEFAULT_SETTINGS.effortEffectBurst),
  };
}

/**
 * Safely merges a partial patch into a normalized settings snapshot, ignoring unknown keys.
 * When a field in `patch` has an invalid value, the existing valid value in `current` is kept.
 */
export function mergeSettingsPatch(current: PowerUiSettings, patch: unknown): PowerUiSettings {
  if (!isPlainRecord(patch)) {
    return normalizeSettings(current);
  }
  const merged: Record<string, unknown> = { ...current };
  for (const key of ALL_SETTING_KEYS) {
    if (!Object.hasOwn(patch, key)) continue;
    const candidate = patch[key];
    // Validate candidate against a baseline where current[key] differs only if candidate is valid:
    const probed = normalizeSettings({ ...DEFAULT_SETTINGS, [key]: candidate });
    const defaultVal = DEFAULT_SETTINGS[key];
    const isExplicitValidDefault =
      candidate === defaultVal ||
      (key === 'composerWorkingBeamPalette' && candidate === 'quota') ||
      (key === 'sidebarRunningBeamPalette' && candidate === 'quota') ||
      (typeof candidate === 'number' &&
        Number.isFinite(candidate) &&
        (key === 'composerWorkingBeamSpeed' ||
          key === 'composerWorkingBeamThickness' ||
          key === 'sidebarRunningBeamSpeed')) ||
      ((key === 'effortStartColor' || key === 'effortMidColor' || key === 'effortEndColor') &&
        typeof candidate === 'string' &&
        HEX_COLOR_RE.test(candidate.trim())) ||
      (key === 'effortParticleGlyph' && typeof candidate === 'string' && candidate.trim().length > 0);
    if (probed[key] !== defaultVal || isExplicitValidDefault) {
      merged[key] = probed[key];
    }
  }
  return normalizeSettings(merged);
}

/** Resets a named settings group (`effects`, `sidebar`, `effort`, `effortAppearance`, or `all`) back to defaults. */
export function resetSettingsGroup(current: PowerUiSettings, group: SettingsResetGroup): PowerUiSettings {
  if (group === 'all') {
    return { ...DEFAULT_SETTINGS };
  }
  const keys =
    group === 'effects'
      ? BEAMS_EFFECTS_RESET_KEYS
      : group === 'sidebar'
        ? BEAMS_SIDEBAR_RESET_KEYS
        : group === 'effortAppearance'
          ? EFFORT_SLIDER_APPEARANCE_RESET_KEYS
          : EFFORT_SLIDER_RESET_KEYS;
  const next: Record<string, unknown> = { ...normalizeSettings(current) };
  for (const key of keys) {
    next[key] = DEFAULT_SETTINGS[key];
  }
  return normalizeSettings(next);
}

const LEGACY_EFFORT_KEY_MAP: Readonly<Record<string, keyof PowerUiSettings>> = {
  motion: 'effortMotion',
  carryEffort: 'effortCarryEffort',
  showOff: 'effortShowOff',
  wheelTrack: 'effortWheelTrack',
  reachedTicks: 'effortReachedTicks',
  composerBar: 'effortComposerBar',
  customPalette: 'effortCustomPalette',
  startColor: 'effortStartColor',
  midColor: 'effortMidColor',
  endColor: 'effortEndColor',
  particleShape: 'effortParticleShape',
  particleGlyph: 'effortParticleGlyph',
  effectMeteor: 'effortEffectMeteor',
  effectDepth: 'effortEffectDepth',
  effectTwinkle: 'effortEffectTwinkle',
  effectBurst: 'effortEffectBurst',
};

/**
 * Extracts and validates legacy effort-slider settings from `localStorage['dsh-power-ui.settings']`
 * into a `Partial<PowerUiSettings>` patch for one-time migration into the unified host store.
 */
export function extractLegacyEffortPatch(raw: unknown): Partial<PowerUiSettings> | null {
  if (!isPlainRecord(raw)) return null;
  const candidate: Record<string, unknown> = {};
  let hasAny = false;
  for (const [legacyKey, targetKey] of Object.entries(LEGACY_EFFORT_KEY_MAP)) {
    if (Object.hasOwn(raw, legacyKey)) {
      candidate[targetKey] = raw[legacyKey];
      hasAny = true;
    }
  }
  if (!hasAny) return null;
  const normalized = mergeSettingsPatch({ ...DEFAULT_SETTINGS }, candidate);
  const patch: Record<string, unknown> = {};
  for (const targetKey of Object.keys(candidate) as Array<keyof PowerUiSettings>) {
    patch[targetKey] = normalized[targetKey];
  }
  return patch as Partial<PowerUiSettings>;
}

/** Fail-open JSON parser for persisted settings files or localStorage cache. */
export function parseSettingsJson(raw: string): PowerUiSettings {
  try {
    return migratePersistedSettings(JSON.parse(raw)).settings;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export interface SettingsMigrationResult {
  readonly settings: PowerUiSettings;
  readonly schemaVersion: number;
  readonly previousSchemaVersion: number;
  readonly previousPluginVersion: string | null;
  readonly migrated: boolean;
  readonly downgradedFromFutureSchema: boolean;
}

const REMOVED_LEGACY_KEYS = [
  'language',
  'composerQuotaHalo',
  'composerQuotaHaloWindow',
  'composerQuotaHaloTone',
  'composerHideVoiceButton',
] as const;

/**
 * Migrates a persisted settings document (either unversioned schema-0 JSON or versioned JSON
 * containing `$schemaVersion` / `$pluginVersion`) onto the current `SETTINGS_SCHEMA_VERSION`.
 * Preserves unknown future keys from breaking valid fields while stripping retired keys cleanly.
 */
export function migratePersistedSettings(
  rawInput: unknown,
  baseline: PowerUiSettings = DEFAULT_SETTINGS,
): SettingsMigrationResult {
  if (!isPlainRecord(rawInput)) {
    return {
      settings: normalizeSettings(baseline),
      schemaVersion: SETTINGS_SCHEMA_VERSION,
      previousSchemaVersion: 0,
      previousPluginVersion: null,
      migrated: false,
      downgradedFromFutureSchema: false,
    };
  }

  // Support both flat (`{ $schemaVersion, ...settings }`) and envelope (`{ schemaVersion, settings: { ... } }`) shapes.
  const nestedSettings = isPlainRecord(rawInput.settings) ? rawInput.settings : null;
  const sourceRecord: Record<string, unknown> = nestedSettings ? { ...nestedSettings } : { ...rawInput };

  const rawSchema =
    typeof rawInput.$schemaVersion === 'number' && Number.isInteger(rawInput.$schemaVersion) && rawInput.$schemaVersion >= 0
      ? rawInput.$schemaVersion
      : typeof rawInput.schemaVersion === 'number' && Number.isInteger(rawInput.schemaVersion) && rawInput.schemaVersion >= 0
        ? rawInput.schemaVersion
        : 0;

  const rawPluginVer =
    typeof rawInput.$pluginVersion === 'string' && isValidSemver(rawInput.$pluginVersion)
      ? rawInput.$pluginVersion.trim()
      : typeof rawInput.pluginVersion === 'string' && isValidSemver(rawInput.pluginVersion)
        ? rawInput.pluginVersion.trim()
        : null;

  let migrated = rawSchema < SETTINGS_SCHEMA_VERSION || nestedSettings !== null;

  // Step 0 -> 1: Extract any unprefixed legacy effort keys, retire removed keys, normalize `'quota'` palettes.
  if (rawSchema < 1) {
    const legacyEffort = extractLegacyEffortPatch(sourceRecord);
    if (legacyEffort) {
      for (const [k, v] of Object.entries(legacyEffort)) {
        if (!Object.hasOwn(sourceRecord, k)) {
          sourceRecord[k] = v;
        }
      }
      migrated = true;
    }
    for (const retiredKey of REMOVED_LEGACY_KEYS) {
      if (Object.hasOwn(sourceRecord, retiredKey)) {
        delete sourceRecord[retiredKey];
        migrated = true;
      }
    }
    if (sourceRecord.composerWorkingBeamPalette === 'quota' || sourceRecord.sidebarRunningBeamPalette === 'quota') {
      migrated = true;
    }
  }

  const normalized = mergeSettingsPatch(baseline, sourceRecord);

  return {
    settings: normalized,
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    previousSchemaVersion: rawSchema,
    previousPluginVersion: rawPluginVer,
    migrated,
    downgradedFromFutureSchema: rawSchema > SETTINGS_SCHEMA_VERSION,
  };
}

export interface PersistedSettingsDocument extends PowerUiSettings {
  readonly $schemaVersion: number;
  readonly $pluginVersion: string;
}

/** Formats a normalized settings snapshot with version metadata for atomic disk persistence. */
export function serializeSettingsDocument(
  settings: PowerUiSettings,
  pluginVersion = PLUGIN_VERSION,
): PersistedSettingsDocument {
  return {
    $schemaVersion: SETTINGS_SCHEMA_VERSION,
    $pluginVersion: pluginVersion,
    ...normalizeSettings(settings),
  };
}
