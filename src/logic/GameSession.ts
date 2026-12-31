import { GAME_CONFIG } from '../data/gameConfig';
import { ITEMS_BY_ID, type ItemDef, type ItemId } from '../data/items';
import { challengeDifficulty, challengePace, challengeWeights, getChallengeSettings, isLosingItem, type ChallengeDifficulty, type GameMode } from './ChallengeMode';
import { EffectsManager, type EffectKey } from './EffectsManager';
import { ItemSpawner, type FallingItem, type Rng } from './ItemSpawner';
import { getLevelSettings, type LevelSettings } from './LevelManager';

/**
 * The whole simulation for one level: timer, score, goal, sack, falling items and effects.
 * It has no Phaser dependency, so it is fully unit-testable. The Game scene feeds it input and
 * dt each frame, renders `items`/`sack`, and reacts to the events drained from `drainEvents()`.
 */

export type PopupKind = 'good' | 'bad' | 'bonus';

export type SessionEvent =
  | { type: 'spawn'; item: FallingItem }
  | { type: 'catch'; item: FallingItem; def: ItemDef; points: number }
  | { type: 'popup'; x: number; y: number; text: string; kind: PopupKind }
  | { type: 'effectStart'; key: EffectKey; def: ItemDef }
  | { type: 'effectEnd'; key: EffectKey }
  | { type: 'chainPull'; def: ItemDef; pulled: FallingItem[] }
  | { type: 'starBonus'; points: number }
  | { type: 'timeAdded'; seconds: number }
  | { type: 'bombExplode'; x: number; y: number }
  | { type: 'bombBlocked'; x: number; y: number; bonus: number }
  | { type: 'sackRespawn' }
  | { type: 'missed'; item: FallingItem }
  | { type: 'won'; timeBonus: number }
  | { type: 'lost' };

export type SessionStatus = 'playing' | 'won' | 'lost';

export interface SessionOptions {
  level: number;
  mode?: GameMode;
  width?: number;
  height?: number;
  /** Bottom safe-area inset in game units. */
  safeBottom?: number;
  rng?: Rng;
  forcedItemId?: ItemId | null;
  /** Override computed level settings (tests). */
  settings?: Partial<LevelSettings>;
}

export interface SackState {
  x: number;
  targetX: number;
  /** y of the catch line (top of the sack opening). */
  y: number;
  alive: boolean;
  respawnTimer: number;
}

export class GameSession {
  readonly mode: GameMode;
  readonly settings: LevelSettings;
  private readonly challenge: ChallengeDifficulty | null;
  readonly width: number;
  readonly height: number;
  readonly effects = new EffectsManager();
  readonly items: FallingItem[] = [];
  readonly sack: SackState;

  score = 0;
  caught = 0;
  timeLeft: number;
  elapsed = 0;
  status: SessionStatus = 'playing';
  timeBonus = 0;
  /** Set false to stop new items spawning (tests / tutorials). */
  spawningEnabled = true;

  private readonly rng: Rng;
  private readonly spawner: ItemSpawner;
  private events: SessionEvent[] = [];
  private keyDir = 0;

  constructor(opts: SessionOptions) {
    this.width = opts.width ?? GAME_CONFIG.width;
    this.height = opts.height ?? GAME_CONFIG.defaultDesktopHeight;
    this.rng = opts.rng ?? Math.random;
    this.mode = opts.mode ?? 'levels';
    this.challenge = this.isChallenge ? challengeDifficulty(opts.level) : null;
    const base = this.isChallenge ? getChallengeSettings(opts.level) : getLevelSettings(opts.level);
    this.settings = { ...base, ...opts.settings };
    this.timeLeft = this.settings.timeLimit;
    const y = this.height - (opts.safeBottom ?? 0) - GAME_CONFIG.sack.bottomOffset;
    this.sack = { x: this.width / 2, targetX: this.width / 2, y, alive: true, respawnTimer: 0 };
    this.spawner = new ItemSpawner({
      items: this.settings.unlockedItems,
      spawnInterval: this.settings.spawnInterval,
      fallSpeed: this.settings.fallSpeed,
      width: this.width,
      rng: this.rng,
      forcedItemId: opts.forcedItemId,
      weightOverrides: this.challenge ? challengeWeights(this.settings.unlockedItems, this.challenge.coalShare) : undefined,
    });
  }

  get isChallenge(): boolean {
    return this.mode === 'challenge';
  }

  get goal(): number {
    return this.settings.goal;
  }

  get sackWidth(): number {
    return GAME_CONFIG.sack.baseWidth * this.effects.sackScale();
  }

  get isFrozen(): boolean {
    return this.effects.isActive('frozen');
  }

  get controlsReversed(): boolean {
    return this.effects.isActive('reversed');
  }

  get finalScore(): number {
    return this.score + this.timeBonus;
  }

  drainEvents(): SessionEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  // ---------------------------------------------------------------- input

  private get canMove(): boolean {
    return this.status === 'playing' && this.sack.alive && !this.isFrozen;
  }

