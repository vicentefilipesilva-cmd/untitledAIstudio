import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addParticleWithinBudget,
  removeAmbientParticles,
  type GameParticle,
  MAX_GAME_PARTICLES
} from '../src/game/effects';

test('particle creation stays within the shared effects budget', () => {
  const particles: GameParticle[] = [];
  const particle: GameParticle = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    color: '#ffffff',
    size: 1,
    life: 1,
    maxLife: 1
  };

  for (let index = 0; index < MAX_GAME_PARTICLES; index++) {
    assert.ok(addParticleWithinBudget(particles, particle));
  }

  assert.equal(addParticleWithinBudget(particles, particle), false);
  assert.equal(particles.length, MAX_GAME_PARTICLES);
});

test('reduced motion removes ambient particles but preserves gameplay feedback', () => {
  const ambientParticles: GameParticle[] = [
    { x: 0, y: 0, vx: 0, vy: 0, color: '#ffffff', size: 1, life: 1, maxLife: 1, type: 'firefly' },
    { x: 0, y: 0, vx: 0, vy: 0, color: '#ffffff', size: 1, life: 1, maxLife: 1, type: 'ambient-leaf' },
    { x: 0, y: 0, vx: 0, vy: 0, color: '#ffffff', size: 1, life: 1, maxLife: 1, type: 'ambient-dust' },
    { x: 0, y: 0, vx: 0, vy: 0, color: '#ffffff', size: 1, life: 1, maxLife: 1, type: 'fog' }
  ];
  const combatSpark: GameParticle = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    color: '#ffffff',
    size: 1,
    life: 1,
    maxLife: 1,
    type: 'spark'
  };
  const gameplayLeaf: GameParticle = { ...combatSpark, type: 'leaf' };
  const dashDust: GameParticle = { ...combatSpark, type: 'dust' };

  assert.deepEqual(
    removeAmbientParticles([...ambientParticles, combatSpark, gameplayLeaf, dashDust]),
    [combatSpark, gameplayLeaf, dashDust]
  );
});
