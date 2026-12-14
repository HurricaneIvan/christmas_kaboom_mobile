export const COLORS = {
  night: 0x0b1033,
  red: 0xe53950,
  darkRed: 0x8c1230,
  gold: 0xffd34d,
  green: 0x2e9e5b,
  darkGreen: 0x165c33,
  ice: 0xa8e2ff,
  white: 0xffffff,
  panel: 0x16204f,
};

export const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", "Segoe UI", Arial, sans-serif';

export function textStyle(size: number, color = '#ffffff', extra: Phaser.Types.GameObjects.Text.TextStyle = {}): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: FONT,
    fontSize: `${size}px`,
    fontStyle: 'bold',
    color,
    stroke: '#0b1033',
    strokeThickness: Math.max(2, Math.round(size / 7)),
    align: 'center',
    ...extra,
  };
}
