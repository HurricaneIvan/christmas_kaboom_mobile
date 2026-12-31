import Phaser from 'phaser';
import { ITEMS_IN_UNLOCK_ORDER, type ItemId } from '../data/items';
import { getLevelSettings, newItemForLevel } from '../logic/LevelManager';
import { saveManager } from '../systems/SaveManager';
import { addBackground } from '../ui/art';
import { makeButton, makePanel } from '../ui/widgets';
import { COLORS, textStyle } from '../ui/theme';

/**
 * DEV-ONLY cheat menu (registered only when import.meta.env.DEV is true).
 * Pick any level and optionally force a test item to spawn often.
 * In-game dev keys: W = win instantly, F = catch the forced item.
 */
export class DevMenuScene extends Phaser.Scene {
  private level = 1;
  private itemIdx = -1;
  private info!: Phaser.GameObjects.Text;
  private itemText!: Phaser.GameObjects.Text;
  private itemIcon!: Phaser.GameObjects.Image;

  constructor() {
    super('DevMenu');
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    this.level = saveManager.get().highestLevel;
    addBackground(this, { snow: false });
    makePanel(this, W / 2, H / 2, W - 60, 1000, 0x888888);
    this.add.text(W / 2, H / 2 - 440, 'DEV: Level Select', textStyle(54, '#ffd34d')).setOrigin(0.5);

    this.info = this.add.text(W / 2, H / 2 - 320, '', textStyle(30, '#ffffff', { lineSpacing: 6 })).setOrigin(0.5);
    const sy = H / 2 - 190;
    [[-10, -240], [-1, -90], [1, 90], [10, 240]].forEach(([d, dx]) =>
      makeButton(this, W / 2 + dx, sy, d > 0 ? `+${d}` : `${d}`, () => this.setLevel(this.level + d), { width: 130, height: 80, fontSize: 34, color: 0x3a7bf0 }));

    this.add.text(W / 2, H / 2 - 80, 'Test item (spawns 50% of the time):', textStyle(26, '#cfe3ff')).setOrigin(0.5);
    this.itemIcon = this.add.image(W / 2, H / 2 + 20, 'gift_box').setDisplaySize(100, 100);
    this.itemText = this.add.text(W / 2, H / 2 + 100, '', textStyle(32)).setOrigin(0.5);
    makeButton(this, W / 2 - 220, H / 2 + 20, '<', () => this.setItem(this.itemIdx - 1), { width: 100, height: 90, color: 0x3a7bf0 });
    makeButton(this, W / 2 + 220, H / 2 + 20, '>', () => this.setItem(this.itemIdx + 1), { width: 100, height: 90, color: 0x3a7bf0 });

    makeButton(this, W / 2 - 150, H / 2 + 220, 'Play level', () => this.play(false), { width: 280, fontSize: 34, color: COLORS.green });
    makeButton(this, W / 2 + 150, H / 2 + 220, 'Challenge', () => this.scene.start('LevelIntro', { level: this.level, mode: 'challenge', forcedItemId: this.forced }), { width: 280, fontSize: 34, color: 0xc9621a });
    makeButton(this, W / 2, H / 2 + 330, 'Show intro card + play', () => this.play(true), { width: 440, height: 80, fontSize: 30 });
    makeButton(this, W / 2 - 120, H / 2 + 430, 'Unlock all', () => { saveManager.unlockUpTo(200); this.refresh(); }, { width: 220, height: 72, fontSize: 28, color: 0x555a70 });
    makeButton(this, W / 2 + 120, H / 2 + 430, 'Back', () => this.scene.start('Menu'), { width: 220, height: 72, fontSize: 28, color: 0x555a70 });
    this.setItem(-1);
    this.refresh();
  }

  private setLevel(l: number): void {
    this.level = Phaser.Math.Clamp(l, 1, 999);
    this.refresh();
  }

  private setItem(i: number): void {
    const n = ITEMS_IN_UNLOCK_ORDER.length;
    this.itemIdx = ((i + 1 + n + 1) % (n + 1)) - 1; // -1 = none
    if (this.itemIdx < 0) {
      this.itemIcon.setVisible(false);
      this.itemText.setText('(none — normal spawns)');
    } else {
      const def = ITEMS_IN_UNLOCK_ORDER[this.itemIdx];
      this.itemIcon.setVisible(true).setTexture(def.id).setDisplaySize(100, 100);
      this.itemText.setText(`${def.name} (unlocks L${def.unlockLevel})`);
    }
  }

  private get forced(): ItemId | null {
    return this.itemIdx < 0 ? null : ITEMS_IN_UNLOCK_ORDER[this.itemIdx].id;
  }

  private refresh(): void {
    const s = getLevelSettings(this.level);
    const ni = newItemForLevel(this.level);
    this.info.setText(
      `Level ${this.level}  (unlocked up to ${saveManager.get().highestLevel})\n` +
      `goal ${s.goal} · speed ${s.fallSpeed.toFixed(0)} · spawn ${s.spawnInterval.toFixed(2)}s\n` +
      `${s.unlockedItems.length} items${ni ? ` · NEW: ${ni}` : ''}`,
    );
  }

  private play(withIntro: boolean): void {
    saveManager.unlockUpTo(this.level);
    if (withIntro) this.scene.start('LevelIntro', { level: this.level, forcedItemId: this.forced });
    else this.scene.start('Game', { level: this.level, forcedItemId: this.forced });
  }
}
