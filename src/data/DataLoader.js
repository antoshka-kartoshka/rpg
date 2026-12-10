import { validateAll } from './validators.js';

/**
 * Загрузчик игровых данных. Все JSON попадают в бандл через import.meta.glob,
 * поэтому игра полностью работает офлайн без сетевых запросов.
 */
const IS_VITE = typeof import.meta.env !== 'undefined';
const modules = IS_VITE ? import.meta.glob('../../data/**/*.json', { eager: true }) : {};

/** @type {Object<string, Object<string, any>>} реестры по категориям */
export const DB = {
  items: {}, spells: {}, enemies: {}, bosses: {}, npcs: {}, dialogues: {},
  quests: {}, recipes: {}, loot: {}, shops: {}, locations: {}, regions: {},
  progression: {}, balance: {}
};

export function loadData() {
  const errors = [];
  for (const [path, mod] of Object.entries(modules)) {
    const data = mod.default ?? mod;
    const m = path.match(/data\/([^/]+)\/([^/]+)\.json$/);
    if (!m) continue;
    const [, folder, file] = m;
    if (folder === 'progression' || folder === 'balance') {
      DB[folder] = data;
      continue;
    }
    if (!DB[folder]) { errors.push(`Неизвестная категория данных: ${folder}`); continue; }
    if (Array.isArray(data)) {
      for (const entry of data) {
        if (!entry.id) { errors.push(`${path}: запись без id`); continue; }
        DB[folder][entry.id] = entry;
      }
    } else if (data.id) {
      DB[folder][data.id] = data;
    } else {
      // словарь id -> запись (диалоги, локации)
      for (const [k, v] of Object.entries(data)) DB[folder][k] = { id: k, ...v };
    }
  }
  const vErrors = validateAll(DB);
  errors.push(...vErrors);
  if (errors.length) {
    const msg = 'Ошибки игровых данных:\n' + errors.join('\n');
    console.error(msg);
    throw new Error(msg);
  }
  return DB;
}

export const getItem = (id) => DB.items[id];
export const getSpell = (id) => DB.spells[id];
export const getEnemy = (id) => DB.enemies[id] ?? DB.bosses[id];
export const getNpc = (id) => DB.npcs[id];
export const getQuest = (id) => DB.quests[id];
export const getLocation = (id) => DB.locations[id];
