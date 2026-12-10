import { WorldScene } from './WorldScene.js';

/** Интерьеры (академия, гильдия, лавки): тот же мир, мягкий тёплый свет. */
export class InteriorScene extends WorldScene {
  constructor() { super('InteriorScene'); }
  computeZoom() {
    const w = this.scale.width, h = this.scale.height;
    return Math.max(2, Math.min(5, Math.round(Math.min(w / 280, h / 190))));
  }
}
