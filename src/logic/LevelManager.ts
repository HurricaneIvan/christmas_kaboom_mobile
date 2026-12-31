import { GAME_CONFIG } from '../data/gameConfig';
import {
  ITEMS_BY_ID, LEVELS_PER_UNLOCK, STARTING_ITEMS, UNLOCK_ORDER,
  type ItemDef, type ItemId,
} from '../data/items';

/** Pure functions for goals, difficulty curve and the unlock schedule. No Phaser imports. */

export interface LevelSettings {
  level: number;
  goal: number;
  timeLimit: number;
  spawnInterval: number;
  fallSpeed: number;
  unlockedItems: ItemId[];
  newItem: ItemId | null;
}

type LevelTuning = typeof GAME_CONFIG.level;

/** The item (if any) that unlocks at exactly this level. */
export function newItemForLevel(level: number, levelsPerUnlock = LEVELS_PER_UNLOCK): ItemId | null {
  if (level < 1 || level % levelsPerUnlock !== 0) return null;
  const idx = level / levelsPerUnlock - 1;
  return UNLOCK_ORDER[idx] ?? null;
}

/** All items available at this level, in the order they were unlocked. */
export function unlockedItemsForLevel(level: number, levelsPerUnlock = LEVELS_PER_UNLOCK): ItemId[] {
  const count = Math.max(0, Math.floor(level / levelsPerUnlock));
  return [...STARTING_ITEMS, ...UNLOCK_ORDER.slice(0, count)];
}

/** Level at which every item is unlocked. */
export function allUnlockedLevel(levelsPerUnlock = LEVELS_PER_UNLOCK): number {
  return UNLOCK_ORDER.length * levelsPerUnlock;
}

/** Winning this level plays the hidden ending. */
export function isFinalLevel(level: number): boolean {
  return level === GAME_CONFIG.level.finalLevel;
}

/** Has the final level been won? (Winning a level raises highestLevel past it.) */
export function isEndingUnlocked(highestLevel: number): boolean {
  return highestLevel > GAME_CONFIG.level.finalLevel;
}

export function goalForLevel(level: number, t: LevelTuning = GAME_CONFIG.level): number {
  return Math.round(t.goalBase + t.goalPerLevel * (level - 1));
}

export function fallSpeedForLevel(level: number, t: LevelTuning = GAME_CONFIG.level): number {
  return Math.min(t.maxFallSpeed, t.baseFallSpeed * (1 + t.speedGrowthPerLevel * (level - 1)));
}

export function spawnIntervalForLevel(level: number, t: LevelTuning = GAME_CONFIG.level): number {
  const raw = t.baseSpawnInterval * Math.pow(t.spawnIntervalDecay, level - 1);
  if (raw >= t.minSpawnInterval) return raw;
  // Past the floor, keep squeezing slowly so later levels still get harder.
  const levelAtFloor = Math.ceil(Math.log(t.minSpawnInterval / t.baseSpawnInterval) / Math.log(t.spawnIntervalDecay)) + 1;
  const beyond = Math.max(0, level - levelAtFloor);
  return Math.max(0.2, t.minSpawnInterval * Math.pow(t.postCapSpawnDecay, beyond));
}

export function getLevelSettings(level: number, t: LevelTuning = GAME_CONFIG.level): LevelSettings {
  const lvl = Math.max(1, Math.floor(level));
  return {
    level: lvl,
    goal: goalForLevel(lvl, t),
    timeLimit: t.timeLimit,
    spawnInterval: spawnIntervalForLevel(lvl, t),
    fallSpeed: fallSpeedForLevel(lvl, t),
    unlockedItems: unlockedItemsForLevel(lvl),
    newItem: newItemForLevel(lvl),
  };
}

/** 1–3 stars for a completed level, 0 if failed. */
export function starsForScore(score: number, goal: number, completed: boolean, t: LevelTuning = GAME_CONFIG.level): number {
  if (!completed) return 0;
  if (score >= goal * t.star3PerGoal) return 3;
  if (score >= goal * t.star2PerGoal) return 2;
  return 1;
}

export function itemDefsForLevel(level: number): ItemDef[] {
  return unlockedItemsForLevel(level).map((id) => ITEMS_BY_ID[id]);
}
