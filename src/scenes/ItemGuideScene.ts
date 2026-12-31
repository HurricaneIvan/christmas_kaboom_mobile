import Phaser from 'phaser';
import { ITEMS_IN_UNLOCK_ORDER, type ItemDef } from '../data/items';
import { saveManager } from '../systems/SaveManager';
import { layout } from '../systems/layout';
import { addBackground } from '../ui/art';
import { makeItemCard, typeColor } from '../ui/itemCard';
import { makeButton, makeDim } from '../ui/widgets';
import { COLORS, textStyle } from '../ui/theme';

const ROW_H = 132;

/** Lists all items; locked ones are silhouettes with "Unlocks at level X". */
export class ItemGuideScene extends Phaser.Scene {
  private list!: Phaser.GameObjects.Container;
  private minY = 0;
  private maxY = 0;
  private dragStartY = 0;
  private listStartY = 0;
  private dragDist = 0;

  constructor() {
    super('ItemGuide');
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    addBackground(this, { snow: false });
    this.add.rectangle(0, 0, W, H, 0x050818, 0.55).setOrigin(0);

    const top = layout.safeTop + 30;
    this.add.text(W / 2, top + 40, 'Item Guide', textStyle(60, '#ffd34d')).setOrigin(0.5);
    // An item counts as met once either mode has unlocked it.
    const { highestLevel, highestChallengeLevel } = saveManager.get();
    const highest = Math.max(highestLevel, highestChallengeLevel);
    const unlockedCount = ITEMS_IN_UNLOCK_ORDER.filter((d) => d.unlockLevel <= highest).length;
    this.add.text(W / 2, top + 100, `${unlockedCount} / ${ITEMS_IN_UNLOCK_ORDER.length} discovered · tap an item for details`, textStyle(24, '#cfe3ff')).setOrigin(0.5);

    const viewTop = top + 140;
    const viewBottom = H - layout.safeBottom - 140;
    this.list = this.add.container(0, viewTop);
    ITEMS_IN_UNLOCK_ORDER.forEach((def, i) => this.addRow(def, i * ROW_H, def.unlockLevel <= highest));

    const maskShape = this.make.graphics({}, false).fillRect(0, viewTop, W, viewBottom - viewTop);
    this.list.setMask(maskShape.createGeometryMask());
    this.maxY = viewTop;
    this.minY = Math.min(viewTop, viewBottom - ITEMS_IN_UNLOCK_ORDER.length * ROW_H - 10);

    const zone = this.add.zone(0, viewTop, W, viewBottom - viewTop).setOrigin(0).setInteractive();
    zone.on('pointerdown', (p: Phaser.Input.Pointer) => { this.dragStartY = p.y; this.listStartY = this.list.y; this.dragDist = 0; });
    zone.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown) return;
      this.dragDist = Math.max(this.dragDist, Math.abs(p.y - this.dragStartY));
      this.scrollTo(this.listStartY + (p.y - this.dragStartY));
    });
    zone.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.dragDist > 12) return;
      const idx = Math.floor((p.y - this.list.y) / ROW_H);
      const def = ITEMS_IN_UNLOCK_ORDER[idx];
      if (def && def.unlockLevel <= highest) this.showDetail(def);
    });
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => this.scrollTo(this.list.y - dy));

    makeButton(this, W / 2, H - layout.safeBottom - 70, 'Back', () => this.scene.start('Menu'), { width: 300, height: 88 });
  }

  private scrollTo(y: number): void {
    this.list.y = Phaser.Math.Clamp(y, this.minY, this.maxY);
  }

  private addRow(def: ItemDef, y: number, unlocked: boolean): void {
    const W = this.scale.width;
    const g = this.add.graphics();
    g.fillStyle(COLORS.panel, 0.92).fillRoundedRect(30, y + 8, W - 60, ROW_H - 16, 22);
    g.lineStyle(5, unlocked ? typeColor(def) : 0x3a4370, 1).strokeRoundedRect(30, y + 8, W - 60, ROW_H - 16, 22);
    const icon = this.add.image(100, y + ROW_H / 2, def.id).setDisplaySize(92, 92);
    const items: Phaser.GameObjects.GameObject[] = [g, icon];
    if (unlocked) {
      items.push(this.add.text(170, y + 30, def.name, textStyle(34, '#ffffff', { align: 'left' })));
      items.push(this.add.text(170, y + 74, def.shortText, textStyle(24, def.type === 'negative' ? '#ff9aa8' : '#9ff0bf', { align: 'left', strokeThickness: 3 })));
    } else {
      icon.setTintFill(0x0b1033).setAlpha(0.85);
      items.push(this.add.text(170, y + 30, '???', textStyle(34, '#8090c0', { align: 'left' })));
      items.push(this.add.text(170, y + 74, `Unlocks at level ${def.unlockLevel}`, textStyle(24, '#8090c0', { align: 'left', strokeThickness: 3 })));
    }
    this.list.add(items);
  }

  private showDetail(def: ItemDef): void {
    const { width: W, height: H } = this.scale;
    const layer = this.add.container(0, 0).setDepth(50);
    const dim = makeDim(this, 0.7);
    const card = makeItemCard(this, W / 2, H / 2 - 40, def);
    const close = makeButton(this, W / 2, H / 2 + 350, 'Close', () => layer.destroy(), { width: 260, height: 84 });
    layer.add([dim, card, close]);
  }
}
