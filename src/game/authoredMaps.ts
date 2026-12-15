/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { MapData, Point, TileDef } from '../types/game';
import { TILE_SIZE } from '../types/game';

type Grid = string[][];
type RouteProfile = {
  material: string;
  via: Point[];
  loops: Point[][];
  groves: Array<{ center: Point; rx: number; ry: number }>;
  meadows: Array<{ center: Point; rx: number; ry: number }>;
  riverRows?: number[];
};

const routeProfiles: Record<string, RouteProfile> = {
  route1: {
    material: 'D',
    via: [{ x: 9, y: 21 }, { x: 9, y: 10 }, { x: 7, y: 6 }],
    loops: [[{ x: 9, y: 20 }, { x: 17, y: 18 }, { x: 25, y: 20 }, { x: 31, y: 16 }, { x: 29, y: 12 }, { x: 20, y: 11 }, { x: 9, y: 14 }]],
    groves: [{ center: { x: 5, y: 6 }, rx: 5, ry: 4 }, { center: { x: 34, y: 23 }, rx: 5, ry: 4 }],
    meadows: [{ center: { x: 27, y: 5 }, rx: 4, ry: 2 }],
    riverRows: [8]
  },
  route2: {
    material: 'D',
    via: [{ x: 9, y: 22 }, { x: 9, y: 10 }, { x: 16, y: 6 }, { x: 29, y: 6 }],
    loops: [[{ x: 9, y: 18 }, { x: 17, y: 21 }, { x: 27, y: 19 }, { x: 33, y: 14 }, { x: 30, y: 11 }, { x: 20, y: 12 }, { x: 9, y: 15 }]],
    groves: [{ center: { x: 5, y: 4 }, rx: 5, ry: 3 }, { center: { x: 33, y: 24 }, rx: 5, ry: 4 }],
    meadows: [{ center: { x: 19, y: 4 }, rx: 5, ry: 2 }],
    riverRows: [8, 9]
  },
  route4: {
    material: 'D',
    via: [{ x: 9, y: 23 }, { x: 14, y: 20 }, { x: 22, y: 16 }, { x: 16, y: 13 }, { x: 9, y: 8 }],
    loops: [[{ x: 14, y: 20 }, { x: 9, y: 17 }, { x: 12, y: 14 }, { x: 21, y: 11 }, { x: 29, y: 15 }, { x: 34, y: 21 }, { x: 27, y: 24 }, { x: 14, y: 20 }]],
    groves: [{ center: { x: 5, y: 22 }, rx: 5, ry: 4 }, { center: { x: 34, y: 5 }, rx: 4, ry: 3 }],
    meadows: [{ center: { x: 24, y: 6 }, rx: 5, ry: 2 }]
  },
  route5: {
    material: 'D',
    via: [{ x: 9, y: 23 }, { x: 12, y: 20 }, { x: 13, y: 15 }, { x: 22, y: 15 }, { x: 28, y: 10 }, { x: 34, y: 8 }],
    loops: [[{ x: 13, y: 15 }, { x: 18, y: 12 }, { x: 25, y: 12 }, { x: 29, y: 9 }, { x: 28, y: 14 }, { x: 24, y: 18 }, { x: 18, y: 17 }, { x: 13, y: 15 }]],
    groves: [{ center: { x: 4, y: 5 }, rx: 3, ry: 3 }, { center: { x: 5, y: 24 }, rx: 3, ry: 3 }],
    meadows: [{ center: { x: 21, y: 5 }, rx: 7, ry: 2 }, { center: { x: 28, y: 23 }, rx: 6, ry: 3 }]
  },
  royalRoad: {
    material: 'C',
    via: [{ x: 9, y: 23 }, { x: 14, y: 20 }, { x: 20, y: 15 }, { x: 19, y: 10 }, { x: 15, y: 6 }, { x: 10, y: 3 }],
    loops: [[{ x: 10, y: 21 }, { x: 7, y: 17 }, { x: 10, y: 13 }, { x: 16, y: 12 }, { x: 23, y: 14 }, { x: 29, y: 18 }, { x: 28, y: 23 }, { x: 20, y: 24 }, { x: 10, y: 21 }]],
    groves: [{ center: { x: 4, y: 5 }, rx: 3, ry: 3 }, { center: { x: 34, y: 24 }, rx: 4, ry: 3 }],
    meadows: [{ center: { x: 29, y: 5 }, rx: 4, ry: 2 }]
  }
};

