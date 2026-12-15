import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { WORLD_MAPS, TILE_DEFS } from '../src/game/maps';
import { composeAuthoredSettlementMap } from '../src/game/authoredMaps';

const map = WORLD_MAPS.village;
composeAuthoredSettlementMap(map, TILE_DEFS);
const characters = Object.keys(TILE_DEFS);
const grassVariantId = characters.length;
const canopyId = grassVariantId + 1;
const columns = 8;
const tileEntries: Array<{
  id: number;
  properties: Array<{ name: string; type: string; value: string | number | boolean }>;
}> = characters.map((character, id) => ({
  id,
  properties: [
    { name: 'character', type: 'string', value: character },
    { name: 'sprite', type: 'string', value: TILE_DEFS[character].sprite },
    { name: 'solid', type: 'bool', value: TILE_DEFS[character].solid }
  ]
}));

tileEntries.push({
  id: grassVariantId,
  properties: [
    { name: 'character', type: 'string', value: '.' },
    { name: 'sprite', type: 'string', value: 'tile_grass_alt' },
    { name: 'solid', type: 'bool', value: false }
  ]
});
tileEntries.push({
  id: canopyId,
  properties: [
    { name: 'character', type: 'string', value: '~' },
    { name: 'sprite', type: 'string', value: TILE_DEFS.T.topSprite || 'tile_tree_top' },
    { name: 'solid', type: 'bool', value: true }
  ]
});

const baseCharacters = new Set(['.', 'F', 'D', 'C', 'W']);
const gidFor = (character: string) => characters.indexOf(character) + 1;
const groundData = map.layout.flatMap((row, rowIndex) => [...row].map((character, column) => {
  if (!baseCharacters.has(character)) return gidFor('.');
  if (character === '.' && (column * 17 + rowIndex * 31) % 7 === 0) return grassVariantId + 1;
  return gidFor(character);
}));
const structuresData = map.layout.flatMap(row =>
  [...row].map(character => baseCharacters.has(character) ? 0 : gidFor(character))
);
const gameplayData = map.layout.flatMap(row => [...row].map(gidFor));
const canopyData = Array(map.width * map.height).fill(0) as number[];
map.layout.forEach((row, y) => [...row].forEach((character, x) => {
  if (character === 'T' && y > 0) canopyData[(y - 1) * map.width + x] = canopyId + 1;
}));

const property = (name: string, value: string | number | boolean) => ({
  name,
  type: typeof value === 'number' ? 'int' : typeof value === 'boolean' ? 'bool' : 'string',
  value
});

let objectId = 1;
const objects = [
  ...map.exits.map((exit, index) => ({
    id: objectId++,
    name: `exit-${index + 1}-${exit.targetMap}`,
    type: 'exit',
    x: exit.trigger.x,
    y: exit.trigger.y,
    width: exit.trigger.w,
    height: exit.trigger.h,
    properties: [
      property('targetMap', exit.targetMap),
      property('targetX', exit.targetX),
      property('targetY', exit.targetY),
      property('targetFacing', exit.targetFacing),
      ...(exit.condition ? [property('condition', exit.condition)] : []),
      ...(exit.lockMessage ? [property('lockMessage', exit.lockMessage)] : [])
    ]
  })),
  ...(map.doors || []).map((door, index) => ({
    id: objectId++,
    name: `door-${index + 1}-${door.targetMap}`,
    type: 'door',
    x: door.x,
    y: door.y,
    width: 16,
    height: 16,
    properties: [
      property('targetMap', door.targetMap),
      property('targetX', door.targetX),
      property('targetY', door.targetY),
      property('targetFacing', door.targetFacing)
    ]
  }))
];

const tileCount = tileEntries.length;
const tiledMap = {
  type: 'map',
  version: '1.10',
  tiledversion: '1.10.2',
  orientation: 'orthogonal',
  renderorder: 'right-down',
  width: map.width,
  height: map.height,
  tilewidth: 16,
  tileheight: 16,
  infinite: false,
  nextlayerid: 6,
  nextobjectid: objectId,
  properties: [property('mapId', map.id)],
  tilesets: [{
    firstgid: 1,
    name: 'oakhaven-environment',
    tilewidth: 16,
    tileheight: 16,
    tilecount: tileCount,
    columns,
    image: 'oakhaven-tiles.png',
    imagewidth: columns * 16,
    imageheight: Math.ceil(tileCount / columns) * 16,
    tiles: tileEntries
  }],
  layers: [
    { id: 1, name: 'ground', type: 'tilelayer', width: map.width, height: map.height, data: groundData, opacity: 1, visible: true },
    { id: 2, name: 'structures', type: 'tilelayer', width: map.width, height: map.height, data: structuresData, opacity: 1, visible: true },
    { id: 3, name: 'canopy', type: 'tilelayer', width: map.width, height: map.height, data: canopyData, opacity: 1, visible: true },
    { id: 4, name: 'gameplay', type: 'tilelayer', width: map.width, height: map.height, data: gameplayData, opacity: 1, visible: false },
    { id: 5, name: 'objects', type: 'objectgroup', draworder: 'topdown', objects }
  ]
};

const directory = join('src', 'game', 'maps');
mkdirSync(directory, { recursive: true });
writeFileSync(join(directory, 'oakhaven.tiled.json'), `${JSON.stringify(tiledMap, null, 2)}\n`);
console.log(`Created Tiled map ${map.id} (${map.width}x${map.height}) with ${objects.length} gameplay objects.`);
