import assert from 'node:assert/strict';
import test from 'node:test';

import { SETTINGS_CSS } from '../src/client/ui/primitives-css.ts';

test('sidebar beam preview restores its shell layout and keeps the speed variable', () => {
  const stageStart = SETTINGS_CSS.indexOf('.dsh-pui-beam-stage {');
  assert.notEqual(stageStart, -1, 'preview stage shell rule is present');
  assert.match(SETTINGS_CSS.slice(stageStart, stageStart + 260), /padding: 16px 18px;/);

  const sampleStart = SETTINGS_CSS.indexOf('.dsh-pui-beam-sample {');
  const sampleRule = SETTINGS_CSS.slice(sampleStart, SETTINGS_CSS.indexOf('}', sampleStart));
  assert.match(sampleRule, /display: flex;/);
  assert.match(sampleRule, /max-width: 340px;/);

  const pairStart = SETTINGS_CSS.indexOf('.dsh-pui-stage-pair {');
  const pairRule = SETTINGS_CSS.slice(pairStart, SETTINGS_CSS.indexOf('}', pairStart));
  assert.match(pairRule, /gap: 12px;/);

  assert.equal(SETTINGS_CSS.includes('--dsh-pui-stage-speed'), false);
  assert.ok(SETTINGS_CSS.includes('var(--dsh-pui-sb-speed, 1)'));
  assert.match(SETTINGS_CSS, /\.dsh-pui-beam-sample\[data-style='pulse-inner'\],\n\.dsh-pui-beam-sample\[data-style='pulse-outside'\] \{\n  border-color: var\(--dsw-alias-border-l1\);/);
});
