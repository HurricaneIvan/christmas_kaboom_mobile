import Phaser from 'phaser';
import { saveManager } from '../systems/SaveManager';
import { layout } from '../systems/layout';
import { audio } from '../systems/AudioManager';
import { addBackground, FACTORY } from '../ui/art';
import { makeButton, makePanel } from '../ui/widgets';
import { textStyle } from '../ui/theme';

const PAGES = [
  "KABOOM! Santa's Toy Factory just blew up, and toys are raining down all over the North Pole!",
  'Christmas Eve is almost here. Help Santa save Christmas by catching the gifts in his sack before his delivery run.',
  'Watch out for coal and other naughty surprises!',
];

/** Story intro: shown on first launch, replayable from the menu, skippable. */
export class StoryScene extends Phaser.Scene {
  private page = 0;
  private body!: Phaser.GameObjects.Text;
  private typing?: Phaser.Time.TimerEvent;
  private nextBtn!: Phaser.GameObjects.Container;
  private fromMenu = false;

  constructor() {
    super('Story');
  }

  init(data: { fromMenu?: boolean }): void {
    this.fromMenu = !!data?.fromMenu;
    this.page = 0;
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    addBackground(this);
    this.cameras.main.fadeIn(300);
    // On first launch the story opens before any tap, so audio unlocks on the first interaction.
    audio.startMusic();
    this.input.once('pointerdown', () => audio.startMusic());
    this.input.keyboard?.once('keydown', () => audio.startMusic());

    makePanel(this, W / 2, H * 0.72, W - 70, 340);
    this.body = this.add.text(W / 2, H * 0.72 - 40, '', textStyle(36, '#ffffff', { wordWrap: { width: W - 140 }, lineSpacing: 8 })).setOrigin(0.5);

    this.nextBtn = makeButton(this, W / 2, H * 0.72 + 110, 'Next', () => this.next(), { width: 300, height: 84, color: 0x2e9e5b });
    makeButton(this, W - 110, layout.safeTop + 70, 'Skip', () => this.finish(), { width: 160, height: 70, fontSize: 32 });

    this.showPage();
  }

  private showPage(): void {
    const text = PAGES[this.page];
    this.body.setText('');
    this.typing?.remove();
    let i = 0;
    this.typing = this.time.addEvent({
      delay: 28, repeat: text.length - 1,
      callback: () => this.body.setText(text.slice(0, ++i)),
    });
    (this.nextBtn.getData('label') as Phaser.GameObjects.Text).setText(this.page === PAGES.length - 1 ? "Let's go!" : 'Next');
    if (this.page === 0) this.explodeFactory();
    if (this.page === 1) this.showSanta();
    if (this.page === 2) this.showNaughty();
  }

  private explodeFactory(): void {
    const x = FACTORY.x, y = FACTORY.chimneys[0].top + 120;
    this.time.delayedCall(250, () => {
      audio.play('explosion');
      this.cameras.main.shake(400, 0.012);
      this.add.particles(x, y, 'p_flame', { speed: { min: 150, max: 450 }, lifespan: 700, scale: { start: 1.6, end: 0 }, blendMode: 'ADD', emitting: false }).explode(40);
      this.add.particles(x, y, 'p_smoke', { speed: { min: 50, max: 200 }, lifespan: 1600, scale: { start: 1, end: 3 }, alpha: { start: 0.7, end: 0 }, emitting: false }).explode(20);
      const boom = this.add.text(x + 120, y - 60, 'KABOOM!', textStyle(90, '#ffd34d', { stroke: '#8c1230', strokeThickness: 14 })).setOrigin(0.5).setScale(0).setAngle(-12);
      this.tweens.add({ targets: boom, scale: 1, duration: 400, ease: 'Back.out' });
      this.tweens.add({ targets: boom, alpha: 0, delay: 1500, duration: 600 });
      const toys = ['gift_box', 'teddy_bear', 'candy_cane', 'doll', 'ornament', 'toy_car', 'train', 'stocking'];
      toys.forEach((id, i) => {
        const img = this.add.image(x, y, id).setScale(0.45);
        const tx = Phaser.Math.Between(80, this.scale.width - 80);
        this.tweens.add({ targets: img, x: tx, duration: 1600, ease: 'Sine.out', delay: i * 60 });
        this.tweens.add({ targets: img, y: { from: y, to: y - Phaser.Math.Between(200, 380) }, duration: 700, ease: 'Quad.out', delay: i * 60, yoyo: false,
          onComplete: () => this.tweens.add({ targets: img, y: this.scale.height + 100, angle: 540, duration: 1500, ease: 'Quad.in' }) });
      });
    });
  }

  private showSanta(): void {
    const { width: W, height: H } = this.scale;
    const santa = this.add.image(-120, H * 0.36, 'santa').setScale(1.1);
    const sack = this.add.image(-220, H * 0.4, 'sack').setScale(0.6);
    this.tweens.add({ targets: [santa, sack], x: `+=${W / 2 + 160}`, duration: 900, ease: 'Back.out' });
    this.tweens.add({ targets: santa, y: santa.y - 16, duration: 400, yoyo: true, repeat: -1 });
  }

  private showNaughty(): void {
    const { width: W, height: H } = this.scale;
    ['coal', 'bomb', 'naughty_list', 'ice_block'].forEach((id, i) => {
      const img = this.add.image(140 + i * 150, -80, id).setScale(0.8);
      this.tweens.add({ targets: img, y: H * 0.42 + (i % 2) * 40, duration: 700, delay: i * 150, ease: 'Bounce.out' });
      this.tweens.add({ targets: img, angle: { from: -8, to: 8 }, duration: 500, yoyo: true, repeat: -1, delay: 800 });
    });
    void W;
  }

  private next(): void {
    if (this.typing && this.typing.getOverallProgress() < 1) {
      this.typing.remove();
      this.body.setText(PAGES[this.page]);
      return;
    }
    if (this.page < PAGES.length - 1) {
      this.page++;
      this.showPage();
    } else {
      this.finish();
    }
  }

  private finish(): void {
    saveManager.markStorySeen();
    this.cameras.main.fadeOut(250);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Menu'));
    void this.fromMenu;
  }
}
