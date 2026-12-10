import Phaser from 'phaser';
import { MenuUI } from '../ui/MenuUI.js';
import { AudioManager } from '../audio/AudioManager.js';
import { setTouchControlsVisible } from '../controls/TouchControls.js';

/** Создание персонажа: фон + DOM-панель выбора. */
export class CharacterCreationScene extends Phaser.Scene {
  constructor() { super('CharacterCreationScene'); }
  create() {
    setTouchControlsVisible(false);
    const W = this.scale.width, H = this.scale.height;
    const g = this.add.graphics();
    g.fillStyle(0x0a0e22, 1); g.fillRect(0, 0, W, H);
    g.fillStyle(0x1a2150, 1); g.fillRect(0, H * 0.5, W, H * 0.5);
    for (let i = 0; i < 40; i++) {
      const s = this.add.rectangle(Math.random() * W, Math.random() * H, 2, 2, 0x8b5cf6, 0.3 + Math.random() * 0.4);
      this.tweens.add({ targets: s, alpha: 0.1, y: s.y - 20, duration: 2500 + Math.random() * 2500, yoyo: true, repeat: -1 });
    }
    for (let i = 0; i < 3; i++) {
      const cr = this.add.image(W * (0.2 + i * 0.3), H * 0.3, 'proj', 7).setScale(3).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
      this.tweens.add({ targets: cr, y: H * 0.3 - 16, angle: 360, duration: 7000 + i * 1500, yoyo: true, repeat: -1 });
    }
    AudioManager.playMusic('academy');
    MenuUI.showCharCreate(this);
    this._resize = () => this.scene.restart();
    this.scale.on('resize', this._resize);
    this.events.once('shutdown', () => this.scale.off('resize', this._resize));
  }
}
