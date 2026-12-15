import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TILE_DEFS, WORLD_MAPS } from '../src/game/maps';
import { assertValidTiledMapDocument } from '../src/game/tiledMap';
import { createWorldMapTiledDocument } from './worldMapTiledDocument';

const map = WORLD_MAPS.dijon_woods;
const document = createWorldMapTiledDocument(
  map,
  TILE_DEFS,
  'french-medieval-environment',
  'oakhaven-tiles.png'
);
assertValidTiledMapDocument(document);

const directory = join('src', 'game', 'maps');
mkdirSync(directory, { recursive: true });
writeFileSync(join(directory, 'dijon_woods.tiled.json'), `${JSON.stringify(document, null, 2)}\n`);
console.log(`Created Tiled map ${map.id} (${map.width}x${map.height}) with ${map.exits.length} exits.`);
