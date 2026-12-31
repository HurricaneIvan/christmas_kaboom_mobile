import Phaser from 'phaser';
import type { ItemId } from '../data/items';
import type { GameMode } from '../logic/ChallengeMode';
import { isFinalLevel } from '../logic/LevelManager';
import { saveManager } from '../systems/SaveManager';
import { addBackground } from '../ui/art';
import { makeButton, makePanel } from '../ui/widgets';
import { COLORS, textStyle } from '../ui/theme';

export interface ResultsData {
  level: number;
  mode?: GameMode;
  /** Seconds played. */
  survived?: number;
  won: boolean;
  score: number;
  timeBonus: number;
  finalScore: number;
  stars: number;
  caught: number;
  goal: number;
  newHigh: boolean;
  forcedItemId?: ItemId | null;
}

/** Level complete (score, 1–3 stars, Next Level) or Level failed (Retry, Menu). */
export class ResultsScene extends Phaser.Scene {
  private r!: ResultsData;

  constructor() {
    super('Results');
  }

  init(data: ResultsData): void {
    this.r = data;
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    const r = this.r;
    addBackground(this);
    this.add.rectangle(0, 0, W, H, 0x050818, 0.45).setOrigin(0);
    this.cameras.main.fadeIn(250);

    if (r.mode === 'challenge') return this.showChallengeResult();

    makePanel(this, W / 2, H / 2, W - 90, 820, r.won ? COLORS.gold : 0xe53950);
    const top = H / 2 - 410;
    this.add.text(W / 2, top + 80, r.won ? 'Level Complete!' : 'Try Again!', textStyle(66, r.won ? '#ffd34d' : '#ff6070', { strokeThickness: 10 })).setOrigin(0.5);
    this.add.text(W / 2, top + 145, `Level ${r.level}`, textStyle(34, '#cfe3ff')).setOrigin(0.5);

    if (r.won) {
      for (let i = 0; i < 3; i++) {
        const x = W / 2 + (i - 1) * 140;
        const y = top + 260 - (i === 1 ? 20 : 0);
        this.add.image(x, y, 'star').setDisplaySize(120, 120).setTintFill(0x2a3466);
        if (i < r.stars) {
          const s = this.add.image(x, y, 'star').setDisplaySize(120, 120).setScale(0);
          this.tweens.add({ targets: s, scale: 120 / s.width, angle: 360, delay: 300 + i * 350, duration: 450, ease: 'Back.out' });
        }
      }
      const lines = [
        `Catch points: ${r.score}`,
        `Time bonus: +${r.timeBonus}`,
      ];
      this.add.text(W / 2, top + 400, lines.join('\n'), textStyle(32, '#ffffff', { lineSpacing: 8 })).setOrigin(0.5);
      this.add.text(W / 2, top + 500, `Score ${r.finalScore}`, textStyle(64, '#ffffff')).setOrigin(0.5);
    } else {
      const sad = this.add.image(W / 2, top + 270, 'coal').setDisplaySize(150, 150);
      this.tweens.add({ targets: sad, angle: { from: -6, to: 6 }, duration: 600, yoyo: true, repeat: -1 });
      this.add.text(W / 2, top + 420, `You caught ${r.caught} of ${r.goal} gifts.\nSo close — have another go!`, textStyle(32, '#ffffff', { lineSpacing: 8 })).setOrigin(0.5);
      this.add.text(W / 2, top + 510, `Score ${r.finalScore}`, textStyle(48, '#cfe3ff')).setOrigin(0.5);
    }
    if (r.newHigh && r.finalScore > 0) {
      const nh = this.add.text(W / 2, top + 565, 'NEW HIGH SCORE!', textStyle(36, '#7dffb0')).setOrigin(0.5);
      this.tweens.add({ targets: nh, scale: 1.12, duration: 400, yoyo: true, repeat: -1 });
    }

    const by = top + 660;
    if (r.won) {
      if (isFinalLevel(r.level)) {
        const surprise = makeButton(this, W / 2, by, 'A surprise for you!', () => this.scene.start('Ending'), { color: COLORS.green, width: 440 });
        this.tweens.add({ targets: surprise, scale: 1.05, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      } else {
        makeButton(this, W / 2, by, 'Next Level', () => this.scene.start('LevelIntro', { level: r.level + 1, forcedItemId: r.forcedItemId }), { color: COLORS.green, width: 400 });
      }
      makeButton(this, W / 2 - 110, by + 115, 'Replay', () => this.scene.start('LevelIntro', { level: r.level, isRetry: true, forcedItemId: r.forcedItemId }), { width: 200, height: 80, fontSize: 32, color: 0x3a7bf0 });
      makeButton(this, W / 2 + 110, by + 115, 'Menu', () => this.scene.start('Menu'), { width: 200, height: 80, fontSize: 32, color: 0x555a70 });
    } else {
      makeButton(this, W / 2, by, 'Retry', () => this.scene.start('LevelIntro', { level: r.level, isRetry: true, forcedItemId: r.forcedItemId }), { color: COLORS.green, width: 400 });
      makeButton(this, W / 2, by + 115, 'Menu', () => this.scene.start('Menu'), { width: 300, height: 80, fontSize: 32, color: 0x555a70 });
    }
    void saveManager;
  }

  /** Challenge mode: survived or not, no score or stars. */
  private showChallengeResult(): void {
    const { width: W, height: H } = this.scale;
    const { won, level, forcedItemId } = this.r;
    const play = (lvl: number, isRetry: boolean) => this.scene.start('LevelIntro', { level: lvl, mode: 'challenge', isRetry, forcedItemId });
    makePanel(this, W / 2, H / 2, W - 90, 720, won ? COLORS.gold : 0xe53950);
    const top = H / 2 - 360;
    this.add.text(W / 2, top + 90, won ? 'You Survived!' : 'Coal Got You!', textStyle(66, won ? '#ffd34d' : '#ff6070', { strokeThickness: 10 })).setOrigin(0.5);
    this.add.text(W / 2, top + 155, `Challenge ${level}`, textStyle(34, '#cfe3ff')).setOrigin(0.5);
    const icon = this.add.image(W / 2, top + 275, won ? 'star' : 'coal').setDisplaySize(150, 150);
    this.tweens.add({ targets: icon, angle: { from: -6, to: 6 }, duration: 600, yoyo: true, repeat: -1 });
    const seconds = Math.floor(this.r.survived ?? 0);
    const text = won ? 'Not a single piece of coal\nin Santa\'s sack!' : `You lasted ${seconds} second${seconds === 1 ? '' : 's'}.\nHave another go!`;
    this.add.text(W / 2, top + 420, text, textStyle(34, '#ffffff', { lineSpacing: 8 })).setOrigin(0.5);
    if (won) {
      makeButton(this, W / 2, top + 540, 'Next Level', () => play(level + 1, false), { color: COLORS.green, width: 400 });
      makeButton(this, W / 2 - 110, top + 650, 'Replay', () => play(level, true), { width: 200, height: 80, fontSize: 32, color: 0x3a7bf0 });
      makeButton(this, W / 2 + 110, top + 650, 'Menu', () => this.scene.start('Menu'), { width: 200, height: 80, fontSize: 32, color: 0x555a70 });
      return;
    }
    makeButton(this, W / 2, top + 540, 'Retry', () => play(level, true), { color: COLORS.green, width: 400 });
    makeButton(this, W / 2, top + 650, 'Menu', () => this.scene.start('Menu'), { width: 300, height: 80, fontSize: 32, color: 0x555a70 });
  }
}
