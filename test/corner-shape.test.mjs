import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CIRCLE_CORNER_EXPONENT,
  buildSuperellipseRectPath,
  cornerExponentFromCssValue,
  readCornerShapeValue,
} from '../src/shared/corner-shape.ts';

test('cornerExponentFromCssValue maps CSS corner-shape values to curvature exponents', () => {
  assert.equal(cornerExponentFromCssValue(null), CIRCLE_CORNER_EXPONENT);
  assert.equal(cornerExponentFromCssValue(''), CIRCLE_CORNER_EXPONENT);
  assert.equal(cornerExponentFromCssValue('round'), CIRCLE_CORNER_EXPONENT);
  assert.equal(cornerExponentFromCssValue('bevel'), 1);
  assert.equal(cornerExponentFromCssValue('squircle'), 4);
  assert.equal(cornerExponentFromCssValue('square'), 16);
  assert.ok(Math.abs(cornerExponentFromCssValue('superellipse(1.5)') - Math.pow(2, 1.5)) < 1e-9);
  assert.ok(
    Math.abs(cornerExponentFromCssValue('  SUPERELLIPSE( 1.5 ) ') - Math.pow(2, 1.5)) < 1e-9,
  );
  assert.ok(
    Math.abs(
      cornerExponentFromCssValue(
        'superellipse(1.5) superellipse(1.5) superellipse(1.5) superellipse(1.5)',
      ) - Math.pow(2, 1.5),
    ) < 1e-9,
  );
  assert.equal(cornerExponentFromCssValue('scoop'), CIRCLE_CORNER_EXPONENT);
  assert.equal(cornerExponentFromCssValue('superellipse(-0.5)'), CIRCLE_CORNER_EXPONENT);
  assert.equal(cornerExponentFromCssValue('superellipse(9)'), CIRCLE_CORNER_EXPONENT);
});

test('readCornerShapeValue prefers corner-shape and falls back to longhand/token', () => {
  const makeStyle = (values) => ({
    getPropertyValue(property) {
      return values[property] ?? '';
    },
  });

  assert.equal(
    readCornerShapeValue(
      makeStyle({
        'corner-shape': 'superellipse(1.5)',
        'corner-top-left-shape': 'squircle',
        '--dsw-corner-shape': 'bevel',
      }),
    ),
    'superellipse(1.5)',
  );
  assert.equal(
    readCornerShapeValue(makeStyle({ 'corner-top-left-shape': 'superellipse(1.5)' })),
    'superellipse(1.5)',
  );
  assert.equal(
    readCornerShapeValue(makeStyle({ '--dsw-corner-shape': ' superellipse(1.5) ' })),
    'superellipse(1.5)',
  );
  assert.equal(readCornerShapeValue(makeStyle({})), '');
  assert.equal(readCornerShapeValue(null), '');
});

test('buildSuperellipseRectPath samples true superellipse corners', () => {
  const left = 10;
  const top = 10;
  const right = 110;
  const bottom = 60;
  const radius = 20;
  const k = Math.pow(2, 1.5);
  const d = buildSuperellipseRectPath(left, top, right, bottom, radius, k, 8);

  assert.match(d, /^M 30 10 L 90 10 /);
  assert.ok(d.endsWith(' Z'));

  // The BR corner midpoint (angle 45deg) sits at dir = cos(45deg)^(2/k) on each axis.
  const sample = Math.pow(Math.SQRT1_2, 2 / k);
  const expectedBrMidX = right - radius + radius * sample;
  const expectedBrMidY = bottom - radius + radius * sample;
  const coords = Array.from(d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g), (m) => [
    Number(m[1]),
    Number(m[2]),
  ]);
  // 2 top-edge points + 4 corners * `steps` samples.
  assert.equal(coords.length, 2 + 4 * 8);
  const hasBrMid = coords.some(
    ([x, y]) => Math.abs(x - expectedBrMidX) < 0.02 && Math.abs(y - expectedBrMidY) < 0.02,
  );
  assert.equal(hasBrMid, true, 'BR diagonal superellipse sample is present');

  // Every corner sample satisfies |u|^k + |v|^k = 1.
  for (const [x, y] of coords) {
    const inLeft = x < left + radius;
    const inRight = x > right - radius;
    const inTop = y < top + radius;
    const inBottom = y > bottom - radius;
    if (!(inLeft || inRight) || !(inTop || inBottom)) continue;
    const cx = inLeft ? left + radius : right - radius;
    const cy = inTop ? top + radius : bottom - radius;
    const u = Math.abs(x - cx) / radius;
    const v = Math.abs(y - cy) / radius;
    const residual = Math.pow(u, k) + Math.pow(v, k) - 1;
    assert.ok(Math.abs(residual) < 0.02, `corner sample (${x}, ${y}) residual ${residual}`);
  }
});
