import Phaser from 'phaser';
import { saveManager } from '../systems/SaveManager';
import { audio } from '../systems/AudioManager';
import { layout } from '../systems/layout';
import { addBackground } from '../ui/art';
import { makeButton, makeDim, makePanel } from '../ui/widgets';
import { COLORS, textStyle } from '../ui/theme';
import { addTitle } from '../ui/title';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    addBackground(this);
    this.cameras.main.fadeIn(250);
    audio.startMusic();

    const top = layout.safeTop;
    addTitle(this, W / 2, top + H * 0.2, 0.92);

    const save = saveManager.get();
    const startY = top + H * 0.43;
    const gap = Math.min(124, (H * 0.5) / 5.4);
    makeButton(this, W / 2, startY, `Play  ·  Level ${save.highestLevel}`, () => this.play(), { width: 470, height: 104, fontSize: 44, color: COLORS.green });
    makeButton(this, W / 2, startY + gap, 'Item Guide', () => this.scene.start('ItemGuide'), { width: 400 });
    makeButton(this, W / 2, startY + gap * 2, 'Settings', () => this.scene.start('Settings', { from: 'Menu' }), { width: 400 });
    makeButton(this, W / 2, startY + gap * 3, 'High Score', () => this.showHighScore(), { width: 400 });
    makeButton(this, W / 2, startY + gap * 4, 'Story', () => this.scene.start('Story', { fromMenu: true }), { width: 400, color: 0x3a7bf0 });

    if (import.meta.env.DEV) {
      makeButton(this, W / 2, startY + gap * 5, 'DEV: Level Select', () => this.scene.start('DevMenu'), { width: 400, height: 76, fontSize: 30, color: 0x555a70 });
    }

    const stars = saveManager.totalStars();
    this.add.text(W / 2, H - layout.safeBottom - 40, `★ ${stars}   ·   Best ${save.highScore}`, textStyle(30, '#ffd34d')).setOrigin(0.5);
  }

  private play(): void {
    this.scene.start('LevelIntro', { level: saveManager.get().highestLevel });
  }

  private showHighScore(): void {
    const { width: W, height: H } = this.scale;
    const save = saveManager.get();
    const layer = this.add.container(0, 0);
    const dim = makeDim(this);
    const panel = makePanel(this, W / 2, H / 2, W - 120, 560);
    const title = this.add.text(W / 2, H / 2 - 210, 'High Score', textStyle(56, '#ffd34d')).setOrigin(0.5);
    const score = this.add.text(W / 2, H / 2 - 100, `${save.highScore}`, textStyle(110, '#ffffff')).setOrigin(0.5);
    const info = this.add.text(W / 2, H / 2 + 40,
      `Best single level score\n\nHighest level: ${save.highestLevel}\nStars earned: ★ ${saveManager.totalStars()}`,
      textStyle(32, '#cfe3ff', { lineSpacing: 6 })).setOrigin(0.5);
    const close = makeButton(this, W / 2, H / 2 + 200, 'Close', () => layer.destroy(), { width: 260, height: 84 });
    layer.add([dim, panel, title, score, info, close]);
    layer.setDepth(100);
  }
}
