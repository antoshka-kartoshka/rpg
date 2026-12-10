import { KeyboardControls } from './KeyboardControls.js';
import { TouchControls } from './TouchControls.js';
import { clamp } from '../utils/MathUtils.js';

/** Единый ввод: клавиатура + сенсор, действия сцены. */
export class InputManager {
  constructor(scene) {
    this.handlers = {};
    this.moveX = 0; this.moveY = 0;
    this.enabled = true;
    this.keyboard = new KeyboardControls(scene, this);
    this.touch = new TouchControls(this);
  }
  on(action, fn) { this.handlers[action] = fn; }
  /** UI-действия (меню/карта/пауза) работают и при открытом оверлее. */
  trigger(action) {
    if (this.enabled || ['menu', 'map', 'pause'].includes(action)) this.handlers[action]?.();
  }
  update() {
    this.keyboard.update();
    this.moveX = clamp(this.keyboard.vec.x + this.touch.vec.x, -1, 1);
    this.moveY = clamp(this.keyboard.vec.y + this.touch.vec.y, -1, 1);
  }
  reset() {
    this.moveX = 0; this.moveY = 0;
    this.keyboard.reset(); this.touch.reset();
  }
  setEnabled(v) { this.enabled = v; if (!v) this.reset(); }
  destroy() { this.touch.reset(); }
}