const settlementProfiles: Record<string, { material: string; pond?: Point; plaza: Point; feature?: Point[] }> = {
  village: { material: 'D', plaza: { x: 15, y: 13 }, feature: [{ x: 22, y: 17 }, { x: 8, y: 17 }] },
  aiguemorte: { material: 'C', plaza: { x: 15, y: 12 }, pond: { x: 27, y: 5 }, feature: [{ x: 26, y: 12 }] },
  val_de_loire: { material: 'C', plaza: { x: 15, y: 12 }, feature: [{ x: 7, y: 16 }, { x: 25, y: 18 }] },
  orleans: { material: 'C', plaza: { x: 15, y: 12 }, feature: [{ x: 9, y: 14 }, { x: 21, y: 14 }] },
  tours: { material: 'C', plaza: { x: 15, y: 12 }, pond: { x: 26, y: 5 }, feature: [{ x: 6, y: 15 }, { x: 25, y: 15 }] },
  dijon: { material: 'D', plaza: { x: 15, y: 12 }, feature: [{ x: 7, y: 15 }, { x: 25, y: 17 }] }
};

const inside = (grid: Grid, x: number, y: number) =>
  y >= 0 && y < grid.length && x >= 0 && x < (grid[y]?.length || 0);

const createGrid = (width: number, height: number, tile: string): Grid =>
  Array.from({ length: height }, () => Array(width).fill(tile));

const isWalkable = (tile: string, definitions: Record<string, TileDef>) =>
  definitions[tile]?.solid === false;

const paintPolyline = (
  grid: Grid,
  points: Point[],
  tile: string,
  width: number,
  roadMask: boolean[][],
  canReplace: (x: number, y: number) => boolean = () => true
) => {
  for (let segment = 0; segment < points.length - 1; segment++) {
    const start = points[segment];
    const end = points[segment + 1];
    if (!start || !end) continue;
    const steps = Math.max(Math.abs(end.x - start.x), Math.abs(end.y - start.y)) * 2;
    for (let step = 0; step <= steps; step++) {
      const ratio = steps === 0 ? 0 : step / steps;
      const centerX = Math.round(start.x + (end.x - start.x) * ratio);
      const centerY = Math.round(start.y + (end.y - start.y) * ratio);
      const minOffset = -Math.floor(width / 2);
      const maxOffset = Math.ceil(width / 2);
      for (let offsetY = minOffset; offsetY < maxOffset; offsetY++) {
        for (let offsetX = minOffset; offsetX < maxOffset; offsetX++) {
          const x = centerX + offsetX;
          const y = centerY + offsetY;
          if (!inside(grid, x, y) || !canReplace(x, y)) continue;
          grid[y][x] = tile;
          roadMask[y][x] = true;
        }
      }
    }
  }
};

const entrancePoint = (map: MapData, exit: MapData['exits'][number]): Point => {
  const centerX = Math.floor((exit.trigger.x + exit.trigger.w / 2) / TILE_SIZE);
  const centerY = Math.floor((exit.trigger.y + exit.trigger.h / 2) / TILE_SIZE);
  if (exit.trigger.x <= 0) return { x: 1, y: Math.max(1, Math.min(map.height - 2, centerY)) };
  if (exit.trigger.x + exit.trigger.w >= map.width * TILE_SIZE) {
    return { x: map.width - 2, y: Math.max(1, Math.min(map.height - 2, centerY)) };
  }
  if (exit.trigger.y <= 0) return { x: Math.max(1, Math.min(map.width - 2, centerX)), y: 1 };
  return { x: Math.max(1, Math.min(map.width - 2, centerX)), y: map.height - 2 };
};

