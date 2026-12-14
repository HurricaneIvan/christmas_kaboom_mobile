import Phaser from 'phaser';

/** Minimal first scene: sets up global behaviour, then hands over to Preload. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.input.mouse?.disableContextMenu();
    this.scene.start('Preload');
  }
}
