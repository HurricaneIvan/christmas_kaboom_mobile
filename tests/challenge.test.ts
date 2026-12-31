import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/data/gameConfig';
import { ITEMS, LEVELS_PER_UNLOCK, STARTING_ITEMS, UNLOCK_ORDER } from '../src/data/items';
import { challengeDifficulty, challengeItemText, challengePace, getChallengeSettings, isLosingItem } from '../src/logic/ChallengeMode';
import { GameSession } from '../src/logic/GameSession';
import { allUnlockedLevel } from '../src/logic/LevelManager';
import { makeSession } from './helpers';

const challenge = (level = 1) => makeSession(level, 0.99, { mode: 'challenge' });
const run = (s: GameSession, seconds: number) => { for (let t = 0; t < seconds; t += 0.1) s.update(0.1); };

describe('challenge mode', () => {
  it('is won by surviving the countdown', () => {
    const s = challenge();
    run(s, GAME_CONFIG.challenge.timeLimit - 1);
    expect(s.status).toBe('playing');
    run(s, 1.5);
    expect(s.status).toBe('won');
    expect(s.finalScore).toBe(0);
    expect(s.drainEvents().filter((e) => e.type === 'won')).toHaveLength(1);
  });

  it('is lost as soon as coal lands in the sack', () => {
    const s = challenge();
    s.addFallingItem('coal', s.sack.x, s.sack.y - 5, 200);
    s.update(0.1);
    expect(s.status).toBe('lost');
    expect(s.drainEvents().filter((e) => e.type === 'lost')).toHaveLength(1);
    run(s, 60);
    expect(s.status).toBe('lost');
  });

  it('coal beats the clock when both happen on the same frame', () => {
    const s = challenge();
    s.timeLeft = 0.05;
    s.addFallingItem('coal', s.sack.x, s.sack.y - 5, 200);
    s.update(0.1);
    expect(s.status).toBe('lost');
    expect(s.drainEvents().some((e) => e.type === 'won')).toBe(false);
  });

  it('coal that misses the sack is harmless', () => {
    const s = challenge();
    s.addFallingItem('coal', 60, s.sack.y - 5, 200);
    run(s, 3);
    expect(s.status).toBe('playing');
  });

  it('never scores and has no catch goal', () => {
    const s = challenge();
    for (let i = 0; i < 50; i++) s.forceCatch('gift_box');
    s.forceCatch('naughty_list');
    s.update(0.1);
    expect(s.score).toBe(0);
    expect(s.status).toBe('playing');
    expect(s.controlsReversed).toBe(true);
    expect(s.drainEvents().some((e) => e.type === 'popup')).toBe(false);
  });

  it('is also lost by catching a stocking with coal', () => {
    const s = challenge();
    s.forceCatch('stocking_coal');
    expect(s.status).toBe('lost');
  });

  it('unlocks one new item every few challenge levels, like the regular levels', () => {
    expect(getChallengeSettings(1).unlockedItems).toEqual(STARTING_ITEMS);
    expect(getChallengeSettings(1).newItem).toBeNull();
    const second = getChallengeSettings(LEVELS_PER_UNLOCK);
    expect(second.newItem).toBe(UNLOCK_ORDER[0]);
    expect(second.unlockedItems).toContain(UNLOCK_ORDER[0]);
    expect(getChallengeSettings(allUnlockedLevel()).unlockedItems).toHaveLength(ITEMS.length);
  });

  it('never mentions points on its NEW ITEM cards', () => {
    for (const def of ITEMS) expect(challengeItemText(def)).not.toMatch(/point|worth|score|[+-]\d|\dx/i);
  });

  it('a frozen sack is safe from coal until it thaws', () => {
    const s = challenge();
    s.forceCatch('ice_block');
    s.addFallingItem('coal', s.sack.x, s.sack.y - 5, 200);
    run(s, 3);
    expect(s.status).toBe('playing');
    run(s, 8);
    expect(s.isFrozen).toBe(false);
    s.addFallingItem('coal', s.sack.x, s.sack.y - 5, 200);
    run(s, 0.2);
    expect(s.status).toBe('lost');
  });

  it('the clock adds time to survive', () => {
    const s = challenge();
    const before = s.timeLeft;
    s.forceCatch('clock');
    expect(s.timeLeft).toBe(before + 5);
    expect(s.drainEvents().some((e) => e.type === 'popup' && e.text === '+5s')).toBe(true);
  });

  it('bombs destroy the sack for a while but do not end the run', () => {
    const s = challenge();
    s.forceCatch('bomb');
    expect(s.sack.alive).toBe(false);
    run(s, 2.2);
    expect(s.sack.alive).toBe(true);
    expect(s.status).toBe('playing');
  });

  it('the nutcracker blocks a bomb and chain mail pulls matching gifts, without points', () => {
    const s = challenge();
    s.forceCatch('nutcracker');
    s.forceCatch('bomb');
    expect(s.sack.alive).toBe(true);
    s.forceCatch('letter');
    s.addFallingItem('doll', 100, 100);
    s.forceCatch('doll');
    expect(s.items).toHaveLength(0);
    expect(s.score).toBe(0);
    expect(s.drainEvents().some((e) => e.type === 'popup')).toBe(false);
  });

  it('gets harder within a level and from level to level, up to a limit', () => {
    const d = challengeDifficulty(1);
    expect(challengePace(d, 1).spawnInterval).toBeLessThan(challengePace(d, 0).spawnInterval);
    expect(challengePace(d, 1).fallSpeed).toBeGreaterThan(challengePace(d, 0).fallSpeed);
    expect(d).toEqual(GAME_CONFIG.challenge.easy);
    for (let level = 2; level <= 120; level++) {
      const [prev, cur] = [challengeDifficulty(level - 1), challengeDifficulty(level)];
      expect(cur.coalShare).toBeGreaterThan(prev.coalShare);
      expect(cur.endFallSpeed).toBeGreaterThan(prev.endFallSpeed);
      expect(cur.endSpawnInterval).toBeLessThan(prev.endSpawnInterval);
    }
    expect(challengeDifficulty(999).endFallSpeed).toBeLessThanOrEqual(GAME_CONFIG.challenge.hard.endFallSpeed);
  });

  it.each([1, 90])('drops the configured share of coal at level %i', (level) => {
    let seed = 1;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let coal = 0, total = 0;
    for (let i = 0; i < 40; i++) {
      const s = new GameSession({ level, mode: 'challenge', rng });
      s.sack.alive = false; // nothing can be caught, so every run lasts the full countdown
      s.sack.respawnTimer = 999;
      run(s, GAME_CONFIG.challenge.timeLimit + 1);
      for (const e of s.drainEvents()) if (e.type === 'spawn') { total++; if (isLosingItem(e.item.id)) coal++; }
    }
    expect(Math.abs(coal / total - challengeDifficulty(level).coalShare)).toBeLessThan(0.04);
  });

  it('leaves regular levels unchanged: coal costs points but does not end the level', () => {
    const s = makeSession();
    s.addScore(100);
    s.forceCatch('coal');
    s.update(0.1);
    expect(s.score).toBe(85);
    expect(s.status).toBe('playing');
  });
});
