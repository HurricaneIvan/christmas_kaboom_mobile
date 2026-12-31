import Phaser from 'phaser';
import { GAME_CONFIG } from '../data/gameConfig';
import type { ItemDef, ItemId } from '../data/items';
import type { GameMode } from '../logic/ChallengeMode';
import type { EffectKey } from '../logic/EffectsManager';
import { GameSession, type SessionEvent } from '../logic/GameSession';
import type { FallingItem } from '../logic/ItemSpawner';
import { starsForScore } from '../logic/LevelManager';
import { audio } from '../systems/AudioManager';
import { haptics } from '../systems/haptics';
import { layout } from '../systems/layout';
import { saveManager } from '../systems/SaveManager';
import { addBackground } from '../ui/art';
import { COLORS, textStyle } from '../ui/theme';
import { makeIconButton } from '../ui/widgets';

export interface GameSceneData {
  level: number;
  mode?: GameMode;
  forcedItemId?: ItemId | null;
}

/** HUD icon (an item sprite) per timed effect. */
const EFFECT_ICONS: Record<EffectKey, ItemId> = {
  slow: 'cookie', speedUp: 'reindeer', grow: 'star', shrink: 'coal', reversed: 'naughty_list',
  frozen: 'ice_block', sprinkle: 'donut', chainMail: 'letter', guard: 'nutcracker',
};

const EFFECT_BANNERS: Record<EffectKey, string> = {
  slow: 'Slow-mo cookie!', speedUp: 'Reindeer rush! 1.5x', grow: 'Super-size sack!', shrink: 'Sack shrunk!',
  reversed: 'Controls reversed!', frozen: 'FROZEN!', sprinkle: 'SPRINKLE MODE! 2x', chainMail: 'Chain mail ready!',
  guard: 'Nutcracker on guard!',
};

/** Challenge mode has no score, so these leave out the points multiplier. */
const CHALLENGE_BANNERS: Partial<Record<EffectKey, string>> = { speedUp: 'Reindeer rush!', sprinkle: 'SPRINKLE MODE!' };

const POPUP_COLORS = { good: '#ffe680', bad: '#ff6070', bonus: '#7dffb0' } as const;

/** The visible sack art is a bit wider than the catch zone (rounded sides). */
const SACK_ART_SCALE = 1.18;
/** Where the sack opening sits within sack.svg (fraction of height). */
const SACK_OPENING_Y = 0.19;

interface HudEffect {
  icon: Phaser.GameObjects.Image;
  text: Phaser.GameObjects.Text;
  ring: Phaser.GameObjects.Graphics;
}

export class GameScene extends Phaser.Scene {
  private session!: GameSession;
  private params!: GameSceneData;
  private sprites = new Map<number, Phaser.GameObjects.Image>();
  private bombFx = new Map<number, { glow: Phaser.GameObjects.Image; sparks: Phaser.GameObjects.Particles.ParticleEmitter }>();
  private sackImg!: Phaser.GameObjects.Image;
  private guard!: Phaser.GameObjects.Image;
  private ice!: Phaser.GameObjects.Graphics;
  private iceText!: Phaser.GameObjects.Text;
  private squash = { x: 1, y: 1 };
  private lastSackX = 0;
  private guardVisible = false;
  private ended = false;
  private lastPointerX = new Map<number, number>();
  private keys!: { left: Phaser.Input.Keyboard.Key[]; right: Phaser.Input.Keyboard.Key[] };

  // HUD
  private scoreText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private goalText!: Phaser.GameObjects.Text;
  private goalBar!: Phaser.GameObjects.Graphics;
  private hudEffects = new Map<EffectKey, HudEffect>();
  private hudTop = 0;
  private banner?: Phaser.GameObjects.Text;

  // particles
  private fx!: Record<'sparkle' | 'confetti' | 'dust' | 'shards' | 'flame' | 'smoke' | 'chips' | 'hit', Phaser.GameObjects.Particles.ParticleEmitter>;

  constructor() {
    super('Game');
  }

