/**
 * CSS `corner-shape` helpers shared by the Composer Beam geometry.
 *
 * CSSWG resolved that the `superellipse(s)` argument is the base-2 logarithm
 * of the curvature exponent: `k = 2^s`.  For example `round` is
 * `superellipse(1)` -> k = 2 (a circular arc) and DSH's theme token
 * `superellipse(1.5)` -> k = 2.828... (a squircle-leaning arc).  The shader
 * needs the real exponent, not the CSS argument.
 */

export const CIRCLE_CORNER_EXPONENT = 2;

/**
 * Parses a computed CSS `corner-shape` value into its curvature exponent.
 * Values above the renderable convex range are clamped to 16.
 */
export function cornerExponentFromCssValue(rawValue: string | null | undefined): number {
  const value = (rawValue ?? '').trim().toLowerCase();
  if (!value || value === 'round') return CIRCLE_CORNER_EXPONENT;
  if (value === 'squircle') return 4;
  if (value === 'bevel') return 1;
  if (value === 'square') return 16;

  // Computed shorthands may repeat the same value for all four corners;
  // every corner of the measured element shares the first value in practice.
  const match = /superellipse\(\s*([+-]?(?:\d+\.?\d*|\.\d+))\s*\)/.exec(value);
  if (!match) return CIRCLE_CORNER_EXPONENT;
  const parameter = Number(match[1]);
  if (!Number.isFinite(parameter) || parameter < 0 || parameter > 4) {
    return CIRCLE_CORNER_EXPONENT;
  }
  return Math.pow(2, parameter);
}

export interface ComputedCornerStyle {
  getPropertyValue(property: string): string;
}

/**
 * Reads the resolved corner shape from a computed style declaration.
 * Prefers the `corner-shape` shorthand, then the top-left longhand (for
 * engines that only expose longhands), and finally DSH's theme token.
 */
export function readCornerShapeValue(computed: ComputedCornerStyle | null | undefined): string {
  if (!computed || typeof computed.getPropertyValue !== 'function') return '';
  const candidates = [
    'corner-shape',
    'corner-top-left-shape',
    '--dsw-corner-shape',
  ];
  for (const property of candidates) {
    const raw = computed.getPropertyValue(property);
    const value = (raw ?? '').trim();
    if (value) return value;
  }
  return '';
}

/**
 * Builds an SVG path for a rounded rectangle whose corners are true
 * superellipse arcs: |x|^k + |y|^k = 1 scaled to the corner radius.
 * Used only by the SVG fallback when the measured exponent is non-circular.
 */
export function buildSuperellipseRectPath(
  left: number,
  top: number,
  right: number,
  bottom: number,
  radius: number,
  exponent: number,
  stepsPerCorner = 16,
): string {
  const r = Math.max(0, radius);
  const k = Math.max(1, exponent);
  const dir = (angle: number): [number, number] => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [
      Math.sign(c) * Math.pow(Math.abs(c), 2 / k),
      Math.sign(s) * Math.pow(Math.abs(s), 2 / k),
    ];
  };
  const points: Array<[number, number]> = [];
  const add = (x: number, y: number) => points.push([x, y]);

  add(left + r, top);
  add(right - r, top);
  const corners: Array<[number, number, number, number]> = [
    [right - r, top + r, -Math.PI / 2, 0],
    [right - r, bottom - r, 0, Math.PI / 2],
    [left + r, bottom - r, Math.PI / 2, Math.PI],
    [left + r, top + r, Math.PI, Math.PI * 1.5],
  ];
  for (const [cx, cy, start, end] of corners) {
    for (let i = 1; i <= stepsPerCorner; i++) {
      const angle = start + ((end - start) * i) / stepsPerCorner;
      const [dx, dy] = dir(angle);
      add(cx + r * dx, cy + r * dy);
    }
  }
  const fmt = (n: number) => Number(n.toFixed(2)).toString();
  return (
    points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${fmt(x)} ${fmt(y)}`).join(' ') + ' Z'
  );
}
