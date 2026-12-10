import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene.js';
import { PreloadScene } from '../scenes/PreloadScene.js';
import { MainMenuScene } from '../scenes/MainMenuScene.js';
import { CharacterCreationScene } from '../scenes/CharacterCreationScene.js';
import { WorldScene } from '../scenes/WorldScene.js';
import { InteriorScene } from '../scenes/InteriorScene.js';
import { DungeonScene } from '../scenes/DungeonScene.js';
import { PauseScene } from '../scenes/PauseScene.js';
import { SceneManager } from './SceneManager.js';

/** Фабрика Phaser-игры. Pixel-art, arcade-физика, адаптивный размер. */
export function createGame() {
  const config = {
    type: Phaser.AUTO,
    parent: 'game-root',
    backgroundColor: '#070a18',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
    scene: [BootScene, PreloadScene, MainMenuScene, CharacterCreationScene, WorldScene, InteriorScene, DungeonScene, PauseScene],
    render: { antialias: false, pixelArt: true, roundPixels: true },
    // panicMax: 0 — без «паники» на медленных кадрах: игра не уходит в слоу-мо на слабых GPU
    fps: { target: 60, min: 5, panicMax: 0, smoothStep: false, forceSetTimeOut: false },
    audio: { noAudio: true } // звук через собственный WebAudio-менеджер
  };
  const game = new Phaser.Game(config);
  SceneManager.attach(game);
  return game;
}
