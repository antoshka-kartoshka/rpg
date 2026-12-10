import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { GameState } from '../core/GameState.js';
import { SceneManager } from '../core/SceneManager.js';
import { AudioManager } from '../audio/AudioManager.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { renderCharacter } from './CharacterUI.js';
import { renderInventory } from './InventoryUI.js';
import { renderSpells } from './SpellUI.js';
import { renderQuests, renderBoard } from './QuestUI.js';
import { renderReputation, renderRelationships, renderJournal } from './SocialUI.js';
import { renderMap } from './MapUI.js';
import { renderShop } from './ShopUI.js';
import { renderCraft } from './CraftUI.js';
import { renderSettings } from './SettingsUI.js';
import { renderSaves } from './SaveUI.js';

const TABS = [
  { id: 'character', label: 'Персонаж', icon: '👤', render: renderCharacter },
  { id: 'inventory', label: 'Инвентарь', icon: '🎒', render: renderInventory },
  { id: 'spells', label: 'Магия', icon: '✦', render: renderSpells },
  { id: 'quests', label: 'Квесты', icon: '📜', render: renderQuests },
  { id: 'reputation', label: 'Репутация', icon: '🏅', render: renderReputation },
  { id: 'relations', label: 'Отношения', icon: '💬', render: renderRelationships },
  { id: 'journal', label: 'Журнал', icon: '📖', render: renderJournal },
  { id: 'map', label: 'Карта', icon: '🗺', render: renderMap },
  { id: 'craft', label: 'Ремесло', icon: '⚗', render: renderCraft },
  { id: 'settings', label: 'Настройки', icon: '⚙', render: renderSettings }
];

/** Оркестратор оверлеев, тостов и экранных эффектов. */
class UIManagerClass {
  constructor() {
    this.overlay = document.getElementById('overlay-layer');
    this.toastLayer = document.getElementById('toast-layer');
    this.overlayOpen = false;
    this.currentPanel = null;
    EventBus.on(EV.TOAST, ({ text, kind, icon }) => this.toast(text, kind, icon));
    EventBus.on(EV.PLAYER_DAMAGED, (p) => { if (!p?.noFx) this.damageFlash(); });
    EventBus.on(EV.LEVEL_UP, () => this.toast('Уровень повышен!', 'gold', '⬆'));
    EventBus.on(EV.SPELL_LEARNED, ({ spellId }) => this.toast('Изучено новое заклинание!', 'cyan', '✦'));
    EventBus.on(EV.RANK_UP, ({ rank }) => this.toast(`Новый ранг гильдии: ${rank}!`, 'gold', '🏅'));
    EventBus.on('ui:open', ({ panel, shop }) => {
      if (panel === 'shop') this.openShop(shop);
      else if (panel === 'board') this.openBoard();
      else if (panel === 'craft') this.openMenu('craft');
    });
    EventBus.on(EV.UI_CLOSED, ({ panel }) => { if (panel === 'pause') this.close(); });
  }

  toast(text, kind = '', icon = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.innerHTML = `${icon ? `<span class="ticon">${icon}</span>` : ''}<span>${text}</span>`;
    this.toastLayer.appendChild(el);
    setTimeout(() => el.remove(), 3100);
    while (this.toastLayer.children.length > 4) this.toastLayer.firstChild.remove();
  }

  damageFlash() {
    const v = document.getElementById('damage-vignette');
    v.classList.add('hit');
    setTimeout(() => v.classList.remove('hit'), 120);
  }

  /** Универсальная оболочка панели. */
  buildPanel({ title, tabs = null, active = null, onClose = null }) {
    this.overlay.innerHTML = '';
    this.overlay.classList.remove('hidden');
    this.overlayOpen = true;
    const panel = document.createElement('div');
    panel.className = 'ov-panel rpg-panel';
    const head = document.createElement('div');
    head.className = 'ov-head';
    head.innerHTML = `<div class="ov-title">${title}</div>`;
    const close = document.createElement('button');
    close.className = 'ov-close'; close.textContent = '✕';
    close.onclick = () => { AudioManager.sfx('ui_close'); (onClose ?? (() => this.close()))(); };
    head.appendChild(close);
    panel.appendChild(head);
    const body = document.createElement('div');
    body.className = 'ov-body';
    const content = document.createElement('div');
    content.className = 'ov-content';
    let tabBar = null;
    if (tabs) {
      tabBar = document.createElement('div');
      tabBar.className = 'ov-tabs';
      for (const t of tabs) {
        const b = document.createElement('button');
        b.className = 'ov-tab' + (t.id === active ? ' on' : '');
        b.innerHTML = `<span class="ti">${t.icon}</span><span>${t.label}</span>`;
        b.onclick = () => { AudioManager.sfx('ui'); this.openMenu(t.id); };
        tabBar.appendChild(b);
      }
      body.appendChild(tabBar);
    }
    body.appendChild(content);
    panel.appendChild(body);
    this.overlay.appendChild(panel);
    this.currentPanel = { panel, content, tabBar };
    return content;
  }

