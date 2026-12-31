import { describe, expect, it } from 'vitest';
import { SaveManager, type KeyValueStorage } from '../src/systems/SaveManager';

class Mem implements KeyValueStorage {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

describe('save manager', () => {
  it('persists progress and settings, keeps unlocks on failure', () => {
    const store = new Mem();
    const a = new SaveManager(store);
    a.recordResult({ level: 1, completed: true, score: 300, stars: 2 });
    a.recordResult({ level: 2, completed: false, score: 50, stars: 0 });
    a.setSetting('music', false);
    const b = new SaveManager(store);
    expect(b.get().highestLevel).toBe(2);
    expect(b.get().highScore).toBe(300);
    expect(b.totalStars()).toBe(2);
    expect(b.settings.music).toBe(false);
    b.resetProgress();
    expect(new SaveManager(store).get().highestLevel).toBe(1);
    expect(new SaveManager(store).settings.music).toBe(false);
  });

  it('tracks challenge levels separately and upgrades older saves', () => {
    const store = new Mem();
    store.setItem('christmas-kaboom-save-v1', JSON.stringify({ version: 1, highestLevel: 7, highScore: 335 }));
    const a = new SaveManager(store);
    expect(a.get().highestChallengeLevel).toBe(1);
    a.recordChallengeWin(1);
    a.recordChallengeWin(1);
    const b = new SaveManager(store);
    expect(b.get().highestChallengeLevel).toBe(2);
    expect(b.get().highestLevel).toBe(7);
    expect(b.get().highScore).toBe(335);
    b.resetProgress();
    expect(b.get().highestChallengeLevel).toBe(1);
  });

  it('survives corrupt data', () => {
    const store = new Mem();
    store.setItem('christmas-kaboom-save-v1', '{nope');
    expect(new SaveManager(store).get().highestLevel).toBe(1);
  });
});
