import { describe, expect, it } from 'vitest';
import { isEndingUnlocked, isFinalLevel } from '../src/logic/LevelManager';
import { SaveManager } from '../src/systems/SaveManager';

describe('hidden ending', () => {
  it('belongs to level 100 only', () => {
    expect(isFinalLevel(100)).toBe(true);
    for (const level of [1, 99, 101, 200]) expect(isFinalLevel(level)).toBe(false);
  });

  it('stays hidden until level 100 is completed', () => {
    const m = new Map<string, string>();
    const save = new SaveManager({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) });
    const unlocked = () => isEndingUnlocked(save.get().highestLevel);
    save.recordResult({ level: 99, completed: true, score: 10, stars: 1 });
    expect(unlocked()).toBe(false);
    save.recordResult({ level: 100, completed: false, score: 10, stars: 0 });
    save.recordChallengeWin(100);
    expect(unlocked()).toBe(false);
    save.recordResult({ level: 100, completed: true, score: 10, stars: 1 });
    expect(unlocked()).toBe(true);
    save.resetProgress();
    expect(unlocked()).toBe(false);
  });
});
