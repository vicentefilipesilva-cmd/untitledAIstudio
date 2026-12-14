import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getSwordAttackFrame,
  SWORD_ATTACK_FRAME_COUNT,
  SWORD_ATTACK_DURATION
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
