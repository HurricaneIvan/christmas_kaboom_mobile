import Phaser from 'phaser';

/** Draws an icon centred on (0, 0), about 48 units across. */
export type IconDrawer = (g: Phaser.GameObjects.Graphics, color: number) => void;

const { DegToRad } = Phaser.Math;

function strokeArc(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, from: number, to: number): void {
  g.beginPath();
  g.arc(x, y, r, DegToRad(from), DegToRad(to), false);
  g.strokePath();
}

/** Two joined music notes. */
export const drawMusicIcon: IconDrawer = (g, color) => {
  g.fillStyle(color, 1);
  g.fillEllipse(-12, 15, 17, 13).fillEllipse(13, 10, 17, 13);
  g.fillRect(-8, -16, 5, 31).fillRect(17, -21, 5, 31);
  g.fillPoints([{ x: -8, y: -17 }, { x: 22, y: -23 }, { x: 22, y: -12 }, { x: -8, y: -6 }] as Phaser.Math.Vector2[], true);
};

/** Loudspeaker with sound waves. */
export const drawSpeakerIcon: IconDrawer = (g, color) => {
  g.fillStyle(color, 1);
  g.fillRoundedRect(-24, -8, 14, 16, 3);
  g.fillPoints([{ x: -14, y: -8 }, { x: 0, y: -20 }, { x: 0, y: 20 }, { x: -14, y: 8 }] as Phaser.Math.Vector2[], true);
  g.lineStyle(4, color, 1);
  strokeArc(g, 0, 0, 11, -45, 45);
  strokeArc(g, 0, 0, 20, -45, 45);
};

/** Phone with shake lines on both sides. */
export const drawVibrationIcon: IconDrawer = (g, color) => {
  g.lineStyle(4, color, 1).strokeRoundedRect(-10, -20, 20, 40, 5);
  g.fillStyle(color, 1).fillCircle(0, 13, 2.5);
  for (const side of [-1, 1]) {
    g.lineBetween(side * 17, -9, side * 17, 9);
    g.lineBetween(side * 24, -5, side * 24, 5);
  }
};

/** Circular "start over" arrow. */
export const drawResetIcon: IconDrawer = (g, color) => {
  g.lineStyle(5, color, 1);
  strokeArc(g, 0, 0, 15, -40, 230);
  // Arrowhead at the open end of the circle (upper left), pointing up and to the right.
  g.fillStyle(color, 1).fillTriangle(-19, -14, -5, -7, -4, -22);
};

/** Left-pointing arrow. */
export const drawBackIcon: IconDrawer = (g, color) => {
  g.fillStyle(color, 1);
  g.fillTriangle(-20, 0, 0, -17, 0, 17);
  g.fillRoundedRect(-3, -6, 23, 12, 3);
};

export function makeIcon(scene: Phaser.Scene, x: number, y: number, draw: IconDrawer, color = 0xffffff): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics({ x, y });
  draw(g, color);
  return g;
}

/** Puts an icon to the left of a makeButton label, keeping icon + label centred together. */
export function addButtonIcon(scene: Phaser.Scene, button: Phaser.GameObjects.Container, draw: IconDrawer): void {
  const label = button.getData('label') as Phaser.GameObjects.Text;
  const iconSpace = 56;
  label.x = iconSpace / 2;
  button.add(makeIcon(scene, label.x - label.width / 2 - iconSpace / 2, 0, draw));
}
