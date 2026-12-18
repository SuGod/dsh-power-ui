/**
 * Pure palette definitions and CSS color-stop expansion for WebGL SDF beams,
 * SVG fallbacks, sidebar beam layers, and inline Settings stage previews.
 */

import type { ComposerBeamPalette, SidebarBeamPalette } from './settings.ts';

export type GlColorStop = readonly [number, number, number, number];

export const BEAM_PALETTE_HEX: Readonly<Record<Exclude<ComposerBeamPalette, 'accent'>, readonly string[]>> = Object.freeze({
  gemini: Object.freeze(['#4285F4', '#9B72CB', '#EB4335', '#FA8C33', '#FABC05', '#34A853']),
  aurora: Object.freeze(['#29E09E', '#26BDFA', '#7561FA', '#DB70FA']),
  colorful: Object.freeze(['#33D170', '#2E94F2', '#AD57F2', '#FA57A3', '#FA9E38']),
  neon: Object.freeze(['#00D6FA', '#4766FF', '#D133FA', '#FA3394']),
});

export const BEAM_PALETTE_GL = Object.freeze({
  gemini: Object.freeze([
    [0.26, 0.52, 0.96, 1],
    [0.61, 0.45, 0.80, 1],
    [0.92, 0.26, 0.21, 1],
    [0.98, 0.55, 0.20, 1],
    [0.98, 0.74, 0.02, 1],
    [0.20, 0.66, 0.33, 1],
  ] as readonly GlColorStop[]),
  aurora: Object.freeze([
    [0.16, 0.88, 0.62, 1],
    [0.15, 0.74, 0.98, 1],
    [0.46, 0.38, 0.98, 1],
    [0.86, 0.44, 0.98, 1],
  ] as readonly GlColorStop[]),
  colorful: Object.freeze([
    [0.20, 0.82, 0.44, 1],
    [0.18, 0.58, 0.95, 1],
    [0.68, 0.34, 0.95, 1],
    [0.98, 0.34, 0.64, 1],
    [0.98, 0.62, 0.22, 1],
  ] as readonly GlColorStop[]),
  neon: Object.freeze([
    [0.00, 0.84, 0.98, 1],
    [0.28, 0.40, 1.00, 1],
    [0.82, 0.20, 0.98, 1],
    [0.98, 0.20, 0.58, 1],
  ] as readonly GlColorStop[]),
}) satisfies Readonly<Record<Exclude<ComposerBeamPalette, 'accent'>, readonly GlColorStop[]>>;

export const ACCENT_FALLBACK_HEX = '#4D6BFE';

/**
 * DSH's `--dsw-alias-brand-primary` is the high-contrast ink/on-brand colour
 * (black in light theme, white in dark). The real DeepSeek accent is
 * `--dsw-alias-state-business-primary`; prefer it and keep brand-primary only
 * as a legacy fallback.
 */
export const ACCENT_CSS_TOKEN = `var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, ${ACCENT_FALLBACK_HEX}))`;

export const ACCENT_CSS_COLORS: readonly string[] = Object.freeze([
  ACCENT_CSS_TOKEN,
  `color-mix(in srgb, ${ACCENT_CSS_TOKEN} 72%, white)`,
  ACCENT_CSS_TOKEN,
]);

export const WAITING_PALETTE_HEX: readonly string[] = Object.freeze([
  '#D97706',
  '#F59E0B',
  '#FCD34D',
  '#FCD34D',
  '#F59E0B',
  '#D97706',
]);

export const WAITING_PALETTE_GL: readonly GlColorStop[] = Object.freeze([
  [0.85, 0.47, 0.02, 1],
  [0.96, 0.62, 0.04, 1],
  [0.99, 0.83, 0.30, 1],
  [0.99, 0.83, 0.30, 1],
  [0.96, 0.62, 0.04, 1],
  [0.85, 0.47, 0.02, 1],
] as readonly GlColorStop[]);

/** Expands 1..N palette colors into exactly 6 evenly interpolated CSS stops (`--dsh-pui-stop-0..5`). */
export function expandPaletteStops(colors: readonly string[]): readonly string[] {
  if (colors.length === 0) {
    return [...BEAM_PALETTE_HEX.gemini];
  }
  if (colors.length === 1) {
    const single = colors[0]!;
    return [single, single, single, single, single, single];
  }
  return Array.from({ length: 6 }, (_, i) => {
    const pos = (i * (colors.length - 1)) / 5;
    const lo = Math.floor(pos);
    const hi = Math.min(colors.length - 1, lo + 1);
    const frac = pos - lo;
    const loColor = colors[lo]!;
    const hiColor = colors[hi]!;
    if (lo === hi || frac < 0.001) return loColor;
    if (frac > 0.999) return hiColor;
    const hiPct = Math.round(frac * 100);
    return `color-mix(in srgb, ${loColor} ${100 - hiPct}%, ${hiColor} ${hiPct}%)`;
  });
}

/** Builds a 4-stop WebGL accent palette from a normalized `[r, g, b]` tuple in `[0, 1]`. */
export function buildAccentGlPalette(rgb: readonly [number, number, number]): readonly GlColorStop[] {
  const [r, g, b] = rgb;
  const hiR = Math.min(1, r * 1.18 + 0.12);
  const hiG = Math.min(1, g * 1.18 + 0.12);
  const hiB = Math.min(1, b * 1.18 + 0.12);
  return [
    [r, g, b, 0.32],
    [r, g, b, 1],
    [hiR, hiG, hiB, 1],
    [r, g, b, 0.32],
  ];
}

export function resolveEffectiveSidebarPalette(
  sidebarPalette: SidebarBeamPalette,
  composerPalette: ComposerBeamPalette,
): ComposerBeamPalette {
  return sidebarPalette === 'sync' ? composerPalette : sidebarPalette;
}

export function getPaletteCssStops(paletteKey: ComposerBeamPalette): readonly string[] {
  if (paletteKey === 'accent') {
    return expandPaletteStops(ACCENT_CSS_COLORS);
  }
  return expandPaletteStops(BEAM_PALETTE_HEX[paletteKey]);
}

export function getPaletteSwatch(paletteKey: ComposerBeamPalette): string {
  switch (paletteKey) {
    case 'gemini':
      return 'conic-gradient(from 30deg, #4285F4, #9B72CB, #EB4335, #FA8C33, #FABC05, #34A853, #4285F4)';
    case 'aurora':
      return 'conic-gradient(from 30deg, #29E09E, #26BDFA, #7561FA, #DB70FA, #29E09E)';
    case 'colorful':
      return 'conic-gradient(from 30deg, #33D170, #2E94F2, #AD57F2, #FA57A3, #FA9E38, #33D170)';
    case 'neon':
      return 'conic-gradient(from 30deg, #00D6FA, #4766FF, #D133FA, #FA3394, #00D6FA)';
    case 'accent':
      return `linear-gradient(135deg, var(--dsw-alias-state-business-primary, ${ACCENT_FALLBACK_HEX}), color-mix(in srgb, var(--dsw-alias-state-business-primary, ${ACCENT_FALLBACK_HEX}) 55%, white))`;
  }
}
