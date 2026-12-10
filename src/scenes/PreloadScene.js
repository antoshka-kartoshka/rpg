import Phaser from 'phaser';
import { generateAssets } from '../core/AssetManager.js';
import { DB } from '../data/DataLoader.js';

/** Предзагрузка: генерация процедурных ассетов + загрузка всех Tiled-карт. */
export class PreloadScene extends Phaser.Scene {
  constructor() { super('PreloadScene'); }
  preload() {
    for (const id of Object.keys(DB.locations)) {
      this.load.tilemapTiledJSON('map_' + id, `assets/maps/${id}.json`);
    }
  }
  async create() {
    const fill = document.getElementById('boot-fill');
    const status = document.getElementById('boot-status');
    await generateAssets(this, (p, label) => {
      if (fill) fill.style.width = Math.round(p * 100) + '%';
      if (status) status.textContent = label;
    });
    document.getElementById('boot-screen')?.classList.add('hidden');
    this.scene.start('MainMenuScene');
  }
}
