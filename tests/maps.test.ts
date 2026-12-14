import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isMapPositionInBounds, TILE_DEFS, WORLD_MAPS } from '../src/game/maps';
import { getRivalDuelNumberForMap } from '../src/game/rival';
import { TILE_SIZE } from '../src/types/game';

const isWalkable = (mapId: string, column: number, row: number) => {
  const map = WORLD_MAPS[mapId];
  if (!map || column < 0 || row < 0 || column >= map.width || row >= map.height) return false;
  return TILE_DEFS[map.layout[row]?.[column]]?.solid === false;
};

const nearestWalkable = (mapId: string, x: number, y: number) => {
  const map = WORLD_MAPS[mapId];
  if (!map) return null;
  const centerX = Math.floor(x / TILE_SIZE);
  const centerY = Math.floor(y / TILE_SIZE);
  for (let radius = 0; radius <= 2; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (Math.abs(dx) + Math.abs(dy) !== radius) continue;
        const column = centerX + dx;
        const row = centerY + dy;
        if (isWalkable(mapId, column, row)) return { column, row };
      }
    }
  }
  return null;
};

const reachableFrom = (mapId: string, start: { column: number; row: number }) => {
  const reached = new Set([`${start.column},${start.row}`]);
  const queue = [start];
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const column = current.column + dx;
      const row = current.row + dy;
      const key = `${column},${row}`;
      if (reached.has(key) || !isWalkable(mapId, column, row)) continue;
      reached.add(key);
      queue.push({ column, row });
    }
  }
  return reached;
};

const mapEntrances = (mapId: string) => {
  const map = WORLD_MAPS[mapId];
  if (!map) return [];
  return [
    ...map.exits.map(exit => ({
      name: `exit to ${exit.targetMap}`,
      x: exit.trigger.x + exit.trigger.w / 2,
      y: exit.trigger.y + exit.trigger.h / 2
    })),
    ...(map.doors || []).map(door => ({
      name: `door to ${door.targetMap}`,
      x: door.x + TILE_SIZE / 2,
      y: door.y + TILE_SIZE / 2
    }))
  ];
};

test('every map layout matches its dimensions and uses defined tiles', () => {
  for (const [mapId, map] of Object.entries(WORLD_MAPS)) {
    assert.equal(map.layout.length, map.height, `${mapId} row count`);
    for (const [rowIndex, row] of map.layout.entries()) {
      assert.equal(row.length, map.width, `${mapId} row ${rowIndex} width`);
      for (const tile of row) {
        assert.ok(TILE_DEFS[tile], `${mapId} row ${rowIndex} uses unknown tile "${tile}"`);
      }
    }
  }
});

test('every map exit and door references an existing map and valid destination', () => {
  for (const [mapId, map] of Object.entries(WORLD_MAPS)) {
    for (const exit of map.exits) {
      assert.ok(WORLD_MAPS[exit.targetMap], `${mapId} exit targets missing map ${exit.targetMap}`);
      const { x, y, w, h } = exit.trigger;
      assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0, `${mapId} has invalid exit bounds`);
      assert.ok(x + w <= map.width * TILE_SIZE && y + h <= map.height * TILE_SIZE,
        `${mapId} exit to ${exit.targetMap} is outside the map`);
      assert.ok(isMapPositionInBounds(WORLD_MAPS[exit.targetMap], exit.targetX, exit.targetY),
        `${mapId} exit destination in ${exit.targetMap} is outside the map`);
    }
    for (const door of map.doors || []) {
      assert.ok(WORLD_MAPS[door.targetMap], `${mapId} door targets missing map ${door.targetMap}`);
      assert.ok(isMapPositionInBounds(WORLD_MAPS[door.targetMap], door.targetX, door.targetY),
        `${mapId} door destination in ${door.targetMap} is outside the map`);
    }
  }
});

test('all map entrances are connected by walkable tiles', () => {
  for (const mapId of Object.keys(WORLD_MAPS)) {
    const entrances = mapEntrances(mapId);
    if (entrances.length < 2) continue;
    const resolved = entrances.map(entrance => ({
      ...entrance,
      tile: nearestWalkable(mapId, entrance.x, entrance.y)
    }));
    for (const entrance of resolved) {
      assert.ok(entrance.tile, `${mapId} ${entrance.name} has no nearby walkable tile`);
    }
    const start = resolved[0].tile;
    if (!start) continue;
    const reachable = reachableFrom(mapId, start);
    for (const entrance of resolved.slice(1)) {
      assert.ok(entrance.tile && reachable.has(`${entrance.tile.column},${entrance.tile.row}`),
        `${mapId} ${entrance.name} is unreachable from ${resolved[0].name}`);
    }
  }
});

