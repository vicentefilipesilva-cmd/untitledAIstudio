import type { MapData, TileDef } from '../src/types/game';
import type {
  TiledMapDocument,
  TiledProperty
} from '../src/game/tiledMap';

const TILE_COLUMNS = 8;
const FLOOR_CHARACTERS = new Set(['.', 'F', 'D', 'C', 'W']);

type ExportableTiledMap = TiledMapDocument & {
  version: string;
  tiledversion: string;
  renderorder: string;
  infinite: boolean;
  nextlayerid: number;
  nextobjectid: number;
};

const property = (name: string, value: string | number | boolean): TiledProperty => ({
  name,
  type: typeof value === 'number' ? 'int' : typeof value === 'boolean' ? 'bool' : 'string',
  value
});

export function createWorldMapTiledDocument(
  map: MapData,
  tileDefinitions: Record<string, TileDef>,
  tilesetName: string,
  imageName: string
): ExportableTiledMap {
  const characters = Object.keys(tileDefinitions);
  const grassVariantId = characters.length;
  const canopyId = grassVariantId + 1;
  const bridgeId = canopyId + 1;
  const waterFrameStartId = bridgeId + 1;
  const characterId = (character: string) => {
    const index = characters.indexOf(character);
    if (index < 0) throw new Error(`Map "${map.id}" uses tile "${character}" without a definition.`);
    return index;
  };
  const tileEntries = characters.map((character, id) => ({
    id,
    properties: [
      property('character', character),
      property('sprite', tileDefinitions[character].sprite),
      property('solid', tileDefinitions[character].solid)
    ]
  }));
  tileEntries.push({
    id: grassVariantId,
    properties: [
      property('character', '.'),
      property('sprite', 'tile_grass_alt'),
      property('solid', false)
    ]
  });
  tileEntries.push({
    id: canopyId,
    properties: [
      property('character', '~'),
      property('sprite', tileDefinitions.T?.topSprite || 'tile_tree_top'),
      property('solid', true)
    ]
  });
  tileEntries.push({
    id: bridgeId,
    properties: [
      property('character', '='),
      property('sprite', 'tile_bridge'),
      property('solid', false)
    ]
  });
  for (let frame = 0; frame < 3; frame++) {
    tileEntries.push({
      id: waterFrameStartId + frame,
      properties: [
        property('character', `W${frame}`),
        property('sprite', `tile_water_${frame}`),
        property('solid', true)
      ]
    });
  }

  const gidFor = (character: string) => characterId(character) + 1;
  const groundData = map.layout.flatMap((row, y) => [...row].map((character, x) => {
    if (!FLOOR_CHARACTERS.has(character)) return gidFor('.');
    if (character === '.' && (x * 17 + y * 31) % 7 === 0) return grassVariantId + 1;
    return gidFor(character);
  }));
  const structuresData = map.layout.flatMap(row =>
    [...row].map(character => FLOOR_CHARACTERS.has(character) ? 0 : gidFor(character))
  );
  const gameplayData = map.layout.flatMap(row => [...row].map(gidFor));
  const canopyData = Array(map.width * map.height).fill(0) as number[];
  map.layout.forEach((row, y) => [...row].forEach((character, x) => {
    if (character === 'T' && y > 0) canopyData[(y - 1) * map.width + x] = canopyId + 1;
  }));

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

  return {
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
    properties: [
      property('mapId', map.id),
      property('region', map.region)
    ],
    tilesets: [{
      firstgid: 1,
      name: tilesetName,
      tilewidth: 16,
      tileheight: 16,
      tilecount: tileCount,
      columns: TILE_COLUMNS,
      image: imageName,
      imagewidth: TILE_COLUMNS * 16,
      imageheight: Math.ceil(tileCount / TILE_COLUMNS) * 16,
      tiles: tileEntries
    }],
    layers: [
      { id: 1, name: 'ground', type: 'tilelayer', width: map.width, height: map.height, data: groundData, opacity: 1, visible: true },
      { id: 2, name: 'structures', type: 'tilelayer', width: map.width, height: map.height, data: structuresData, opacity: 1, visible: true },
      { id: 3, name: 'canopy', type: 'tilelayer', width: map.width, height: map.height, data: canopyData, opacity: 1, visible: true },
      { id: 4, name: 'gameplay', type: 'tilelayer', width: map.width, height: map.height, data: gameplayData, opacity: 1, visible: false },
      { id: 5, name: 'objects', type: 'objectgroup', objects }
    ]
  };
}