  /** Relative horizontal movement (finger drag / mouse move), in game units. */
  moveBy(dx: number): void {
    if (!this.canMove) return;
    this.sack.targetX += this.controlsReversed ? -dx : dx;
    this.clampTarget();
  }

  /** Keyboard direction: -1 left, 0 none, 1 right. */
  setKeyDirection(dir: number): void {
    this.keyDir = Math.sign(dir);
  }

  private clampTarget(): void {
    const half = this.sackWidth / 2;
    this.sack.targetX = Math.min(this.width - half, Math.max(half, this.sack.targetX));
  }

  // ---------------------------------------------------------------- scoring

  /** Adds (or removes) points; the score never goes below 0. Returns the applied delta. Challenge mode has no score. */
  addScore(delta: number): number {
    if (this.isChallenge) return 0;
    const before = this.score;
    this.score = Math.max(0, this.score + delta);
    return this.score - before;
  }

  private countsTowardGoal(def: ItemDef): boolean {
    if (def.type === 'good') return true;
    if (def.type === 'powerup') return GAME_CONFIG.level.powerupsCountTowardGoal;
    return false;
  }

  private popup(text: string, kind: PopupKind, x = this.sack.x, y = this.sack.y - 30): void {
    this.events.push({ type: 'popup', x, y, text, kind });
  }

  private pointsPopup(text: string, kind: PopupKind, x?: number, y?: number): void {
    if (!this.isChallenge) this.popup(text, kind, x, y);
  }

  // ---------------------------------------------------------------- main loop

  update(rawDt: number): void {
    if (this.status !== 'playing') return;
    const dt = Math.min(rawDt, 0.1);
    this.elapsed += dt;
    this.timeLeft = Math.max(0, this.timeLeft - dt);

    for (const key of this.effects.update(dt)) this.events.push({ type: 'effectEnd', key });

    if (!this.sack.alive) {
      this.sack.respawnTimer -= dt;
      if (this.sack.respawnTimer <= 0) {
        this.sack.alive = true;
        this.sack.respawnTimer = 0;
        this.events.push({ type: 'sackRespawn' });
      }
    }

    this.updateSack(dt);

    if (this.challenge) {
      const pace = challengePace(this.challenge, this.elapsed / this.settings.timeLimit);
      this.spawner.setPace(pace.spawnInterval, pace.fallSpeed);
    }
    const spawned = this.spawningEnabled ? this.spawner.update(dt, this.items) : null;
    if (spawned) {
      this.items.push(spawned);
      this.events.push({ type: 'spawn', item: spawned });
    }

    const speedMul = this.effects.speedMultiplier();
    const removeY = this.height + GAME_CONFIG.items.displaySize;
    // Iterate over a snapshot: catching can remove other items (chain mail).
    for (const item of [...this.items]) {
      if (!this.items.includes(item)) continue;
      item.prevY = item.y;
      item.y += item.speed * speedMul * dt;
      if (this.canCatch(item)) {
        this.collect(item);
        if (this.hasEnded) return; // coal in challenge mode
      } else if (item.y > removeY) {
        this.removeItem(item);
        this.events.push({ type: 'missed', item });
      }
    }

    if (this.isChallenge) {
      if (this.timeLeft <= 0) {
        this.status = 'won';
        this.events.push({ type: 'won', timeBonus: 0 });
      }
    } else if (this.caught >= this.goal) {
      this.status = 'won';
      this.timeBonus = Math.ceil(this.timeLeft) * GAME_CONFIG.level.timeBonusPerSecond;
      this.events.push({ type: 'won', timeBonus: this.timeBonus });
    } else if (this.timeLeft <= 0) {
      this.status = 'lost';
      this.events.push({ type: 'lost' });
    }
  }

  private get hasEnded(): boolean {
    return this.status !== 'playing';
  }

  private updateSack(dt: number): void {
    if (!this.canMove) {
      this.sack.targetX = this.sack.x;
      return;
    }
    if (this.keyDir !== 0) {
      const dir = this.controlsReversed ? -this.keyDir : this.keyDir;
      this.sack.targetX += dir * GAME_CONFIG.sack.keyboardSpeed * dt;
    }
    this.clampTarget();
    const k = 1 - Math.exp(-GAME_CONFIG.sack.followSharpness * dt);
    this.sack.x += (this.sack.targetX - this.sack.x) * k;
  }

  /** Is this item inside the sack's catch zone right now? */
  canCatch(item: FallingItem): boolean {
    if (!this.sack.alive) return false;
    // A frozen sack lets everything pass through — except bombs, which still hit it.
    if (this.isFrozen && item.id !== 'bomb') return false;
    const { catchDepth, catchWidthFraction } = GAME_CONFIG.sack;
    if (item.y < this.sack.y || item.prevY > this.sack.y + catchDepth) return false;
    return Math.abs(item.x - this.sack.x) <= (this.sackWidth * catchWidthFraction) / 2;
  }

  private removeItem(item: FallingItem): void {
    const idx = this.items.indexOf(item);
    if (idx >= 0) this.items.splice(idx, 1);
  }

