import Phaser from 'phaser';
import { audio } from '../systems/AudioManager';
import { haptics } from '../systems/haptics';
import { saveManager, type Settings } from '../systems/SaveManager';
import { addBackground } from '../ui/art';
import {
  addButtonIcon, drawBackIcon, drawMusicIcon, drawResetIcon, drawSpeakerIcon, drawVibrationIcon, makeIcon, type IconDrawer,
} from '../ui/icons';
import { makeButton, makeDim, makePanel } from '../ui/widgets';
import { COLORS, textStyle } from '../ui/theme';

/** Music / SFX / vibration toggles and reset progress. Opened from the menu or the pause menu. */
export class SettingsScene extends Phaser.Scene {
  private from: 'Menu' | 'Pause' = 'Menu';

  constructor() {
    super('Settings');
  }

  init(data: { from?: 'Menu' | 'Pause' }): void {
    this.from = data?.from ?? 'Menu';
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    if (this.from === 'Menu') addBackground(this);
    makeDim(this, this.from === 'Menu' ? 0.45 : 0.7);
    makePanel(this, W / 2, H / 2, W - 100, 760);
    this.add.text(W / 2, H / 2 - 300, 'Settings', textStyle(72, '#ffd34d')).setOrigin(0.5);

    const rows: [keyof Settings, string, IconDrawer][] = [
      ['music', 'Music', drawMusicIcon], ['sfx', 'Sound effects', drawSpeakerIcon], ['vibration', 'Vibration', drawVibrationIcon],
    ];
    rows.forEach(([key, label, icon], i) => this.makeToggle(W / 2, H / 2 - 170 + i * 120, key, label, icon));

    if (this.from === 'Menu') {
      const reset = makeButton(this, W / 2, H / 2 + 200, 'Reset progress', () => this.confirmReset(), { width: 420, height: 84, fontSize: 34, color: 0x8c1230 });
      addButtonIcon(this, reset, drawResetIcon);
    }
    const back = makeButton(this, W / 2, H / 2 + 310, 'Back', () => this.back(), { width: 300, height: 88, color: COLORS.green });
    addButtonIcon(this, back, drawBackIcon);
    this.input.keyboard?.on('keydown-ESC', () => this.back());
  }

  private makeToggle(x: number, y: number, key: keyof Settings, label: string, icon: IconDrawer): void {
    makeIcon(this, x - 232, y, icon, COLORS.gold);
    this.add.text(x - 188, y, label, textStyle(40, '#ffffff', { align: 'left' })).setOrigin(0, 0.5);
    const g = this.add.graphics();
    const knob = this.add.circle(0, y, 26, 0xffffff);
    const draw = () => {
      const on = saveManager.settings[key];
      g.clear();
      g.fillStyle(on ? COLORS.green : 0x3a4370, 1).fillRoundedRect(x + 140, y - 32, 120, 64, 32);
      g.lineStyle(4, COLORS.gold, 1).strokeRoundedRect(x + 140, y - 32, 120, 64, 32);
      knob.x = on ? x + 228 : x + 172;
    };
    draw();
    const zone = this.add.zone(x + 200, y, 140, 80).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => {
      saveManager.setSetting(key, !saveManager.settings[key]);
      draw();
      if (key === 'music') audio.applySettings();
      if (key === 'sfx') audio.play('click');
      if (key === 'vibration') haptics.light();
    });
  }

  private confirmReset(): void {
    const { width: W, height: H } = this.scale;
    const layer = this.add.container(0, 0).setDepth(100);
    const dim = makeDim(this, 0.75);
    const panel = makePanel(this, W / 2, H / 2, W - 140, 440, 0xe53950);
    const t = this.add.text(W / 2, H / 2 - 110, 'Reset all progress?\nUnlocked levels, stars and\nhigh score will be lost.', textStyle(34, '#ffffff', { lineSpacing: 8 })).setOrigin(0.5);
    const yes = makeButton(this, W / 2 - 130, H / 2 + 110, 'Reset', () => {
      saveManager.resetProgress();
      layer.destroy();
      const done = this.add.text(W / 2, H / 2 + 120, 'Progress reset', textStyle(32, '#7dffb0')).setOrigin(0.5).setDepth(101);
      this.tweens.add({ targets: done, alpha: 0, delay: 1200, duration: 400 });
    }, { width: 220, height: 84, color: 0x8c1230 });
    const no = makeButton(this, W / 2 + 130, H / 2 + 110, 'Cancel', () => layer.destroy(), { width: 220, height: 84, color: 0x555a70 });
    layer.add([dim, panel, t, yes, no]);
  }

  private back(): void {
    if (this.from === 'Pause') {
      this.scene.stop();
      this.scene.wake('Pause');
    } else {
      this.scene.start('Menu');
    }
  }
}