test('puzzle locations and sequences are valid and in bounds', () => {
  for (const [mapId, map] of Object.entries(WORLD_MAPS)) {
    for (const puzzle of map.puzzles || []) {
      const locations = [
        ...(puzzle.levers || []),
        ...(puzzle.targets || []),
        ...(puzzle.block ? [puzzle.block] : []),
        ...(puzzle.plate ? [puzzle.plate] : []),
        ...puzzle.barriers,
        ...puzzle.gates,
        ...(puzzle.secrets || []),
        ...(puzzle.traps || []),
        puzzle.chest
      ];
      for (const point of locations) {
        assert.ok(Number.isInteger(point.x) && Number.isInteger(point.y) &&
          point.x >= 0 && point.y >= 0 && point.x < map.width && point.y < map.height,
        `${mapId}/${puzzle.id} has an out-of-bounds location`);
      }
      const interactiveLocations = [
        ...(puzzle.levers || []),
        ...(puzzle.targets || []),
        ...(puzzle.block ? [puzzle.block] : []),
        ...(puzzle.plate ? [puzzle.plate] : [])
      ];
      for (const point of interactiveLocations) {
        assert.ok(isWalkable(mapId, point.x, point.y),
          `${mapId}/${puzzle.id} interactive object overlays a solid tile`);
      }
      const sequenceLength = puzzle.sequence?.length ?? 0;
      assert.ok(sequenceLength === 0 || interactiveLocations.length > 0,
        `${mapId}/${puzzle.id} defines a sequence without interactive objects`);
      for (const index of puzzle.sequence || []) {
        assert.ok(Number.isInteger(index) && index >= 0 && index < interactiveLocations.length,
          `${mapId}/${puzzle.id} sequence index ${index} has no matching object`);
      }
      assert.ok(Number.isSafeInteger(puzzle.rewardCoins) && puzzle.rewardCoins >= 0,
        `${mapId}/${puzzle.id} has an invalid coin reward`);
    }
  }
});

test('every puzzle interaction can be reached from a map entrance', () => {
  for (const [mapId, map] of Object.entries(WORLD_MAPS)) {
    const puzzles = map.puzzles || [];
    if (puzzles.length === 0) continue;

    const start = mapEntrances(mapId)
      .map(entrance => nearestWalkable(mapId, entrance.x, entrance.y))
      .find((entrance): entrance is NonNullable<typeof entrance> => entrance !== null);
    assert.ok(start, `${mapId} puzzle map has a reachable entrance`);
    if (!start) continue;

    const reachable = reachableFrom(mapId, start);
    for (const puzzle of puzzles) {
      const interactiveLocations = [
        ...(puzzle.levers || []),
        ...(puzzle.targets || []),
        ...(puzzle.block ? [puzzle.block] : []),
        ...(puzzle.plate ? [puzzle.plate] : [])
      ];
      for (const location of interactiveLocations) {
        assert.ok(reachable.has(`${location.x},${location.y}`),
          `${mapId}/${puzzle.id} interaction at ${location.x},${location.y} is reachable`);
      }
    }
  }
});

test('rival duels are placed on accessible routes before their story gates', () => {
  const stages = [
    { mapId: 'route2', target: 'rival_duel_1', gateMapId: 'route2', destination: 'orleans', condition: 'rivalDuelOne' },
    { mapId: 'route4', target: 'rival_duel_2', gateMapId: 'route4', destination: 'tours', condition: 'rivalDuelTwo' },
    { mapId: 'royalRoad', target: 'rival_duel_3', gateMapId: 'royalRoad', destination: 'capital', condition: 'rivalDuelThree' }
  ] as const;

  for (const stage of stages) {
    assert.equal(getRivalDuelNumberForMap(stage.mapId), stages.indexOf(stage) + 1);
    const map = WORLD_MAPS[stage.mapId];
    const rival = map.enemies.find(enemy => enemy.isQuestTarget === stage.target);
    assert.ok(rival, `${stage.mapId} has its rival encounter`);
    assert.equal(rival.neutralUntilProvoked, true, `${stage.target} waits for the player to strike first`);
    const start = mapEntrances(stage.mapId)
      .map(entrance => nearestWalkable(stage.mapId, entrance.x, entrance.y))
      .find((entrance): entrance is NonNullable<typeof entrance> => entrance !== null);
    assert.ok(start, `${stage.mapId} has a reachable entrance`);
    if (start) {
      const reachable = reachableFrom(stage.mapId, start);
      assert.ok(reachable.has(`${Math.floor(rival.x / TILE_SIZE)},${Math.floor(rival.y / TILE_SIZE)}`),
        `${stage.target} can be reached from a map entrance`);
    }

    const gate = WORLD_MAPS[stage.gateMapId].exits.find(exit => exit.targetMap === stage.destination);
    assert.equal(gate?.condition, stage.condition, `${stage.destination} is gated by this duel`);
    assert.ok(gate?.lockMessage, `${stage.destination} explains its lock`);
  }

  assert.equal(
    WORLD_MAPS.orleans.exits.find(exit => exit.targetMap === 'route4')?.condition,
    'canEnterRoute4',
    'the existing Orléans ledger gate is preserved'
  );
  assert.equal(
    WORLD_MAPS.tours.exits.find(exit => exit.targetMap === 'route5')?.condition,
    'canEnterRoute5',
    'the existing Tours archive gate is preserved'
  );
});

