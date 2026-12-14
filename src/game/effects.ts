export interface GameParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  type?: string;
}

export const MAX_GAME_PARTICLES = 96;
const AMBIENT_PARTICLE_TYPES = new Set(['ambient-dust', 'ambient-leaf', 'firefly', 'fog']);

export function addParticleWithinBudget(particles: GameParticle[], particle: GameParticle): boolean {
  if (particles.length >= MAX_GAME_PARTICLES) return false;
  particles.push(particle);
  return true;
}

export function removeAmbientParticles(particles: GameParticle[]): GameParticle[] {
  return particles.filter(particle => !particle.type || !AMBIENT_PARTICLE_TYPES.has(particle.type));
}
