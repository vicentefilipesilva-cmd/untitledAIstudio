import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TILE_DEFS, WORLD_MAPS } from '../src/game/maps';
import { assertValidTiledMapDocument } from '../src/game/tiledMap';
import { composeAuthoredSettlementMap } from '../src/game/authoredMaps';
import { createWorldMapTiledDocument } from './worldMapTiledDocument';

const map = WORLD_MAPS.village;
composeAuthoredSettlementMap(map, TILE_DEFS);
const document = createWorldMapTiledDocument(
  map,
  TILE_DEFS,
  'oakhaven-environment',
  'oakhaven-tiles.png'
);
assertValidTiledMapDocument(document);

const directory = join('src', 'game', 'maps');
mkdirSync(directory, { recursive: true });
writeFileSync(join(directory, 'oakhaven.tiled.json'), `${JSON.stringify(document, null, 2)}\n`);
console.log(`Created Tiled map ${map.id} (${map.width}x${map.height}).`);
