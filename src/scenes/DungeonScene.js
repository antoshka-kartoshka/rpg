import { WorldScene } from './WorldScene.js';

/** Подземелья и арена босса: тот же мир, но темнее и опаснее. */
export class DungeonScene extends WorldScene {
  constructor() { super('DungeonScene'); }
  computeZoom() {
    const w = this.scale.width, h = this.scale.height;
    return Math.max(2, Math.min(4, Math.round(Math.min(w / 320, h / 200))));
  }
}