const stampGrove = (grid: Grid, center: Point, radiusX: number, radiusY: number, roadMask?: boolean[][]) => {
  for (let y = center.y - radiusY; y <= center.y + radiusY; y++) {
    for (let x = center.x - radiusX; x <= center.x + radiusX; x++) {
      if (!inside(grid, x, y) || grid[y][x] !== '.') continue;
      if (roadMask?.[y]?.[x]) continue;
      const nx = (x - center.x) / Math.max(1, radiusX);
      const ny = (y - center.y) / Math.max(1, radiusY);
      const seed = (x * 37 + y * 61 + center.x * 17 + center.y * 13) % 11;
      if (nx * nx + ny * ny <= 1 && seed !== 0 && seed !== 5) grid[y][x] = 'T';
    }
  }
};

const stampMeadow = (grid: Grid, center: Point, radiusX: number, radiusY: number, roadMask: boolean[][]) => {
  for (let y = center.y - radiusY; y <= center.y + radiusY; y++) {
    for (let x = center.x - radiusX; x <= center.x + radiusX; x++) {
      if (!inside(grid, x, y) || roadMask[y][x] || grid[y][x] !== '.') continue;
      const nx = (x - center.x) / Math.max(1, radiusX);
      const ny = (y - center.y) / Math.max(1, radiusY);
      const seed = (x * 19 + y * 23 + center.x * 7) % 9;
      if (nx * nx + ny * ny <= 1 && seed < 4) grid[y][x] = 'F';
    }
  }
};

const clearPatch = (grid: Grid, center: Point, radiusX: number, radiusY: number, material = 'D') => {
  for (let y = center.y - radiusY; y <= center.y + radiusY; y++) {
    for (let x = center.x - radiusX; x <= center.x + radiusX; x++) {
      if (inside(grid, x, y)) grid[y][x] = material;
    }
  }
};

const routeEnemyPositions: Record<string, Point[]> = {
  route1: [{ x: 5, y: 17 }, { x: 31, y: 20 }],
  route2: [{ x: 5, y: 19 }, { x: 30, y: 21 }, { x: 22, y: 14 }],
  route4: [{ x: 5, y: 12 }, { x: 27, y: 22 }, { x: 25, y: 14 }],
  route5: [{ x: 6, y: 12 }, { x: 25, y: 23 }],
  royalRoad: [{ x: 12, y: 7 }, { x: 28, y: 22 }, { x: 22, y: 14 }]
};

