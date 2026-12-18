/**
 * Strictly typed continuous motion engine for the Codex effort slider.
 *
 * The algorithm is unchanged from the legacy `effort-slider.ts` reference
 * port: a continuous force law (not a fixed-duration easing curve), so
 * changing the target never resets position x / velocity v / acceleration a.
 * Exported separately so tests can inject a fixed dt and assert exactly.
 */

export interface EffortMotionState {
  x: number;
  v: number;
  a: number;
  target: number;
  snap?: { from: number; elapsed: number; duration: number } | null;
}

export interface EffortMotionParams {
  K?: number;
  A?: number;
  k?: number;
  amax?: number;
  vmax?: number;
  followRate?: number;
  epsX: number;
  epsV: number;
}

export function clampAbs(value: number, limit: number): number {
  if (value > limit) return limit;
  return value < -limit ? -limit : value;
}

export function snapOnRelease(m: EffortMotionState, target: number, mode: string): void {
  m.target = target;
  if (mode !== 'quick' && mode !== 'full') return;
  m.v = m.a = 0;
  m.snap = m.x === target ? null : {
    from: m.x,
    elapsed: 0,
    duration: mode === 'quick' ? 0.14 : 0.21,
  };
}

export function motionStep(m: EffortMotionState, dt: number, p: EffortMotionParams): EffortMotionState {
  if (m.snap) {
    const snap = m.snap;
    snap.elapsed += dt;
    const remaining = Math.max(0, 1 - snap.elapsed / snap.duration);
    m.x = m.target + (snap.from - m.target) * remaining * remaining;
    if (remaining === 0) m.snap = null;
    return m;
  }
  if (p.followRate) {
    m.x += (m.target - m.x) * (1 - Math.exp(-p.followRate * dt));
    m.v = m.a = 0;
    if (motionSettled(m, p)) m.x = m.target;
    return m;
  }
  const K = p.K as number;
  const A = p.A as number;
  const k = p.k as number;
  const amax = p.amax as number;
  const vmax = p.vmax as number;
  // 1) Desired speed from position error: min(linear map, braking prediction, cap).
  const e = m.target - m.x;
  let vAbs = K * Math.abs(e);
  const brake = Math.sqrt(2 * A * Math.abs(e));
  if (brake < vAbs) vAbs = brake;
  if (vAbs > vmax) vAbs = vmax;
  const vDesired = e > 0 ? vAbs : e < 0 ? -vAbs : 0;
  // 2) Acceleration from the speed difference (continuous tracking).
  m.a = clampAbs(k * (vDesired - m.v), amax);
  // 3) Integrate.
  m.v = clampAbs(m.v + m.a * dt, vmax);
  // 3b) Anti-overshoot: this frame's step reaches the target → land exactly.
  if (e !== 0 && Math.abs(m.v * dt) >= Math.abs(e)) {
    m.x = m.target;
    m.v = 0;
    m.a = 0;
    return m;
  }
  const xRaw = m.x + m.v * dt;
  const xClamped = xRaw < 0 ? 0 : xRaw > 1 ? 1 : xRaw;
  // 4) Boundary: when clamped, also stop the outward velocity.
  if (xClamped !== xRaw && ((xClamped === 0 && m.v < 0) || (xClamped === 1 && m.v > 0))) {
    m.v = 0;
    m.a = 0;
  }
  m.x = xClamped;
  // 5) Settle exactly to avoid floating-point residue keeping the frame loop alive.
  if (motionSettled(m, p)) {
    m.x = m.target;
    m.v = 0;
    m.a = 0;
  }
  return m;
}

export function motionSettled(m: EffortMotionState, p: EffortMotionParams): boolean {
  return !m.snap && Math.abs(m.target - m.x) < p.epsX && Math.abs(m.v) < p.epsV;
}
