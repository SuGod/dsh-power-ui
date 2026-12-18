import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DETENT_THIRD,
  clamp01,
  detentTargetIndex,
  indexFromPct,
  pctFromIndex,
  wheelStep,
} from '../src/client/effort/math.ts';
import { motionSettled, motionStep, snapOnRelease } from '../src/client/effort/motion-engine.ts';

test('effort math helpers are strictly typed and preserve the legacy edge cases', () => {
  assert.equal(clamp01(Number.NaN), 0);
  assert.equal(clamp01(-1), 0);
  assert.equal(clamp01(2), 1);
  assert.equal(clamp01(0.25), 0.25);

  assert.equal(indexFromPct(0.5, 1), 0);
  assert.equal(indexFromPct(0.5, 4), 2);
  assert.equal(indexFromPct(2, 4), 3);
  assert.equal(pctFromIndex(0, 0), 0);
  assert.equal(pctFromIndex(0, 1), 1, 'a single stop is the maximum, not off');
  assert.equal(pctFromIndex(1, 3), 0.5);
  assert.equal(pctFromIndex(9, 3), 1);
});

test('effort math detent hysteresis and wheel accumulation', () => {
  assert.equal(DETENT_THIRD, 1 / 3);
  assert.equal(detentTargetIndex(1.4, 1, 4, DETENT_THIRD), 2);
  assert.equal(detentTargetIndex(1.2, 1, 4, DETENT_THIRD), 1);
  assert.equal(detentTargetIndex(0.5, 1, 4, DETENT_THIRD), 1, 'inside the hysteresis band');
  assert.equal(detentTargetIndex(0.3, 1, 4, DETENT_THIRD), 0);

  let prevented = 0;
  const event = (deltaY) => ({
    deltaY,
    deltaX: 0,
    deltaMode: 0,
    defaultPrevented: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    preventDefault() { prevented += 1; },
    stopPropagation() {},
  });
  const gesture = {};
  assert.equal(wheelStep(event(3), gesture, 1000), 0);
  assert.equal(wheelStep(event(3), gesture, 1010), 0);
  assert.equal(wheelStep(event(-20), gesture, 1020), 1);
  assert.equal(wheelStep(event(-4), gesture, 1030), 0, 'one swipe only emits one step');
  assert.ok(prevented > 0);
});

test('effort motion engine converges without overshoot and snap release lands exactly', () => {
  const params = { K: 20, A: 120, k: 40, amax: 240, vmax: 6, epsX: 0.0015, epsV: 0.02 };
  const state = { x: 0, v: 0, a: 0, target: 1, snap: null };
  let peak = 0;
  let frames = 0;
  while (!motionSettled(state, params) && frames < 600) {
    motionStep(state, 1 / 60, params);
    peak = Math.max(peak, state.x);
    frames += 1;
  }
  assert.equal(state.x, 1);
  assert.equal(state.v, 0);
  assert.ok(peak <= 1);
  assert.ok(frames < 120);

  const snapped = { x: 0.2, v: 3, a: 10, target: 0.2, snap: null };
  snapOnRelease(snapped, 1, 'quick');
  assert.equal(snapped.target, 1);
  assert.equal(snapped.v, 0);
  assert.equal(snapped.snap.duration, 0.14);
  motionStep(snapped, 0.14, params);
  assert.equal(snapped.x, 1);
  assert.equal(snapped.snap, null);

  const smooth = { x: 0, v: 0, a: 0, target: 1, snap: null };
  motionStep(smooth, 1 / 60, { followRate: 19, epsX: 0.0004, epsV: 0.01 });
  assert.ok(smooth.x > 0 && smooth.x < 1);
});
