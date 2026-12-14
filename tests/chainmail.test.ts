import { describe, expect, it } from 'vitest';
import { makeSession } from './helpers';

describe('letter / chain mail', () => {
  it('next good item pulls in every same-type item on screen', () => {
    const s = makeSession(80);
    s.forceCatch('letter');
    expect(s.effects.isActive('chainMail')).toBe(true);
    s.addFallingItem('teddy_bear', 100, 200);
    s.addFallingItem('teddy_bear', 600, 400);
    s.addFallingItem('gift_box', 300, 300);
    s.addFallingItem('coal', 400, 300);
    const caughtBefore = s.caught;
    s.forceCatch('teddy_bear');
    expect(s.items.map((i) => i.id).sort()).toEqual(['coal', 'gift_box']);
    expect(s.score).toBe(45);
    expect(s.caught).toBe(caughtBefore + 3);
    expect(s.effects.isActive('chainMail')).toBe(false);
    const ev = s.drainEvents().find((e) => e.type === 'chainPull');
    expect(ev && ev.type === 'chainPull' && ev.pulled).toHaveLength(2);
  });

  it('is consumed after one use', () => {
    const s = makeSession(80);
    s.forceCatch('letter');
    s.forceCatch('gift_box');
    s.addFallingItem('gift_box', 100, 200);
    s.forceCatch('gift_box');
    expect(s.items).toHaveLength(1);
  });

  it('never pulls in negative items or bombs, and negatives do not trigger it', () => {
    const s = makeSession(90);
    s.forceCatch('letter');
    s.addFallingItem('coal', 100, 200);
    s.addFallingItem('bomb', 200, 200);
    s.forceCatch('coal');
    expect(s.items.map((i) => i.id).sort()).toEqual(['bomb', 'coal']);
    expect(s.effects.isActive('chainMail')).toBe(true);
  });

  it('expires after 5 seconds', () => {
    const s = makeSession(80);
    s.forceCatch('letter');
    for (let i = 0; i < 51; i++) s.update(0.1);
    s.addFallingItem('gift_box', 100, 200);
    s.forceCatch('gift_box');
    expect(s.items).toHaveLength(1);
  });
});
