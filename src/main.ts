import Phaser from 'phaser';
import { computeLayout, layout } from './systems/layout';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { StoryScene } from './scenes/StoryScene';
import { EndingScene } from './scenes/EndingScene';
import { MenuScene } from './scenes/MenuScene';
import { ItemGuideScene } from './scenes/ItemGuideScene';
import { LevelIntroScene } from './scenes/LevelIntroScene';
import { GameScene } from './scenes/GameScene';
import { PauseScene } from './scenes/PauseScene';
import { ResultsScene } from './scenes/ResultsScene';
import { SettingsScene } from './scenes/SettingsScene';
import { DevMenuScene } from './scenes/DevMenuScene';

computeLayout();

const scenes: Phaser.Types.Scenes.SceneType[] = [
  BootScene, PreloadScene, StoryScene, EndingScene, MenuScene, ItemGuideScene, LevelIntroScene,
  GameScene, PauseScene, ResultsScene, SettingsScene,
];
if (import.meta.env.DEV) scenes.push(DevMenuScene);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: layout.width,
  height: layout.height,
  backgroundColor: '#0b1033',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 2 },
  render: { antialias: true, roundPixels: false },
  scene: scenes,
});

// Handy for debugging in the browser console.
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
