import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  AIGUEMORTE_BAKERY_TILED_MAP,
  AIGUEMORTE_BARRACKS_TILED_MAP,
  AIGUEMORTE_HOME_TILED_MAP,
  AIGUEMORTE_TILED_MAP,
  CASTLE_APPROACH_TILED_MAP,
  CITY_INTERIOR_TILED_MAPS,
  DIJON_CELLAR_TILED_MAP,
  DIJON_COOPER_TILED_MAP,
  DIJON_TILED_MAP,
  DIJON_VINTNER_TILED_MAP,
  DIJON_WINE_CELLAR_TILED_MAP,
  DIJON_WOODS_TILED_MAP,
  FOREST_TILED_MAP,
  isMapPositionInBounds,
  OAKHAVEN_COTTAGE_TILED_MAP,
  OAKHAVEN_HERBALIST_TILED_MAP,
  OAKHAVEN_INN_TILED_MAP,
  OAKHAVEN_MILLER_TILED_MAP,
  OAKHAVEN_TILED_MAP,
  OAKHAVEN_WOODCUTTER_TILED_MAP,
  ORLEANS_MARKET_TILED_MAP,
  ORLEANS_TILED_MAP,
  ROUTE_FOUR_TILED_MAP,
  ROUTE_FIVE_TILED_MAP,
  ROUTE_ONE_TILED_MAP,
  ROUTE_TWO_TILED_MAP,
  ROYAL_ROAD_TILED_MAP,
  TILE_DEFS,
  TOURS_CHAPEL_TILED_MAP,
  TOURS_TILED_MAP,
  THRONE_ROOM_TILED_MAP,
  VAL_DE_LOIRE_TILED_MAP,
  VILLAGE_BARRACKS_TILED_MAP,
  WORLD_MAPS
} from '../src/game/maps';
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
    { mapId: 'royalRoad', target: 'rival_duel_3', gateMapId: 'royalRoad', destination: 'castle_approach', condition: 'rivalDuelThree' }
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

test('Dijon sends the wine convoy quest into its own connected woods map', () => {
  const dijon = WORLD_MAPS.dijon;
  const woods = WORLD_MAPS.dijon_woods;
  const entrance = dijon.exits.find(exit => exit.targetMap === 'dijon_woods');
  const returnExit = woods.exits.find(exit => exit.targetMap === 'dijon');

  assert.ok(entrance);
  assert.equal(entrance.condition, 'hasWineTrail');
  assert.ok(returnExit, 'the woods return to Dijon');
  assert.equal(woods.width, 48);
  assert.equal(woods.height, 36);
  for (let row = 17; row <= 20; row++) {
    assert.equal(TILE_DEFS[woods.layout[row]?.[0]]?.solid, false, `woods west gate row ${row}`);
    assert.equal(
      TILE_DEFS[dijon.layout[row]?.[dijon.width - 1]]?.solid,
      false,
      `Dijon east gate row ${row}`
    );
  }
  assert.equal(dijon.enemies.some(enemy => enemy.isQuestTarget === 'royal_convoy_lord'), false);
  assert.ok(woods.enemies.some(enemy =>
    enemy.isQuestTarget === 'royal_convoy_lord' && enemy.neutralUntilProvoked === true
  ));
  assert.ok(woods.puzzles?.some(puzzle => puzzle.id === 'shadow-switches'));
  assert.equal(dijon.puzzles?.some(puzzle => puzzle.id === 'shadow-switches') ?? false, false);
});

test('Dijon woods Tiled source preserves its gameplay and quest data', () => {
  const gameplay = DIJON_WOODS_TILED_MAP.layers.find(
    layer => layer.type === 'tilelayer' && layer.name === 'gameplay'
  );
  const objects = DIJON_WOODS_TILED_MAP.layers.find(
    layer => layer.type === 'objectgroup' && layer.name === 'objects'
  );
  const woods = WORLD_MAPS.dijon_woods;

  assert.ok(gameplay && gameplay.type === 'tilelayer');
  assert.deepEqual(
    Array.from({ length: DIJON_WOODS_TILED_MAP.height }, (_, row) =>
      gameplay.data.slice(row * DIJON_WOODS_TILED_MAP.width, (row + 1) * DIJON_WOODS_TILED_MAP.width)
        .map(gid => DIJON_WOODS_TILED_MAP.tilesets[0].tiles.find(tile =>
          tile.id + DIJON_WOODS_TILED_MAP.tilesets[0].firstgid === gid
        )?.properties?.find(property => property.name === 'character')?.value)
        .join('')
    ),
    woods.layout
  );
  assert.ok(objects && objects.type === 'objectgroup');
  assert.equal(objects.objects.length, woods.exits.length);
  const [returnExit] = woods.exits;
  const [tiledReturnExit] = objects.objects;
  assert.ok(returnExit && tiledReturnExit);
  assert.equal(tiledReturnExit.type, 'exit');
  assert.equal(tiledReturnExit.x, returnExit.trigger.x);
  assert.equal(tiledReturnExit.y, returnExit.trigger.y);
  assert.equal(
    tiledReturnExit.properties?.find(property => property.name === 'targetMap')?.value,
    returnExit.targetMap
  );
  assert.equal(
    tiledReturnExit.properties?.find(property => property.name === 'targetX')?.value,
    returnExit.targetX
  );
  assert.equal(
    tiledReturnExit.properties?.find(property => property.name === 'targetY')?.value,
    returnExit.targetY
  );
  assert.ok(woods.enemies.some(enemy => enemy.isQuestTarget === 'royal_convoy_lord'));
  assert.ok(woods.puzzles?.some(puzzle => puzzle.id === 'shadow-switches'));
});

