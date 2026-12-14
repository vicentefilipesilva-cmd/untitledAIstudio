import { DIR_DOWN, DIR_LEFT, DIR_RIGHT, DIR_UP, Direction } from '../types/game';

export type MovementFacing =
  | 'down'
  | 'up'
  | 'left'
  | 'right'
  | 'down_left'
  | 'down_right'
  | 'up_left'
  | 'up_right';

export interface FacingSelection {
  movement: MovementFacing;
  animation: Direction;
}

export function getFacingSelection(dx: number, dy: number): FacingSelection {
  if (dx === 0 && dy === 0) {
    throw new Error('Facing requires a non-zero movement vector.');
  }

  const movement: MovementFacing = dy > 0
    ? dx > 0 ? 'down_right' : dx < 0 ? 'down_left' : 'down'
    : dy < 0
      ? dx > 0 ? 'up_right' : dx < 0 ? 'up_left' : 'up'
      : dx > 0 ? 'right' : 'left';
  const animation = Math.abs(dx) > Math.abs(dy)
    ? dx > 0 ? DIR_RIGHT : DIR_LEFT
    : dy > 0 ? DIR_DOWN : DIR_UP;

  return { movement, animation };
}

export function directionToAnimationFacing(direction: Direction): MovementFacing {
  if (direction === DIR_DOWN) return 'down';
  if (direction === DIR_UP) return 'up';
  if (direction === DIR_LEFT) return 'left';
  return 'right';
}
