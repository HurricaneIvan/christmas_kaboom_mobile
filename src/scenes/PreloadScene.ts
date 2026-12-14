import Phaser from 'phaser';
import { SPRITE_URLS } from '../assets';
import { ITEMS } from '../data/items';
import { audio } from '../systems/AudioManager';
import { saveManager } from '../systems/SaveManager';
import { layout } from '../systems/layout';
import { addBackground, generateBackground, generateParticleTextures } from '../ui/art';
import { COLORS, textStyle } from '../ui/theme';
import { addTitle } from '../ui/title';

/** Loads all assets with a progress bar, then shows the splash / title screen. */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload(): void {
    const { width: W, height: H } = this.scale;
    this.add.text(W / 2, H / 2 - 80, 'Loading the sleigh...', textStyle(36)).setOrigin(0.5);
    const barBg = this.add.rectangle(W / 2, H / 2, 460, 34, 0x16204f).setStrokeStyle(4, COLORS.gold);
    const bar = this.add.rectangle(W / 2 - 226, H / 2, 0, 24, COLORS.red).setOrigin(0, 0.5);
    this.load.on('progress', (p: number) => (bar.width = 452 * p));
    this.load.once('complete', () => { barBg.destroy(); bar.destroy(); });

    for (const item of ITEMS) this.load.svg(item.id, SPRITE_URLS[item.id], { width: 160, height: 160 });
    this.load.svg('sack', SPRITE_URLS.sack, { width: 280, height: 210 });
    audio.preload(this.load);
  }

  create(): void {
    this.children.removeAll(true);
    generateParticleTextures(this);
    generateBackground(this, layout.width, layout.height);
    audio.init(this.game);

    const { width: W, height: H } = this.scale;
    addBackground(this);
    addTitle(this, W / 2, H * 0.3);

    const sack = this.add.image(W / 2, H * 0.62, 'sack').setScale(0.9);
    this.tweens.add({ targets: sack, y: sack.y - 16, scaleY: 0.84, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // a few toys tumbling down for flavour
    ['gift_box', 'candy_cane', 'teddy_bear', 'doll', 'ornament'].forEach((id, i) => {
      const img = this.add.image(120 + i * 120, -100, id).setScale(0.5);
      this.tweens.add({ targets: img, y: H * 0.58, angle: 360, duration: 2400, delay: i * 420, repeat: -1, ease: 'Quad.in' });
    });

    const tap = this.add.text(W / 2, H * 0.8, 'Tap to start', textStyle(46, '#ffffff')).setOrigin(0.5);
    this.tweens.add({ targets: tap, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });

    const go = () => {
      audio.startMusic();
      // First launch: title → story → menu. Later launches: title → menu (story replayable from the menu).
      if (saveManager.get().storySeen) this.scene.start('Menu');
      else this.scene.start('Story', { fromMenu: false });
    };
    this.input.once('pointerup', go);
    this.input.keyboard?.once('keydown', go);
  }
}
