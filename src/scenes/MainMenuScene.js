import Phaser from 'phaser';
import { MenuUI } from '../ui/MenuUI.js';
import { AudioManager } from '../audio/AudioManager.js';
import { SceneManager } from '../core/SceneManager.js';
import { HUD } from '../ui/HUD.js';
import { DialogueSystem } from '../systems/DialogueSystem.js';
import { setTouchControlsVisible } from '../controls/TouchControls.js';
import { makeRng } from '../utils/rng.js';

/** Главное меню: анимированная пиксельная панорама Люменхольма. */
export class MainMenuScene extends Phaser.Scene {
  constructor() { super('MainMenuScene'); }
  create() {
    SceneManager.register(null);
    if (DialogueSystem.active) DialogueSystem.end();
    HUD.hide();
    setTouchControlsVisible(false);
    const light = document.getElementById('light-overlay');
    if (light) light.style.opacity = 0;
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setBackgroundColor('#0a0e22');
    const rng = makeRng(4242);
    // небо полосами
    const sky = this.add.graphics();
    const bands = ['#0a0e22', '#10163a', '#1a2150', '#2a2a64', '#3c2f70', '#54397a'];
    for (let i = 0; i < bands.length; i++) {
      sky.fillStyle(Phaser.Display.Color.HexStringToColor(bands[i]).color, 1);
      sky.fillRect(0, H * i / bands.length, W, H / bands.length + 2);
    }
    // звёзды
    for (let i = 0; i < 70; i++) {
      const s = this.add.rectangle(rng() * W, rng() * H * 0.55, 2, 2, 0xffffff, 0.3 + rng() * 0.6);
      this.tweens.add({ targets: s, alpha: 0.1, duration: 800 + rng() * 2000, yoyo: true, repeat: -1, delay: rng() * 2000 });
    }
    // луна
    const moon = this.add.circle(W * 0.78, H * 0.2, 26, 0xfff3d6, 0.95);
    this.add.image(W * 0.78, H * 0.2, 'glow').setScale(3).setAlpha(0.4).setBlendMode(Phaser.BlendModes.ADD);
    // горы
    const mtn = this.add.graphics();
    mtn.fillStyle(0x1a1f44, 1);
    mtn.beginPath(); mtn.moveTo(0, H * 0.62);
    for (let x = 0; x <= W; x += 60) mtn.lineTo(x, H * 0.62 - Math.abs(Math.sin(x * 0.01)) * 70 - rng() * 20);
    mtn.lineTo(W, H); mtn.lineTo(0, H); mtn.closePath(); mtn.fillPath();
    // город-силуэт
    const city = this.add.container(0, 0);
    const cg = this.add.graphics();
    const baseY = H * 0.72;
    cg.fillStyle(0x12162e, 1);
    const rng2 = makeRng(99);
    for (let x = -20; x < W + 40; x += 46) {
      const h = 50 + rng2() * 70, w = 34 + rng2() * 16;
      cg.fillStyle(0x12162e, 1);
      cg.fillRect(x, baseY - h, w, h + 40);
      cg.fillStyle(0x232a52, 1); cg.fillTriangle(x - 4, baseY - h, x + w / 2, baseY - h - 22, x + w + 4, baseY - h);
      for (let wy = baseY - h + 12; wy < baseY - 8; wy += 16) for (let wx = x + 6; wx < x + w - 8; wx += 12) {
        if (rng2() < 0.5) { cg.fillStyle(0xffc94d, 0.8); cg.fillRect(wx, wy, 4, 5); }
      }
    }
    city.add(cg);
    // башня академии
    const tower = this.add.graphics();
    const tx = W * 0.5;
    tower.fillStyle(0x1a2145, 1); tower.fillRect(tx - 26, baseY - 150, 52, 190);
    tower.fillStyle(0x4a5fc4, 1); tower.fillTriangle(tx - 34, baseY - 150, tx, baseY - 200, tx + 34, baseY - 150);
    tower.fillStyle(0xffc94d, 0.9); tower.fillRect(tx - 6, baseY - 130, 12, 18);
    tower.fillStyle(0x3ee6ff, 0.9); tower.fillCircle(tx, baseY - 176, 5);
    city.add(tower);
    const towerGlow = this.add.image(tx, baseY - 176, 'glow_cool').setScale(2).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);
    this.tweens.add({ targets: towerGlow, alpha: 0.3, scale: 1.5, duration: 1600, yoyo: true, repeat: -1 });
    // земля
    const ground = this.add.graphics();
    ground.fillStyle(0x0c1024, 1); ground.fillRect(0, baseY + 30, W, H);
    ground.fillStyle(0x141a36, 1); ground.fillRect(0, baseY + 30, W, 6);
    // парящие кристаллы
    for (let i = 0; i < 5; i++) {
      const cx = W * (0.15 + i * 0.18), cy = H * (0.3 + (i % 2) * 0.12);
      const cr = this.add.image(cx, cy, 'proj', 7).setScale(2.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.8);
      const gl = this.add.image(cx, cy, 'glow_cool').setScale(1.6).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5);
      this.tweens.add({ targets: [cr, gl], y: cy - 14, duration: 2200 + i * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: cr, angle: 360, duration: 9000, repeat: -1 });
    }
    // частицы
    this.add.particles(0, 0, 'dust', {
      x: { min: 0, max: W }, y: { min: H * 0.4, max: H },
      lifespan: 6000, speedY: { min: -8, max: -2 }, speedX: { min: -6, max: 6 },
      scale: { start: 1, end: 0 }, alpha: { start: 0.5, end: 0 }, frequency: 220, blendMode: 'ADD'
    });
    // лёгкий параллакс
    this.tweens.add({ targets: city, x: 8, duration: 9000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: moon, x: W * 0.78 + 6, duration: 12000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    AudioManager.playMusic('menu');
    MenuUI.showMainMenu();
    this._resize = () => this.scene.restart();
    this.scale.on('resize', this._resize);
    this.events.once('shutdown', () => this.scale.off('resize', this._resize));
  }
}