test('river routes keep distinct reachable stone-bridge crossings', () => {
  const crossings = [
    { mapId: 'route1', riverRows: [8] },
    { mapId: 'route2', riverRows: [8, 9] }
  ] as const;

  for (const { mapId, riverRows } of crossings) {
    const map = WORLD_MAPS[mapId];
    for (const rowIndex of riverRows) {
      const row = map.layout[rowIndex];
      for (let column = 2; column < map.width - 2; column++) {
        if (column >= 8 && column <= 11) {
          assert.ok(row[column] === 'C' || row[column] === 'D',
            `${mapId} bridge tile at ${column},${rowIndex} remains walkable`);
        } else {
          assert.equal(row[column], 'W', `${mapId} river blocks ${column},${rowIndex}`);
        }
      }
    }

    const southernEntrance = mapEntrances(mapId)[0];
    const start = nearestWalkable(mapId, southernEntrance.x, southernEntrance.y);
    assert.ok(start, `${mapId} southern entrance has a nearby walkable tile`);
    if (!start) continue;
    const reachable = reachableFrom(mapId, start);
    for (const row of riverRows) {
      for (let column = 8; column <= 11; column++) {
        assert.ok(reachable.has(`${column},${row}`),
          `${mapId} bridge tile at ${column},${row} is reachable`);
      }
    }
  }
});

test('mountain and vineyard routes retain their regional landmarks', () => {
  const mountainPass = WORLD_MAPS.route4;
  assert.equal(mountainPass.layout[12][14], 'Z', 'the ridge has a standing-stone marker');
  assert.equal(mountainPass.layout[12][30], 'Z', 'the ridge marker pair frames the pass');
  const passStart = mapEntrances('route4')
    .map(entrance => nearestWalkable('route4', entrance.x, entrance.y))
    .find((entrance): entrance is NonNullable<typeof entrance> => entrance !== null);
  assert.ok(passStart, 'mountain pass has a reachable entrance');
  if (passStart) {
    const reachable = reachableFrom('route4', passStart);
    for (let column = 16; column <= 23; column++) {
      assert.equal(mountainPass.layout[15][column], 'C', `ridge trail tile ${column},15 is cobbled`);
      assert.ok(reachable.has(`${column},15`), `ridge trail tile ${column},15 remains reachable`);
    }
  }

  const vineyard = WORLD_MAPS.route5;
  for (let row = 12; row <= 18; row++) {
    if (row === 15) {
      assert.equal(TILE_DEFS[vineyard.layout[row][14]].solid, false,
        'west hedge leaves the central puzzle-room entrance open');
    } else {
      assert.equal(vineyard.layout[row][14], 'G', `west vineyard hedge at 14,${row}`);
    }
    assert.equal(vineyard.layout[row][30], 'G', `east vineyard hedge at 30,${row}`);
    if (row !== 15) {
      assert.equal(TILE_DEFS[vineyard.layout[row][14]].solid, TILE_DEFS.T.solid,
        'vine hedges preserve the original wall collision');
    }
  }
});

test('save positions accept map edges and reject invalid coordinates', () => {
  const map = WORLD_MAPS.village;
  assert.ok(isMapPositionInBounds(map, 0, 0));
  assert.ok(isMapPositionInBounds(map, map.width * TILE_SIZE - 1, map.height * TILE_SIZE - 1));
  assert.ok(!isMapPositionInBounds(map, -1, 0));
  assert.ok(!isMapPositionInBounds(map, 0, -1));
  assert.ok(!isMapPositionInBounds(map, map.width * TILE_SIZE, 0));
  assert.ok(!isMapPositionInBounds(map, 0, map.height * TILE_SIZE));
  assert.ok(!isMapPositionInBounds(map, Number.NaN, 0));
  assert.ok(!isMapPositionInBounds(map, 0, Number.POSITIVE_INFINITY));
});
