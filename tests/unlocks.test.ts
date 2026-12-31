import { describe, expect, it } from 'vitest';
import { ITEMS, LEVELS_PER_UNLOCK, STARTING_ITEMS, UNLOCK_ORDER, computeUnlockLevel } from '../src/data/items';
import { allUnlockedLevel, newItemForLevel, unlockedItemsForLevel } from '../src/logic/LevelManager';

describe('unlock schedule', () => {
  it('starts with the five starting items', () => {
    expect(unlockedItemsForLevel(1)).toEqual(['gift_box', 'candy_cane', 'teddy_bear', 'doll', 'coal']);
    expect(unlockedItemsForLevel(4)).toEqual(STARTING_ITEMS);
  });

  it('unlocks one item every 5 levels in the specified order', () => {
    expect(LEVELS_PER_UNLOCK).toBe(5);
    expect(newItemForLevel(5)).toBe('ornament');
    expect(newItemForLevel(10)).toBe('cookie');
    expect(newItemForLevel(15)).toBe('stocking');
    expect(newItemForLevel(20)).toBe('clock');
    expect(newItemForLevel(85)).toBe('bomb');
    expect(newItemForLevel(90)).toBe('nutcracker');
    expect(newItemForLevel(100)).toBe('santa');
    for (const lvl of [0, 1, 2, 4, 6, 9, 11, 99, 101]) expect(newItemForLevel(lvl)).toBeNull();
    expect(newItemForLevel(105)).toBeNull(); // nothing left to unlock
  });

  it('has the full order from the design', () => {
    expect(UNLOCK_ORDER).toEqual([
      'ornament', 'cookie', 'stocking', 'clock', 'toy_car', 'naughty_list', 'snowflake', 'reindeer',
      'snowman', 'star', 'ice_block', 'elves', 'donut', 'train', 'stocking_coal', 'letter', 'bomb',
      'nutcracker', 'sleigh', 'santa',
    ]);
  });

  it('accumulates unlocked items', () => {
    expect(unlockedItemsForLevel(5)).toContain('ornament');
    expect(unlockedItemsForLevel(9)).toHaveLength(6);
    expect(unlockedItemsForLevel(10)).toHaveLength(7);
    expect(unlockedItemsForLevel(allUnlockedLevel())).toHaveLength(25);
    expect(allUnlockedLevel()).toBe(100);
  });

  it('respects a different levels-per-unlock constant', () => {
    expect(newItemForLevel(3, 3)).toBe('ornament');
    expect(newItemForLevel(6, 3)).toBe('cookie');
    expect(computeUnlockLevel('cookie', 3)).toBe(6);
  });

  it('item unlockLevel fields agree with the schedule', () => {
    for (const item of ITEMS) {
      const lvl = item.unlockLevel;
      expect(unlockedItemsForLevel(lvl)).toContain(item.id);
      if (lvl > 1) {
        expect(unlockedItemsForLevel(lvl - 1)).not.toContain(item.id);
        expect(newItemForLevel(lvl)).toBe(item.id);
      }
    }
  });

  it('has all 25 items with config fields', () => {
    expect(ITEMS).toHaveLength(25);
    for (const i of ITEMS) {
      expect(i.name).toBeTruthy();
      expect(i.introText).toBeTruthy();
      expect(i.spawnWeight).toBeGreaterThan(0);
    }
  });
});
