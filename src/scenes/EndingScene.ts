import Phaser from 'phaser';
import { audio } from '../systems/AudioManager';
import { layout } from '../systems/layout';
import { addBackground } from '../ui/art';
import { COLORS, textStyle } from '../ui/theme';
import { makeButton, makePanel } from '../ui/widgets';

const PAGES = [
  'You helped save Christmas in the nick of time!',
  'Time to deliver these presents to all!',
];

const TOYS = ['gift_box', 'teddy_bear', 'candy_cane', 'doll', 'ornament', 'toy_car', 'train', 'stocking', 'snowman'];

/**
 * Hidden ending, played after the final level is won (GAME_CONFIG.level.finalLevel).
 * Santa flies in on his sleigh and thanks the player. The text box then goes away as he flies off,
 * and presents, fireworks and a big Merry Christmas follow.
 */
export class EndingScene extends Phaser.Scene {
  private page = 0;
  private body!: Phaser.GameObjects.Text;
  private typing?: Phaser.Time.TimerEvent;
  private dialog!: Phaser.GameObjects.Container;
  private skipBtn!: Phaser.GameObjects.Container;
  private sleigh!: Phaser.GameObjects.Container;
  private departed = false;
  private leaving = false;

  constructor() {
    super('Ending');
  }

  init(): void {
    this.page = 0;
    this.typing = undefined;
    this.departed = false;
    this.leaving = false;
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    addBackground(this);
    this.cameras.main.fadeIn(600);
    audio.startMusic();

    const panel = makePanel(this, W / 2, H * 0.72, W - 70, 340);
    const name = this.add.text(W / 2, H * 0.72 - 125, 'Santa', textStyle(34, '#ffd34d')).setOrigin(0.5);
    this.body = this.add.text(W / 2, H * 0.72 - 30, '', textStyle(42, '#ffffff', { wordWrap: { width: W - 140 }, lineSpacing: 8 })).setOrigin(0.5);
    const nextBtn = makeButton(this, W / 2, H * 0.72 + 110, 'Next', () => this.next(), { width: 300, height: 84, color: COLORS.green });
    this.dialog = this.add.container(0, 0, [panel, name, this.body, nextBtn]);
    this.skipBtn = makeButton(this, W - 110, layout.safeTop + 70, 'Skip', () => this.finish(), { width: 160, height: 70, fontSize: 32 });

    this.sleigh = this.makeSleigh();
    this.flyIn();
    this.showPage();
  }

  /** Santa in his sleigh, pulled to the right by two reindeer, with a trail of sparkles. */
  private makeSleigh(): Phaser.GameObjects.Container {
    const reins = this.add.graphics();
    reins.lineStyle(5, COLORS.gold, 1).lineBetween(-60, 10, 215, 0);
    const santa = this.add.image(-95, -62, 'santa').setScale(0.85);
    const sleigh = this.add.image(-115, 20, 'sleigh').setScale(1.35);
    const deer = [75, 200].map((x) => this.add.image(x, 0, 'reindeer').setScale(0.75));
    deer.forEach((d, i) => this.tweens.add({ targets: d, y: -14, angle: { from: -4, to: 4 }, duration: 320, delay: i * 160, yoyo: true, repeat: -1, ease: 'Sine.inOut' }));

    const c = this.add.container(0, 0, [reins, santa, sleigh, ...deer]).setDepth(10);
    this.add.particles(0, 0, 'p_spark', {
      speedX: { min: -160, max: -40 }, speedY: { min: -30, max: 60 }, lifespan: 1100, frequency: 30,
      scale: { start: 0.9, end: 0 }, tint: [0xffd34d, 0xffffff, 0xfff6c2], blendMode: 'ADD',
    }).setDepth(9).startFollow(c, -170, 60);
    return c;
  }

