import Phaser from 'phaser';
import { UIManager } from '../ui/UIManager.js';
import { SceneManager } from '../core/SceneManager.js';

/** Пауза: затемнение поверх мира + DOM-меню паузы. */
export class PauseScene extends Phaser.Scene {
  constructor() { super('PauseScene'); }
  create() {
    const W = this.scale.width, H = this.scale.height;
    this.add.rectangle(W / 2, H / 2, W, H, 0x05070f, 0.6);
    UIManager.showPause();
    this.input.keyboard.once('keydown-ESC', () => SceneManager.resume());
    this.input.keyboard.once('keydown-ENTER', () => SceneManager.resume());
  }
}
