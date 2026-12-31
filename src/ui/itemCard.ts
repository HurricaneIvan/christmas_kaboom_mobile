import Phaser from 'phaser';
import type { ItemDef } from '../data/items';
import { COLORS, textStyle } from './theme';

export function typeColor(def: ItemDef): number {
  return def.type === 'negative' ? 0xe53950 : COLORS.green;
}

export function typeLabel(def: ItemDef): string {
  if (def.type === 'negative') return 'BAD — AVOID!';
  if (def.type === 'powerup') return 'GOOD — POWER-UP';
  return 'GOOD — CATCH IT!';
}

/**
 * Item card: bouncing/glowing sprite, name, description and a good/bad badge,
 * with a green (good) or red (bad) border. Returns a container centred at (x, y).
 */
export function makeItemCard(scene: Phaser.Scene, x: number, y: number, def: ItemDef, w = 600, h = 640, text: { badge?: string; description?: string } = {}): Phaser.GameObjects.Container {
  const border = typeColor(def);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.4).fillRoundedRect(-w / 2 + 6, -h / 2 + 12, w, h, 36);
  g.fillStyle(COLORS.panel, 0.97).fillRoundedRect(-w / 2, -h / 2, w, h, 36);
  g.lineStyle(12, border, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 36);

  const glow = scene.add.image(0, -h / 2 + 190, 'glow').setScale(2.4).setTint(def.type === 'negative' ? 0xff4060 : 0xffe680).setAlpha(0.55);
  const sprite = scene.add.image(0, -h / 2 + 190, def.id).setScale(1.25);
  scene.tweens.add({ targets: sprite, y: sprite.y - 22, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  scene.tweens.add({ targets: glow, scale: 2.9, alpha: 0.85, duration: 800, yoyo: true, repeat: -1 });
  scene.tweens.add({ targets: sprite, angle: { from: -6, to: 6 }, duration: 900, yoyo: true, repeat: -1 });

  const name = scene.add.text(0, -h / 2 + 330, def.name, textStyle(56, '#ffffff')).setOrigin(0.5);
  const badgeW = 360;
  const badge = scene.add.graphics();
  badge.fillStyle(border, 1).fillRoundedRect(-badgeW / 2, -h / 2 + 372, badgeW, 50, 25);
  const badgeText = scene.add.text(0, -h / 2 + 397, text.badge ?? typeLabel(def), textStyle(28, '#ffffff')).setOrigin(0.5);
  const desc = scene.add.text(0, -h / 2 + 440, text.description ?? def.introText, textStyle(30, '#cfe3ff', { wordWrap: { width: w - 80 }, lineSpacing: 6, strokeThickness: 3 })).setOrigin(0.5, 0);

  return scene.add.container(x, y, [g, glow, sprite, name, badge, badgeText, desc]);
}
