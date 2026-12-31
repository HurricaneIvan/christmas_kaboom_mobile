import Phaser from 'phaser';
import { audio } from '../systems/AudioManager';
import { COLORS, textStyle } from './theme';

export interface ButtonOptions {
  width?: number;
  height?: number;
  color?: number;
  fontSize?: number;
  textColor?: string;
}

/** A chunky rounded button with press feedback. */
export function makeButton(
  scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, opts: ButtonOptions = {},
): Phaser.GameObjects.Container {
  const w = opts.width ?? 380;
  const h = opts.height ?? 96;
  const color = opts.color ?? COLORS.red;
  const g = scene.add.graphics();
  const draw = (pressed: boolean) => {
    g.clear();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 4, -h / 2 + (pressed ? 4 : 10), w, h, 26);
    g.fillStyle(color, 1).fillRoundedRect(-w / 2, -h / 2 + (pressed ? 4 : 0), w, h, 26);
    g.fillStyle(0xffffff, 0.18).fillRoundedRect(-w / 2 + 10, -h / 2 + 8 + (pressed ? 4 : 0), w - 20, h * 0.32, 16);
    g.lineStyle(5, COLORS.gold, 1).strokeRoundedRect(-w / 2, -h / 2 + (pressed ? 4 : 0), w, h, 26);
  };
  draw(false);
  const t = scene.add.text(0, 0, label, textStyle(opts.fontSize ?? 40, opts.textColor ?? '#ffffff')).setOrigin(0.5);
  const c = scene.add.container(x, y, [g, t]);
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => { draw(true); t.y = 4; });
  c.on('pointerout', () => { draw(false); t.y = 0; });
  c.on('pointerup', () => {
    draw(false);
    t.y = 0;
    audio.play('click');
    onClick();
  });
  c.setData('label', t);
  return c;
}

/** Small round icon button (pause etc.). */
export function makeIconButton(scene: Phaser.Scene, x: number, y: number, draw: (g: Phaser.GameObjects.Graphics) => void, onClick: () => void, r = 40) {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.35).fillCircle(3, 5, r);
  g.fillStyle(COLORS.red, 1).fillCircle(0, 0, r);
  g.lineStyle(4, COLORS.gold, 1).strokeCircle(0, 0, r);
  draw(g);
  const c = scene.add.container(x, y, [g]);
  c.setSize(r * 2, r * 2);
  c.setInteractive(new Phaser.Geom.Circle(r, r, r + 10), Phaser.Geom.Circle.Contains);
  c.on('pointerdown', () => c.setScale(0.9));
  c.on('pointerout', () => c.setScale(1));
  c.on('pointerup', () => {
    c.setScale(1);
    audio.play('click');
    onClick();
  });
  return c;
}

/** Cog wheel (settings) icon for makeIconButton. */
export function drawCog(g: Phaser.GameObjects.Graphics): void {
  const teeth = 8;
  g.fillStyle(0xffffff, 1);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    // One tapered tooth: wide at the wheel, narrower at the tip.
    const at = (r: number, da: number) => new Phaser.Math.Vector2(Math.cos(a + da) * r, Math.sin(a + da) * r);
    g.fillPoints([at(14, -0.4), at(24, -0.17), at(24, 0.17), at(14, 0.4)], true);
  }
  g.fillCircle(0, 0, 18);
  g.fillStyle(COLORS.red, 1).fillCircle(0, 0, 8);
}

/** Rounded panel with gold border. */
export function makePanel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, border = COLORS.gold, fill = COLORS.panel) {
  const g = scene.add.graphics({ x, y });
  g.fillStyle(0x000000, 0.4).fillRoundedRect(-w / 2 + 6, -h / 2 + 10, w, h, 32);
  g.fillStyle(fill, 0.96).fillRoundedRect(-w / 2, -h / 2, w, h, 32);
  g.lineStyle(8, border, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 32);
  return g;
}

/** Full-screen dim layer that swallows input. */
export function makeDim(scene: Phaser.Scene, alpha = 0.6) {
  const { width, height } = scene.scale;
  return scene.add.rectangle(0, 0, width, height, 0x050818, alpha).setOrigin(0).setInteractive();
}
