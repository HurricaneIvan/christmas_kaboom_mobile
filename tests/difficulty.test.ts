import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/data/gameConfig';
import { ITEMS_BY_ID } from '../src/data/items';
import {
  allUnlockedLevel, fallSpeedForLevel, getLevelSettings, goalForLevel, spawnIntervalForLevel, starsForScore,
} from '../src/logic/LevelManager';

describe('level difficulty curve', () => {
  it('level 1 uses the base values', () => {
    const s = getLevelSettings(1);
    expect(s.timeLimit).toBe(45);
    expect(s.goal).toBe(15);
    expect(s.fallSpeed).toBe(GAME_CONFIG.level.baseFallSpeed);
    expect(s.spawnInterval).toBeCloseTo(GAME_CONFIG.level.baseSpawnInterval);
  });

  it('gets monotonically harder', () => {
    for (let l = 1; l < 250; l++) {
      expect(goalForLevel(l + 1)).toBeGreaterThanOrEqual(goalForLevel(l));
      expect(fallSpeedForLevel(l + 1)).toBeGreaterThanOrEqual(fallSpeedForLevel(l));
      expect(spawnIntervalForLevel(l + 1)).toBeLessThanOrEqual(spawnIntervalForLevel(l));
    }
  });

  it('respects speed cap and spawn floor but keeps getting harder after all unlocks', () => {
    const last = allUnlockedLevel();
    expect(fallSpeedForLevel(500)).toBe(GAME_CONFIG.level.maxFallSpeed);
    expect(spawnIntervalForLevel(500)).toBeGreaterThanOrEqual(0.2);
    expect(goalForLevel(last + 20)).toBeGreaterThan(goalForLevel(last));
    expect(spawnIntervalForLevel(last + 60)).toBeLessThan(spawnIntervalForLevel(last));
  });

  it('awards stars by score', () => {
    expect(starsForScore(9999, 15, false)).toBe(0);
    expect(starsForScore(0, 15, true)).toBe(1);
    expect(starsForScore(15 * GAME_CONFIG.level.star2PerGoal, 15, true)).toBe(2);
    expect(starsForScore(15 * GAME_CONFIG.level.star3PerGoal, 15, true)).toBe(3);
  });

  it('nutcracker spawns a little more often than the bomb, which is the rarest', () => {
    const bomb = ITEMS_BY_ID.bomb.spawnWeight;
    expect(ITEMS_BY_ID.nutcracker.spawnWeight).toBeGreaterThan(bomb);
    for (const i of Object.values(ITEMS_BY_ID)) if (i.id !== 'bomb') expect(i.spawnWeight).toBeGreaterThan(bomb);
  });
});
