import { GAME_CONFIG } from '../data/gameConfig';

/** Timed effects that can be active on the sack / the level. */
export type EffectKey =
  | 'slow' | 'speedUp' | 'grow' | 'shrink' | 'reversed' | 'frozen' | 'sprinkle' | 'chainMail' | 'guard';

export interface ActiveEffect {
  key: EffectKey;
  /** Seconds left. */
  remaining: number;
  /** Full duration of the latest application (for HUD progress rings). */
  duration: number;
  /** Strength, e.g. 0.25 for a 25% shrink. */
  amount: number;
  /** Points multiplier (speedUp / sprinkle). */
  multiplier: number;
}

/**
 * Tracks timed effects. Re-applying an effect REFRESHES it rather than stacking:
 * remaining time becomes max(remaining, new duration) and strength becomes max(old, new).
 */
export class EffectsManager {
  private effects = new Map<EffectKey, ActiveEffect>();

  constructor(private readonly sackCfg: { minScale: number; maxScale: number } = GAME_CONFIG.sack) {}

  apply(key: EffectKey, duration: number, amount = 0, multiplier = 1): ActiveEffect {
    const existing = this.effects.get(key);
    const effect: ActiveEffect = existing
      ? {
          key,
          remaining: Math.max(existing.remaining, duration),
          duration: Math.max(existing.remaining, duration),
          amount: Math.max(existing.amount, amount),
          multiplier: Math.max(existing.multiplier, multiplier),
        }
      : { key, remaining: duration, duration, amount, multiplier };
    this.effects.set(key, effect);
    return effect;
  }

  /** Reset an effect's timer to exactly `duration` (used for the nutcracker). */
  reset(key: EffectKey, duration: number, amount = 0, multiplier = 1): ActiveEffect {
    const effect: ActiveEffect = { key, remaining: duration, duration, amount, multiplier };
    this.effects.set(key, effect);
    return effect;
  }

  /** Advance timers; returns the keys that expired this tick. */
  update(dt: number): EffectKey[] {
    const expired: EffectKey[] = [];
    for (const [key, e] of this.effects) {
      e.remaining -= dt;
      if (e.remaining <= 0) {
        this.effects.delete(key);
        expired.push(key);
      }
    }
    return expired;
  }

  isActive(key: EffectKey): boolean {
    return this.effects.has(key);
  }

  get(key: EffectKey): ActiveEffect | undefined {
    return this.effects.get(key);
  }

  remaining(key: EffectKey): number {
    return this.effects.get(key)?.remaining ?? 0;
  }

  remove(key: EffectKey): boolean {
    return this.effects.delete(key);
  }

  clearAll(): void {
    this.effects.clear();
  }

  list(): ActiveEffect[] {
    return [...this.effects.values()];
  }

  /** Sack width multiplier, clamped to [minScale, maxScale]. */
  sackScale(): number {
    let scale = 1;
    const grow = this.effects.get('grow');
    const shrink = this.effects.get('shrink');
    if (grow) scale *= 1 + grow.amount;
    if (shrink) scale *= 1 - shrink.amount;
    return Math.min(this.sackCfg.maxScale, Math.max(this.sackCfg.minScale, scale));
  }

  /** Multiplier for fall speed. */
  speedMultiplier(): number {
    let m = 1;
    const slow = this.effects.get('slow');
    const fast = this.effects.get('speedUp');
    if (slow) m *= 1 - slow.amount;
    if (fast) m *= 1 + fast.amount;
    return m;
  }

  /** Multiplier for regular good-item points. */
  pointsMultiplier(): number {
    let m = 1;
    const fast = this.effects.get('speedUp');
    const sprinkle = this.effects.get('sprinkle');
    if (fast) m *= fast.multiplier;
    if (sprinkle) m *= sprinkle.multiplier;
    return m;
  }
}
