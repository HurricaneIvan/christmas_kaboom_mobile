import { GAME_CONFIG } from '../data/gameConfig';
import { ITEMS_BY_ID, type ItemDef, type ItemId } from '../data/items';
import { newItemForLevel, unlockedItemsForLevel, type LevelSettings } from './LevelManager';

/**
 * Challenge mode rules: survive the countdown; catching coal (loose or in a stocking) ends the run.
 * It has its own levels: items unlock and work as in the regular ones, but there is no score and no goal.
 */

export type GameMode = 'levels' | 'challenge';

type ChallengeTuning = typeof GAME_CONFIG.challenge;

export function isLosingItem(id: ItemId, t: ChallengeTuning = GAME_CONFIG.challenge): boolean {
  const losing: readonly ItemId[] = t.losingItems;
  return losing.includes(id);
}

export interface ChallengeDifficulty {
  coalShare: number;
  startSpawnInterval: number;
  endSpawnInterval: number;
  startFallSpeed: number;
  endFallSpeed: number;
}

const lerp = (from: number, to: number, p: number) => from + (to - from) * p;

/** Eases from `easy` at level 1 toward `hard`: every level is harder, but never past `hard`. */
export function challengeDifficulty(level: number, t: ChallengeTuning = GAME_CONFIG.challenge): ChallengeDifficulty {
  const p = 1 - Math.exp(-(Math.max(1, level) - 1) / t.difficultyLevels);
  return {
    coalShare: lerp(t.easy.coalShare, t.hard.coalShare, p),
    startSpawnInterval: lerp(t.easy.startSpawnInterval, t.hard.startSpawnInterval, p),
    endSpawnInterval: lerp(t.easy.endSpawnInterval, t.hard.endSpawnInterval, p),
    startFallSpeed: lerp(t.easy.startFallSpeed, t.hard.startFallSpeed, p),
    endFallSpeed: lerp(t.easy.endFallSpeed, t.hard.endFallSpeed, p),
  };
}

/** Spawn weights for the losing items, scaled up so together they are `coalShare` of all spawns. */
export function challengeWeights(items: readonly ItemId[], coalShare: number): Partial<Record<ItemId, number>> {
  const weight = (ids: readonly ItemId[]) => ids.reduce((sum, id) => sum + ITEMS_BY_ID[id].spawnWeight, 0);
  const losing = items.filter((id) => isLosingItem(id));
  const others = items.filter((id) => !isLosingItem(id));
  const scale = (weight(others) * coalShare) / (1 - coalShare) / weight(losing);
  return Object.fromEntries(losing.map((id) => [id, ITEMS_BY_ID[id].spawnWeight * scale]));
}

/** Spawn rate and fall speed at `progress` through a level (0 = start, 1 = the base time limit has passed). */
export function challengePace(d: ChallengeDifficulty, progress: number): { spawnInterval: number; fallSpeed: number } {
  const p = Math.min(1, Math.max(0, progress));
  return {
    spawnInterval: lerp(d.startSpawnInterval, d.endSpawnInterval, p),
    fallSpeed: lerp(d.startFallSpeed, d.endFallSpeed, p),
  };
}

/** Settings for a challenge level. Items unlock on the same schedule as the regular levels, by challenge level. */
export function getChallengeSettings(level: number, t: ChallengeTuning = GAME_CONFIG.challenge): LevelSettings {
  const lvl = Math.max(1, Math.floor(level));
  return {
    level: lvl,
    goal: Number.POSITIVE_INFINITY, // nothing to collect: only the clock wins
    timeLimit: t.timeLimit,
    ...challengePace(challengeDifficulty(lvl, t), 0),
    unlockedItems: unlockedItemsForLevel(lvl),
    newItem: newItemForLevel(lvl),
  };
}

/** NEW ITEM card text in challenge mode. */
export function challengeItemText(def: ItemDef): string {
  if (def.challengeText) return def.challengeText;
  return def.type === 'good' ? 'Harmless! Catch it or let it fall, just don\'t let it distract you from the coal.' : def.introText;
}
