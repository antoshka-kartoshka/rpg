import { GameState, createInitialState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV, SAVE_VERSION, GAME_VERSION } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { QuestSystem } from './QuestSystem.js';
import { ExplorationSystem } from './ExplorationSystem.js';
import { WorldTimeSystem } from './WorldTimeSystem.js';

/**
 * Сохранения в IndexedDB: слоты, автосохранение, экспорт/импорт,
 * версионирование и миграции. Только сериализуемые данные, без Phaser-объектов.
 */
const DB_NAME = 'eilaria_rpg';
const STORE = 'saves';
const SLOTS = ['auto', '1', '2', '3'];

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) { reject(new Error('IndexedDB недоступен')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'slot' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx(mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    const out = fn(store);
    t.oncomplete = () => { db.close(); resolve(out?.result !== undefined ? out.result : out); };
    t.onerror = () => { db.close(); reject(t.error); };
  });
}

/** Миграции формата сохранения. */
function migrate(data) {
  let v = data.version ?? 0;
  if (v < 1) {
    data.version = 1;
    data.world ??= createInitialState().world;
    data.recipes ??= ['potion_hp_small'];
    data.knowledge ??= createInitialState().knowledge;
    data.cooldowns ??= {};
    v = 1;
  }
  // будущие миграции: if (v < 2) {...}
  data.version = SAVE_VERSION;
  return data;
}

function validate(data) {
  if (!data || typeof data !== 'object') return 'Пустое сохранение';
  if (!data.player || typeof data.player.level !== 'number') return 'Повреждён профиль персонажа';
  if (!Array.isArray(data.inventory)) return 'Повреждён инвентарь';
  if (!data.quests || !data.world) return 'Повреждено состояние мира';
  return null;
}

class SaveSystemClass {
  constructor() {
    this._autosaveTimer = null;
    EventBus.on(EV.SAVE_DONE, (p) => { if (p?.request) this.requestAutosave(); });
  }

  meta() {
    const p = GameState.player;
    return {
      slot: null, name: p.name, level: p.level, spec: p.spec,
      map: p.pos.map, mapName: DB.locations[p.pos.map]?.short ?? p.pos.map,
      rank: GameState.data.reputation.guildRank,
      playtime: Math.floor(GameState.data.playtime), savedAt: Date.now(),
      version: SAVE_VERSION, gameVersion: GAME_VERSION,
      day: GameState.time.day
    };
  }

  async save(slot) {
    if (!GameState.started) return { ok: false, msg: 'Игра не начата' };
    const payload = { slot, meta: this.meta(), data: GameState.serialize() };
    payload.meta.slot = slot;
    try {
      await tx('readwrite', (s) => s.put(payload));
      EventBus.emit(EV.SAVE_DONE, { slot });
      EventBus.emit(EV.SOUND, { name: 'save' });
      return { ok: true };
    } catch (e) {
      console.error('Save failed', e);
      EventBus.emit(EV.SAVE_FAILED, { msg: e.message });
      EventBus.emit(EV.TOAST, { text: 'Не удалось сохранить: ' + e.message, kind: 'red' });
      return { ok: false, msg: e.message };
    }
  }

  async load(slot) {
    try {
      const rec = await tx('readonly', (s) => s.get(slot));
      if (!rec) return { ok: false, msg: 'Слот пуст' };
      const err = validate(rec.data);
      if (err) return { ok: false, msg: err };
      const data = migrate(rec.data);
      GameState.replace(data);
      ExplorationSystem.clearCache();
      WorldTimeSystem.sync();
      QuestSystem.refreshAvailability();
      EventBus.emit(EV.STATS_CHANGED);
      return { ok: true, data };
    } catch (e) {
      return { ok: false, msg: e.message };
    }
  }

  async list() {
    try {
      const all = await tx('readonly', (s) => s.getAll());
      const map = {};
      for (const r of all ?? []) map[r.slot] = r.meta;
      return map;
    } catch { return {}; }
  }

  async remove(slot) {
    try { await tx('readwrite', (s) => s.delete(slot)); return { ok: true }; }
    catch (e) { return { ok: false, msg: e.message }; }
  }

  async hasAny() {
    const l = await this.list();
    return Object.keys(l).length > 0;
  }

  requestAutosave() {
    if (this._autosaveTimer) return;
    this._autosaveTimer = setTimeout(async () => {
      this._autosaveTimer = null;
      const r = await this.save('auto');
      if (r.ok) EventBus.emit(EV.TOAST, { text: 'Игра сохранена', kind: 'cyan', icon: '💾' });
    }, 1200);
  }

  async exportJSON(slot) {
    const rec = await tx('readonly', (s) => s.get(slot));
    if (!rec) return null;
    return JSON.stringify(rec, null, 2);
  }

  async importJSON(text, slot = '1') {
    try {
      const rec = JSON.parse(text);
      const data = rec.data ?? rec;
      const err = validate(data);
      if (err) return { ok: false, msg: err };
      const payload = { slot, meta: { ...this.metaFrom(data), slot }, data: migrate(data) };
      await tx('readwrite', (s) => s.put(payload));
      return { ok: true };
    } catch (e) { return { ok: false, msg: 'Неверный JSON: ' + e.message }; }
  }
  metaFrom(data) {
    const p = data.player;
    return { name: p.name, level: p.level, map: p.pos.map, mapName: DB.locations[p.pos.map]?.short ?? p.pos.map, rank: data.reputation?.guildRank ?? 'E', playtime: data.playtime ?? 0, savedAt: Date.now(), version: SAVE_VERSION, day: data.time?.day ?? 1 };
  }
}
export const SaveSystem = new SaveSystemClass();
export { SLOTS, migrate, validate };
