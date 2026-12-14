import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getSwordAttackFrame,
  SWORD_ATTACK_FRAME_COUNT,
  SWORD_ATTACK_DURATION,
  shouldResolveSwordHit
} from '../src/game/characterAnimations';

test('sword swing advances through all nine frames during its attack window', () => {
  const frames = Array.from(
    { length: SWORD_ATTACK_DURATION },
    (_, tick) => getSwordAttackFrame(SWORD_ATTACK_DURATION - tick)
  );

  assert.equal(frames[0], 0);
  assert.equal(frames.at(-1), SWORD_ATTACK_FRAME_COUNT - 1);
  assert.deepEqual([...new Set(frames)], Array.from({ length: SWORD_ATTACK_FRAME_COUNT }, (_, index) => index));
});

test('sword hit resolves at the visible contact frame, not at attack startup', () => {
  assert.equal(shouldResolveSwordHit(SWORD_ATTACK_DURATION), false);
  assert.equal(shouldResolveSwordHit(SWORD_ATTACK_DURATION - 4), false);
  assert.equal(shouldResolveSwordHit(SWORD_ATTACK_DURATION - 5), true);
});
