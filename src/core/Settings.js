/** Пользовательские настройки (localStorage, отдельно от игровых сохранений). */
const KEY = 'eilaria_settings_v1';
const DEFAULTS = {
  music: 0.6, sfx: 0.8, muted: false, uiScale: 1, textSpeed: 32,
  joystickSens: 1, vibration: true, showDamage: true
};
let data = { ...DEFAULTS };
try {
  const raw = localStorage.getItem(KEY);
  if (raw) data = { ...DEFAULTS, ...JSON.parse(raw) };
} catch { /* приватный режим — работаем с дефолтами */ }

export const Settings = {
  get all() { return data; },
  get(k) { return data[k]; },
  set(k, v) {
    data[k] = v;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ }
    document.documentElement.style.setProperty('--ui-scale', String(data.uiScale));
    window.dispatchEvent(new CustomEvent('settings-changed', { detail: { key: k, value: v } }));
  },
  reset() {
    data = { ...DEFAULTS };
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ }
    document.documentElement.style.setProperty('--ui-scale', String(data.uiScale));
    window.dispatchEvent(new CustomEvent('settings-changed', { detail: { key: 'reset', value: null } }));
  }
};
document.documentElement.style.setProperty('--ui-scale', String(data.uiScale));