  openMenu(tab = 'character') {
    const t = TABS.find((x) => x.id === tab) ?? TABS[0];
    const content = this.buildPanel({ title: 'Меню героя', tabs: TABS, active: t.id });
    const ctx = { close: () => this.close(), openTab: (id) => this.openMenu(id), refresh: () => this.openMenu(tab), toast: (m, k) => this.toast(m, k) };
    t.render(content, ctx);
    SceneManager.world?.inputManager?.setEnabled(false);
  }

  openShop(shopId) {
    const content = this.buildPanel({ title: 'Торговля', onClose: () => this.close() });
    renderShop(content, { shopId, close: () => this.close(), refresh: () => this.openShop(shopId), toast: (m, k) => this.toast(m, k) });
    SceneManager.world?.inputManager?.setEnabled(false);
  }
  openBoard() {
    const content = this.buildPanel({ title: 'Доска заданий', onClose: () => this.close() });
    renderBoard(content, { close: () => this.close(), refresh: () => this.openBoard(), toast: (m, k) => this.toast(m, k) });
    SceneManager.world?.inputManager?.setEnabled(false);
  }
  openSaves(mode = 'load') {
    const content = this.buildPanel({ title: mode === 'load' ? 'Загрузка' : 'Сохранения', onClose: () => this.close() });
    renderSaves(content, { mode, close: () => this.close(), refresh: () => this.openSaves(mode), toast: (m, k) => this.toast(m, k) });
  }
  openSettingsStandalone() {
    const content = this.buildPanel({ title: 'Настройки', onClose: () => this.close() });
    renderSettings(content, { close: () => this.close(), refresh: () => this.openSettingsStandalone() });
  }

  close() {
    this.overlay.classList.add('hidden');
    this.overlay.innerHTML = '';
    this.overlayOpen = false;
    this.currentPanel = null;
    const w = SceneManager.world;
    if (w && !w.isPaused && w.inputManager) w.inputManager.setEnabled(true);
  }

  showPause() {
    this.overlay.innerHTML = '';
    this.overlay.classList.remove('hidden');
    this.overlayOpen = true;
    const panel = document.createElement('div');
    panel.className = 'ov-panel rpg-panel';
    panel.style.cssText = 'width:min(380px,90vw);height:auto;padding:28px;';
    panel.innerHTML = `<div class="pause-title">ПАУЗА</div>`;
    const list = document.createElement('div');
    list.className = 'pause-list';
    const mk = (label, fn, cls = '') => {
      const b = document.createElement('button');
      b.className = 'btn ' + cls; b.textContent = label;
      b.onclick = () => { AudioManager.sfx('ui'); fn(); };
      list.appendChild(b);
    };
    mk('Продолжить', () => SceneManager.resume(), 'primary');
    mk('Сохранить игру', async () => { const r = await SaveSystem.save('1'); this.toast(r.ok ? 'Сохранено в слот 1' : r.msg, r.ok ? 'green' : 'red'); });
    mk('Загрузить', () => { SceneManager.resume(); this.openSaves('load'); });
    mk('Настройки', () => { SceneManager.resume(); this.openSettingsStandalone(); });
    mk('В главное меню', () => {
      SceneManager.resume(); this.close();
      SceneManager.game.scene.stop('WorldScene');
      SceneManager.game.scene.stop('InteriorScene');
      SceneManager.game.scene.stop('DungeonScene');
      SceneManager.game.scene.start('MainMenuScene');
    }, 'danger');
    panel.appendChild(list);
    this.overlay.appendChild(panel);
  }

  showDeath() {
    this.overlay.innerHTML = '';
    this.overlay.classList.remove('hidden');
    this.overlayOpen = true;
    const panel = document.createElement('div');
    panel.className = 'rpg-panel death-panel';
    panel.innerHTML = `<div class="death-title">ВЫ ПАЛИ</div><div class="death-sub">Тьма отступает… Вас находят у последнего безопасного места.<br>Часть золота потеряна, но путь продолжается.</div>`;
    const b = document.createElement('button');
    b.className = 'btn primary'; b.textContent = 'Очнуться';
    b.onclick = () => { AudioManager.sfx('ui'); this.close(); SceneManager.world?.respawnPlayer(); };
    panel.appendChild(b);
    this.overlay.appendChild(panel);
  }

  showChapter() {
    this.overlay.innerHTML = '';
    this.overlay.classList.remove('hidden');
    this.overlayOpen = true;
    const panel = document.createElement('div');
    panel.className = 'rpg-panel chapter-panel';
    panel.innerHTML = `<div class="chapter-eyebrow">ГЛАВА I ЗАВЕРШЕНА</div>
      <div class="chapter-title">«Пробуждение»</div>
      <div class="chapter-text">Корневой страж повержен, разлом затих, а вы получили ранг D и Сердце Рощи.
      Но ректор прав: раны мира не затягиваются сами. Ваша особенность — лишь первый отклик.
      Впереди — новые регионы, задания и тайны Эйларии. Свободное исследование открыто.</div>`;
    const b = document.createElement('button');
    b.className = 'btn primary'; b.textContent = 'Продолжить путь ➤';
    b.onclick = () => { AudioManager.sfx('ui'); this.close(); };
    panel.appendChild(b);
    this.overlay.appendChild(panel);
  }
}
export const UIManager = new UIManagerClass();
