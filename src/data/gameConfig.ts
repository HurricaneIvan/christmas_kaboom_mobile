/**
 * Global game tuning. Item-specific numbers live in `items.ts`; everything else is here.
 * All distances are in game units (the game is 720 units wide; height adapts to the phone).
 */
export const GAME_CONFIG = {
  /** Logical width of the game. Height is derived from the device aspect ratio. */
  width: 720,
  minHeight: 1080,
  maxHeight: 1600,
  defaultDesktopHeight: 1280,

  level: {
    /** Winning this level reveals the hidden ending. Levels carry on after it. */
    finalLevel: 100,
    /** Seconds per level. */
    timeLimit: 45,
    /** Goal = round(goalBase + goalPerLevel * (level - 1)). */
    goalBase: 15,
    goalPerLevel: 0.5,
    /** Seconds between spawns at level 1, multiplied by spawnIntervalDecay each level, floored at minSpawnInterval. */
    baseSpawnInterval: 1.0,
    spawnIntervalDecay: 0.982,
    minSpawnInterval: 0.32,
    /** Fall speed (units/sec) at level 1; grows by speedGrowthPerLevel (fraction) per level, capped at maxFallSpeed. */
    baseFallSpeed: 300,
    speedGrowthPerLevel: 0.025,
    maxFallSpeed: 720,
    /** After the cap, difficulty keeps rising slowly via extra goal and this post-cap spawn squeeze. */
    postCapSpawnDecay: 0.996,
    /** Each item's speed gets a random factor in this range. */
    speedJitterMin: 0.85,
    speedJitterMax: 1.2,
    /** Do power-ups count toward the level goal? (Good items always do, negatives never.) */
    powerupsCountTowardGoal: true,
    /** Points per second left on the clock when the goal is reached. */
    timeBonusPerSecond: 5,
    /** Stars: 1 = completed, 2 = score >= goal*star2PerGoal, 3 = score >= goal*star3PerGoal. */
    star2PerGoal: 15,
    star3PerGoal: 21,
  },

  /** Challenge mode: survive the countdown without catching coal. */
  challenge: {
    /** Seconds to survive. */
    timeLimit: 45,
    /**
     * Difficulty at level 1 (`easy`) and the limit that high levels approach (`hard`).
     * coalShare: fraction of spawns that are losing items (coal, stocking with coal).
     * Spawn interval (seconds) and fall speed (units/sec) ramp from start to end within each level.
     */
    easy: { coalShare: 0.4, startSpawnInterval: 0.95, endSpawnInterval: 0.55, startFallSpeed: 300, endFallSpeed: 420 },
    hard: { coalShare: 0.58, startSpawnInterval: 0.55, endSpawnInterval: 0.3, startFallSpeed: 440, endFallSpeed: 640 },
    /** Levels it takes to get about 63% of the way from easy to hard. Higher = gentler curve. */
    difficultyLevels: 30,
    /** Catching any of these ends the run. Every other item works as in the regular levels. */
    losingItems: ['coal', 'stocking_coal'],
  },

  sack: {
    baseWidth: 170,
    height: 130,
    /** Sack width multiplier is clamped to this range. */
    minScale: 0.5,
    maxScale: 1.6,
    /** How quickly the sack eases toward its target (higher = snappier). */
    followSharpness: 18,
    /** Keyboard speed in units/sec. */
    keyboardSpeed: 900,
    /** Distance from the bottom of the safe area to the sack's catch line. */
    bottomOffset: 170,
    /** Fraction of the sack's width that actually catches (forgiving edges). */
    catchWidthFraction: 0.95,
    /** Vertical window below the catch line in which an item still counts as caught. */
    catchDepth: 50,
  },

  items: {
    displaySize: 88,
    /** Horizontal margin for spawns. */
    spawnMargin: 60,
    maxBombsOnScreen: 1,
  },

  effects: {
    /** Seconds the sack is gone after a bomb. */
    bombRespawnDelay: 2,
    /** Chain-mail pulled items fly into the sack over this many seconds (visual only). */
    chainPullDuration: 0.45,
  },

  dev: {
    /** When a test item is forced from the dev menu, this fraction of spawns use it. */
    forcedItemChance: 0.5,
  },
} as const;

export type GameConfig = typeof GAME_CONFIG;
