/**
 * Shared configuration schema, defaults, boundary normalization, and partial reset helpers
 * for `dsh-power-ui` (shared by host store, client store, and node:test suites).
 */

export type LanguageSetting = 'auto' | 'zh-CN' | 'en';
export type AnimationFps = 15 | 24 | 30 | 45 | 60 | 0;
export type ComposerBeamPalette = 'gemini' | 'aurora' | 'colorful' | 'neon' | 'accent';
export type SidebarBeamStyle = 'sweep' | 'pulse-inner' | 'pulse-outside';
export type SidebarBeamPalette = 'sync' | ComposerBeamPalette;
export type QuotaHaloWindow = 'auto' | 'weekly' | '5h';
export type QuotaHaloTone = 'semantic' | 'monochrome';
export type SidebarProjectLimit = 0 | 1 | 2 | 3 | 4 | 5 | 10 | -1;
export type SettingsResetGroup = 'effects' | 'sidebar' | 'all';

export interface PowerUiSettings {
  // Base controls
  enabled: boolean;
  language: LanguageSetting;

  // Beams & halos (beams-effects)
  animationFps: AnimationFps;
  composerWorkingBeam: boolean;
  composerWorkingBeamPalette: ComposerBeamPalette;
  composerWorkingBeamSpeed: number;
  composerWorkingBeamThickness: number;
  /** Reserved budget/quota extension keys (hidden in UI until a BudgetProvider is attached). */
  composerQuotaHalo: boolean;
  composerQuotaHaloWindow: QuotaHaloWindow;
  composerQuotaHaloTone: QuotaHaloTone;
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
  composerHideVoiceButton: boolean;
}

export const LANGUAGE_OPTIONS = ['auto', 'zh-CN', 'en'] as const satisfies readonly LanguageSetting[];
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
export const QUOTA_HALO_WINDOWS = ['auto', 'weekly', '5h'] as const satisfies readonly QuotaHaloWindow[];
export const QUOTA_HALO_TONES = ['semantic', 'monochrome'] as const satisfies readonly QuotaHaloTone[];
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

export const BEAM_SCALE_MIN = 25;
export const BEAM_SCALE_MAX = 200;
export const BEAM_SCALE_STEP = 5;

export const DEFAULT_SETTINGS: Readonly<PowerUiSettings> = Object.freeze({
  enabled: true,
  language: 'auto',

  animationFps: 0,
  composerWorkingBeam: false,
  composerWorkingBeamPalette: 'gemini',
  composerWorkingBeamSpeed: 100,
  composerWorkingBeamThickness: 100,
  composerQuotaHalo: false,
  composerQuotaHaloWindow: 'auto',
  composerQuotaHaloTone: 'semantic',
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
  composerHideVoiceButton: false,
});

export const BEAMS_EFFECTS_RESET_KEYS = [
  'animationFps',
  'composerWorkingBeam',
  'composerWorkingBeamPalette',
  'composerWorkingBeamSpeed',
  'composerWorkingBeamThickness',
  'composerQuotaHalo',
  'composerQuotaHaloWindow',
  'composerQuotaHaloTone',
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
  'composerHideVoiceButton',
] as const satisfies readonly (keyof PowerUiSettings)[];

export const ALL_SETTING_KEYS = Object.keys(DEFAULT_SETTINGS) as readonly (keyof PowerUiSettings)[];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isOneOf<T extends string | number>(value: unknown, allowed: readonly T[]): value is T {
  return allowed.includes(value as T);
}

function normalizeBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/** Clamps beam speed/thickness percentages into the integer [25, 200] interval. */
export function clampBeamScale(value: unknown, fallback = 100): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(BEAM_SCALE_MIN, Math.min(BEAM_SCALE_MAX, Math.round(value)));
}

function normalizeComposerPalette(value: unknown): ComposerBeamPalette {
  // Without an external BudgetProvider, legacy 'quota' gracefully falls back to 'gemini'.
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
    language: isOneOf(raw.language, LANGUAGE_OPTIONS) ? raw.language : DEFAULT_SETTINGS.language,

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
    composerQuotaHalo: normalizeBoolean(raw.composerQuotaHalo, DEFAULT_SETTINGS.composerQuotaHalo),
    composerQuotaHaloWindow: isOneOf(raw.composerQuotaHaloWindow, QUOTA_HALO_WINDOWS)
      ? raw.composerQuotaHaloWindow
      : DEFAULT_SETTINGS.composerQuotaHaloWindow,
    composerQuotaHaloTone: isOneOf(raw.composerQuotaHaloTone, QUOTA_HALO_TONES)
      ? raw.composerQuotaHaloTone
      : DEFAULT_SETTINGS.composerQuotaHaloTone,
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
    composerHideVoiceButton: normalizeBoolean(
      raw.composerHideVoiceButton,
      DEFAULT_SETTINGS.composerHideVoiceButton,
    ),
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
    const isExplicitDefault =
      candidate === defaultVal ||
      (key === 'composerWorkingBeamPalette' && candidate === 'quota') ||
      (key === 'sidebarRunningBeamPalette' && candidate === 'quota') ||
      (typeof candidate === 'number' &&
        Number.isFinite(candidate) &&
        (key === 'composerWorkingBeamSpeed' ||
          key === 'composerWorkingBeamThickness' ||
          key === 'sidebarRunningBeamSpeed'));
    if (probed[key] !== defaultVal || isExplicitDefault) {
      merged[key] = probed[key];
    }
  }
  return normalizeSettings(merged);
}

/** Resets either `effects`, `sidebar`, or `all` settings back to `DEFAULT_SETTINGS`. */
export function resetSettingsGroup(current: PowerUiSettings, group: SettingsResetGroup): PowerUiSettings {
  if (group === 'all') {
    return { ...DEFAULT_SETTINGS };
  }
  const keys = group === 'effects' ? BEAMS_EFFECTS_RESET_KEYS : BEAMS_SIDEBAR_RESET_KEYS;
  const next: Record<string, unknown> = { ...normalizeSettings(current) };
  for (const key of keys) {
    next[key] = DEFAULT_SETTINGS[key];
  }
  return normalizeSettings(next);
}

/** Fail-open JSON parser for persisted settings files or localStorage cache. */
export function parseSettingsJson(raw: string): PowerUiSettings {
  try {
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
