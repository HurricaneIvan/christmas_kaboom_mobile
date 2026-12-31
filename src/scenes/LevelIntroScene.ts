import Phaser from 'phaser';
import { getItem, type ItemId } from '../data/items';
import { challengeItemText, getChallengeSettings, type GameMode } from '../logic/ChallengeMode';
import { getLevelSettings } from '../logic/LevelManager';
import { audio } from '../systems/AudioManager';
import { layout } from '../systems/layout';
import { addBackground } from '../ui/art';
import { makeItemCard } from '../ui/itemCard';
import { makeButton, makePanel } from '../ui/widgets';
import { COLORS, textStyle } from '../ui/theme';

export interface LevelIntroData {
  level: number;
  mode?: GameMode;
  /** Skip the NEW ITEM card on retries/restarts. */
  isRetry?: boolean;
  forcedItemId?: ItemId | null;
}

/** Level start card (level + goal), or the NEW ITEM card when this level unlocks something. */
export class LevelIntroScene extends Phaser.Scene {
  private data0!: LevelIntroData;

  constructor() {
    super('LevelIntro');
  }

  init(data: LevelIntroData): void {
    this.data0 = { ...data, level: data?.level ?? 1 };
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    addBackground(this);
    this.add.rectangle(0, 0, W, H, 0x050818, 0.45).setOrigin(0);
    this.cameras.main.fadeIn(200);

    const { mode = 'levels', forcedItemId = null } = this.data0;
    const challenge = mode === 'challenge';
    const s = challenge ? getChallengeSettings(this.data0.level) : getLevelSettings(this.data0.level);
    const start = () => this.scene.start('Game', { level: s.level, mode, forcedItemId });
    const levelName = challenge ? `Challenge ${s.level}` : `Level ${s.level}`;
    const goalText = challenge ? `Survive ${s.timeLimit} seconds!` : `Catch ${s.goal} gifts in ${s.timeLimit} seconds!`;

    if (s.newItem && !this.data0.isRetry) {
      const def = getItem(s.newItem);
      const top = layout.safeTop + 40;
      this.add.text(W / 2, top + 30, `${levelName}  ·  ${goalText}`, textStyle(28, '#cfe3ff')).setOrigin(0.5);
      const banner = this.add.text(W / 2, top + 110, 'NEW ITEM!', textStyle(92, '#ffd34d', { stroke: '#8c1230', strokeThickness: 14 })).setOrigin(0.5).setScale(0);
      this.tweens.add({ targets: banner, scale: 1, duration: 500, ease: 'Back.out' });
      this.tweens.add({ targets: banner, angle: { from: -3, to: 3 }, duration: 700, yoyo: true, repeat: -1, delay: 500 });
      const cardH = Math.min(640, H - top - 400);
      const card = makeItemCard(this, W / 2, top + 190 + cardH / 2, def, 620, cardH, challenge ? {
        description: challengeItemText(def),
        badge: def.type === 'good' ? 'HARMLESS' : undefined,
      } : {});
      card.setScale(0.6).setAlpha(0);
      this.tweens.add({ targets: card, scale: 1, alpha: 1, duration: 450, ease: 'Back.out', delay: 150 });
      audio.play(def.type === 'negative' ? 'negative' : 'powerup');
      makeButton(this, W / 2, Math.min(H - layout.safeBottom - 110, top + 190 + cardH + 100), 'Got it!', start, { width: 340, height: 100, color: COLORS.green, fontSize: 46 });
      return;
    }

    if (challenge) this.showStartCard(levelName, 'coal', `${goalText}\nOne coal and it's game over.`, start);
    else this.showStartCard(levelName, 'gift_box', goalText, start);
  }

  private showStartCard(title: string, icon: ItemId, text: string, start: () => void): void {
    const { width: W, height: H } = this.scale;
    makePanel(this, W / 2, H / 2, W - 120, 560);
    this.add.text(W / 2, H / 2 - 190, title, textStyle(title.length > 10 ? 76 : 96, '#ffd34d', { stroke: '#8c1230', strokeThickness: 14 })).setOrigin(0.5);
    const gift = this.add.image(W / 2, H / 2 - 50, icon).setScale(0.9);
    this.tweens.add({ targets: gift, y: gift.y - 14, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.text(W / 2, H / 2 + 60, text, textStyle(36, '#ffffff', { wordWrap: { width: W - 200 } })).setOrigin(0.5);
    makeButton(this, W / 2, H / 2 + 190, 'Go!', start, { width: 300, height: 100, color: COLORS.green, fontSize: 50 });
    makeButton(this, W / 2, H / 2 + 360, 'Menu', () => this.scene.start('Menu'), { width: 240, height: 76, fontSize: 32 });
    this.input.keyboard?.once('keydown-SPACE', start);
    this.input.keyboard?.once('keydown-ENTER', start);
  }
}
