import Phaser from 'phaser';

/** Стартовая сцена: передаёт управление загрузчику. */
export class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }
  create() { this.scene.start('PreloadScene'); }
}
