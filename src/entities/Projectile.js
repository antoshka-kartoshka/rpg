import Phaser from 'phaser';
import { PROJ_FRAME } from '../art/effects.js';

/** Снаряд (магия игрока или атака врага). Управляется сценой. */
export class Projectile {
  constructor(scene) {
    this.sprite = scene.add.image(0, 0, 'proj', 0).setDepth(9400).setVisible(false);
    this.active = false;
  }
  fire(cfg) {
    this.cfg = cfg;
    this.active = true;
    this.x = cfg.x; this.y = cfg.y;
    this.vx = Math.cos(cfg.angle) * cfg.speed;
    this.vy = Math.sin(cfg.angle) * cfg.speed;
    this.life = cfg.range / cfg.speed;
    this.sprite.setVisible(true).setPosition(this.x, this.y);
    this.sprite.setFrame(PROJ_FRAME[cfg.proj ?? cfg.element] ?? 0);
    this.sprite.setRotation(cfg.angle);
    this.sprite.setScale(cfg.scale ?? 1);
    this.sprite.setBlendMode(cfg.element === 'fire' || cfg.element === 'light' ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
    this.trail = cfg.element === 'fire' || cfg.element === 'water';
  }
  update(dt) {
    if (!this.active) return;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.life -= dt;
    this.sprite.setPosition(this.x, this.y);
    if (this.life <= 0) this.active = false;
  }
  kill() { this.active = false; this.sprite.setVisible(false); }
  destroy() { this.sprite.destroy(); }
}