export function composeAuthoredRouteMap(map: MapData, tileDefinitions: Record<string, TileDef>) {
  const profile = routeProfiles[map.id];
  if (!profile || map.exits.length !== 2) {
    throw new Error(`Missing authored route profile for "${map.id}".`);
  }
  const width = 40;
  const height = 30;
  const grid = createGrid(width, height, '.');
  const roadMask = Array.from({ length: height }, () => Array(width).fill(false) as boolean[]);
  const border = map.id === 'royalRoad' ? 'M' : 'T';
  for (let x = 0; x < width; x++) {
    grid[0][x] = border;
    grid[height - 1][x] = border;
  }
  for (let y = 0; y < height; y++) {
    grid[y][0] = border;
    grid[y][width - 1] = border;
  }

  for (const grove of profile.groves) stampGrove(grid, grove.center, grove.rx, grove.ry);
  const entrances = map.exits.map(exit => entrancePoint({ ...map, width, height }, exit));
  const mainRoute = [entrances[0], ...profile.via, entrances[1]].filter((point): point is Point => !!point);
  const routeWidth = map.id === 'royalRoad' ? 3 : 2;
  paintPolyline(grid, mainRoute, profile.material, routeWidth, roadMask);

  for (const loop of profile.loops) {
    paintPolyline(grid, [loop[0]!, ...loop.slice(1)], profile.material, 2, roadMask);
  }

  for (const row of profile.riverRows || []) {
    for (let x = 2; x < width - 2; x++) grid[row]![x] = 'W';
    for (let x = 8; x <= 11; x++) grid[row]![x] = x === 8 || x === 11 ? 'C' : 'D';
  }

  if (map.id === 'route1' || map.id === 'route2') {
    clearPatch(grid, { x: 20, y: 15 }, 7, 3, 'D');
    paintPolyline(grid, [{ x: 9, y: 15 }, { x: 16, y: 15 }, { x: 24, y: 15 }, { x: 30, y: 15 }], 'D', 2, roadMask);
  }
  if (map.id === 'route4') {
    for (let x = 16; x <= 23; x++) grid[15]![x] = 'C';
    grid[12]![14] = 'Z';
    grid[12]![30] = 'Z';
  }
  if (map.id === 'route5') {
    for (let y = 12; y <= 18; y++) {
      grid[y]![14] = y === 15 ? 'D' : 'G';
      grid[y]![30] = 'G';
    }
    for (let y = 2; y <= 7; y++) {
      for (let x = 3; x <= 11; x++) {
        if ((x + y) % 3 !== 0 && !roadMask[y]?.[x]) grid[y]![x] = 'G';
      }
    }
    for (let y = 20; y <= 26; y++) {
      for (let x = 3; x <= 11; x++) {
        if ((x * 2 + y) % 4 !== 0 && !roadMask[y]?.[x]) grid[y]![x] = 'G';
      }
    }
  }
  if (map.id === 'royalRoad') {
    for (const y of [5, 23]) {
      for (let x = 4; x < width - 4; x += 2) {
        if (!roadMask[y]?.[x]) grid[y]![x] = 'N';
      }
    }
    for (const point of [{ x: 6, y: 11 }, { x: 31, y: 19 }]) {
      clearPatch(grid, point, 2, 1, 'C');
      grid[point.y]![point.x] = 'Z';
    }
  }

  for (const meadow of profile.meadows) {
    stampMeadow(grid, meadow.center, meadow.rx, meadow.ry, roadMask);
  }
  for (const point of [{ x: 4, y: 3 }, { x: width - 5, y: height - 4 }]) {
    if (!roadMask[point.y]?.[point.x]) grid[point.y]![point.x] = 'S';
  }

  const enemyPositions = routeEnemyPositions[map.id] || [];
  map.enemies.forEach((enemy, index) => {
    const position = enemyPositions[index] || { x: 6 + (index * 7) % 26, y: 6 + (index * 5) % 18 };
    clearPatch(grid, position, 1, 1, profile.material);
    paintPolyline(grid, [{ x: position.x - 1, y: position.y }, position, { x: position.x + 1, y: position.y }], profile.material, 1, roadMask);
    enemy.x = position.x * TILE_SIZE;
    enemy.y = position.y * TILE_SIZE;
    enemy.patrolAxis = 'x';
    enemy.patrolMin = (position.x - 1) * TILE_SIZE;
    enemy.patrolMax = (position.x + 1) * TILE_SIZE;
  });

  for (const puzzle of map.puzzles || []) {
    const interactionPoints = [
      ...(puzzle.levers || []),
      ...(puzzle.targets || []),
      ...(puzzle.block ? [puzzle.block] : []),
      ...(puzzle.plate ? [puzzle.plate] : []),
      puzzle.chest
    ];
    for (const point of interactionPoints) {
      if (inside(grid, point.x, point.y) && tileDefinitions[grid[point.y]![point.x]]?.solid) {
        grid[point.y]![point.x] = profile.material;
      }
    }
  }

  grid[2]![4] = 'S';
  map.width = width;
  map.height = height;
  map.layout = grid.map(row => row.join(''));
}

