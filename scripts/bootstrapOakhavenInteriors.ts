import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TILE_DEFS, WORLD_MAPS } from '../src/game/maps';
import { assertValidTiledMapDocument } from '../src/game/tiledMap';
import { createWorldMapTiledDocument } from './worldMapTiledDocument';

const sourceMaps = [
  { id: 'oakhaven_cottage', tileset: 'oakhaven-interiors-environment' },
  { id: 'oakhaven_inn', tileset: 'oakhaven-interiors-environment' },
  { id: 'village_barracks', tileset: 'oakhaven-interiors-environment' },
  { id: 'oakhaven_miller', tileset: 'oakhaven-homes-environment' },
  { id: 'oakhaven_herbalist', tileset: 'oakhaven-homes-environment' },
  { id: 'oakhaven_woodcutter', tileset: 'oakhaven-homes-environment' }
] as const;
const directory = join('src', 'game', 'maps');
mkdirSync(directory, { recursive: true });

for (const source of sourceMaps) {
  const map = WORLD_MAPS[source.id];
  if (!map) throw new Error(`Cannot author missing map "${source.id}".`);
  const document = createWorldMapTiledDocument(
    map,
    TILE_DEFS,
    source.tileset,
    'oakhaven-tiles.png'
  );
  assertValidTiledMapDocument(document);
  writeFileSync(
    join(directory, `${source.id}.tiled.json`),
    `${JSON.stringify(document, null, 2)}\n`
  );
  console.log(`Created Tiled map ${map.id} (${map.width}x${map.height}).`);
}
