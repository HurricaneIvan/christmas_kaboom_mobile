import Phaser from 'phaser';
import { isEndingUnlocked } from '../logic/LevelManager';
import { saveManager } from '../systems/SaveManager';
import { audio } from '../systems/AudioManager';
import { layout } from '../systems/layout';
import { addBackground } from '../ui/art';
import { drawCog, makeButton, makeDim, makeIconButton, makePanel } from '../ui/widgets';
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
    const startY = top + H * 0.4;
    const gap = Math.min(130, H * 0.12);
    const small = { width: 400, height: 90, fontSize: 38 };
    makeButton(this, W / 2, startY, `Play  ·  Level ${save.highestLevel}`, () => this.play(), { width: 470, height: 104, fontSize: 44, color: COLORS.green });
    makeButton(this, W / 2, startY + gap, 'Item Guide', () => this.scene.start('ItemGuide'), small);
    makeButton(this, W / 2, startY + gap * 2, `Challenge  ·  Level ${save.highestChallengeLevel}`, () => this.scene.start('LevelIntro', { level: save.highestChallengeLevel, mode: 'challenge' }), { ...small, width: 470, color: 0xc9621a });
    makeButton(this, W / 2, startY + gap * 3, 'High Score', () => this.showHighScore(), small);
    const story = { ...small, color: 0x3a7bf0 };
    if (isEndingUnlocked(save.highestLevel)) {
      // The hidden ending can be replayed once it has been earned.
      makeButton(this, W / 2 - 103, startY + gap * 4, 'Story', () => this.scene.start('Story', { fromMenu: true }), { ...story, width: 194 });
      makeButton(this, W / 2 + 103, startY + gap * 4, 'Ending', () => this.scene.start('Ending'), { ...story, width: 194 });
    } else {
      makeButton(this, W / 2, startY + gap * 4, 'Story', () => this.scene.start('Story', { fromMenu: true }), story);
    }

    makeIconButton(this, W - 64, top + 60, drawCog, () => this.scene.start('Settings', { from: 'Menu' }));

    if (import.meta.env.DEV) {
      makeButton(this, 105, top + 45, 'DEV: Levels', () => this.scene.start('DevMenu'), { width: 180, height: 56, fontSize: 24, color: 0x555a70 });
    }

    const stars = saveManager.totalStars();
    this.add.text(W / 2, H - layout.safeBottom - 40, `★ ${stars}   ·   Best ${save.highScore}`, textStyle(30, '#ffd34d')).setOrigin(0.5);
    this.add.text(24, H - layout.safeBottom - 40, `v${__APP_VERSION__}`, textStyle(24, '#ffffff')).setOrigin(0, 0.5);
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
