/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BestiaryDefeats,
  CityStoryQuestId,
  CityStoryQuestStatus,
  Direction,
  DIR_DOWN,
  DIR_LEFT,
  DIR_RIGHT,
  DIR_UP,
  Point,
  PuzzleProgress,
  QUEST_STATE,
  QuestStateType,
  SideQuestProgress,
  TILE_SIZE
} from '../types/game';
import { isExpandedWorldMap, isMapPositionInBounds, WORLD_MAP_OFFSET, WORLD_MAPS } from './maps';
import { movePuzzleProgressToMap } from './puzzles';

export const SAVE_WORLD_VERSION = 2;

export interface SaveProgressValidators {
  isValidSideQuestProgress(value: unknown): boolean;
  isValidCityStoryQuestProgress(value: unknown): boolean;
  isValidDiscoveredQuestIds(value: unknown): boolean;
  isValidBestiaryDefeats(value: unknown): boolean;
  isValidRivalDuelsCompleted(value: unknown): boolean;
}

export interface GameSaveData {
  worldMapVersion?: number;
  mapId: string;
  x: number;
  y: number;
  facing: Direction;
  hearts?: number;
  coins?: number;
  hasSword?: boolean;
  hasHat?: boolean;
  hasMap?: boolean;
  hasShield?: boolean;
  hasWhetstone?: boolean;
  hasFlour?: boolean;
  hasWineBarrel?: boolean;
  hasRoyalDecree?: boolean;
  swordDamage?: number;
  questState?: QuestStateType;
  playerHasIronOre?: boolean;
  puzzleProgress?: Record<string, Record<string, PuzzleProgress>>;
  sideQuestProgress?: Record<string, SideQuestProgress>;
  cityStoryQuestProgress?: Partial<Record<CityStoryQuestId, CityStoryQuestStatus>>;
  rivalDuelsCompleted?: number;
  discoveredQuestIds?: string[];
  bestiaryDefeats?: BestiaryDefeats;
}

export interface LoadedGameSaveData {
  data: GameSaveData;
  puzzleProgress: Record<string, Record<string, PuzzleProgress>>;
  x: number;
  y: number;
}

export function isGameSaveData(value: unknown, validators: SaveProgressValidators): value is GameSaveData {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const data = value as Record<string, unknown>;
  if (typeof data.mapId !== 'string') return false;
  const map = WORLD_MAPS[data.mapId];
  if (!map) return false;

  const booleanFields = [
    'hasSword', 'hasHat', 'hasMap', 'hasShield', 'hasWhetstone',
    'hasFlour', 'hasWineBarrel', 'hasRoyalDecree', 'playerHasIronOre'
  ];

  return typeof data.x === 'number' && typeof data.y === 'number' &&
    isMapPositionInBounds(map, data.x, data.y) &&
    (data.facing === DIR_DOWN || data.facing === DIR_UP ||
      data.facing === DIR_LEFT || data.facing === DIR_RIGHT) &&
    (data.worldMapVersion === undefined || data.worldMapVersion === SAVE_WORLD_VERSION) &&
    (data.hearts === undefined || (typeof data.hearts === 'number' && Number.isInteger(data.hearts) &&
      data.hearts >= 1 && data.hearts <= 4)) &&
    (data.coins === undefined || (typeof data.coins === 'number' && Number.isSafeInteger(data.coins) && data.coins >= 0)) &&
    (data.swordDamage === undefined || data.swordDamage === 1 || data.swordDamage === 2) &&
    (data.questState === undefined || (typeof data.questState === 'number' && Number.isInteger(data.questState) &&
      data.questState >= QUEST_STATE.NOT_STARTED && data.questState <= QUEST_STATE.VICTORY_LIBERATION)) &&
    booleanFields.every(field => data[field] === undefined || typeof data[field] === 'boolean') &&
    validators.isValidSideQuestProgress(data.sideQuestProgress) &&
    validators.isValidCityStoryQuestProgress(data.cityStoryQuestProgress) &&
    validators.isValidDiscoveredQuestIds(data.discoveredQuestIds) &&
    validators.isValidBestiaryDefeats(data.bestiaryDefeats) &&
    validators.isValidRivalDuelsCompleted(data.rivalDuelsCompleted) &&
    isSavedPuzzleProgress(data.puzzleProgress);
}

function isSavedPuzzleProgress(value: unknown): value is Record<string, Record<string, PuzzleProgress>> | undefined {
  if (value === undefined) return true;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.entries(value).every(([mapId, progressById]) => {
    const map = WORLD_MAPS[mapId];
    if (!map || !progressById || typeof progressById !== 'object' || Array.isArray(progressById)) return false;
    return Object.entries(progressById).every(([puzzleId, progress]) => {
      const puzzle = map.puzzles?.find(entry => entry.id === puzzleId) ??
        (mapId === 'dijon' && puzzleId === 'shadow-switches'
          ? WORLD_MAPS.dijon_woods.puzzles?.find(entry => entry.id === puzzleId)
          : undefined);
      if (!puzzle || !progress || typeof progress !== 'object' || Array.isArray(progress)) return false;
      const saved = progress as Record<string, unknown>;
      const sequenceLength = puzzle.sequence?.length ?? 0;
      return typeof saved.solved === 'boolean' &&
        typeof saved.chestClaimed === 'boolean' &&
        (!saved.chestClaimed || saved.solved === true) &&
        Array.isArray(saved.sequence) &&
        saved.sequence.length <= sequenceLength &&
        saved.sequence.every(index => Number.isInteger(index) && index >= 0 && index < sequenceLength) &&
        (puzzle.type !== 'push-block' || !!saved.block) &&
        (saved.block === undefined || (
          !!saved.block && typeof saved.block === 'object' &&
          typeof (saved.block as Record<string, unknown>).x === 'number' &&
          Number.isInteger((saved.block as Record<string, unknown>).x) &&
          typeof (saved.block as Record<string, unknown>).y === 'number' &&
          Number.isInteger((saved.block as Record<string, unknown>).y) &&
          (saved.block as Point).x >= 0 && (saved.block as Point).x < map.width &&
          (saved.block as Point).y >= 0 && (saved.block as Point).y < map.height
        ));
    });
  });
}

export function parseAndMigrateGameSave(raw: string, validators: SaveProgressValidators): LoadedGameSaveData {
  const parsedData: unknown = JSON.parse(raw);
  const normalizedData = parsedData && typeof parsedData === 'object' &&
    !Array.isArray(parsedData) &&
    (parsedData as Record<string, unknown>).mapId === 'castle_guardroom'
    ? {
      ...(parsedData as Record<string, unknown>),
      mapId: 'capital',
      x: 3 * TILE_SIZE,
      y: 4 * TILE_SIZE,
      facing: DIR_DOWN
    }
    : parsedData;
  if (!isGameSaveData(normalizedData, validators)) {
    throw new Error('The saved game has an unsupported or invalid format.');
  }

  const data = normalizedData;
  const savedMapOffset = data.worldMapVersion === undefined && isExpandedWorldMap(data.mapId)
    ? WORLD_MAP_OFFSET
    : 0;
  return {
    data,
    puzzleProgress: movePuzzleProgressToMap(
      data.puzzleProgress ?? {},
      'dijon',
      'dijon_woods',
      'shadow-switches'
    ),
    x: data.x + savedMapOffset,
    y: data.y + savedMapOffset
  };
}
