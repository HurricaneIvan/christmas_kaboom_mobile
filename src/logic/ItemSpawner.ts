import { GAME_CONFIG } from '../data/gameConfig';
import { ITEMS_BY_ID, type ItemDef, type ItemId } from '../data/items';

export type Rng = () => number;

export interface FallingItem {
  uid: number;
  id: ItemId;
  x: number;
  y: number;
  prevY: number;
  /** Base fall speed in units/sec (before effect multipliers). */
  speed: number;
}

export interface SpawnerOptions {
  items: ItemId[];
  spawnInterval: number;
  fallSpeed: number;
  width: number;
  rng?: Rng;
  /** Dev: force this item to appear often regardless of unlocks. */
  forcedItemId?: ItemId | null;
  /** Replace the default spawnWeight of some items. */
  weightOverrides?: Partial<Record<ItemId, number>>;
}

/** Decides what falls, where and when. Pure logic, no rendering. */
export class ItemSpawner {
  private timer: number;
  private nextUid = 1;
  private readonly rng: Rng;
  private readonly defs: ItemDef[];

  constructor(private readonly opts: SpawnerOptions) {
    this.rng = opts.rng ?? Math.random;
    this.defs = opts.items.map((id) => ITEMS_BY_ID[id]);
    this.timer = 0.4; // first item arrives quickly
  }

  /** Change spawn rate and fall speed for items spawned from now on. */
  setPace(spawnInterval: number, fallSpeed: number): void {
    this.opts.spawnInterval = spawnInterval;
    this.opts.fallSpeed = fallSpeed;
  }

  private weightOf(def: ItemDef): number {
    return this.opts.weightOverrides?.[def.id] ?? def.spawnWeight;
  }

  /** Weighted pick among unlocked items, respecting the bomb cap. */
  pickItem(onScreen: readonly FallingItem[]): ItemDef {
    const bombsOnScreen = onScreen.filter((i) => i.id === 'bomb').length;
    const forced = this.opts.forcedItemId;
    if (forced && this.rng() < GAME_CONFIG.dev.forcedItemChance) {
      if (!(forced === 'bomb' && bombsOnScreen >= GAME_CONFIG.items.maxBombsOnScreen)) return ITEMS_BY_ID[forced];
    }
    const pool = this.defs.filter((d) => !(d.id === 'bomb' && bombsOnScreen >= GAME_CONFIG.items.maxBombsOnScreen));
    const total = pool.reduce((s, d) => s + this.weightOf(d), 0);
    let r = this.rng() * total;
    for (const d of pool) {
      r -= this.weightOf(d);
      if (r < 0) return d;
    }
    return pool[pool.length - 1];
  }

  createItem(def: ItemDef): FallingItem {
    const { spawnMargin, displaySize } = GAME_CONFIG.items;
    const { speedJitterMin, speedJitterMax } = GAME_CONFIG.level;
    const x = spawnMargin + this.rng() * (this.opts.width - spawnMargin * 2);
    const jitter = speedJitterMin + this.rng() * (speedJitterMax - speedJitterMin);
    const y = -displaySize / 2;
    return { uid: this.nextUid++, id: def.id, x, y, prevY: y, speed: this.opts.fallSpeed * def.speedFactor * jitter };
  }

  /** Advance the spawn timer; returns a new item when one is due. */
  update(dt: number, onScreen: readonly FallingItem[]): FallingItem | null {
    this.timer -= dt;
    if (this.timer > 0) return null;
    this.timer += this.opts.spawnInterval * (0.75 + this.rng() * 0.5);
    if (this.timer < 0) this.timer = 0;
    return this.createItem(this.pickItem(onScreen));
  }
}
