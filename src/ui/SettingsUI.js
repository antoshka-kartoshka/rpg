import { Settings } from '../core/Settings.js';
import { AudioManager } from '../audio/AudioManager.js';
import { el, clear } from './dom.js';

/** Вкладка «Настройки». */
export function renderSettings(container, ctx) {
  clear(container);
  const slider = (label, key, min, max, step, fmt = (v) => v) => {
    const row = el('div', 'set-row');
    row.appendChild(el('label', '', label));
    const input = el('input'); input.type = 'range'; input.min = min; input.max = max; input.step = step; input.value = Settings.get(key);
    const val = el('span', 'set-val', fmt(Settings.get(key)));
    input.oninput = () => { Settings.set(key, parseFloat(input.value)); val.textContent = fmt(Settings.get(key)); };
    row.appendChild(input); row.appendChild(val);
    container.appendChild(row);
  };
  const toggle = (label, key) => {
    const row = el('div', 'set-row');
    row.appendChild(el('label', '', label));
    const t = el('div', 'toggle' + (Settings.get(key) ? ' on' : ''));
    t.onclick = () => { Settings.set(key, !Settings.get(key)); t.classList.toggle('on', Settings.get(key)); AudioManager.sfx('ui'); };
    row.appendChild(t);
    container.appendChild(row);
  };
  container.appendChild(el('h3', '', 'Звук'));
  slider('Громкость музыки', 'music', 0, 1, 0.05, (v) => Math.round(v * 100) + '%');
  slider('Громкость эффектов', 'sfx', 0, 1, 0.05, (v) => Math.round(v * 100) + '%');
  toggle('Без звука (mute)', 'muted');
  container.appendChild(el('h3', '', 'Интерфейс'));
  slider('Масштаб интерфейса', 'uiScale', 0.8, 1.3, 0.05, (v) => v.toFixed(2) + '×');
  slider('Скорость текста', 'textSpeed', 12, 80, 2, (v) => v + ' зн/с');
  toggle('Показывать урон', 'showDamage');
  container.appendChild(el('h3', '', 'Управление'));
  slider('Чувствительность джойстика', 'joystickSens', 0.6, 1.6, 0.05, (v) => v.toFixed(2) + '×');
  toggle('Вибрация (если поддерживается)', 'vibration');
  container.appendChild(el('h3', '', 'Сброс'));
  const reset = el('button', 'btn danger', 'Сбросить настройки');
  reset.onclick = () => { Settings.reset(); AudioManager.applyVolumes(); AudioManager.sfx('ui_close'); ctx.refresh(); };
  container.appendChild(reset);
  container.appendChild(el('div', 'qi-desc', 'Клавиши: WASD/стрелки — движение, J/Space — атака, K/Shift — рывок, 1/2 — магия, E — действие, Q — зелье, Tab/I — меню, M — карта, Esc — пауза. На телефоне — джойстик и кнопки.'));
}