export function composeAuthoredForestMap(map: MapData) {
  const width = 40;
  const height = 30;
  const grid = createGrid(width, height, '.');
  const roadMask = Array.from({ length: height }, () => Array(width).fill(false) as boolean[]);
  for (let x = 0; x < width; x++) {
    grid[0]![x] = 'T';
    grid[height - 1]![x] = 'T';
  }
  for (let y = 0; y < height; y++) {
    grid[y]![0] = 'T';
    grid[y]![width - 1] = 'T';
  }

  const altar = map.altar ? { x: Math.floor(map.altar.x / TILE_SIZE), y: Math.floor(map.altar.y / TILE_SIZE) } : { x: 8, y: 8 };
  const puzzleGlade = { x: 19, y: 18 };
  for (const grove of [
    { center: { x: 5, y: 5 }, rx: 5, ry: 4 },
    { center: { x: 30, y: 5 }, rx: 6, ry: 4 },
    { center: { x: 6, y: 23 }, rx: 5, ry: 4 },
    { center: { x: 34, y: 23 }, rx: 4, ry: 4 }
  ]) stampGrove(grid, grove.center, grove.rx, grove.ry);

  const entrances = map.exits.map(exit => entrancePoint({ ...map, width, height }, exit));
  paintPolyline(
    grid,
    [entrances[0]!, { x: 15, y: 23 }, { x: 14, y: 20 }, { x: 19, y: 18 }, { x: 26, y: 17 }, { x: 33, y: 15 }, entrances[1]!],
    'D',
    2,
    roadMask
  );
  paintPolyline(
    grid,
    [{ x: 14, y: 20 }, { x: 10, y: 18 }, { x: 10, y: 14 }, { x: 14, y: 12 }, { x: 19, y: 13 }, { x: 19, y: 18 }],
    'D',
    2,
    roadMask
  );
  paintPolyline(
    grid,
    [{ x: 19, y: 18 }, { x: 25, y: 21 }, { x: 30, y: 20 }, { x: 33, y: 15 }],
    'D',
    2,
    roadMask
  );

  clearPatch(grid, altar, 3, 3, 'C');
  grid[altar.y]![altar.x] = 'A';
  clearPatch(grid, puzzleGlade, 10, 4, 'D');
  for (const x of [11, 17, 24]) grid[18]![x] = 'D';
  grid[18]![25] = 'D';
  grid[18]![28] = 'D';

  for (let y = 10; y <= 26; y++) {
    if (y === 18 || y === 22) {
      grid[y]![5] = 'C';
    } else {
      grid[y]![5] = 'W';
    }
  }
  for (const meadow of [
    { center: { x: 10, y: 10 }, rx: 3, ry: 2 },
    { center: { x: 28, y: 9 }, rx: 4, ry: 3 },
    { center: { x: 31, y: 24 }, rx: 4, ry: 2 }
  ]) stampMeadow(grid, meadow.center, meadow.rx, meadow.ry, roadMask);

  map.enemies.forEach((enemy, index) => {
    const position = index === 0 ? { x: 12, y: 16 } : { x: 27, y: 19 };
    clearPatch(grid, position, 1, 1, 'D');
    enemy.x = position.x * TILE_SIZE;
    enemy.y = position.y * TILE_SIZE;
    enemy.patrolAxis = 'x';
    enemy.patrolMin = (position.x - 1) * TILE_SIZE;
    enemy.patrolMax = (position.x + 1) * TILE_SIZE;
  });

  grid[4]![4] = 'S';
  map.width = width;
  map.height = height;
  map.layout = grid.map(row => row.join(''));
}

