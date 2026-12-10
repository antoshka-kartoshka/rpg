import { Icons } from '../core/AssetManager.js';

/** Мелкие DOM-помощники для панелей интерфейса. */
export function el(tag, cls = '', html = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}
export function iconCanvas(type, size = 32) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(Icons.get(type), 0, 0, size, size);
  return c;
}
export function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
export const STAT_RU = { hp: 'Здоровье', mp: 'Мана', atk: 'Атака', matk: 'Маг. атака', def: 'Защита', mdef: 'Маг. защита', spd: 'Скорость', crit: 'Крит %', luck: 'Удача' };
export const STAT_HELP = {
  hp: 'Запас здоровья. При нуле вы падаете и теряете часть золота.',
  mp: 'Мана для заклинаний. Восстанавливается со временем.',
  atk: 'Физический урон оружием и кулаками.',
  matk: 'Сила заклинаний. Растёт от интеллекта и фокусов.',
  def: 'Снижает физический урон.',
  mdef: 'Снижает магический урон.',
  spd: 'Скорость передвижения.',
  crit: 'Шанс критического удара (×1.6 урона).',
  luck: 'Влияет на шанс редкой добычи.'
};
