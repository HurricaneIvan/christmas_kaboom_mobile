import { describe, expect, it } from 'vitest';
import { ItemSpawner, type FallingItem } from '../src/logic/ItemSpawner';
import { makeSession } from './helpers';

function step(s: ReturnType<typeof makeSession>, seconds: number, dt = 0.05) {
  for (let t = 0; t < seconds - 1e-9; t += dt) s.update(dt);
}

describe('bomb behaviour', () => {
  it('resets the level score to 0 but keeps goal progress', () => {
    const s = makeSession(90);
    s.forceCatch('santa');
    s.forceCatch('gift_box');
    expect(s.score).toBe(60);
    expect(s.caught).toBe(2);
    s.forceCatch('bomb');
    expect(s.score).toBe(0);
    expect(s.caught).toBe(2);
  });

  it('clears all active effects', () => {
    const s = makeSession(90);
    s.forceCatch('cookie');
    s.forceCatch('coal');
    s.forceCatch('naughty_list');
    s.forceCatch('letter');
    expect(s.effects.list().length).toBe(4);
    s.forceCatch('bomb');
    expect(s.effects.list()).toHaveLength(0);
    expect(s.sackWidth).toBe(170);
  });

  it('removes the sack for 2 seconds, then respawns at normal size', () => {
    const s = makeSession(90);
    s.forceCatch('coal');
    s.forceCatch('bomb');
    expect(s.sack.alive).toBe(false);
    // no catching while gone
    const gift = s.addFallingItem('gift_box', s.sack.x, s.sack.y - 2, 100);
    step(s, 1.0);
    expect(s.sack.alive).toBe(false);
    expect(s.caught).toBe(0);
    expect(s.items.includes(gift) || gift.y > s.sack.y).toBe(true);
    step(s, 1.05);
    expect(s.sack.alive).toBe(true);
    expect(s.sackWidth).toBe(170);
    expect(s.drainEvents().some((e) => e.type === 'sackRespawn')).toBe(true);
  });

  it('hits even a frozen sack', () => {
    const s = makeSession(90);
    s.forceCatch('gift_box');
    s.forceCatch('ice_block');
    s.addFallingItem('bomb', s.sack.x, s.sack.y - 2, 100);
    s.update(0.05);
    expect(s.score).toBe(0);
    expect(s.sack.alive).toBe(false);
  });

  it('star growth does not protect against bombs', () => {
    const s = makeSession(90, 0.99);
    s.forceCatch('star');
    s.forceCatch('gift_box');
    s.forceCatch('bomb');
    expect(s.score).toBe(0);
    expect(s.effects.isActive('grow')).toBe(false);
  });

  it('never has more than one bomb on screen', () => {
    const spawner = new ItemSpawner({ items: ['bomb', 'coal'], spawnInterval: 0.1, fallSpeed: 100, width: 720, rng: () => 0.01 });
    const onScreen: FallingItem[] = [];
    for (let i = 0; i < 200; i++) {
      const it = spawner.update(0.1, onScreen);
      if (it) onScreen.push(it);
    }
    expect(onScreen.filter((i) => i.id === 'bomb')).toHaveLength(1);
    expect(onScreen.length).toBeGreaterThan(50);
  });
});
