import assert from 'node:assert/strict';
import { test } from 'node:test';
import { movePuzzleProgressToMap } from '../src/game/puzzles';
import type { PuzzleProgress } from '../src/types/game';

test('moves the Dijon woods puzzle save to its new map without losing progress', () => {
  const puzzle: PuzzleProgress = {
    solved: true,
    sequence: [1, 2],
    block: { x: 8, y: 9 },
    chestClaimed: false
  };
  const otherPuzzle: PuzzleProgress = {
    solved: false,
    sequence: [],
    chestClaimed: false
  };
  const savedProgress = {
    dijon: { 'shadow-switches': puzzle, 'other-puzzle': otherPuzzle },
    route1: { 'river-stone-block': otherPuzzle }
  };

  const migrated = movePuzzleProgressToMap(savedProgress, 'dijon', 'dijon_woods', 'shadow-switches');

  assert.deepEqual(migrated.dijon_woods?.['shadow-switches'], puzzle);
  assert.deepEqual(migrated.dijon, { 'other-puzzle': otherPuzzle });
  assert.deepEqual(migrated.route1, savedProgress.route1);
  assert.deepEqual(savedProgress.dijon?.['shadow-switches'], puzzle);
});

test('keeps already-migrated puzzle progress instead of overwriting it', () => {
  const savedProgress = {
    dijon: {
      'shadow-switches': {
        solved: false,
        sequence: [1],
        chestClaimed: false
      }
    },
    dijon_woods: {
      'shadow-switches': {
        solved: true,
        sequence: [],
        chestClaimed: true
      }
    }
  } satisfies Record<string, Record<string, PuzzleProgress>>;

  const migrated = movePuzzleProgressToMap(savedProgress, 'dijon', 'dijon_woods', 'shadow-switches');

  assert.equal(migrated.dijon_woods['shadow-switches']?.chestClaimed, true);
  assert.equal(migrated.dijon, undefined);
});
