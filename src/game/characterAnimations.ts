export const UNARMED_WALK_FRAME_COUNT = 4;
export const SWORD_WALK_FRAME_COUNT = 8;
export const SWORD_ATTACK_FRAME_COUNT = 9;
export const SWORD_ATTACK_DURATION = 10;
export const SWORD_HIT_FRAME_INDEX = 4;

export function getSwordAttackFrame(attackTimer: number): number {
  const elapsed = SWORD_ATTACK_DURATION - Math.max(0, Math.min(SWORD_ATTACK_DURATION, attackTimer));
  return Math.min(
    SWORD_ATTACK_FRAME_COUNT - 1,
    Math.floor((elapsed * SWORD_ATTACK_FRAME_COUNT) / SWORD_ATTACK_DURATION)
  );
}

export function shouldResolveSwordHit(attackTimer: number): boolean {
  return getSwordAttackFrame(attackTimer) >= SWORD_HIT_FRAME_INDEX;
}