  init(data: GameSceneData): void {
    this.params = { level: data?.level ?? 1, mode: data?.mode ?? 'levels', forcedItemId: data?.forcedItemId ?? null };
    this.sprites = new Map();
    this.bombFx = new Map();
    this.hudEffects = new Map();
    this.lastPointerX = new Map();
    this.ended = false;
    this.guardVisible = false;
    this.squash = { x: 1, y: 1 };
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    this.session = new GameSession({
      level: this.params.level, mode: this.params.mode, width: W, height: H, safeBottom: layout.safeBottom, forcedItemId: this.params.forcedItemId,
    });
    addBackground(this);
    this.cameras.main.fadeIn(200);
    audio.startMusic();

    this.createFx();
    this.createSack();
    this.createHud();
    this.createInput();

    this.lastSackX = this.session.sack.x;
    const onHidden = () => this.pauseGame();
    this.game.events.on(Phaser.Core.Events.HIDDEN, onHidden);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(Phaser.Core.Events.HIDDEN, onHidden));

    this.showBanner(this.session.isChallenge ? `Challenge ${this.params.level}: dodge the coal!` : `Level ${this.params.level}: catch ${this.session.goal}!`, '#ffffff');
  }

  // ------------------------------------------------------------------ setup

  private createFx(): void {
    const mk = (tex: string, cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig) =>
      this.add.particles(0, 0, tex, { emitting: false, ...cfg }).setDepth(40);
    this.fx = {
      sparkle: mk('p_spark', { speed: { min: 120, max: 340 }, lifespan: 600, scale: { start: 1.1, end: 0 }, tint: [0xffd34d, 0xffffff, 0xfff6c2], blendMode: 'ADD', gravityY: 300 }),
      confetti: mk('p_spark', { speed: { min: 150, max: 420 }, lifespan: 800, scale: { start: 1.2, end: 0 }, tint: [0xff5470, 0x3a7bf0, 0x2e9e5b, 0xffd34d, 0xff7eb6], rotate: { min: 0, max: 360 }, gravityY: 400 }),
      dust: mk('p_dust', { speed: { min: 60, max: 220 }, lifespan: 700, scale: { start: 1.3, end: 0.2 }, alpha: { start: 0.9, end: 0 }, gravityY: 200 }),
      shards: mk('p_shard', { speed: { min: 150, max: 420 }, lifespan: 900, scale: { start: 1.4, end: 0.3 }, rotate: { min: 0, max: 360 }, gravityY: 700, alpha: { start: 1, end: 0 } }),
      flame: mk('p_flame', { speed: { min: 150, max: 520 }, lifespan: 650, scale: { start: 2.2, end: 0 }, tint: [0xffd34d, 0xff8a1f, 0xff3a1f], blendMode: 'ADD' }),
      smoke: mk('p_smoke', { speed: { min: 40, max: 200 }, lifespan: 1600, scale: { start: 1.2, end: 3.4 }, alpha: { start: 0.75, end: 0 }, tint: 0x4a4a55, gravityY: -60 }),
      chips: mk('p_chip', { speed: { min: 150, max: 380 }, lifespan: 800, rotate: { min: 0, max: 360 }, scale: { start: 1.5, end: 0.6 }, gravityY: 800 }),
      hit: mk('p_dot', { speed: { min: 80, max: 260 }, lifespan: 450, scale: { start: 0.9, end: 0 }, tint: [0xffd34d, 0xffffff], blendMode: 'ADD' }),
    };
  }

  private createSack(): void {
    const s = this.session.sack;
    this.guard = this.add.image(s.x, s.y + 40, 'nutcracker').setDisplaySize(112, 112).setOrigin(0.5, 1).setDepth(27).setVisible(false);
    this.sackImg = this.add.image(s.x, s.y, 'sack').setOrigin(0.5, SACK_OPENING_Y).setDepth(20);
    this.ice = this.add.graphics().setDepth(25);
    this.iceText = this.add.text(s.x, s.y - 70, '', textStyle(40, '#d6f3ff', { stroke: '#1a4a7a', strokeThickness: 8 })).setOrigin(0.5).setDepth(26).setVisible(false);
  }

  private createHud(): void {
    const W = this.scale.width;
    const top = layout.safeTop + 16;
    this.hudTop = top;

    const bar = this.add.graphics().setDepth(60);
    bar.fillStyle(0x050818, 0.55).fillRoundedRect(14, top, W - 28, 150, 26);

    const challenge = this.session.isChallenge;
    this.add.text(36, top + 14, challenge ? 'CHALLENGE' : `LEVEL ${this.params.level}`, textStyle(26, '#ffd34d', { align: 'left' })).setDepth(61);
    // Challenge mode has no score, so the level takes its place.
    if (challenge) this.add.text(36, top + 48, `Level ${this.params.level}`, textStyle(40, '#ffffff', { align: 'left' })).setDepth(61);
    this.scoreText = this.add.text(36, top + 44, '0', textStyle(52, '#ffffff', { align: 'left' })).setDepth(61).setVisible(!challenge);

    this.timerText = this.add.text(W / 2, top + 50, '', textStyle(56, '#ffffff')).setOrigin(0.5).setDepth(61);

    makeIconButton(this, W - 70, top + 52, (g) => {
      g.fillStyle(0xffffff, 1).fillRoundedRect(-14, -16, 10, 32, 3).fillRoundedRect(4, -16, 10, 32, 3);
    }, () => this.pauseGame(), 38).setDepth(62);

    this.add.image(50, top + 118, challenge ? 'coal' : 'gift_box').setDisplaySize(40, 40).setDepth(61);
    this.goalBar = this.add.graphics().setDepth(61);
    this.goalText = this.add.text(W / 2 + 20, top + 118, '', textStyle(26, '#ffffff')).setOrigin(0.5).setDepth(62);
  }

  private createInput(): void {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.lastPointerX.set(p.id, p.x));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const last = this.lastPointerX.get(p.id);
      this.lastPointerX.set(p.id, p.x);
      if (last === undefined) return;
      if (p.wasTouch && !p.isDown) return;
      this.session.moveBy(p.x - last);
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.wasTouch) this.lastPointerX.delete(p.id);
    });

    const kb = this.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = { left: [kb.addKey(K.LEFT), kb.addKey(K.A)], right: [kb.addKey(K.RIGHT), kb.addKey(K.D)] };
    kb.on('keydown-ESC', () => this.pauseGame());
    kb.on('keydown-P', () => this.pauseGame());

    if (import.meta.env.DEV) {
      // Dev shortcuts: W = win instantly, F = catch the forced/test item.
      kb.on('keydown-W', () => {
        if (this.session.isChallenge) this.session.timeLeft = 0;
        else this.session.caught = this.session.goal;
      });
      kb.on('keydown-F', () => { if (this.params.forcedItemId) this.session.forceCatch(this.params.forcedItemId); });
    }
  }

  // ------------------------------------------------------------------ loop

  update(time: number, delta: number): void {
    if (this.ended) return;
    const left = this.keys.left.some((k) => k.isDown);
    const right = this.keys.right.some((k) => k.isDown);
    this.session.setKeyDirection((right ? 1 : 0) - (left ? 1 : 0));

    this.session.update(delta / 1000);
    for (const e of this.session.drainEvents()) this.handleEvent(e);

    this.syncItems(time);
    this.updateSack(time, delta);
    this.updateHud();
  }

  private handleEvent(e: SessionEvent): void {
    switch (e.type) {
      case 'spawn': return this.spawnSprite(e.item);
      case 'catch': return this.onCatch(e.item, e.def);
      case 'popup': return this.popup(e.x, e.y, e.text, POPUP_COLORS[e.kind]);
      case 'effectStart': return this.onEffectStart(e.key);
      case 'effectEnd': return this.onEffectEnd(e.key);
      case 'chainPull': return this.onChainPull(e.pulled);
      case 'starBonus': this.fx.sparkle.explode(30, this.session.sack.x, this.session.sack.y); return this.showBanner(this.session.isChallenge ? 'Lucky star!' : 'Lucky star! +' + e.points, '#ffd34d');
      case 'timeAdded':
        this.tweens.add({ targets: this.timerText, scale: 1.4, duration: 150, yoyo: true });
        this.timerText.setColor('#7dffb0');
        this.time.delayedCall(500, () => this.timerText.setColor('#ffffff'));
        return;
      case 'bombExplode': return this.onBombExplode(e.x, e.y);
      case 'bombBlocked': return this.onBombBlocked(e.x, e.y);
      case 'sackRespawn': return this.onSackRespawn();
      case 'missed': return this.destroySprite(e.item.uid);
      case 'won': return this.endLevel(true);
      case 'lost': return this.endLevel(false);
    }
  }

  // ------------------------------------------------------------------ items

  private spawnSprite(item: FallingItem): void {
    const size = GAME_CONFIG.items.displaySize;
    const img = this.add.image(item.x, item.y, item.id).setDisplaySize(size, size).setDepth(10);
    this.sprites.set(item.uid, img);
    if (item.id === 'bomb') {
      const glow = this.add.image(item.x, item.y, 'glow').setTint(0xff2030).setScale(1.5).setAlpha(0.6).setDepth(9).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: glow, scale: 2.1, alpha: 0.95, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      const sparks = this.add.particles(0, 0, 'p_spark', {
        speed: { min: 30, max: 120 }, lifespan: 320, scale: { start: 0.7, end: 0 }, tint: [0xffd34d, 0xff8a1f, 0xffffff],
        frequency: 35, blendMode: 'ADD',
      }).setDepth(11);
      sparks.startFollow(img, 29, -35);
      this.bombFx.set(item.uid, { glow, sparks });
    }
  }

  private destroySprite(uid: number): void {
    this.sprites.get(uid)?.destroy();
    this.sprites.delete(uid);
    const b = this.bombFx.get(uid);
    if (b) {
      this.tweens.killTweensOf(b.glow);
      b.glow.destroy();
      b.sparks.destroy();
      this.bombFx.delete(uid);
    }
  }

  private syncItems(time: number): void {
    const sprinkle = this.session.effects.isActive('sprinkle');
    for (const item of this.session.items) {
      const img = this.sprites.get(item.uid);
      if (!img) continue;
      img.setPosition(item.x, item.y);
      img.angle = Math.sin(time / 280 + item.uid) * (item.id === 'bomb' ? 8 : 14);
      if (sprinkle && item.id !== 'bomb') {
        const tint = item.uid % 3 === 0 ? 0xffd34d : Phaser.Display.Color.HSVToRGB(((time / 6 + item.uid * 47) % 360) / 360, 0.55, 1) as Phaser.Types.Display.ColorObject;
        img.setTint(typeof tint === 'number' ? tint : tint.color);
      } else if (img.isTinted) {
        img.clearTint();
      }
      const b = this.bombFx.get(item.uid);
      if (b) b.glow.setPosition(item.x, item.y);
    }
  }

  private onCatch(item: FallingItem, def: ItemDef): void {
    this.destroySprite(item.uid);
    const { x: sx, y: sy } = this.session.sack;
    if (def.effect === 'bomb') return; // handled by bombExplode / bombBlocked
    this.squashSack();
    if (def.type === 'good') {
      audio.play('catch', { detune: Phaser.Math.Between(-100, 200) });
      this.fx.sparkle.explode(14, item.x, sy);
      haptics.light();
    } else if (def.type === 'powerup') {
      audio.play('powerup');
      this.fx.confetti.explode(26, item.x, sy);
    } else {
      if (def.effect === 'freeze') return; // freeze has its own feedback
      audio.play('negative');
      haptics.negative();
      this.fx.dust.explode(22, item.x, sy);
      this.cameras.main.shake(120, 0.004);
      this.sackImg.setTint(0x777777);
      this.time.delayedCall(200, () => this.sackImg.clearTint());
    }
    void sx;
  }

  private onChainPull(pulled: FallingItem[]): void {
    if (pulled.length) this.showBanner(`Chain mail! x${pulled.length + 1}`, '#ffd34d');
    for (const p of pulled) {
      const img = this.sprites.get(p.uid);
      this.sprites.delete(p.uid);
      if (!img) continue;
      this.tweens.add({
        targets: img, x: this.session.sack.x, y: this.session.sack.y + 10, scale: img.scale * 0.5, angle: 720,
        duration: GAME_CONFIG.effects.chainPullDuration * 1000, ease: 'Cubic.in',
        onComplete: () => {
          this.fx.sparkle.explode(10, this.session.sack.x, this.session.sack.y);
          audio.play('catch', { detune: 300 });
          this.squashSack();
          img.destroy();
        },
      });
    }
  }

  // ------------------------------------------------------------------ effects

  private onEffectStart(key: EffectKey): void {
    const text = (this.session.isChallenge && CHALLENGE_BANNERS[key]) || EFFECT_BANNERS[key];
    this.showBanner(text, key === 'shrink' || key === 'reversed' || key === 'frozen' ? '#ff9aa8' : '#7dffb0');
    const { x, y } = this.session.sack;
    if (key === 'frozen') {
      audio.play('freeze');
      haptics.freeze();
      this.fx.shards.explode(24, x, y + 30);
      this.cameras.main.flash(150, 180, 230, 255);
    }
    if (key === 'reversed') haptics.negative();
    if (key === 'guard' && !this.guardVisible) {
      this.guardVisible = true;
      this.guard.setVisible(true).setAlpha(1);
      this.guard.y = -100;
      this.guard.x = Math.max(50, this.session.sack.x - (this.session.sackWidth * SACK_ART_SCALE) / 2 - 58);
      this.tweens.add({ targets: this.guard, y: this.guardGroundY(), duration: 450, ease: 'Bounce.out' });
    }
  }

  private onEffectEnd(key: EffectKey): void {
    if (key === 'frozen') {
      const { x, y } = this.session.sack;
      this.fx.shards.explode(30, x, y + 40);
      audio.play('freeze', { detune: 600, volume: 0.4 });
    }
    if (key === 'guard' && this.guardVisible) {
      this.guardVisible = false;
      this.tweens.add({ targets: this.guard, alpha: 0, y: '+=30', duration: 300, onComplete: () => this.guard.setVisible(false) });
    }
  }

  private onBombExplode(x: number, y: number): void {
    audio.play('explosion');
    haptics.bomb();
    this.fx.flame.explode(60, x, y + 30);
    this.fx.smoke.explode(26, x, y + 30);
    this.fx.chips.explode(10, x, y + 30);
    this.cameras.main.shake(500, 0.022);
    this.cameras.main.flash(200, 255, 200, 120);
    this.sackImg.setVisible(false);
    this.guard.setVisible(false);
    this.guardVisible = false;
    const boom = this.add.text(x, y - 40, 'KABOOM!', textStyle(96, '#ffd34d', { stroke: '#8c1230', strokeThickness: 14 })).setOrigin(0.5).setDepth(70).setScale(0.2);
    this.tweens.add({ targets: boom, scale: 1, duration: 300, ease: 'Back.out' });
    this.tweens.add({ targets: boom, alpha: 0, y: y - 140, delay: 800, duration: 500, onComplete: () => boom.destroy() });
    if (this.session.isChallenge) return;
    this.showBanner('Score reset to 0!', '#ff6070');
    this.scoreText.setColor('#ff6070');
    this.time.delayedCall(800, () => this.scoreText.setColor('#ffffff'));
  }

  private onBombBlocked(x: number, y: number): void {
    audio.play('smash');
    haptics.negative();
    // Nutcracker leaps onto the bomb and swings
    const g = this.guard;
    this.tweens.killTweensOf(g);
    g.setVisible(true).setAlpha(1);
    this.tweens.add({ targets: g, x, y: y - 10, angle: -25, duration: 120, yoyo: true, ease: 'Quad.out' });
    // Bomb cracks in two
    const size = GAME_CONFIG.items.displaySize;
    const halves = [0, 1].map((i) => {
      const h = this.add.image(x, y - 20, 'bomb').setDisplaySize(size, size).setDepth(30);
      const tw = h.frame.width / 2;
      h.setCrop(i * tw, 0, tw, h.frame.height);
      return h;
    });
    halves.forEach((h, i) => this.tweens.add({
      targets: h, x: x + (i ? 70 : -70), y: y - 120, angle: i ? 160 : -160, alpha: 0, duration: 650, ease: 'Quad.out',
      onComplete: () => h.destroy(),
    }));
    this.fx.chips.explode(22, x, y - 10);
    this.fx.hit.explode(26, x, y - 10);
    const smash = this.add.text(x, y - 90, 'SMASH!', textStyle(72, '#ffffff', { stroke: '#8c1230', strokeThickness: 12 })).setOrigin(0.5).setDepth(70).setScale(0.3);
    this.tweens.add({ targets: smash, scale: 1, duration: 220, ease: 'Back.out' });
    this.tweens.add({ targets: smash, alpha: 0, y: y - 170, delay: 600, duration: 400, onComplete: () => smash.destroy() });
    this.time.delayedCall(450, () => {
      this.guardVisible = false;
      this.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.setVisible(false).setAngle(0) });
    });
  }

  private onSackRespawn(): void {
    const s = this.session.sack;
    this.sackImg.setVisible(true).setAlpha(1);
    this.sackImg.y = -150;
    this.tweens.add({ targets: this.sackImg, y: s.y, duration: 450, ease: 'Bounce.out' });
    this.fx.sparkle.explode(16, s.x, s.y);
  }

  // ------------------------------------------------------------------ sack visuals

  /** y of the sack's base, where the nutcracker stands. */
  private guardGroundY(): number {
    return this.session.sack.y + this.session.sackWidth * SACK_ART_SCALE * 0.75 * (1 - SACK_OPENING_Y) - 6;
  }

  private squashSack(): void {
    this.tweens.killTweensOf(this.squash);
    this.squash.x = 1;
    this.squash.y = 1;
    this.tweens.add({ targets: this.squash, x: 1.14, y: 0.84, duration: 80, yoyo: true, ease: 'Quad.out' });
  }

  private updateSack(time: number, delta: number): void {
    const s = this.session.sack;
    const w = this.session.sackWidth * SACK_ART_SCALE;
    const vel = (s.x - this.lastSackX) / Math.max(0.001, delta / 1000);
    this.lastSackX = s.x;

    if (this.sackImg.visible) {
      this.sackImg.x = s.x;
      if (!this.tweens.isTweening(this.sackImg)) this.sackImg.y = s.y;
      // gentle lean in the direction of travel
      this.sackImg.angle = Phaser.Math.Clamp(vel / 120, -8, 8);
      this.sackImg.setDisplaySize(w * this.squash.x, w * 0.75 * this.squash.y);
      if (this.session.controlsReversed && !this.sackImg.isTinted) this.sackImg.setTint(0xd0a0ff);
      else if (!this.session.controlsReversed && this.sackImg.tintTopLeft === 0xd0a0ff) this.sackImg.clearTint();
    }

    // Nutcracker marches alongside the sack
    if (this.guardVisible && this.guard.visible && !this.tweens.isTweening(this.guard)) {
      const moving = Math.abs(vel) > 30;
      // Stand on the left of the sack, or switch to the right when squeezed against the wall.
      const leftX = s.x - w / 2 - 58;
      const targetX = leftX >= 50 ? leftX : s.x + w / 2 + 58;
      this.guard.x += (targetX - this.guard.x) * Math.min(1, (delta / 1000) * 14);
      this.guard.y = this.guardGroundY() + (moving ? -Math.abs(Math.sin(time / 70)) * 10 : Math.sin(time / 400) * 2);
      this.guard.angle = moving ? Math.sin(time / 70) * 8 : 0;
      if (Math.abs(vel) > 30) this.guard.setFlipX(vel < 0);
    }

    // Ice block overlay with crack + countdown
    this.ice.clear();
    const frozen = this.session.effects.get('frozen');
    if (frozen && this.sackImg.visible) {
      const iw = w + 30, ih = w * 0.75 + 30;
      const left = s.x - iw / 2, topY = s.y - ih * SACK_OPENING_Y - 25;
      this.ice.fillStyle(0xa8e2ff, 0.55).fillRoundedRect(left, topY, iw, ih, 18);
      this.ice.lineStyle(5, 0xe8f8ff, 0.95).strokeRoundedRect(left, topY, iw, ih, 18);
      this.ice.fillStyle(0xffffff, 0.5).fillRoundedRect(left + 12, topY + 10, iw * 0.35, 14, 7);
      const progress = 1 - frozen.remaining / frozen.duration;
      const cracks = [[0.5, 0.0], [0.42, 0.2], [0.58, 0.38], [0.45, 0.55], [0.62, 0.72], [0.5, 1.0]];
      const n = Math.floor(progress * cracks.length);
      this.ice.lineStyle(4, 0x2f7fb5, 1);
      for (let i = 1; i <= n && i < cracks.length; i++) {
        this.ice.lineBetween(left + iw * cracks[i - 1][0], topY + ih * cracks[i - 1][1], left + iw * cracks[i][0], topY + ih * cracks[i][1]);
        if (i % 2 === 0) this.ice.lineBetween(left + iw * cracks[i - 1][0], topY + ih * cracks[i - 1][1], left + iw * (cracks[i - 1][0] + 0.15), topY + ih * (cracks[i - 1][1] + 0.12));
      }
      this.iceText.setVisible(true).setText(`❄ ${Math.ceil(frozen.remaining)}`).setPosition(s.x, topY - 30);
    } else {
      this.iceText.setVisible(false);
    }
  }

  // ------------------------------------------------------------------ HUD

  private updateHud(): void {
    const s = this.session;
    const W = this.scale.width;
    this.scoreText.setText(`${s.score}`);
    const t = Math.ceil(s.timeLeft);
    this.timerText.setText(`${Math.floor(t / 60)}:${(t % 60).toString().padStart(2, '0')}`);
    if (t <= 10 && this.timerText.style.color !== '#7dffb0') this.timerText.setColor('#ff6070').setScale(1 + 0.08 * Math.abs(Math.sin(s.timeLeft * Math.PI)));
    else if (t > 10) this.timerText.setScale(1);

    const top = this.hudTop;
    const bx = 82, bw = W - 82 - 40, by = top + 104;
    // Levels fill the bar with catches; challenge mode fills it with time survived.
    const pct = Math.min(1, s.isChallenge ? s.elapsed / (s.elapsed + s.timeLeft) : s.caught / s.goal);
    this.goalBar.clear();
    this.goalBar.fillStyle(0x16204f, 1).fillRoundedRect(bx, by, bw, 28, 14);
    if (pct > 0) this.goalBar.fillStyle(COLORS.green, 1).fillRoundedRect(bx, by, Math.max(28, bw * pct), 28, 14);
    this.goalBar.lineStyle(3, COLORS.gold, 1).strokeRoundedRect(bx, by, bw, 28, 14);
    this.goalText.setText(s.isChallenge ? 'Dodge the coal!' : `${Math.min(s.caught, s.goal)} / ${s.goal}`);

    // active effects row
    const active = s.effects.list();
    const activeKeys = new Set(active.map((e) => e.key));
    for (const [key, h] of this.hudEffects) {
      if (!activeKeys.has(key)) {
        h.icon.destroy(); h.text.destroy(); h.ring.destroy();
        this.hudEffects.delete(key);
      }
    }
    active.forEach((e, i) => {
      let h = this.hudEffects.get(e.key);
      if (!h) {
        const ring = this.add.graphics().setDepth(61);
        const icon = this.add.image(0, 0, EFFECT_ICONS[e.key]).setDisplaySize(52, 52).setDepth(62);
        const text = this.add.text(0, 0, '', textStyle(22, '#ffffff')).setOrigin(0.5).setDepth(63);
        h = { icon, text, ring };
        this.hudEffects.set(e.key, h);
        icon.setScale(0);
        this.tweens.add({ targets: icon, scale: 52 / icon.width, duration: 250, ease: 'Back.out' });
      }
      const x = 60 + i * 84, y = top + 196;
      const bad = e.key === 'shrink' || e.key === 'reversed' || e.key === 'frozen';
      h.ring.clear();
      h.ring.fillStyle(0x050818, 0.7).fillCircle(x, y, 36);
      h.ring.lineStyle(6, bad ? 0xe53950 : COLORS.green, 1);
      h.ring.beginPath();
      h.ring.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (e.remaining / e.duration), false);
      h.ring.strokePath();
      h.icon.setPosition(x, y - 4);
      h.text.setPosition(x, y + 30).setText(`${Math.ceil(e.remaining)}s`);
    });
  }

  private showBanner(text: string, color: string): void {
    this.banner?.destroy();
    const b = this.add.text(this.scale.width / 2, this.scale.height * 0.36, text, textStyle(52, color, { strokeThickness: 10 })).setOrigin(0.5).setDepth(65).setScale(0.4);
    this.banner = b;
    this.tweens.add({ targets: b, scale: 1, duration: 220, ease: 'Back.out' });
    this.tweens.add({ targets: b, alpha: 0, y: b.y - 60, delay: 900, duration: 400, onComplete: () => b.destroy() });
  }

  private popup(x: number, y: number, text: string, color: string): void {
    const p = this.add.text(x, y, text, textStyle(44, color, { strokeThickness: 8 })).setOrigin(0.5).setDepth(66).setScale(0.6);
    this.tweens.add({ targets: p, scale: 1.1, duration: 120, ease: 'Back.out' });
    this.tweens.add({ targets: p, y: y - 110, alpha: 0, duration: 800, delay: 150, ease: 'Quad.out', onComplete: () => p.destroy() });
  }

  // ------------------------------------------------------------------ flow

  private pauseGame(): void {
    if (this.ended || !this.scene.isActive()) return;
    this.scene.pause();
    this.scene.launch('Pause', { ...this.params });
  }

  private endLevel(won: boolean): void {
    this.ended = true;
    const s = this.session;
    const challenge = s.isChallenge;
    const finalScore = s.finalScore;
    const stars = challenge ? 0 : starsForScore(finalScore, s.goal, won);
    // Challenge runs have no score; they only unlock the next challenge level.
    if (challenge && won) saveManager.recordChallengeWin(this.params.level);
    const newHigh = !challenge && saveManager.recordResult({ level: this.params.level, completed: won, score: finalScore, stars });

    audio.play(won ? 'level_complete' : 'level_fail');
    if (won) {
      this.fx.confetti.explode(80, this.scale.width / 2, this.scale.height * 0.4);
      this.fx.sparkle.explode(40, this.session.sack.x, this.session.sack.y);
    }
    const message = challenge ? (won ? 'SURVIVED!' : 'COAL!') : (won ? 'GOAL!' : "TIME'S UP!");
    const txt = this.add.text(this.scale.width / 2, this.scale.height * 0.42, message,
      textStyle(110, won ? '#ffd34d' : '#ff6070', { stroke: '#0b1033', strokeThickness: 16 })).setOrigin(0.5).setDepth(80).setScale(0.2);
    this.tweens.add({ targets: txt, scale: 1, duration: 450, ease: 'Back.out' });

    this.time.delayedCall(1500, () => {
      this.scene.start('Results', {
        level: this.params.level, mode: s.mode, survived: s.elapsed, won, score: s.score, timeBonus: s.timeBonus, finalScore, stars,
        caught: s.caught, goal: s.goal, newHigh, forcedItemId: this.params.forcedItemId,
      });
    });
  }
}