  private flyIn(): void {
    const { width: W, height: H } = this.scale;
    const y = H * 0.4;
    this.sleigh.setPosition(-320, y - 160).setAngle(8);
    audio.play('powerup');
    this.tweens.add({ targets: this.sleigh, x: W / 2 + 10, y, angle: 0, duration: 1800, ease: 'Cubic.out',
      onComplete: () => {
        this.tweens.add({ targets: this.sleigh, y: y - 22, angle: -2, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      } });
  }

  private showPage(): void {
    const text = PAGES[this.page];
    this.body.setText('');
    let i = 0;
    this.typing = this.time.addEvent({ delay: 40, repeat: text.length - 1, callback: () => this.body.setText(text.slice(0, ++i)) });
  }

  /** The text box fades away while Santa flies off across the night sky; then the celebration starts. */
  private depart(): void {
    const { width: W, height: H } = this.scale;
    this.departed = true;
    this.tweens.add({ targets: this.dialog, alpha: 0, y: 60, duration: 500, ease: 'Quad.in', onComplete: () => this.dialog.destroy() });
    audio.play('powerup');
    this.tweens.killTweensOf(this.sleigh);
    this.tweens.add({ targets: this.sleigh, x: W + 420, y: H * 0.12, angle: -16, duration: 2200, ease: 'Cubic.in', onComplete: () => this.celebrate() });
  }

  /** Presents rain down, fireworks light up the sky and the big greeting appears. */
  private celebrate(): void {
    const { width: W, height: H } = this.scale;
    audio.play('level_complete');
    this.flyPast();

    const title = this.add.text(W / 2, H * 0.44, 'MERRY\nCHRISTMAS\nTO ALL!!!', textStyle(104, '#ffd34d', { stroke: '#8c1230', strokeThickness: 16 })).setOrigin(0.5).setDepth(20).setScale(0);
    this.tweens.add({ targets: title, scale: 1, duration: 700, delay: 600, ease: 'Back.out' });
    this.tweens.add({ targets: title, angle: { from: -2, to: 2 }, duration: 900, delay: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    TOYS.forEach((id, i) => {
      const toy = this.add.image(50 + i * ((W - 100) / (TOYS.length - 1)), -80, id).setScale(0.5).setDepth(-10);
      this.tweens.add({ targets: toy, y: H + 80, angle: i % 2 ? 360 : -360, duration: 4200, delay: ((i * 5) % TOYS.length) * 450, repeat: -1, repeatDelay: 600 });
    });

    const fireworks = this.add.particles(0, 0, 'p_spark', {
      speed: { min: 120, max: 380 }, lifespan: 1000, scale: { start: 1.2, end: 0 }, gravityY: 160,
      tint: [0xff5470, 0x3cf0b0, 0xffd34d, 0x6c8cff, 0xffffff], blendMode: 'ADD', emitting: false,
    }).setDepth(5);
    this.time.addEvent({ delay: 650, startAt: 400, loop: true,
      callback: () => fireworks.explode(36, Phaser.Math.Between(80, W - 80), Phaser.Math.Between(Math.round(H * 0.08), Math.round(H * 0.5))) });

    this.time.delayedCall(3000, () => {
      this.skipBtn.destroy();
      const end = makeButton(this, W / 2, H * 0.8, 'The End', () => this.finish(), { width: 300, height: 90, color: COLORS.green }).setDepth(20).setScale(0);
      this.tweens.add({ targets: end, scale: 1, duration: 350, ease: 'Back.out' });
    });
  }

  /** The sleigh keeps crossing the night sky, far away. */
  private flyPast(): void {
    const { width: W, height: H } = this.scale;
    this.sleigh.setScale(0.35).setAngle(-6).setPosition(-160, H * 0.19);
    this.tweens.add({ targets: this.sleigh, x: W + 160, y: H * 0.1, duration: 5000, repeat: -1, repeatDelay: 1500 });
  }

  private next(): void {
    if (this.departed) return;
    if (this.typing && this.typing.getOverallProgress() < 1) {
      this.typing.remove();
      this.typing = undefined;
      this.body.setText(PAGES[this.page]);
    } else if (this.page < PAGES.length - 1) {
      this.page++;
      this.showPage();
    } else {
      this.depart();
    }
  }

  private finish(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(400);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Menu'));
  }
}
