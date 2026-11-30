import test from 'node:test';
import assert from 'node:assert/strict';
import { assertNativeReuse, assertHudReuse } from '../scripts/native-reuse.mjs';
const pin = { nativeInputs: 'upstream', reuseInputs: 'reviewed', hudJs: { sha256: 'embedded' }, generatedHudSha256: 'generated' };
test('native reuse accepts only the reviewed source fingerprint and pinned upstream identity', () => {
  assert.doesNotThrow(() => assertNativeReuse('reviewed', 'upstream', pin));
  assert.throws(() => assertNativeReuse('changed-rust-source', 'upstream', pin), /source.*changed/i);
  assert.throws(() => assertNativeReuse('reviewed', 'other-binary-inputs', pin), /identity/i);
});
test('HUD synchronization refuses changed generated HUD before overwriting it', () => {
  assert.doesNotThrow(() => assertHudReuse('generated', pin));
  assert.doesNotThrow(() => assertHudReuse('embedded', pin));
  assert.throws(() => assertHudReuse('changed-hud', pin), /HUD.*changed/i);
});
