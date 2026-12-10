/**
 * Точка входа «Эйларии».
 * Порядок: данные → валидация → Phaser → DOM-интерфейс → звук по первому жесту → PWA.
 */
import { loadData, DB } from './data/DataLoader.js';
import { createGame } from './core/Game.js';
import { EventBus } from './core/EventBus.js';
import { EV } from './config/constants.js';
import { GameState } from './core/GameState.js';
import { SceneManager } from './core/SceneManager.js';
import { QuestSystem } from './systems/QuestSystem.js';
import { InventorySystem } from './systems/InventorySystem.js';
import { EquipmentSystem } from './systems/EquipmentSystem.js';
import { MagicSystem } from './systems/MagicSystem.js';
import { ProgressionSystem } from './systems/ProgressionSystem.js';
import { CombatSystem } from './systems/CombatSystem.js';
import { EconomySystem } from './systems/EconomySystem.js';
import { CraftingSystem } from './systems/CraftingSystem.js';
import { SaveSystem } from './systems/SaveSystem.js';
import { DialogueSystem } from './systems/DialogueSystem.js';
import { WorldTimeSystem } from './systems/WorldTimeSystem.js';
import { ExplorationSystem } from './systems/ExplorationSystem.js';
import { AudioManager } from './audio/AudioManager.js';
import { UIManager } from './ui/UIManager.js';
import { DialogUI } from './ui/DialogUI.js';
import { HUD } from './ui/HUD.js';

function bootFail(msg) {
  const status = document.getElementById('boot-status');
  const sub = document.querySelector('.boot-sub');
  if (status) { status.textContent = msg; status.style.color = '#ff5d73'; status.style.whiteSpace = 'pre-wrap'; }
  if (sub) sub.textContent = 'ошибка запуска';
}

try {
  loadData();
} catch (e) {
  console.error(e);
  bootFail(String(e.message ?? e));
  throw e;
}

const game = createGame();
DialogUI.init();
HUD.init();

// Глава I завершена — показываем финальную панель главы
EventBus.on(EV.FLAG_SET, ({ flag }) => {
  if (flag === 'chapter1_done') UIManager.showChapter();
});

// Звук стартует только после жеста пользователя (политика автовоспроизведения)
const unlockAudio = () => {
  AudioManager.init();
  window.removeEventListener('pointerdown', unlockAudio);
  window.removeEventListener('keydown', unlockAudio);
};
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('keydown', unlockAudio);

// Подсказка повернуть телефон (портретная ориентация на сенсорных устройствах)
const coarse = window.matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (coarse && window.innerHeight > window.innerWidth) {
  const hint = document.createElement('div');
  hint.id = 'rotate-hint';
  hint.innerHTML = `<div class="rh-icon">📱</div><div>Поверните устройство горизонтально —<br>так Эйлария выглядит и играется лучше.</div>`;
  const btn = document.createElement('button');
  btn.className = 'btn small';
  btn.textContent = 'Играть так';
  btn.onclick = () => hint.remove();
  hint.appendChild(btn);
  document.getElementById('ui-root').appendChild(hint);
  window.addEventListener('resize', () => { if (window.innerWidth > window.innerHeight) hint.remove(); }, { once: true });
}

// Долгое нажатие на игровом поле не должно вызывать контекстное меню
document.addEventListener('contextmenu', (e) => {
  if (e.target.closest('#game-root, #touch-controls, #hud')) e.preventDefault();
});

// Отладочный мост для автотестов и разработки (только в dev-режиме)
if (import.meta.env.DEV) {
  window.__eilaria = { game, GameState, SceneManager, EventBus, EV, DB, UIManager, AudioManager, QuestSystem, InventorySystem, EquipmentSystem, MagicSystem, ProgressionSystem, CombatSystem, EconomySystem, CraftingSystem, SaveSystem, DialogueSystem, WorldTimeSystem, ExplorationSystem };
}

// PWA: офлайн-кэш только в production; сохранения в IndexedDB он не трогает
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW не зарегистрирован:', e));
  });
}

export { game };
