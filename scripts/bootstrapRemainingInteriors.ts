import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TILE_DEFS, WORLD_MAPS } from '../src/game/maps';
import { assertValidTiledMapDocument } from '../src/game/tiledMap';
import { createWorldMapTiledDocument } from './worldMapTiledDocument';

const sourceMaps = [
  { id: 'aiguemorte_ferryman', tileset: 'aiguemorte-homes-environment' },
  { id: 'aiguemorte_potter', tileset: 'aiguemorte-homes-environment' },
  { id: 'aiguemorte_lamplighter', tileset: 'aiguemorte-homes-environment' },
  { id: 'val_de_loire_forge', tileset: 'val-de-loire-interiors-environment' },
  { id: 'val_de_loire_market', tileset: 'val-de-loire-interiors-environment' },
  { id: 'loire_smith', tileset: 'val-de-loire-homes-environment' },
  { id: 'loire_boatman', tileset: 'val-de-loire-homes-environment' },
  { id: 'loire_scribe', tileset: 'val-de-loire-homes-environment' },
  { id: 'orleans_flower', tileset: 'orleans-homes-environment' },
  { id: 'orleans_scriptorium', tileset: 'orleans-homes-environment' },
  { id: 'orleans_canal', tileset: 'orleans-homes-environment' },
  { id: 'tours_bellkeeper', tileset: 'tours-homes-environment' },
  { id: 'tours_baker', tileset: 'tours-homes-environment' },
  { id: 'tours_trader', tileset: 'tours-homes-environment' }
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
