import Phaser from 'phaser';
import type { ItemId } from '../data/items';
import { makeButton, makeDim, makePanel } from '../ui/widgets';
import { COLORS, textStyle } from '../ui/theme';

/** Overlay launched on top of the paused Game scene. */
export class PauseScene extends Phaser.Scene {
  private level = 1;
  private forcedItemId: ItemId | null = null;

  constructor() {
    super('Pause');
  }

  init(data: { level: number; forcedItemId?: ItemId | null }): void {
    this.level = data.level ?? 1;
    this.forcedItemId = data.forcedItemId ?? null;
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    makeDim(this, 0.65);
    makePanel(this, W / 2, H / 2, W - 140, 640);
    this.add.text(W / 2, H / 2 - 240, 'Paused', textStyle(76, '#ffd34d')).setOrigin(0.5);

    makeButton(this, W / 2, H / 2 - 110, 'Resume', () => this.resume(), { color: COLORS.green });
    makeButton(this, W / 2, H / 2 + 10, 'Restart', () => {
      this.scene.stop();
      this.scene.get('Game').scene.restart({ level: this.level, forcedItemId: this.forcedItemId });
    });
    makeButton(this, W / 2, H / 2 + 130, 'Settings', () => {
      this.scene.launch('Settings', { from: 'Pause' });
      this.scene.sleep();
    }, { color: 0x3a7bf0 });
    makeButton(this, W / 2, H / 2 + 250, 'Quit to Menu', () => {
      this.scene.stop('Game');
      this.scene.start('Menu');
    }, { color: 0x555a70 });

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
  }

  private resume(): void {
    this.scene.stop();
    this.scene.resume('Game');
  }
}
