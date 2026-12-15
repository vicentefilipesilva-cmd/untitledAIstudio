/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { MapData } from '../types/game';

export interface WorldMapTileGids {
  byCharacter: ReadonlyMap<string, number>;
  grassVariant: number;
  canopy: number;
  bridge?: number;
}

export interface WorldMapRenderData {
  width: number;
  height: number;
  ground: number[];
  structures: number[];
  canopy: number[];
}

const floorTiles = new Set(['.', 'F', 'D', 'C', 'W', 'O', 'V']);

export type WorldTerrainTheme =
  | 'pastoral'
  | 'woodland'
  | 'road'
  | 'town'
  | 'riverTown'
  | 'market'
  | 'cathedral'
  | 'vineyardTown'
  | 'royal';

export function getWorldTerrainTheme(map: Pick<MapData, 'id'>): WorldTerrainTheme {
  const mapId = map.id;
  if (mapId === 'forest' || mapId === 'dijon_woods') return 'woodland';
  if (mapId.startsWith('route')) return 'road';
  if (mapId === 'royalRoad' || mapId === 'capital' || mapId === 'castle_approach') return 'royal';
  if (mapId === 'village' || mapId.startsWith('oakhaven_')) return 'pastoral';
  if (mapId === 'aiguemorte') return 'riverTown';
  if (mapId === 'val_de_loire' || mapId === 'orleans') return 'market';
  if (mapId === 'tours') return 'cathedral';
  if (mapId === 'dijon') return 'vineyardTown';
  return 'town';
}

export function createWorldMapRenderData(
  map: MapData,
  gids: WorldMapTileGids
): WorldMapRenderData {
  if (map.layout.length !== map.height) {
    throw new Error(`Map "${map.id}" has ${map.layout.length} rows; expected ${map.height}.`);
  }

  const ground: number[] = [];
  const structures: number[] = [];
  const canopy = Array(map.width * map.height).fill(0) as number[];
  const defaultGround = map.region === 'A quiet home'
    ? 'O'
    : map.id === 'capital' || map.id === 'royalRoad' || map.id === 'castle_approach' ? 'C' : '.';
  const defaultGroundGid = gids.byCharacter.get(defaultGround);
  if (!defaultGroundGid) {
    throw new Error(`Map "${map.id}" has no atlas tile for its default ground "${defaultGround}".`);
  }

  for (let y = 0; y < map.height; y++) {
    const row = map.layout[y];
    if (row === undefined || row.length !== map.width) {
      throw new Error(`Map "${map.id}" row ${y} has an invalid width.`);
    }

    for (let x = 0; x < map.width; x++) {
      const character = row[x];
      const tileGid = gids.byCharacter.get(character);
      if (!tileGid) {
        throw new Error(`Map "${map.id}" uses tile "${character}" without an atlas entry.`);
      }

      if (floorTiles.has(character)) {
        const bridgeDeck = (character === 'C' || character === 'D') &&
          (row[x - 1] === 'W' || row[x + 1] === 'W');
        const groundGid = bridgeDeck && gids.bridge
          ? gids.bridge
          : character === '.' &&
          (x * 17 + y * 31) % 7 === 0 &&
          gids.grassVariant
          ? gids.grassVariant
          : tileGid;
        ground.push(groundGid);
        structures.push(0);
      } else {
        ground.push(defaultGroundGid);
        structures.push(tileGid);
        if (character === 'T' && y > 0) {
          canopy[(y - 1) * map.width + x] = gids.canopy;
        }
      }
    }
  }

  return { width: map.width, height: map.height, ground, structures, canopy };
}
