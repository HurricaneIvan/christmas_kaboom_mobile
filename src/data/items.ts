/**
 * ALL item definitions live here. Tweak points, durations, weights, unlock order and
 * intro text in this file — no other code needs to change.
 *
 * Sprites are loaded from `src/assets/sprites/<id>.svg`, so the id doubles as the art filename.
 */

export type ItemType = 'good' | 'powerup' | 'negative';

export type ItemId =
  // regular good items
  | 'gift_box' | 'candy_cane' | 'teddy_bear' | 'doll' | 'ornament' | 'toy_car' | 'stocking'
  | 'snowman' | 'elves' | 'train' | 'sleigh' | 'santa'
  // power-ups
  | 'cookie' | 'clock' | 'reindeer' | 'snowflake' | 'star' | 'donut' | 'letter' | 'nutcracker'
  // negatives
  | 'coal' | 'stocking_coal' | 'naughty_list' | 'ice_block' | 'bomb';

/** What happens when an item is caught (on top of its `points`). */
export type EffectKind =
  | 'none'      // points only
  | 'slow'      // all falling items slowed by effectAmount (0.4 = 40% slower) for effectDuration
  | 'addTime'   // adds effectAmount seconds to the level timer
  | 'speedUp'   // items faster by effectAmount (0.5 = 50%) and points x pointsMultiplier for effectDuration
  | 'star'      // 50/50: +bonusPoints OR sack grows by effectAmount for effectDuration
  | 'sprinkle'  // good items worth x pointsMultiplier for effectDuration, items turn rainbow/gold
  | 'chainMail' // next good item caught within effectDuration pulls in all on-screen items of that type
  | 'guard'     // nutcracker guard for effectDuration; blocks one bomb, awards bonusPoints
  | 'shrink'    // sack shrinks by effectAmount (0.25 = 25%) for effectDuration
  | 'reverse'   // left/right controls reversed for effectDuration
  | 'freeze'    // sack frozen (no movement, no catching) for effectDuration
  | 'bomb';     // level score -> 0, sack gone for effectDuration, effects cleared

export interface ItemDef {
  id: ItemId;
  name: string;
  type: ItemType;
  /** Points added (or removed, if negative) when caught. Good-item points are boosted by multipliers. */
  points: number;
  effect: EffectKind;
  /** Seconds the effect lasts (0 = instant). */
  effectDuration: number;
  /** Effect strength; meaning depends on `effect` (see EffectKind). */
  effectAmount: number;
  /** Score multiplier used by speedUp / sprinkle. */
  pointsMultiplier: number;
  /** Flat bonus points (star bonus, nutcracker smash bonus). Not affected by multipliers. */
  bonusPoints: number;
  /** Relative spawn chance among unlocked items. Higher = more common. */
  spawnWeight: number;
  /** Multiplies the level's base fall speed for this item. */
  speedFactor: number;
  /** Level at which the item starts appearing. Derived from STARTING_ITEMS / UNLOCK_ORDER below. */
  unlockLevel: number;
  /** Shown on the NEW ITEM card. */
  introText: string;
  /** NEW ITEM card text in challenge mode, where there are no points. Defaults to a generic line for gifts, else introText. */
  challengeText?: string;
  /** Short one-liner for the HUD / item guide. */
  shortText: string;
}

/** Every LEVELS_PER_UNLOCK levels one new item unlocks (5, 10, 15, ... with the default of 5). */
export const LEVELS_PER_UNLOCK = 5;

/** Items available from level 1. */
export const STARTING_ITEMS: ItemId[] = ['gift_box', 'candy_cane', 'teddy_bear', 'doll', 'coal'];

/** One of these unlocks every LEVELS_PER_UNLOCK levels, in this order. */
export const UNLOCK_ORDER: ItemId[] = [
  'ornament', 'cookie', 'stocking', 'clock', 'toy_car', 'naughty_list', 'snowflake', 'reindeer',
  'snowman', 'star', 'ice_block', 'elves', 'donut', 'train', 'stocking_coal', 'letter', 'bomb',
  'nutcracker', 'sleigh', 'santa',
];

type RawItem = Omit<ItemDef, 'unlockLevel' | 'effectDuration' | 'effectAmount' | 'pointsMultiplier' | 'bonusPoints' | 'speedFactor' | 'effect'> &
  Partial<Pick<ItemDef, 'effect' | 'effectDuration' | 'effectAmount' | 'pointsMultiplier' | 'bonusPoints' | 'speedFactor'>>;

