import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TILE_DEFS, WORLD_MAPS } from '../src/game/maps';
import { assertValidTiledMapDocument } from '../src/game/tiledMap';
import { createWorldMapTiledDocument } from './worldMapTiledDocument';

const sourceMaps = [
  { id: 'route5', tileset: 'route-five-environment' },
  { id: 'dijon', tileset: 'dijon-environment' },
  { id: 'dijon_wine_cellar', tileset: 'dijon-interiors-environment' },
  { id: 'dijon_vintner', tileset: 'dijon-interiors-environment' },
  { id: 'dijon_cooper', tileset: 'dijon-interiors-environment' },
  { id: 'dijon_cellar', tileset: 'dijon-interiors-environment' }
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
