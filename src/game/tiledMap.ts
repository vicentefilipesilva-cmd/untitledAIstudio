/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TILE_SIZE, type Direction, type DoorData, type ExitTrigger, type MapData, type TileDef } from '../types/game';

export interface TiledProperty {
  name: string;
  type?: string;
  value: string | number | boolean;
}

export interface TiledTile {
  id: number;
  properties?: TiledProperty[];
}

export interface TiledTileset {
  firstgid: number;
  name: string;
  tilewidth: number;
  tileheight: number;
  tilecount: number;
  columns: number;
  image: string;
  imagewidth: number;
  imageheight: number;
  tiles: TiledTile[];
}

export interface TiledTileLayer {
  id: number;
  name: string;
  type: 'tilelayer';
  width: number;
  height: number;
  data: number[];
  visible?: boolean;
  opacity?: number;
}

export interface TiledObject {
  id: number;
  name: string;
  type: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  properties?: TiledProperty[];
}

export interface TiledObjectLayer {
  id: number;
  name: string;
  type: 'objectgroup';
  objects: TiledObject[];
}

export type TiledLayer = TiledTileLayer | TiledObjectLayer;

export interface TiledMapDocument {
  type: 'map';
  orientation: 'orthogonal';
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  layers: TiledLayer[];
  tilesets: TiledTileset[];
  properties?: TiledProperty[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value);

const isProperty = (value: unknown): value is TiledProperty =>
  isRecord(value) &&
  typeof value.name === 'string' &&
  (typeof value.value === 'string' || typeof value.value === 'number' || typeof value.value === 'boolean');

const isPropertyArray = (value: unknown): value is TiledProperty[] =>
  value === undefined || (Array.isArray(value) && value.every(isProperty));

const isTile = (value: unknown): value is TiledTile =>
  isRecord(value) && isInteger(value.id) && isPropertyArray(value.properties);

const isTileset = (value: unknown): value is TiledTileset =>
  isRecord(value) &&
  isInteger(value.firstgid) && value.firstgid > 0 &&
  typeof value.name === 'string' &&
  isInteger(value.tilewidth) && value.tilewidth > 0 &&
  isInteger(value.tileheight) && value.tileheight > 0 &&
  isInteger(value.tilecount) && value.tilecount > 0 &&
  isInteger(value.columns) && value.columns > 0 &&
  typeof value.image === 'string' &&
  isInteger(value.imagewidth) && value.imagewidth > 0 &&
  isInteger(value.imageheight) && value.imageheight > 0 &&
  Array.isArray(value.tiles) && value.tiles.every(isTile);

const isTileLayer = (value: unknown): value is TiledTileLayer =>
  isRecord(value) &&
  isInteger(value.id) && value.id > 0 &&
  typeof value.name === 'string' &&
  value.type === 'tilelayer' &&
  isInteger(value.width) && value.width > 0 &&
  isInteger(value.height) && value.height > 0 &&
  Array.isArray(value.data) && value.data.every(gid => isInteger(gid) && gid >= 0);

const isTiledObject = (value: unknown): value is TiledObject =>
  isRecord(value) &&
  isInteger(value.id) && value.id > 0 &&
  typeof value.name === 'string' &&
  typeof value.type === 'string' &&
  typeof value.x === 'number' && Number.isFinite(value.x) &&
  typeof value.y === 'number' && Number.isFinite(value.y) &&
  (value.width === undefined || (typeof value.width === 'number' && Number.isFinite(value.width))) &&
  (value.height === undefined || (typeof value.height === 'number' && Number.isFinite(value.height))) &&
  isPropertyArray(value.properties);

const isObjectLayer = (value: unknown): value is TiledObjectLayer =>
  isRecord(value) &&
  isInteger(value.id) && value.id > 0 &&
  typeof value.name === 'string' &&
  value.type === 'objectgroup' &&
  Array.isArray(value.objects) && value.objects.every(isTiledObject);

const isLayer = (value: unknown): value is TiledLayer =>
  isTileLayer(value) || isObjectLayer(value);

export function assertValidTiledMapDocument(value: unknown): asserts value is TiledMapDocument {
  if (!isRecord(value) ||
    value.type !== 'map' ||
    value.orientation !== 'orthogonal' ||
    !isInteger(value.width) || value.width < 1 ||
    !isInteger(value.height) || value.height < 1 ||
    !isInteger(value.tilewidth) || value.tilewidth < 1 ||
    !isInteger(value.tileheight) || value.tileheight < 1 ||
    !Array.isArray(value.layers) || !value.layers.every(isLayer) ||
    !Array.isArray(value.tilesets) || value.tilesets.length === 0 || !value.tilesets.every(isTileset) ||
    !isPropertyArray(value.properties)) {
    throw new Error('Invalid Tiled map: expected a finite orthogonal map with supported tile/object layers and tilesets.');
  }

  const layerNames = new Set<string>();
  const layerIds = new Set<number>();
  for (const layer of value.layers) {
    if (layerNames.has(layer.name) || layerIds.has(layer.id)) {
      throw new Error(`Invalid Tiled map: duplicate layer name or id at "${layer.name}".`);
    }
    layerNames.add(layer.name);
    layerIds.add(layer.id);
    if (layer.type === 'tilelayer' &&
      (layer.width !== value.width || layer.height !== value.height ||
        layer.data.length !== value.width * value.height)) {
      throw new Error(`Invalid Tiled map: tile layer "${layer.name}" does not match the map dimensions.`);
    }
  }

  const gameplayLayer = value.layers.find(layer => layer.type === 'tilelayer' && layer.name === 'gameplay');
  if (!gameplayLayer) throw new Error('Invalid Tiled map: required "gameplay" tile layer is missing.');
  if (!value.layers.some(layer => layer.type === 'objectgroup' && layer.name === 'objects')) {
    throw new Error('Invalid Tiled map: required "objects" object layer is missing.');
  }

  const tileGids = new Set<number>();
  for (const tileset of value.tilesets) {
    if (tileset.tilewidth !== value.tilewidth || tileset.tileheight !== value.tileheight) {
      throw new Error(`Invalid Tiled map: tileset "${tileset.name}" uses a different tile size.`);
    }
    for (const tile of tileset.tiles) {
      const gid = tileset.firstgid + tile.id;
      if (tile.id >= tileset.tilecount || tileGids.has(gid)) {
        throw new Error(`Invalid Tiled map: duplicate or out-of-range tile id ${tile.id} in "${tileset.name}".`);
      }
      tileGids.add(gid);
      if (typeof getPropertyValue(tile.properties, 'character') !== 'string' ||
        typeof getPropertyValue(tile.properties, 'sprite') !== 'string') {
        throw new Error(`Invalid Tiled map: tile ${tile.id} in "${tileset.name}" needs character and sprite properties.`);
      }
    }
  }

  for (const layer of value.layers) {
    if (layer.type === 'objectgroup') {
      const objectIds = new Set<number>();
      for (const object of layer.objects) {
        if (objectIds.has(object.id)) {
          throw new Error(`Invalid Tiled map: duplicate object id ${object.id} in "${layer.name}".`);
        }
        objectIds.add(object.id);
      }
      continue;
    }
    for (const gid of layer.data) {
      if (gid === 0) continue;
      const tile = findTileByGid(value.tilesets, gid);
      if (!tile) throw new Error(`Invalid Tiled map: layer "${layer.name}" references unknown gid ${gid}.`);
    }
  }
}

export function adaptTiledMapToGameMap(
  document: unknown,
  baseMap: MapData,
  tileDefinitions: Record<string, TileDef>
): MapData {
  assertValidTiledMapDocument(document);
  if (document.tilewidth !== TILE_SIZE || document.tileheight !== TILE_SIZE) {
    throw new Error(`Tiled map "${baseMap.id}" must use the ${TILE_SIZE}-pixel gameplay grid.`);
  }

  const gameplayLayer = document.layers.find(
    (layer): layer is TiledTileLayer => layer.type === 'tilelayer' && layer.name === 'gameplay'
  );
  const objectLayer = document.layers.find(
    (layer): layer is TiledObjectLayer => layer.type === 'objectgroup' && layer.name === 'objects'
  );
  if (!gameplayLayer || !objectLayer) {
    throw new Error(`Tiled map "${baseMap.id}" is missing gameplay or object data.`);
  }

  const layout = Array.from({ length: document.height }, (_, row) => {
    const cells = Array.from({ length: document.width }, (_, column) => {
      const gid = gameplayLayer.data[row * document.width + column];
      if (gid === 0) throw new Error(`Tiled map "${baseMap.id}" has an empty gameplay tile at ${column},${row}.`);
      const tile = findTileByGid(document.tilesets, gid);
      const character = getPropertyValue(tile?.properties, 'character');
      if (typeof character !== 'string' || !tileDefinitions[character]) {
        throw new Error(`Tiled map "${baseMap.id}" has an undefined gameplay tile at ${column},${row}.`);
      }
      return character;
    });
    return cells.join('');
  });

  const exits: ExitTrigger[] = [];
  const doors: DoorData[] = [];
  for (const object of objectLayer.objects) {
    const properties = object.properties;
    const targetMap = getPropertyValue(properties, 'targetMap');
    const targetX = getPropertyValue(properties, 'targetX');
    const targetY = getPropertyValue(properties, 'targetY');
    const targetFacing = getPropertyValue(properties, 'targetFacing');
    if (typeof targetMap !== 'string' || !targetMap ||
      typeof targetX !== 'number' || !Number.isFinite(targetX) ||
      typeof targetY !== 'number' || !Number.isFinite(targetY) ||
      !isDirection(targetFacing)) {
      throw new Error(`Tiled object "${object.name}" in "${baseMap.id}" has invalid destination properties.`);
    }

    if (object.type === 'exit') {
      if (!(object.width && object.width > 0 && object.height && object.height > 0)) {
        throw new Error(`Tiled exit "${object.name}" in "${baseMap.id}" needs positive width and height.`);
      }
      const condition = getPropertyValue(properties, 'condition');
      const lockMessage = getPropertyValue(properties, 'lockMessage');
      if (condition !== undefined && !isExitCondition(condition)) {
        throw new Error(`Tiled exit "${object.name}" in "${baseMap.id}" has an unsupported condition.`);
      }
      if (lockMessage !== undefined && typeof lockMessage !== 'string') {
        throw new Error(`Tiled exit "${object.name}" in "${baseMap.id}" has an invalid lock message.`);
      }
      exits.push({
        trigger: { x: object.x, y: object.y, w: object.width, h: object.height },
        targetMap,
        targetX,
        targetY,
        targetFacing,
        condition,
        lockMessage
      });
    } else if (object.type === 'door') {
      doors.push({ x: object.x, y: object.y, targetMap, targetX, targetY, targetFacing });
    } else {
      throw new Error(`Tiled object "${object.name}" in "${baseMap.id}" has unsupported type "${object.type}".`);
    }
  }

  return {
    ...baseMap,
    width: document.width,
    height: document.height,
    layout,
    exits,
    doors
  };
}

function getPropertyValue(
  properties: TiledProperty[] | undefined,
  name: string
): string | number | boolean | undefined {
  return properties?.find(property => property.name === name)?.value;
}

function findTileByGid(tilesets: TiledTileset[], gid: number): TiledTile | undefined {
  const tileset = [...tilesets]
    .sort((left, right) => right.firstgid - left.firstgid)
    .find(candidate => gid >= candidate.firstgid);
  if (!tileset) return undefined;
  return tileset.tiles.find(tile => tileset.firstgid + tile.id === gid);
}

function isDirection(value: unknown): value is Direction {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

function isExitCondition(value: unknown): value is ExitTrigger['condition'] {
  return value === 'canEnterTown' || value === 'canEnterRoute1' || value === 'canEnterHighroad' ||
    value === 'hasWineIntel' || value === 'hasWineTrail' || value === 'canEnterCastle' || value === 'canEnterRoute4' ||
    value === 'canEnterRoute5' || value === 'rivalDuelOne' || value === 'rivalDuelTwo' ||
    value === 'rivalDuelThree';
}
