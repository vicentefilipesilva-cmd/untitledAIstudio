export const RIVAL_DUEL_COUNT = 3;

export const RIVAL_DUEL_MAPS: Record<string, number> = {
  route2: 1,
  route4: 2,
  royalRoad: 3
};

export function isValidRivalDuelProgress(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) &&
    value >= 0 && value <= RIVAL_DUEL_COUNT;
}

export function getRivalDuelNumberForMap(mapId: string) {
  const duelNumber = RIVAL_DUEL_MAPS[mapId];
  return typeof duelNumber === 'number' ? duelNumber : undefined;
}

export function getRivalDuelNumberFromTarget(target?: string) {
  const match = target?.match(/^rival_duel_([1-3])$/);
  return match ? Number(match[1]) : null;
}

export function isNextRivalDuel(completed: number, duelNumber: number) {
  return isValidRivalDuelProgress(completed) &&
    duelNumber === completed + 1 &&
    duelNumber <= RIVAL_DUEL_COUNT;
}
