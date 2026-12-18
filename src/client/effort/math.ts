/**
 * Strictly typed pure math for the Codex effort slider.
 *
 * These are the first small slices lifted out of the legacy
 * `src/client/effort-slider.ts` port (which still carries a file-level
 * `@ts-nocheck`). New call sites should use this module so the maths is
 * type-checked; older call sites are migrated incrementally.
 */

export interface WheelGestureState {
  last?: number;
  smooth?: boolean;
  sum?: number;
  used?: boolean;
}

export function clamp01(value: number): number {
  if (!(value > 0)) return 0; // also rejects NaN
  return value > 1 ? 1 : value;
}

// WheelEvent has no reliable device identifier. Line-mode / common full-notch
// wheels answer a notch at a time; small pixel streams accumulate to a
// threshold and then lock the rest of that swipe, including its inertia tail.
export function wheelStep(event: WheelEvent, gesture: WheelGestureState, now: number): number {
  const dy = event.deltaY;
  if (
    event.defaultPrevented ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey ||
    !dy ||
    !Number.isFinite(dy) ||
    Math.abs(event.deltaX || 0) >= Math.abs(dy)
  ) {
    return 0;
  }
  event.preventDefault();
  event.stopPropagation();
  if (gesture.last === undefined || now - gesture.last > 160) {
    gesture.smooth = false;
    gesture.sum = 0;
    gesture.used = false;
  }
  gesture.last = now;
  const distance = Math.abs(dy);
  if (event.deltaMode || (!gesture.smooth && distance >= 40 && distance % 10 === 0)) {
    return dy < 0 ? 1 : -1;
  }
  gesture.smooth = true;
  if (gesture.used) return 0;
  gesture.sum = (gesture.sum ?? 0) + dy;
  if (Math.abs(gesture.sum) < 10) return 0;
  gesture.used = true;
  return gesture.sum < 0 ? 1 : -1;
}

/** Percentage → nearest stop index. */
export function indexFromPct(pct: number, count: number): number {
  if (count <= 1) return 0;
  return Math.max(0, Math.min(count - 1, Math.round(clamp01(pct) * (count - 1))));
}

/** Stop index → the stop's position on the track, in [0, 1]. */
export function pctFromIndex(index: number, count: number): number {
  // A single stop means "maximum", not "leftmost/off" (issue #7); an empty
  // list must still return 0 so the knob is not thrown to the far right.
  if (count <= 0) return 0;
  if (count === 1) return 1;
  const safe = Math.max(0, Math.min(count - 1, index));
  return safe / (count - 1);
}

/** Fast-animation detent threshold: 1/3 forward, 2/3 back (hysteresis). */
export const DETENT_THIRD = 1 / 3;

/**
 * Fast-animation (Codex feel) stop decision (pure):
 *   pos   continuous position in stop coordinates, 0 … count-1
 *   cur   current stop
 *   count number of stops
 * Moves up at pos >= cur + 1/3 (can skip several stops when dragged fast),
 * down at pos <= cur − 2/3, otherwise stays put.
 */
export function detentTargetIndex(pos: number, cur: number, count: number, third?: number): number {
  if (count <= 1) return 0;
  const th = typeof third === 'number' && third > 0 && third < 0.5 ? third : 1 / 3;
  const lo = Math.max(0, Math.min(count - 1, typeof cur === 'number' ? cur : 0));
  const p = Math.max(0, Math.min(count - 1, pos));
  if (p >= lo + th) return Math.min(count - 1, Math.max(lo + 1, Math.round(p)));
  if (p <= lo - (1 - th)) return Math.max(0, Math.min(lo - 1, Math.round(p)));
  return lo;
}
