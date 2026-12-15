import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIR_LEFT, QUEST_STATE, TILE_SIZE } from '../src/types/game';
import { parseAndMigrateGameSave, SAVE_WORLD_VERSION } from '../src/game/saveData';
import { WORLD_MAP_OFFSET } from '../src/game/maps';

const validators = {
  isValidSideQuestProgress: (value: unknown) =>
    value === undefined || (!!value && typeof value === 'object' && !Array.isArray(value)),
  isValidCityStoryQuestProgress: (value: unknown) =>
    value === undefined || (!!value && typeof value === 'object' && !Array.isArray(value)),
  isValidDiscoveredQuestIds: (value: unknown) =>
    value === undefined || (Array.isArray(value) && value.every(id => typeof id === 'string')),
  isValidBestiaryDefeats: (value: unknown) =>
    value === undefined || (!!value && typeof value === 'object' && !Array.isArray(value)),
  isValidRivalDuelsCompleted: (value: unknown) =>
    value === undefined || (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 3)
};

test('migrates versionless saves, including legacy Dijon puzzle progress, without losing state', () => {
  const saved = {
    mapId: 'village',
    x: 24,
    y: 32,
    facing: DIR_LEFT,
    hearts: 3,
    coins: 125,
    hasSword: true,
    hasHat: true,
    hasMap: true,
    hasShield: true,
    hasWhetstone: true,
    hasFlour: true,
    hasWineBarrel: true,
    hasRoyalDecree: true,
    swordDamage: 2,
    questState: QUEST_STATE.HAS_ROYAL_DECREE_PROOF,
    playerHasIronOre: true,
    sideQuestProgress: { 'route-one-lost-cache': { status: 'completed' } },
    cityStoryQuestProgress: { 'orleans-ledger': 'completed', 'tours-archive': 'ready' },
    rivalDuelsCompleted: 2,
    discoveredQuestIds: ['route-one-lost-cache', 'rival-knight'],
    bestiaryDefeats: { wolf: 3, corrupt_knight: 1 },
    puzzleProgress: {
      dijon: {
        'shadow-switches': {
          solved: false,
          sequence: [1, 2],
          block: { x: 4, y: 5 },
          chestClaimed: false
        }
      },
      route1: {
        'river-stone-block': {
          solved: true,
          sequence: [],
          block: { x: 18, y: 15 },
          chestClaimed: true
        }
      }
    }
  };

  const loaded = parseAndMigrateGameSave(JSON.stringify(saved), validators);

  assert.equal(loaded.x, saved.x + WORLD_MAP_OFFSET);
  assert.equal(loaded.y, saved.y + WORLD_MAP_OFFSET);
  assert.equal(loaded.data.questState, saved.questState);
  assert.equal(loaded.data.hearts, saved.hearts);
  assert.equal(loaded.data.coins, saved.coins);
  assert.equal(loaded.data.hasShield, true);
  assert.equal(loaded.data.hasRoyalDecree, true);
  assert.equal(loaded.data.playerHasIronOre, true);
  assert.deepEqual(loaded.data.sideQuestProgress, saved.sideQuestProgress);
  assert.deepEqual(loaded.data.cityStoryQuestProgress, saved.cityStoryQuestProgress);
  assert.equal(loaded.data.rivalDuelsCompleted, saved.rivalDuelsCompleted);
  assert.deepEqual(loaded.data.discoveredQuestIds, saved.discoveredQuestIds);
  assert.deepEqual(loaded.data.bestiaryDefeats, saved.bestiaryDefeats);
  assert.deepEqual(loaded.puzzleProgress.dijon_woods?.['shadow-switches'], saved.puzzleProgress.dijon['shadow-switches']);
  assert.equal(loaded.puzzleProgress.dijon, undefined);
  assert.deepEqual(loaded.puzzleProgress.route1?.['river-stone-block'], saved.puzzleProgress.route1['river-stone-block']);
});

test('does not offset versioned saves on expanded maps', () => {
  const loaded = parseAndMigrateGameSave(JSON.stringify({
    worldMapVersion: SAVE_WORLD_VERSION,
    mapId: 'village',
    x: 24,
    y: 32,
    facing: DIR_LEFT
  }), validators);

  assert.equal(loaded.x, 24);
  assert.equal(loaded.y, 32);
});

test('redirects legacy castle guardroom saves to the capital', () => {
  const loaded = parseAndMigrateGameSave(JSON.stringify({
    mapId: 'castle_guardroom',
    x: 0,
    y: 0,
    facing: DIR_LEFT,
    coins: 17
  }), validators);

  assert.equal(loaded.data.mapId, 'capital');
  assert.equal(loaded.x, 3 * TILE_SIZE);
  assert.equal(loaded.y, 4 * TILE_SIZE);
  assert.equal(loaded.data.coins, 17);
});

test('rejects malformed, unsupported, or invalid saves', () => {
  assert.throws(() => parseAndMigrateGameSave('{', validators));
  assert.throws(() => parseAndMigrateGameSave(JSON.stringify({
    worldMapVersion: 1,
    mapId: 'village',
    x: 24,
    y: 32,
    facing: DIR_LEFT
  }), validators));
  assert.throws(() => parseAndMigrateGameSave(JSON.stringify({
    mapId: 'not-a-map',
    x: 24,
    y: 32,
    facing: DIR_LEFT
  }), validators));
});
