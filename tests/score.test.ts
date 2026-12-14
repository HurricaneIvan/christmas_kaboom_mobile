import { describe, expect, it } from 'vitest';
import { makeSession } from './helpers';

describe('score clamping', () => {
  it('never goes below zero', () => {
    const s = makeSession();
    s.forceCatch('coal');
    expect(s.score).toBe(0);
    s.forceCatch('gift_box');
    expect(s.score).toBe(10);
    s.forceCatch('coal');
    expect(s.score).toBe(0);
    expect(s.addScore(-100)).toBe(0);
    expect(s.score).toBe(0);
  });

  it('good and power-up items count toward the goal, negatives do not', () => {
    const s = makeSession(50);
    s.forceCatch('gift_box');
    s.forceCatch('clock');
    s.forceCatch('coal');
    s.forceCatch('naughty_list');
    expect(s.caught).toBe(2);
  });

  it('applies multipliers to good items only', () => {
    const s = makeSession(80);
    s.forceCatch('reindeer');
    s.forceCatch('gift_box');
    expect(s.score).toBe(15);
    s.forceCatch('donut');
    s.forceCatch('gift_box'); // 10 * 1.5 * 2
    expect(s.score).toBe(45);
    s.forceCatch('snowflake'); // flat bonus
    expect(s.score).toBe(95);
  });

  it('wins when the goal is met and adds a time bonus; loses when time runs out', () => {
    const s = makeSession(1, 0.99, { settings: { goal: 2 } });
    s.forceCatch('gift_box');
    s.forceCatch('gift_box');
    s.update(0.016);
    expect(s.status).toBe('won');
    expect(s.timeBonus).toBeGreaterThan(0);

    const t = makeSession(1, 0.99, { settings: { timeLimit: 1 } });
    for (let i = 0; i < 20; i++) t.update(0.1);
    expect(t.status).toBe('lost');
  });

  it('clock adds time', () => {
    const s = makeSession(30);
    const before = s.timeLeft;
    s.forceCatch('clock');
    expect(s.timeLeft).toBe(before + 5);
  });
});
