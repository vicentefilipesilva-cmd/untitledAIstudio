import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIR_DOWN, DIR_LEFT, DIR_RIGHT, DIR_UP } from '../src/types/game';
import { directionToAnimationFacing, getFacingSelection } from '../src/game/movement';
import {
  getRivalDuelNumberForMap,
  getRivalDuelNumberFromTarget,
  isNextRivalDuel,
  isValidRivalDuelProgress
} from '../src/game/rival';

test('eight-way movement selects one of four cardinal animation directions', () => {
  assert.deepEqual(getFacingSelection(0, -1), { movement: 'up', animation: DIR_UP });
  assert.deepEqual(getFacingSelection(0, 1), { movement: 'down', animation: DIR_DOWN });
  assert.deepEqual(getFacingSelection(-1, 0), { movement: 'left', animation: DIR_LEFT });
  assert.deepEqual(getFacingSelection(1, 0), { movement: 'right', animation: DIR_RIGHT });
  assert.deepEqual(getFacingSelection(1, -1), { movement: 'up_right', animation: DIR_UP });
  assert.deepEqual(getFacingSelection(-1, 1), { movement: 'down_left', animation: DIR_DOWN });
  assert.deepEqual(getFacingSelection(2, 1), { movement: 'down_right', animation: DIR_RIGHT });
  assert.deepEqual(getFacingSelection(-1, -2), { movement: 'up_left', animation: DIR_UP });
});

test('idle cardinal direction remains aligned with animation facing', () => {
  assert.equal(directionToAnimationFacing(DIR_DOWN), 'down');
  assert.equal(directionToAnimationFacing(DIR_UP), 'up');
  assert.equal(directionToAnimationFacing(DIR_LEFT), 'left');
  assert.equal(directionToAnimationFacing(DIR_RIGHT), 'right');
});

test('zero movement cannot change facing', () => {
  assert.throws(() => getFacingSelection(0, 0), /non-zero movement vector/);
});

test('rival duel save progress is restricted to the three valid milestones', () => {
  assert.ok(isValidRivalDuelProgress(0));
  assert.ok(isValidRivalDuelProgress(1));
  assert.ok(isValidRivalDuelProgress(2));
  assert.ok(isValidRivalDuelProgress(3));
  assert.ok(!isValidRivalDuelProgress(-1));
  assert.ok(!isValidRivalDuelProgress(4));
  assert.ok(!isValidRivalDuelProgress(1.5));
  assert.ok(!isValidRivalDuelProgress(Number.NaN));
  assert.ok(!isValidRivalDuelProgress(null));
});

test('rival duels unlock in order and map/target identifiers resolve to the same stage', () => {
  const stages = [
    { mapId: 'route2', target: 'rival_duel_1' },
    { mapId: 'route4', target: 'rival_duel_2' },
    { mapId: 'royalRoad', target: 'rival_duel_3' }
  ];

  for (const [index, stage] of stages.entries()) {
    const duelNumber = index + 1;
    assert.equal(getRivalDuelNumberForMap(stage.mapId), duelNumber);
    assert.equal(getRivalDuelNumberFromTarget(stage.target), duelNumber);
    assert.ok(isNextRivalDuel(duelNumber - 1, duelNumber));
    assert.ok(!isNextRivalDuel(duelNumber, duelNumber), 'completed duels cannot be started again');
    assert.ok(!isNextRivalDuel(duelNumber - 2, duelNumber), 'future duels stay locked');
  }

  assert.equal(getRivalDuelNumberForMap('unknown'), undefined);
  assert.equal(getRivalDuelNumberFromTarget('rival_duel_4'), null);
});