  /** Handle an item landing in the sack. Public for tests. */
  collect(item: FallingItem): void {
    this.removeItem(item);
    const def = ITEMS_BY_ID[item.id];
    if (this.isChallenge && isLosingItem(item.id)) {
      this.status = 'lost';
      this.events.push({ type: 'catch', item, def, points: 0 }, { type: 'lost' });
      return;
    }
    let points = 0;

    if (def.type === 'good') {
      points = Math.round(def.points * this.effects.pointsMultiplier());
      this.addScore(points);
      this.pointsPopup(`+${points}`, 'good', item.x, this.sack.y - 30);
    } else if (def.points !== 0) {
      points = def.points;
      this.addScore(points);
      this.pointsPopup(points > 0 ? `+${points}` : `${points}`, points > 0 ? 'bonus' : 'bad', item.x, this.sack.y - 30);
    }
    if (this.countsTowardGoal(def)) this.caught++;
    this.events.push({ type: 'catch', item, def, points });

    // Chain mail: the next good item pulls in every same-type item on screen.
    if (def.type === 'good' && this.effects.isActive('chainMail')) {
      this.effects.remove('chainMail');
      this.events.push({ type: 'effectEnd', key: 'chainMail' });
      const pulled = this.items.filter((i) => i.id === item.id);
      for (const p of pulled) {
        this.removeItem(p);
        const pts = Math.round(def.points * this.effects.pointsMultiplier());
        this.addScore(pts);
        this.caught++;
        this.pointsPopup(`+${pts}`, 'good', p.x, p.y);
      }
      this.events.push({ type: 'chainPull', def, pulled });
    }

    this.applyEffect(def);
  }

  /** Apply an item's effect as if it had just been caught. */
  applyEffect(def: ItemDef): void {
    const start = (key: EffectKey): void => { this.events.push({ type: "effectStart", key, def }); };
    switch (def.effect) {
      case 'none':
        return;
      case 'slow':
        this.effects.apply('slow', def.effectDuration, def.effectAmount);
        return start('slow');
      case 'addTime':
        this.timeLeft += def.effectAmount;
        this.popup(`+${def.effectAmount}s`, 'bonus');
        this.events.push({ type: 'timeAdded', seconds: def.effectAmount });
        return;
      case 'speedUp':
        this.effects.apply('speedUp', def.effectDuration, def.effectAmount, def.pointsMultiplier);
        return start('speedUp');
      case 'star':
        if (this.rng() < 0.5) {
          this.addScore(def.bonusPoints);
          this.pointsPopup(`+${def.bonusPoints}`, 'bonus');
          this.events.push({ type: 'starBonus', points: def.bonusPoints });
        } else {
          this.effects.apply('grow', def.effectDuration, def.effectAmount);
          start('grow');
        }
        return;
      case 'sprinkle':
        this.effects.apply('sprinkle', def.effectDuration, 0, def.pointsMultiplier);
        return start('sprinkle');
      case 'chainMail':
        this.effects.apply('chainMail', def.effectDuration);
        return start('chainMail');
      case 'guard':
        // Only one guard; catching another resets his timer to the full duration.
        this.effects.reset('guard', def.effectDuration, 0, 1);
        return start('guard');
      case 'shrink':
        this.effects.apply('shrink', def.effectDuration, def.effectAmount);
        this.clampTarget();
        return start('shrink');
      case 'reverse':
        this.effects.apply('reversed', def.effectDuration);
        return start('reversed');
      case 'freeze':
        this.effects.apply('frozen', def.effectDuration);
        return start('frozen');
      case 'bomb':
        return this.bombHit();
    }
  }

  private bombHit(): void {
    if (this.effects.isActive('guard')) {
      const bonus = ITEMS_BY_ID.nutcracker.bonusPoints;
      this.effects.remove('guard');
      this.events.push({ type: 'effectEnd', key: 'guard' });
      this.addScore(bonus);
      this.pointsPopup(`+${bonus}`, 'bonus');
      this.events.push({ type: 'bombBlocked', x: this.sack.x, y: this.sack.y, bonus });
      return;
    }
    this.score = 0;
    for (const e of this.effects.list()) this.events.push({ type: 'effectEnd', key: e.key });
    this.effects.clearAll();
    this.sack.alive = false;
    this.sack.respawnTimer = ITEMS_BY_ID.bomb.effectDuration || GAME_CONFIG.effects.bombRespawnDelay;
    this.sack.targetX = this.sack.x;
    this.events.push({ type: 'bombExplode', x: this.sack.x, y: this.sack.y });
  }

  /** Test helper: put an item on screen at a position. */
  addFallingItem(id: ItemId, x: number, y: number, speed = 0): FallingItem {
    const item = this.spawner.createItem(ITEMS_BY_ID[id]);
    item.x = x;
    item.y = item.prevY = y;
    item.speed = speed;
    this.items.push(item);
    return item;
  }

  /** Dev/test helper: drop an item straight into the sack. */
  forceCatch(id: ItemId): FallingItem {
    const item: FallingItem = { uid: -1 - this.items.length, id, x: this.sack.x, y: this.sack.y, prevY: this.sack.y, speed: 0 };
    this.collect(item);
    return item;
  }
}