export function composeAuthoredDijonWoods(
  map: MapData,
  tileDefinitions: Record<string, TileDef>
) {
  const width = 48;
  const height = 36;
  const grid = createGrid(width, height, '.');
  const roadMask = Array.from({ length: height }, () => Array(width).fill(false) as boolean[]);
  for (let x = 0; x < width; x++) {
    grid[0]![x] = 'T';
    grid[height - 1]![x] = 'T';
  }
  for (let y = 0; y < height; y++) {
    grid[y]![0] = 'T';
    grid[y]![width - 1] = 'T';
  }

  const entrance = map.exits.find(exit => exit.targetMap === 'dijon');
  if (!entrance) throw new Error('Dijon woods requires an entrance back to the town.');
  const start = entrancePoint({ ...map, width, height }, entrance);

  for (const grove of [
    { center: { x: 6, y: 7 }, rx: 5, ry: 5 },
    { center: { x: 19, y: 5 }, rx: 6, ry: 4 },
    { center: { x: 40, y: 7 }, rx: 6, ry: 5 },
    { center: { x: 7, y: 29 }, rx: 5, ry: 4 },
    { center: { x: 31, y: 30 }, rx: 7, ry: 4 },
    { center: { x: 43, y: 28 }, rx: 4, ry: 5 }
  ]) stampGrove(grid, grove.center, grove.rx, grove.ry);

  paintPolyline(
    grid,
    [start, { x: 9, y: 18 }, { x: 12, y: 18 }, { x: 21, y: 18 }, { x: 29, y: 18 }, { x: 37, y: 18 }, { x: 46, y: 18 }],
    'D',
    2,
    roadMask
  );
  paintPolyline(
    grid,
    [{ x: 11, y: 18 }, { x: 13, y: 12 }, { x: 20, y: 9 }, { x: 28, y: 10 }, { x: 33, y: 14 }, { x: 37, y: 18 }],
    'D',
    2,
    roadMask
  );
  paintPolyline(
    grid,
    [{ x: 11, y: 18 }, { x: 10, y: 25 }, { x: 17, y: 29 }, { x: 26, y: 28 }, { x: 32, y: 23 }, { x: 37, y: 18 }],
    'D',
    2,
    roadMask
  );

  for (let x = 5; x <= 43; x++) grid[25]![x] = 'W';
  grid[25]![10] = 'C';
  clearPatch(grid, { x: 21, y: 18 }, 9, 5, 'D');
  for (let x = 12; x <= 31; x++) {
    grid[13]![x] = 'T';
    grid[23]![x] = 'T';
  }
  for (let y = 13; y <= 23; y++) {
    grid[y]![12] = 'T';
    grid[y]![31] = 'T';
  }
  grid[18]![12] = 'D';
  for (let y = 17; y <= 20; y++) grid[y]![0] = 'D';
  for (const point of [{ x: 14, y: 11 }, { x: 30, y: 8 }, { x: 7, y: 25 }]) {
    if (tileDefinitions['Z'] && !roadMask[point.y]?.[point.x]) grid[point.y]![point.x] = 'Z';
  }
  grid[12]![5] = 'S';

  map.enemies.forEach((enemy, index) => {
    const position = enemy.isQuestTarget === 'royal_convoy_lord'
      ? { x: 20, y: 17 }
      : index === 1 ? { x: 17, y: 21 } : { x: 37, y: 14 };
    clearPatch(grid, position, 1, 1, 'D');
    enemy.x = position.x * TILE_SIZE;
    enemy.y = position.y * TILE_SIZE;
    enemy.patrolAxis = 'x';
    enemy.patrolMin = (position.x - 1) * TILE_SIZE;
    enemy.patrolMax = (position.x + 1) * TILE_SIZE;
  });

  map.width = width;
  map.height = height;
  map.layout = grid.map(row => row.join(''));
}