const RAW_ITEMS: RawItem[] = [
  // ---------------- Regular good items ----------------
  { id: 'gift_box', name: 'Gift Box', type: 'good', points: 10, spawnWeight: 14,
    shortText: '+10 points', introText: 'A classic present. Catch it for 10 points!' },
  { id: 'candy_cane', name: 'Candy Cane', type: 'good', points: 10, spawnWeight: 14,
    shortText: '+10 points', introText: 'Sweet and stripy. Worth 10 points.' },
  { id: 'teddy_bear', name: 'Teddy Bear', type: 'good', points: 15, spawnWeight: 11,
    shortText: '+15 points', introText: 'A cuddly bear for a lucky kid. Worth 15 points.' },
  { id: 'doll', name: 'Doll', type: 'good', points: 15, spawnWeight: 11,
    shortText: '+15 points', introText: 'A rag doll in a festive dress. Worth 15 points.' },
  { id: 'ornament', name: 'Ornament', type: 'good', points: 15, spawnWeight: 10,
    shortText: '+15 points', introText: 'A shiny tree bauble. Worth 15 points.' },
  { id: 'toy_car', name: 'Toy Car', type: 'good', points: 20, spawnWeight: 8, speedFactor: 1.1,
    shortText: '+20 points', introText: 'Vroom! A speedy toy car. Worth 20 points, but it falls a bit faster.' },
  { id: 'stocking', name: 'Stocking', type: 'good', points: 20, spawnWeight: 8,
    shortText: '+20 points', introText: 'A stocking stuffed with treats. Worth 20 points.' },
  { id: 'snowman', name: 'Snowman', type: 'good', points: 25, spawnWeight: 6,
    shortText: '+25 points', introText: 'A jolly little snowman. Worth 25 points.' },
  { id: 'elves', name: 'Elves', type: 'good', points: 25, spawnWeight: 6,
    shortText: '+25 points', introText: 'Two of Santa\'s helpers got blasted out of the factory! Catch them for 25 points.' },
  { id: 'train', name: 'Train', type: 'good', points: 30, spawnWeight: 5, speedFactor: 1.1,
    shortText: '+30 points', introText: 'Choo choo! A toy train worth 30 points.' },
  { id: 'sleigh', name: 'Sleigh', type: 'good', points: 35, spawnWeight: 4, speedFactor: 1.15,
    shortText: '+35 points', introText: 'A mini sleigh! Worth 35 points.' },
  { id: 'santa', name: 'Santa', type: 'good', points: 50, spawnWeight: 1.5, speedFactor: 1.2,
    shortText: '+50 points (rare)', introText: 'Santa himself got launched! Super rare and worth 50 points.' },

  // ---------------- Power-ups ----------------
  { id: 'cookie', name: 'Cookie', type: 'powerup', points: 0, effect: 'slow', effectDuration: 8, effectAmount: 0.4, spawnWeight: 3,
    shortText: 'Slows items 40% for 8s', introText: 'Fresh-baked! Everything falls 40% slower for 8 seconds.' },
  { id: 'clock', name: 'Clock', type: 'powerup', points: 0, effect: 'addTime', effectAmount: 5, spawnWeight: 3,
    shortText: '+5 seconds', introText: 'Extra time! Adds 5 seconds to the clock.',
    challengeText: "Extra time! You have to survive 5 more seconds." },
  { id: 'reindeer', name: 'Reindeer', type: 'powerup', points: 0, effect: 'speedUp', effectDuration: 6, effectAmount: 0.5, pointsMultiplier: 1.5, spawnWeight: 2.5,
    shortText: 'Faster items, 1.5x points (6s)', introText: 'Risky! Items fall 50% faster for 6 seconds — but every gift is worth 1.5x.',
    challengeText: "Watch out! Everything falls 50% faster for 6 seconds." },
  { id: 'snowflake', name: 'Snowflake', type: 'powerup', points: 50, spawnWeight: 2.5,
    shortText: '+50 bonus', introText: 'A perfect snowflake. Instant +50 bonus points!',
    challengeText: "A perfect snowflake. Harmless and pretty!" },
  { id: 'star', name: 'Star', type: 'powerup', points: 0, effect: 'star', effectDuration: 10, effectAmount: 0.4, bonusPoints: 75, spawnWeight: 2,
    shortText: '+75 OR bigger sack (10s)', introText: 'Lucky star! 50/50 chance of +75 points or a 40% wider sack for 10 seconds.',
    challengeText: "Lucky star! Half the time it makes your sack 40% wider for 10 seconds — and easier for coal to hit." },
  { id: 'donut', name: 'Donut', type: 'powerup', points: 0, effect: 'sprinkle', effectDuration: 8, pointsMultiplier: 2, spawnWeight: 2,
    shortText: 'Sprinkle Mode: 2x (8s)', introText: 'SPRINKLE MODE! For 8 seconds everything turns rainbow and every good item is worth double.',
    challengeText: "SPRINKLE MODE! For 8 seconds everything turns rainbow. Don't lose sight of the coal!" },
  { id: 'letter', name: 'Letter', type: 'powerup', points: 0, effect: 'chainMail', effectDuration: 5, spawnWeight: 2,
    shortText: 'Chain mail: grab all of a kind', introText: 'Chain mail! For 5 seconds, the next good item you catch pulls in EVERY item of the same kind on screen.' },
  { id: 'nutcracker', name: 'Nutcracker', type: 'powerup', points: 0, effect: 'guard', effectDuration: 15, bonusPoints: 25, spawnWeight: 0.9,
    shortText: 'Guards vs 1 bomb (15s)', introText: 'A toy soldier stands guard for 15 seconds. If a bomb lands in your sack he smashes it for +25! (Bombs only.)',
    challengeText: "A toy soldier stands guard for 15 seconds. If a bomb lands in your sack he smashes it! (Bombs only, not coal.)" },

  // ---------------- Negatives ----------------
  { id: 'coal', name: 'Coal', type: 'negative', points: -15, effect: 'shrink', effectDuration: 8, effectAmount: 0.25, spawnWeight: 4,
    shortText: '-15, sack shrinks (8s)', introText: 'Naughty coal! -15 points and your sack shrinks 25% for 8 seconds.',
    challengeText: "Naughty coal! Catch one piece and it's game over." },
  { id: 'stocking_coal', name: 'Stocking with Coal', type: 'negative', points: -25, effect: 'shrink', effectDuration: 10, effectAmount: 0.35, spawnWeight: 2.5,
    shortText: '-25, sack shrinks more (10s)', introText: 'A stocking full of coal! -25 points and your sack shrinks 35% for 10 seconds.',
    challengeText: "It looks like a present, but it's full of coal. Catch it and it's game over!" },
  { id: 'naughty_list', name: 'Naughty List', type: 'negative', points: -30, effect: 'reverse', effectDuration: 5, spawnWeight: 2.5,
    shortText: '-30, reversed controls (5s)', introText: 'Uh oh, you\'re on the list! -30 points and left/right are swapped for 5 seconds.',
    challengeText: "Uh oh, you're on the list! Left and right are swapped for 5 seconds." },
  { id: 'ice_block', name: 'Ice Block', type: 'negative', points: 0, effect: 'freeze', effectDuration: 10, spawnWeight: 1.8,
    shortText: 'Freezes sack (10s)', introText: 'Brrr! Your sack freezes solid for 10 seconds: no moving and no catching.',
    challengeText: "Brrr! Your sack freezes for 10 seconds. You can't move, but coal passes right through until it thaws." },
  { id: 'bomb', name: 'Bomb', type: 'negative', points: 0, effect: 'bomb', effectDuration: 2, spawnWeight: 0.6,
    shortText: 'KABOOM! Level score to 0', introText: 'KABOOM! Your level score resets to 0 and the sack is gone for 2 seconds. Look for the red glow and sparking fuse!',
    challengeText: "KABOOM! The sack is gone for 2 seconds and active effects are cleared. Look for the red glow and sparking fuse!" },
];

/** Level at which `id` unlocks, derived from the constants above. */
export function computeUnlockLevel(id: ItemId, levelsPerUnlock = LEVELS_PER_UNLOCK): number {
  if (STARTING_ITEMS.includes(id)) return 1;
  const idx = UNLOCK_ORDER.indexOf(id);
  if (idx < 0) return Number.POSITIVE_INFINITY;
  return (idx + 1) * levelsPerUnlock;
}

export const ITEMS: ItemDef[] = RAW_ITEMS.map((r) => ({
  effect: 'none',
  effectDuration: 0,
  effectAmount: 0,
  pointsMultiplier: 1,
  bonusPoints: 0,
  speedFactor: 1,
  ...r,
  unlockLevel: computeUnlockLevel(r.id),
}));

export const ITEMS_BY_ID: Record<ItemId, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i])) as Record<ItemId, ItemDef>;

export function getItem(id: ItemId): ItemDef {
  return ITEMS_BY_ID[id];
}

/** All items in the order the player meets them (starting items first, then unlock order). */
export const ITEMS_IN_UNLOCK_ORDER: ItemDef[] = [...STARTING_ITEMS, ...UNLOCK_ORDER].map(getItem);
