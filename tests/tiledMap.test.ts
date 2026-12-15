import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adaptTiledMapToGameMap, assertValidTiledMapDocument, type TiledMapDocument } from '../src/game/tiledMap';
import type { MapData } from '../src/types/game';

const document: TiledMapDocument = {
  type: 'map',
  orientation: 'orthogonal',
  width: 2,
  height: 2,
  tilewidth: 16,
  tileheight: 16,
  tilesets: [{
    firstgid: 1,
    name: 'test',
    tilewidth: 16,
    tileheight: 16,
    tilecount: 2,
    columns: 2,
    image: 'tiles.png',
    imagewidth: 32,
    imageheight: 16,
    tiles: [
      { id: 0, properties: [{ name: 'character', type: 'string', value: '.' }, { name: 'sprite', type: 'string', value: 'grass' }] },
      { id: 1, properties: [{ name: 'character', type: 'string', value: 'T' }, { name: 'sprite', type: 'string', value: 'tree' }] }
    ]
  }],
  layers: [
    { id: 1, name: 'gameplay', type: 'tilelayer', width: 2, height: 2, data: [1, 1, 1, 2] },
    {
      id: 2,
      name: 'objects',
      type: 'objectgroup',
      objects: [
        {
          id: 1,
          name: 'north-exit',
          type: 'exit',
          x: 0,
          y: 0,
          width: 16,
          height: 8,
          properties: [
            { name: 'targetMap', value: 'forest' },
            { name: 'targetX', value: 32 },
            { name: 'targetY', value: 48 },
            { name: 'targetFacing', value: 1 },
            { name: 'condition', value: 'canEnterTown' },
            { name: 'lockMessage', value: 'The trail is closed.' }
          ]
        },
        {
          id: 2,
          name: 'house-door',
          type: 'door',
          x: 16,
          y: 0,
          properties: [
            { name: 'targetMap', value: 'cottage' },
            { name: 'targetX', value: 80 },
            { name: 'targetY', value: 112 },
            { name: 'targetFacing', value: 0 }
          ]
        }
      ]
    }
  ]
};

const baseMap: MapData = {
  id: 'village',
  name: 'Village',
  region: 'Act I',
  music: 'village',
  width: 1,
  height: 1,
  layout: ['.'],
  exits: [],
  npcs: [{ id: 'elder', name: 'Elder', sprite: 'npc_oldman', x: 16, y: 16, facing: 0 }],
  enemies: []
};

const tileDefinitions = {
  '.': { name: 'grass', sprite: 'grass', solid: false },
  T: { name: 'tree', sprite: 'tree', solid: true }
};

test('Tiled gameplay and object layers adapt into existing game data', () => {
  const adapted = adaptTiledMapToGameMap(document, baseMap, tileDefinitions);

  assert.equal(adapted.width, 2);
  assert.equal(adapted.height, 2);
  assert.deepEqual(adapted.layout, ['..', '.T']);
  assert.deepEqual(adapted.exits, [{
    trigger: { x: 0, y: 0, w: 16, h: 8 },
    targetMap: 'forest',
    targetX: 32,
    targetY: 48,
    targetFacing: 1,
    condition: 'canEnterTown',
    lockMessage: 'The trail is closed.'
  }]);
  assert.deepEqual(adapted.doors, [{
    x: 16,
    y: 0,
    targetMap: 'cottage',
    targetX: 80,
    targetY: 112,
    targetFacing: 0
  }]);
  assert.deepEqual(adapted.npcs, baseMap.npcs);
});

test('Tiled validation rejects malformed layer sizes and missing gameplay tiles', () => {
  const malformed = structuredClone(document);
  const gameplay = malformed.layers[0];
  if (gameplay.type !== 'tilelayer') throw new Error('Test fixture gameplay layer is invalid.');
  gameplay.data.pop();
  assert.throws(() => assertValidTiledMapDocument(malformed), /does not match the map dimensions/);

  const unknownTile = structuredClone(document);
  const unknownGameplay = unknownTile.layers[0];
  if (unknownGameplay.type !== 'tilelayer') throw new Error('Test fixture gameplay layer is invalid.');
  unknownGameplay.data[0] = 3;
  assert.throws(() => assertValidTiledMapDocument(unknownTile), /unknown gid 3/);
});

test('Tiled adapter rejects unsupported destination conditions and gameplay symbols', () => {
  const unsupportedCondition = structuredClone(document);
  const objects = unsupportedCondition.layers[1];
  if (objects.type !== 'objectgroup') throw new Error('Test fixture object layer is invalid.');
  const condition = objects.objects[0].properties?.find(property => property.name === 'condition');
  if (!condition) throw new Error('Test fixture exit condition is missing.');
  condition.value = 'always';
  assert.throws(() => adaptTiledMapToGameMap(unsupportedCondition, baseMap, tileDefinitions), /unsupported condition/);

  const unsupportedCharacter = structuredClone(document);
  const tileset = unsupportedCharacter.tilesets[0];
  const character = tileset.tiles[1].properties?.find(property => property.name === 'character');
  if (!character) throw new Error('Test fixture tree character is missing.');
  character.value = 'unknown';
  assert.throws(() => adaptTiledMapToGameMap(unsupportedCharacter, baseMap, tileDefinitions), /undefined gameplay tile/);
});
