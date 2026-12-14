import { describe, expect, it } from 'vitest';
import { EffectsManager } from '../src/logic/EffectsManager';
import { makeSession } from './helpers';

describe('effect stacking / refresh', () => {
  it('refreshes the timer instead of stacking', () => {
    const fx = new EffectsManager();
    fx.apply('shrink', 8, 0.25);
    fx.update(5);
    expect(fx.remaining('shrink')).toBeCloseTo(3);
    fx.apply('shrink', 8, 0.25);
    expect(fx.remaining('shrink')).toBeCloseTo(8);
    expect(fx.list()).toHaveLength(1);
    expect(fx.sackScale()).toBeCloseTo(0.75);
  });

  it('a weaker re-application does not shorten or weaken a stronger effect', () => {
    const fx = new EffectsManager();
    fx.apply('shrink', 10, 0.35);
    fx.apply('shrink', 8, 0.25);
    expect(fx.remaining('shrink')).toBe(10);
    expect(fx.sackScale()).toBeCloseTo(0.65);
  });

  it('clamps the sack between 50% and 160%', () => {
    const fx = new EffectsManager({ minScale: 0.5, maxScale: 1.6 });
    fx.apply('shrink', 5, 0.9);
    expect(fx.sackScale()).toBe(0.5);
    fx.clearAll();
    fx.apply('grow', 5, 2);
    expect(fx.sackScale()).toBe(1.6);
    fx.apply('shrink', 5, 0.35);
    expect(fx.sackScale()).toBeCloseTo(1.6 * 1); // 3 * 0.65 = 1.95 -> clamped
  });

  it('expires effects', () => {
    const fx = new EffectsManager();
    fx.apply('slow', 8, 0.4);
    expect(fx.speedMultiplier()).toBeCloseTo(0.6);
    expect(fx.update(8.01)).toEqual(['slow']);
    expect(fx.isActive('slow')).toBe(false);
    expect(fx.speedMultiplier()).toBe(1);
  });

  it('combines slow and reindeer speed', () => {
    const s = makeSession(60);
    s.forceCatch('cookie');
    s.forceCatch('reindeer');
    expect(s.effects.speedMultiplier()).toBeCloseTo(0.6 * 1.5);
  });

  it('coal shrinks, star grows (on the grow roll), and repeated coal refreshes', () => {
    const s = makeSession(60, 0.99);
    s.forceCatch('coal');
    expect(s.sackWidth).toBeCloseTo(170 * 0.75);
    for (let i = 0; i < 50; i++) s.update(0.1);
    expect(s.effects.remaining('shrink')).toBeCloseTo(3);
    s.forceCatch('coal');
    expect(s.effects.remaining('shrink')).toBeCloseTo(8);
    s.forceCatch('star');
    expect(s.effects.isActive('grow')).toBe(true);
    expect(s.sackWidth).toBeCloseTo(170 * 0.75 * 1.4);
  });

  it('star gives the bonus on the other roll', () => {
    const s = makeSession(60, 0.1);
    s.forceCatch('star');
    expect(s.score).toBe(75);
    expect(s.effects.isActive('grow')).toBe(false);
  });

  it('naughty list reverses controls', () => {
    const s = makeSession(40);
    s.forceCatch('naughty_list');
    const x = s.sack.targetX;
    s.moveBy(50);
    expect(s.sack.targetX).toBe(x - 50);
  });

  it('ice block freezes movement and lets items pass through', () => {
    const s = makeSession(60);
    s.forceCatch('ice_block');
    const x = s.sack.x;
    s.moveBy(100);
    s.setKeyDirection(1);
    s.update(0.1);
    expect(s.sack.x).toBe(x);
    const gift = s.addFallingItem('gift_box', s.sack.x, s.sack.y - 5, 200);
    s.update(0.05);
    expect(s.items).toContain(gift);
    expect(s.caught).toBe(0); // nothing caught while frozen
  });
});