export function composeAuthoredCastleApproach(map: MapData) {
  const width = 44;
  const height = 34;
  const grid = createGrid(width, height, 'C');
  for (let x = 0; x < width; x++) {
    grid[0]![x] = 'M';
    grid[height - 1]![x] = 'M';
  }
  for (let y = 0; y < height; y++) {
    grid[y]![0] = 'M';
    grid[y]![width - 1] = 'M';
  }
  for (let x = 20; x <= 23; x++) {
    grid[0]![x] = 'C';
    grid[height - 1]![x] = 'C';
  }

  for (let x = 3; x < width - 3; x++) grid[24]![x] = 'W';
  for (let x = 20; x <= 23; x++) grid[24]![x] = 'C';
  for (let y = 7; y < height - 1; y++) {
    for (let x = 19; x <= 24; x++) grid[y]![x] = 'C';
  }

  for (let y = 2; y <= 4; y++) {
    for (let x = 3; x <= 12; x++) grid[y]![x] = 'M';
    for (let x = 31; x <= 40; x++) grid[y]![x] = 'M';
  }
  for (let x = 4; x <= 10; x++) {
    for (let y = 10; y <= 13; y++) grid[y]![x] = 'F';
  }
  for (let x = 33; x <= 39; x++) {
    for (let y = 10; y <= 13; y++) grid[y]![x] = 'F';
  }
  for (let y = 16; y <= 20; y++) {
    for (let x = 4; x <= 7; x++) grid[y]![x] = 'M';
    for (let x = 36; x <= 39; x++) grid[y]![x] = 'M';
  }
  for (let x = 0; x < width; x++) grid[6]![x] = 'M';
  for (let x = 20; x <= 23; x++) grid[6]![x] = 'C';
  for (const x of [7, 36]) grid[4]![x] = 'N';
  for (const x of [9, 34]) grid[15]![x] = 'N';
  grid[18]![9] = 'Z';
  grid[18]![34] = 'Z';
  grid[31]![18] = 'S';

  map.enemies.forEach((enemy, index) => {
    const position = index === 0 ? { x: 10, y: 17 } : { x: 33, y: 17 };
    enemy.x = position.x * TILE_SIZE;
    enemy.y = position.y * TILE_SIZE;
    enemy.patrolAxis = 'y';
    enemy.patrolMin = (position.y - 2) * TILE_SIZE;
    enemy.patrolMax = (position.y + 2) * TILE_SIZE;
  });

  map.width = width;
  map.height = height;
  map.layout = grid.map(row => row.join(''));
}

const settlementGround = new Set(['.', 'F', 'D', 'C', 'W']);

const paintSettlementRoad = (
  grid: Grid,
  points: Point[],
  material: string,
  width: number,
  roadMask: boolean[][],
  tileDefinitions: Record<string, TileDef>
) => paintPolyline(grid, points, material, width, roadMask, (x, y) =>
  settlementGround.has(grid[y]![x]!) && isWalkable(grid[y]![x]!, tileDefinitions)
);

const placeSettlementFeature = (grid: Grid, point: Point, symbol: string, roadMask: boolean[][]) => {
  if (!inside(grid, point.x, point.y) || roadMask[point.y]?.[point.x]) return;
  if (!settlementGround.has(grid[point.y]![point.x]!)) return;
  grid[point.y]![point.x] = symbol;
};

