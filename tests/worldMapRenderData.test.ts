import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OAKHAVEN_TILED_MAP, WORLD_MAPS } from '../src/game/maps';
import { createWorldMapRenderData, getWorldTerrainTheme } from '../src/game/worldMapRenderData';
import type { MapData } from '../src/types/game';

const makeMap = (layout: string[], id = 'test', region = 'A quiet road'): MapData => ({
  id,
  name: id,
  region,
  music: 'road',
  width: layout[0]?.length ?? 0,
  height: layout.length,
  layout,
  exits: [],
  npcs: [],
  enemies: []
});

const gids = {
  byCharacter: new Map([
    ['.', 1],
    ['T', 2],
    ['D', 3],
    ['C', 3],
    ['O', 4],
    ['W', 7]
  ]),
  grassVariant: 5,
  canopy: 6,
  bridge: 8
};

test('builds separate Phaser ground, structure, and overhead layers from map data', () => {
  const map = makeMap(['.T', 'DT']);
  const layers = createWorldMapRenderData(map, gids);

  assert.deepEqual(layers, {
    width: 2,
    height: 2,
    ground: [5, 1, 3, 1],
    structures: [0, 2, 0, 2],
    canopy: [0, 6, 0, 0]
  });
});

test('uses interior flooring under walls and rejects malformed map data', () => {
  const interior = makeMap(['T.'], 'tavern', 'A quiet home');
  assert.deepEqual(createWorldMapRenderData(interior, gids).ground, [4, 1]);

  const badWidth = { ...makeMap(['.'], 'bad-width'), width: 2 };
  assert.throws(() => createWorldMapRenderData(badWidth, gids), /invalid width/);
  assert.throws(() => createWorldMapRenderData(makeMap(['?'], 'unknown-tile'), gids), /without an atlas entry/);
});

test('renders cobble and dirt bridge decks with the bridge atlas tile', () => {
  const layers = createWorldMapRenderData(makeMap(['WDC.']), gids);
  assert.deepEqual(layers.ground, [7, 8, 3, 1]);
  assert.deepEqual(layers.structures, [0, 0, 0, 0]);
});

test('preserves the established regional palette for each world area', () => {
  assert.equal(getWorldTerrainTheme(WORLD_MAPS.village), 'pastoral');
  assert.equal(getWorldTerrainTheme(WORLD_MAPS.forest), 'woodland');
  assert.equal(getWorldTerrainTheme(WORLD_MAPS.dijon_woods), 'woodland');
  assert.equal(getWorldTerrainTheme(WORLD_MAPS.route1), 'road');
  assert.equal(getWorldTerrainTheme(WORLD_MAPS.aiguemorte), 'riverTown');
  assert.equal(getWorldTerrainTheme(WORLD_MAPS.val_de_loire), 'market');
  assert.equal(getWorldTerrainTheme(WORLD_MAPS.tours), 'cathedral');
  assert.equal(getWorldTerrainTheme(WORLD_MAPS.dijon), 'vineyardTown');
  assert.equal(getWorldTerrainTheme(WORLD_MAPS.royalRoad), 'royal');
});

test('every current world map can be rendered with the shared Tiled atlas', () => {
  const tileset = OAKHAVEN_TILED_MAP.tilesets[0];
  assert.ok(tileset);
  const byCharacter = new Map<string, number>();
  let grassVariant = 0;
  let canopy = 0;
  let bridge = 0;

  for (const tile of tileset.tiles) {
    const character = tile.properties?.find(property => property.name === 'character')?.value;
    const sprite = tile.properties?.find(property => property.name === 'sprite')?.value;
    if (typeof character !== 'string' || typeof sprite !== 'string') {
      throw new Error(`Tiled tile ${tile.id} is missing character or sprite metadata.`);
    }
    if (!byCharacter.has(character)) byCharacter.set(character, tileset.firstgid + tile.id);
    if (sprite === 'tile_grass_alt') grassVariant = tileset.firstgid + tile.id;
    if (character === '~') canopy = tileset.firstgid + tile.id;
    if (character === '=') bridge = tileset.firstgid + tile.id;
  }

  assert.ok(grassVariant, 'shared atlas should include the alternate grass tile');
  assert.ok(canopy, 'shared atlas should include the tree canopy tile');
  assert.ok(bridge, 'shared atlas should include the bridge deck tile');
  for (let frame = 0; frame < 3; frame++) {
    assert.ok(byCharacter.has(`W${frame}`), `shared atlas should include water frame ${frame}`);
  }
  let bridgeDeckCount = 0;
  for (const map of Object.values(WORLD_MAPS)) {
    const layers = createWorldMapRenderData(map, { byCharacter, grassVariant, canopy, bridge });
    const expectedSize = map.width * map.height;
    assert.equal(layers.ground.length, expectedSize, `${map.id} ground layer`);
    assert.equal(layers.structures.length, expectedSize, `${map.id} structure layer`);
    assert.equal(layers.canopy.length, expectedSize, `${map.id} canopy layer`);

    for (let y = 0; y < map.height; y++) {
      const row = map.layout[y];
      if (!row) continue;
      for (let x = 0; x < map.width; x++) {
        if ((row[x] === 'C' || row[x] === 'D') &&
          (row[x - 1] === 'W' || row[x + 1] === 'W')) {
          assert.equal(layers.ground[y * map.width + x], bridge, `${map.id} bridge at ${x},${y}`);
          bridgeDeckCount++;
        }
      }
    }
  }
  assert.ok(bridgeDeckCount > 0, 'world maps should include at least one authored bridge deck');
});
