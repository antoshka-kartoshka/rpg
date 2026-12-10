import { Settings } from '../core/Settings.js';
import { clamp } from '../utils/MathUtils.js';

/** Сенсорная панель видна только на устройствах с касанием и только в мире. */
export function setTouchControlsVisible(v) {
  const tc = document.getElementById('touch-controls');
  if (!tc) return;
  const touch = window.matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  tc.classList.toggle('hidden', !(v && touch));
}

/**
 * Сенсорное управление: виртуальный джойстик + кнопки действий.
 * Мультитач: джойстик и кнопки независимы, отпускание одного не сбрасывает другой.
 */
export class TouchControls {
  constructor(input) {
    this.input = input;
    this.vec = { x: 0, y: 0 };
    this.joyPointer = null;
    this.zone = document.getElementById('joystick-zone');
    this.base = document.getElementById('joystick-base');
    this.knob = document.getElementById('joystick-knob');
    this.radius = 46;
    this.bindJoystick();
    this.bindButtons();
    this._blur = () => this.reset();
    this._vis = () => { if (document.hidden) this.reset(); };
    window.addEventListener('blur', this._blur);
    document.addEventListener('visibilitychange', this._vis);
  }

  destroy() {
    window.removeEventListener('blur', this._blur);
    document.removeEventListener('visibilitychange', this._vis);
    this.reset();
    this.input = { trigger() {} };
  }

  bindJoystick() {
    if (!this.zone) return;
    const center = () => {
      const r = this.base.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
    const move = (e) => {
      if (e.pointerId !== this.joyPointer) return;
      const c = center();
      let dx = e.clientX - c.x, dy = e.clientY - c.y;
      const len = Math.hypot(dx, dy);
      const max = this.radius;
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const sens = Settings.get('joystickSens');
      this.vec.x = clamp(dx / max * sens, -1, 1);
      this.vec.y = clamp(dy / max * sens, -1, 1);
      if (Math.hypot(this.vec.x, this.vec.y) < 0.18) { this.vec.x = 0; this.vec.y = 0; }
    };
    const end = (e) => {
      if (e.pointerId !== this.joyPointer) return;
      this.joyPointer = null;
      this.vec.x = 0; this.vec.y = 0;
      this.knob.style.transform = 'translate(0,0)';
      this.base.classList.remove('active');
    };
    this.zone.addEventListener('pointerdown', (e) => {
      if (this.joyPointer !== null) return;
      this.joyPointer = e.pointerId;
      try { this.zone.setPointerCapture(e.pointerId); } catch { /* синтетические pointer-события без активного указателя */ }
      this.base.classList.add('active');
      move(e);
      e.preventDefault();
    });
    this.zone.addEventListener('pointermove', move);
    this.zone.addEventListener('pointerup', end);
    this.zone.addEventListener('pointercancel', end);
  }

  bindButtons() {
    document.querySelectorAll('.act-btn').forEach((btn) => {
      const action = btn.dataset.action;
      const down = (e) => {
        btn.classList.add('pressed');
        this.input.trigger(action);
        e.preventDefault();
      };
      const up = () => btn.classList.remove('pressed');
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
    });
  }

  reset() {
    this.joyPointer = null;
    this.vec.x = 0; this.vec.y = 0;
    this.knob?.style.setProperty('transform', 'translate(0,0)');
    this.base?.classList.remove('active');
    document.querySelectorAll('.act-btn.pressed').forEach((b) => b.classList.remove('pressed'));
  }
}