test('authored campaign sources preserve layouts, exits, and doors', () => {
  const sources = [
    ...Object.entries(CITY_INTERIOR_TILED_MAPS).map(([mapId, document]) => ({
      mapId,
      document
    })),
    { mapId: 'village', document: OAKHAVEN_TILED_MAP },
    { mapId: 'oakhaven_cottage', document: OAKHAVEN_COTTAGE_TILED_MAP },
    { mapId: 'oakhaven_inn', document: OAKHAVEN_INN_TILED_MAP },
    { mapId: 'village_barracks', document: VILLAGE_BARRACKS_TILED_MAP },
    { mapId: 'oakhaven_miller', document: OAKHAVEN_MILLER_TILED_MAP },
    { mapId: 'oakhaven_herbalist', document: OAKHAVEN_HERBALIST_TILED_MAP },
    { mapId: 'oakhaven_woodcutter', document: OAKHAVEN_WOODCUTTER_TILED_MAP },
    { mapId: 'aiguemorte', document: AIGUEMORTE_TILED_MAP },
    { mapId: 'aiguemorte_bakery', document: AIGUEMORTE_BAKERY_TILED_MAP },
    { mapId: 'aiguemorte_home', document: AIGUEMORTE_HOME_TILED_MAP },
    { mapId: 'aiguemorte_barracks', document: AIGUEMORTE_BARRACKS_TILED_MAP },
    { mapId: 'forest', document: FOREST_TILED_MAP },
    { mapId: 'route1', document: ROUTE_ONE_TILED_MAP },
    { mapId: 'route2', document: ROUTE_TWO_TILED_MAP },
    { mapId: 'orleans', document: ORLEANS_TILED_MAP },
    { mapId: 'orleans_market', document: ORLEANS_MARKET_TILED_MAP },
    { mapId: 'route4', document: ROUTE_FOUR_TILED_MAP },
    { mapId: 'tours', document: TOURS_TILED_MAP },
    { mapId: 'tours_chapel', document: TOURS_CHAPEL_TILED_MAP },
    { mapId: 'route5', document: ROUTE_FIVE_TILED_MAP },
    { mapId: 'dijon', document: DIJON_TILED_MAP },
    { mapId: 'dijon_wine_cellar', document: DIJON_WINE_CELLAR_TILED_MAP },
    { mapId: 'dijon_vintner', document: DIJON_VINTNER_TILED_MAP },
    { mapId: 'dijon_cooper', document: DIJON_COOPER_TILED_MAP },
    { mapId: 'dijon_cellar', document: DIJON_CELLAR_TILED_MAP },
    { mapId: 'dijon_woods', document: DIJON_WOODS_TILED_MAP },
    { mapId: 'royalRoad', document: ROYAL_ROAD_TILED_MAP },
    { mapId: 'castle_approach', document: CASTLE_APPROACH_TILED_MAP },
    { mapId: 'capital', document: THRONE_ROOM_TILED_MAP },
    { mapId: 'val_de_loire', document: VAL_DE_LOIRE_TILED_MAP }
  ] as const;

  for (const { mapId, document } of sources) {
    const map = WORLD_MAPS[mapId];
    const gameplay = document.layers.find(
      layer => layer.type === 'tilelayer' && layer.name === 'gameplay'
    );
    const objects = document.layers.find(
      layer => layer.type === 'objectgroup' && layer.name === 'objects'
    );
    assert.ok(gameplay && gameplay.type === 'tilelayer', `${mapId} gameplay layer`);
    assert.ok(objects && objects.type === 'objectgroup', `${mapId} objects layer`);

    const tiles = new Map<number, string>();
    for (const tileset of document.tilesets) {
      for (const tile of tileset.tiles) {
        const character = tile.properties?.find(property => property.name === 'character')?.value;
        if (typeof character === 'string') tiles.set(tileset.firstgid + tile.id, character);
      }
    }
    const layout = Array.from({ length: document.height }, (_, row) =>
      gameplay.data.slice(row * document.width, (row + 1) * document.width)
        .map(gid => tiles.get(gid) ?? '')
        .join('')
    );
    assert.deepEqual(layout, map.layout, `${mapId} gameplay layout`);

    const getProperty = (object: typeof objects.objects[number], name: string) =>
      object.properties?.find(property => property.name === name)?.value;
    const tiledExits = objects.objects.filter(object => object.type === 'exit');
    assert.deepEqual(
      tiledExits.map(object => ({
        x: object.x,
        y: object.y,
        width: object.width,
        height: object.height,
        targetMap: getProperty(object, 'targetMap'),
        targetX: getProperty(object, 'targetX'),
        targetY: getProperty(object, 'targetY'),
        targetFacing: getProperty(object, 'targetFacing')
      })),
      map.exits.map(exit => ({
        x: exit.trigger.x,
        y: exit.trigger.y,
        width: exit.trigger.w,
        height: exit.trigger.h,
        targetMap: exit.targetMap,
        targetX: exit.targetX,
        targetY: exit.targetY,
        targetFacing: exit.targetFacing
      })),
      `${mapId} exits`
    );
    assert.deepEqual(
      objects.objects.filter(object => object.type === 'door').map(object => ({
        x: object.x,
        y: object.y,
        targetMap: getProperty(object, 'targetMap'),
        targetX: getProperty(object, 'targetX'),
        targetY: getProperty(object, 'targetY'),
        targetFacing: getProperty(object, 'targetFacing')
      })),
      (map.doors || []).map(door => ({
        x: door.x,
        y: door.y,
        targetMap: door.targetMap,
        targetX: door.targetX,
        targetY: door.targetY,
        targetFacing: door.targetFacing
      })),
      `${mapId} doors`
    );
  }

  assert.deepEqual(
    sources.map(source => source.mapId).sort(),
    Object.keys(WORLD_MAPS).sort(),
    'every gameplay map has an authored Tiled source'
  );

  assert.equal(
    WORLD_MAPS.aiguemorte.exits.find(exit => exit.targetMap === 'route1')?.condition,
    'canEnterRoute1',
    'the flour quest still gates Aiguemorte’s northern road'
  );
  assert.ok(WORLD_MAPS.aiguemorte.enemies.some(enemy => enemy.isQuestTarget === 'flour_bandit'));
  assert.ok(WORLD_MAPS.aiguemorte_bakery.npcs.some(npc => npc.id === 'baker_woman'));
  assert.ok(WORLD_MAPS.aiguemorte_barracks.npcs.some(npc => npc.id === 'town_guard'));
  assert.ok(WORLD_MAPS.aiguemorte_ferryman.npcs.some(npc =>
    npc.id === 'aiguemorte_ferryman_resident'
  ));
  assert.ok(WORLD_MAPS.val_de_loire_forge.npcs.some(npc => npc.id === 'blacksmith'));
  assert.ok(WORLD_MAPS.loire_scribe.npcs.some(npc => npc.id === 'loire_scribe_resident'));
  assert.ok(WORLD_MAPS.orleans_scriptorium.npcs.some(npc =>
    npc.id === 'orleans_scriptorium_resident'
  ));
  assert.ok(WORLD_MAPS.tours_baker.npcs.some(npc => npc.id === 'tours_baker_resident'));
  assert.ok(WORLD_MAPS.oakhaven_cottage.npcs.some(npc => npc.id === 'oldman'));
  assert.ok(WORLD_MAPS.oakhaven_inn.npcs.some(npc => npc.id === 'innkeeper'));
  assert.ok(WORLD_MAPS.village_barracks.npcs.some(npc => npc.id === 'village_guard'));
  assert.ok(WORLD_MAPS.oakhaven_miller.npcs.some(npc => npc.id === 'oakhaven_miller_resident'));
  assert.ok(WORLD_MAPS.forest.altar, 'the altar remains available in Whispering Weald');
  assert.ok(WORLD_MAPS.forest.puzzles?.some(puzzle => puzzle.id === 'whispering-levers'));
  assert.ok(WORLD_MAPS.route1.puzzles?.some(puzzle => puzzle.id === 'river-stone-block'));
  assert.equal(
    WORLD_MAPS.val_de_loire.exits.find(exit => exit.targetMap === 'route2')?.condition,
    'canEnterHighroad'
  );
  assert.ok(WORLD_MAPS.val_de_loire.doors?.some(door => door.targetMap === 'val_de_loire_forge'));
  assert.ok(WORLD_MAPS.val_de_loire.doors?.some(door => door.targetMap === 'val_de_loire_market'));
  assert.equal(
    WORLD_MAPS.route2.exits.find(exit => exit.targetMap === 'orleans')?.condition,
    'rivalDuelOne'
  );
  assert.ok(WORLD_MAPS.route2.enemies.some(enemy => enemy.isQuestTarget === 'rival_duel_1'));
  assert.equal(
    WORLD_MAPS.orleans.exits.find(exit => exit.targetMap === 'route4')?.condition,
    'canEnterRoute4'
  );
  assert.ok(WORLD_MAPS.orleans.enemies.some(enemy => enemy.isQuestTarget === 'orleans_ledger_guard'));
  assert.ok(WORLD_MAPS.orleans_market.npcs.some(npc => npc.id === 'orleans_citizen'));
  assert.equal(
    WORLD_MAPS.route4.exits.find(exit => exit.targetMap === 'tours')?.condition,
    'rivalDuelTwo'
  );
  assert.ok(WORLD_MAPS.route4.enemies.some(enemy => enemy.isQuestTarget === 'rival_duel_2'));
  assert.ok(WORLD_MAPS.route4.puzzles?.some(puzzle => puzzle.id === 'hilltop-target-switches'));
  assert.equal(
    WORLD_MAPS.tours.exits.find(exit => exit.targetMap === 'route5')?.condition,
    'canEnterRoute5'
  );
  assert.ok(WORLD_MAPS.tours.enemies.some(enemy => enemy.isQuestTarget === 'tours_archive_guard'));
  assert.ok(WORLD_MAPS.tours_chapel.npcs.some(npc => npc.id === 'tours_scholar'));
  assert.ok(WORLD_MAPS.route5.puzzles?.some(puzzle => puzzle.id === 'vineyard-stone-block'));
  assert.equal(
    WORLD_MAPS.dijon.exits.find(exit => exit.targetMap === 'royalRoad')?.condition,
    'hasWineIntel'
  );
  assert.equal(
    WORLD_MAPS.dijon.exits.find(exit => exit.targetMap === 'dijon_woods')?.condition,
    'hasWineTrail'
  );
  assert.ok(WORLD_MAPS.dijon_wine_cellar.npcs.some(npc => npc.id === 'vintner'));
  assert.ok(WORLD_MAPS.dijon_vintner.npcs.some(npc => npc.id === 'dijon_vintner_resident'));
  assert.equal(
    WORLD_MAPS.royalRoad.exits.find(exit => exit.targetMap === 'castle_approach')?.condition,
    'rivalDuelThree'
  );
  assert.ok(WORLD_MAPS.royalRoad.enemies.some(enemy => enemy.isQuestTarget === 'rival_duel_3'));
  assert.equal(
    WORLD_MAPS.castle_approach.exits.find(exit => exit.targetMap === 'capital')?.condition,
    'canEnterCastle'
  );
  assert.ok(WORLD_MAPS.castle_approach.puzzles?.some(puzzle => puzzle.id === 'castle-gate-levers'));
  assert.ok(WORLD_MAPS.capital.exits.some(exit => exit.targetMap === 'castle_approach'));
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

test('the royal road leads through a gated castle courtyard to the throne room', () => {
  const royalRoad = WORLD_MAPS.royalRoad;
  const approach = WORLD_MAPS.castle_approach;
  const throneRoom = WORLD_MAPS.capital;
  const approachExit = royalRoad.exits.find(exit => exit.targetMap === 'castle_approach');
  const throneExit = approach.exits.find(exit => exit.targetMap === 'capital');
  const returnExit = throneRoom.exits.find(exit => exit.targetMap === 'castle_approach');
  const gatePuzzle = approach.puzzles?.find(puzzle => puzzle.id === 'castle-gate-levers');

  assert.ok(approach.width > 40 && approach.height > 30, 'the castle courtyard is a scrolling multi-screen map');
  assert.equal(approachExit?.condition, 'rivalDuelThree', 'the final rival duel still gates castle access');
  assert.equal(throneExit?.condition, 'canEnterCastle', 'the throne room remains behind the royal decree and rival gates');
  assert.equal(returnExit?.targetMap, 'castle_approach', 'the throne room returns to the courtyard');
  assert.equal(gatePuzzle?.type, 'lever-sequence', 'a mechanical lever puzzle controls the portcullis');
  assert.equal(gatePuzzle?.sequence?.length, 2, 'the portcullis requires both levers in order');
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
