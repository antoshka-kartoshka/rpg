import { GameState, createInitialState } from '../core/GameState.js';
import { SceneManager } from '../core/SceneManager.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { QuestSystem } from '../systems/QuestSystem.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { EquipmentSystem } from '../systems/EquipmentSystem.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { buildPlayerTexture, Portraits } from '../core/AssetManager.js';
import { buildCharSheet } from '../art/characters.js';
import { buildPortrait } from '../art/portraits.js';
import { buildLook } from './look.js';
import { sceneKeyFor } from '../world/ZoneManager.js';
import { HAIR_OPTIONS, SKIN_OPTIONS } from '../art/palette.js';
import { DB } from '../data/DataLoader.js';
import { AudioManager } from '../audio/AudioManager.js';
import { UIManager } from './UIManager.js';
import { HUD } from './HUD.js';

/** Главное меню и создание персонажа (DOM). */
class MenuUIClass {
  constructor() { this.cc = { body: 0, hair: 2, skin: 0, spec: 'elementalist', name: '' }; }

  async showMainMenu() {
    document.getElementById('char-create').classList.add('hidden');
    const mm = document.getElementById('main-menu');
    mm.classList.remove('hidden');
    const has = await SaveSystem.hasAny();
    const cont = document.getElementById('mm-continue');
    cont.disabled = !has;
    const list = await SaveSystem.list();
    const auto = list.auto;
    document.getElementById('mm-continue-sub').textContent = auto ? `${auto.name} · ур.${auto.level} · ${auto.mapName}` : 'нет сохранения';
    document.getElementById('mm-new').onclick = () => { AudioManager.sfx('ui_open'); mm.classList.add('hidden'); SceneManager.game.scene.start('CharacterCreationScene'); };
    cont.onclick = async () => {
      AudioManager.sfx('ui_open');
      const r = await SaveSystem.load('auto');
      if (!r.ok) { UIManager.toast(r.msg, 'red'); return; }
      this.enterWorld(r.data, true);
    };
    document.getElementById('mm-load').onclick = () => { AudioManager.sfx('ui_open'); UIManager.openSaves('load'); };
    document.getElementById('mm-settings').onclick = () => { AudioManager.sfx('ui_open'); UIManager.openSettingsStandalone(); };
  }

  showCharCreate(scene) {
    this.scene = scene;
    document.getElementById('main-menu').classList.add('hidden');
    const cc = document.getElementById('char-create');
    cc.classList.remove('hidden');
    // образ
    const bodySeg = document.getElementById('cc-body');
    bodySeg.querySelectorAll('button').forEach((b) => {
      b.onclick = () => { this.cc.body = +b.dataset.v; bodySeg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); this.preview(); AudioManager.sfx('ui'); };
    });
    // волосы
    const hairWrap = document.getElementById('cc-hair');
    hairWrap.innerHTML = '';
    HAIR_OPTIONS.forEach((h, i) => {
      const s = document.createElement('div');
      s.className = 'swatch' + (i === this.cc.hair ? ' on' : '');
      s.style.background = `linear-gradient(160deg, ${h.color}, ${h.shade})`;
      s.onclick = () => { this.cc.hair = i; hairWrap.querySelectorAll('.swatch').forEach((x, j) => x.classList.toggle('on', j === i)); this.preview(); AudioManager.sfx('ui'); };
      hairWrap.appendChild(s);
    });
    // кожа
    const skinWrap = document.getElementById('cc-skin');
    skinWrap.innerHTML = '';
    SKIN_OPTIONS.forEach((sk, i) => {
      const s = document.createElement('div');
      s.className = 'swatch' + (i === this.cc.skin ? ' on' : '');
      s.style.background = `linear-gradient(160deg, ${sk.color}, ${sk.shade})`;
      s.onclick = () => { this.cc.skin = i; skinWrap.querySelectorAll('.swatch').forEach((x, j) => x.classList.toggle('on', j === i)); this.preview(); AudioManager.sfx('ui'); };
      skinWrap.appendChild(s);
    });
    // специализация
    const specWrap = document.getElementById('cc-spec');
    specWrap.innerHTML = '';
    for (const [id, sp] of Object.entries(DB.progression.specs)) {
      const card = document.createElement('div');
      card.className = 'spec-card' + (id === this.cc.spec ? ' on' : '');
      const bonus = Object.entries(sp.bonus).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join(', ');
      card.innerHTML = `<div class="spec-icon">${sp.icon}</div><div class="spec-info"><b>${sp.name}</b><span>${sp.desc}</span><em>${bonus}</em></div>`;
      card.onclick = () => { this.cc.spec = id; specWrap.querySelectorAll('.spec-card').forEach((x) => x.classList.toggle('on', x === card)); AudioManager.sfx('ui'); };
      specWrap.appendChild(card);
    }
    const nameInput = document.getElementById('cc-name');
    nameInput.value = this.cc.name;
    nameInput.oninput = () => { this.cc.name = nameInput.value; };
    document.getElementById('cc-start').onclick = () => this.startNew();
    document.getElementById('cc-back').onclick = () => { AudioManager.sfx('ui_close'); cc.classList.add('hidden'); SceneManager.game.scene.start('MainMenuScene'); };
    this.preview();
  }

  preview() {
    const look = buildLook(this.cc);
    const pc = document.getElementById('cc-portrait');
    const pctx = pc.getContext('2d'); pctx.clearRect(0, 0, 64, 64);
    pctx.drawImage(buildPortrait(look, 'player'), 0, 0, 64, 64);
    const sc = document.getElementById('cc-sprite');
    const sctx = sc.getContext('2d'); sctx.clearRect(0, 0, 32, 40);
    sctx.imageSmoothingEnabled = false;
    const sheet = buildCharSheet(look);
    sctx.drawImage(sheet, 0, 0, 16, 24, 4, 4, 24, 36);
  }

  startNew() {
    const name = (this.cc.name || '').trim() || 'Акира';
    const data = createInitialState();
    Object.assign(data.player, { name, body: this.cc.body, hair: this.cc.hair, skin: this.cc.skin, spec: this.cc.spec });
    GameState.replace(data);
    // стартовый набор
    InventorySystem.add('potion_hp_small', 2, true);
    InventorySystem.add('potion_mp_small', 1, true);
    InventorySystem.add('novice_wand', 1, true);
    InventorySystem.add('cloth_robe', 1, true);
    EquipmentSystem.equip('novice_wand');
    EquipmentSystem.equip('cloth_robe');
    const st = ProgressionSystem.getStats();
    GameState.player.hp = st.hp; GameState.player.mp = st.mp;
    QuestSystem.refreshAvailability();
    GameState.addJournal('Я прибыл в Люменхольм, чтобы учиться в Академии Астра.');
    this.enterWorld(data, false);
    AudioManager.sfx('quest');
  }

  enterWorld(data, fromSave) {
    const boot = SceneManager.game.scene.getScene('BootScene');
    const look = buildLook(data.player);
    buildPlayerTexture(boot, look);
    Portraits.cache.set('player', buildPortrait(look, 'player'));
    document.getElementById('char-create').classList.add('hidden');
    document.getElementById('main-menu').classList.add('hidden');
    UIManager.close();
    const map = data.player.pos.map || 'lumen_plaza';
    const spawn = fromSave ? '__saved' : 'start';
    const key = sceneKeyFor(map);
    SceneManager.game.scene.stop('PauseScene');
    if (SceneManager.world) SceneManager.game.scene.stop(SceneManager.world.scene.key);
    SceneManager.game.scene.start(key, { map, spawn });
    HUD.init(); HUD.show();
  }
}
export const MenuUI = new MenuUIClass();
