import Phaser from 'phaser';
import { textStyle } from './theme';

/** The game logo: "Christmas KABOOM!" + subtitle. Returns the container. */
export function addTitle(scene: Phaser.Scene, x: number, y: number, scale = 1): Phaser.GameObjects.Container {
  const glow = scene.add.image(0, 20, 'glow').setTint(0xff8a1f).setScale(4.2, 2.2).setAlpha(0.35);
  const top = scene.add.text(0, -88, 'Christmas', textStyle(62, '#ffffff', { strokeThickness: 10 })).setOrigin(0.5);
  const kaboom = scene.add.text(0, 6, 'KABOOM!', textStyle(118, '#ffd34d', { stroke: '#8c1230', strokeThickness: 16 })).setOrigin(0.5);
  kaboom.setShadow(0, 8, '#3a0812', 0, true, true);
  const sub = scene.add.text(0, 96, "Santa's Sack Dash", textStyle(48, '#ff6b7d', { strokeThickness: 9 })).setOrigin(0.5);
  const c = scene.add.container(x, y, [glow, top, kaboom, sub]).setScale(scale);
  scene.tweens.add({ targets: kaboom, scale: 1.06, angle: { from: -2, to: 2 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  scene.tweens.add({ targets: glow, alpha: 0.55, duration: 1200, yoyo: true, repeat: -1 });
  return c;
}