export function composeAuthoredSettlementMap(
  map: MapData,
  tileDefinitions: Record<string, TileDef>
) {
  const profile = settlementProfiles[map.id];
  if (!profile) throw new Error(`Missing authored settlement profile for "${map.id}".`);
  const grid = map.layout.map(row => [...row]);
  const roadMask = Array.from({ length: map.height }, () => Array(map.width).fill(false) as boolean[]);
  const hub = profile.plaza;

  for (const exit of map.exits) {
    const entrance = entrancePoint(map, exit);
    const via = exit.trigger.x <= 0 || exit.trigger.x + exit.trigger.w >= map.width * TILE_SIZE
      ? [{ x: 7, y: entrance.y }, hub]
      : [{ x: entrance.x, y: 7 }, hub];
    paintSettlementRoad(grid, [entrance, ...via], profile.material, 2, roadMask, tileDefinitions);
  }

  paintSettlementRoad(
    grid,
    [{ x: 2, y: hub.y }, { x: 8, y: hub.y }, hub, { x: 22, y: hub.y }, { x: map.width - 3, y: hub.y }],
    profile.material,
    2,
    roadMask,
    tileDefinitions
  );
  paintSettlementRoad(
    grid,
    [{ x: hub.x, y: 2 }, { x: hub.x, y: 7 }, hub, { x: hub.x, y: 20 }, { x: hub.x, y: map.height - 3 }],
    profile.material,
    2,
    roadMask,
    tileDefinitions
  );
  paintSettlementRoad(
    grid,
    [{ x: 4, y: 18 }, { x: 10, y: 20 }, { x: 16, y: 18 }, { x: 23, y: 20 }, { x: 28, y: 18 }, { x: 25, y: 14 }, { x: 18, y: 15 }, { x: 10, y: 14 }, { x: 4, y: 18 }],
    profile.material,
    1,
    roadMask,
    tileDefinitions
  );

  for (let y = hub.y - 2; y <= hub.y + 2; y++) {
    for (let x = hub.x - 3; x <= hub.x + 3; x++) {
      if (!inside(grid, x, y) || !settlementGround.has(grid[y]![x]!)) continue;
      if (isWalkable(grid[y]![x]!, tileDefinitions)) grid[y]![x] = 'C';
      roadMask[y]![x] = true;
    }
  }

  for (const door of map.doors || []) {
    const doorTile = { x: Math.floor(door.x / TILE_SIZE), y: Math.floor(door.y / TILE_SIZE) };
    const approach = { x: doorTile.x, y: Math.min(map.height - 2, doorTile.y + 1) };
    paintSettlementRoad(grid, [approach, hub], profile.material, 1, roadMask, tileDefinitions);
  }

  for (let y = 2; y < map.height - 2; y++) {
    for (let x = 2; x < map.width - 2; x++) {
      if (roadMask[y]?.[x] || grid[y]?.[x] !== '.') continue;
      const detail = (x * 29 + y * 17 + map.id.length * 11) % 31;
      if (detail === 0) grid[y]![x] = 'F';
      else if (detail === 4 && (map.id === 'village' || map.id === 'dijon')) grid[y]![x] = 'D';
    }
  }

  for (const feature of profile.feature || []) {
    const symbol = map.id === 'orleans' ? 'J'
      : map.id === 'tours' ? 'P'
        : map.id === 'dijon' ? 'G'
          : map.id === 'val_de_loire' ? 'Z'
            : 'X';
    placeSettlementFeature(grid, feature, symbol, roadMask);
  }

  if (profile.pond) {
    const { x, y } = profile.pond;
    for (let pondY = y; pondY < y + 3; pondY++) {
      for (let pondX = x; pondX < x + 4; pondX++) {
        if (!inside(grid, pondX, pondY) || roadMask[pondY]?.[pondX]) continue;
        if (settlementGround.has(grid[pondY]![pondX]!)) grid[pondY]![pondX] = 'W';
      }
    }
    for (let pondX = x; pondX < x + 4; pondX++) {
      if (inside(grid, pondX, y - 1) && settlementGround.has(grid[y - 1]![pondX]!)) grid[y - 1]![pondX] = 'C';
      if (inside(grid, pondX, y + 3) && settlementGround.has(grid[y + 3]![pondX]!)) grid[y + 3]![pondX] = 'C';
    }
  }

  for (const grove of [
    { center: { x: 4, y: 4 }, rx: 2, ry: 2 },
    { center: { x: map.width - 5, y: map.height - 5 }, rx: 2, ry: 2 }
  ]) stampGrove(grid, grove.center, grove.rx, grove.ry, roadMask);

  map.layout = grid.map(row => row.join(''));
}
