import { describe, expect, it } from 'vitest';
import { makeSession } from './helpers';

describe('nutcracker protection', () => {
  it('blocks one bomb and gives +25', () => {
    const s = makeSession(95);
    s.forceCatch('santa');
    s.forceCatch('nutcracker');
    s.forceCatch('bomb');
    expect(s.score).toBe(75);
    expect(s.sack.alive).toBe(true);
    expect(s.effects.isActive('guard')).toBe(false);
    expect(s.drainEvents().some((e) => e.type === 'bombBlocked')).toBe(true);
    // second bomb is not blocked
    s.forceCatch('bomb');
    expect(s.score).toBe(0);
    expect(s.sack.alive).toBe(false);
  });

  it('keeps other effects when blocking', () => {
    const s = makeSession(95);
    s.forceCatch('cookie');
    s.forceCatch('nutcracker');
    s.forceCatch('bomb');
    expect(s.effects.isActive('slow')).toBe(true);
  });

  it('lasts 15 seconds and catching another resets the timer', () => {
    const s = makeSession(95);
    s.forceCatch('nutcracker');
    s.update(0.1);
    for (let i = 0; i < 100; i++) s.update(0.1); // 10.1s total
    expect(s.effects.remaining('guard')).toBeCloseTo(4.9, 1);
    s.forceCatch('nutcracker');
    expect(s.effects.remaining('guard')).toBe(15);
    expect(s.effects.list().filter((e) => e.key === 'guard')).toHaveLength(1);
    for (let i = 0; i < 151; i++) s.update(0.1);
    expect(s.effects.isActive('guard')).toBe(false);
  });

  it('does not block other negatives', () => {
    const s = makeSession(95);
    s.forceCatch('santa');
    s.forceCatch('nutcracker');
    s.forceCatch('coal');
    s.forceCatch('naughty_list');
    s.forceCatch('ice_block');
    expect(s.score).toBe(5);
    expect(s.effects.isActive('shrink')).toBe(true);
    expect(s.effects.isActive('reversed')).toBe(true);
    expect(s.effects.isActive('frozen')).toBe(true);
    expect(s.effects.isActive('guard')).toBe(true);
  });

  it('blocks bombs while the sack is frozen', () => {
    const s = makeSession(95);
    s.forceCatch('santa');
    s.forceCatch('nutcracker');
    s.forceCatch('ice_block');
    s.addFallingItem('bomb', s.sack.x, s.sack.y - 2, 100);
    s.addFallingItem('gift_box', s.sack.x, s.sack.y - 2, 100);
    s.update(0.05);
    expect(s.score).toBe(75);
    expect(s.sack.alive).toBe(true);
    expect(s.items.map((i) => i.id)).toEqual(['gift_box']); // gift passed through the ice
    expect(s.effects.isActive('frozen')).toBe(true);
  });
});
