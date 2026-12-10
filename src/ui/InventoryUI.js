import { GameState } from '../core/GameState.js';
import { DB } from '../data/DataLoader.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { EquipmentSystem } from '../systems/EquipmentSystem.js';
import { CATEGORY_RU, RARITY, RARITY_COLOR } from '../config/constants.js';
import { el, iconCanvas, clear } from './dom.js';
import { AudioManager } from '../audio/AudioManager.js';

let filter = 'all', sortMode = 'category', selected = null;
const FILTERS = [['all', 'Все'], ['potion', 'Зелья'], ['equip', 'Снаряжение'], ['material', 'Материалы'], ['quest', 'Квестовые']];

function matches(it) {
  if (filter === 'all') return true;
  if (filter === 'equip') return ['weapon', 'focus', 'armor', 'accessory'].includes(it.category);
  return it.category === filter;
}

/** Вкладка «Инвентарь». */
export function renderInventory(container, ctx) {
  clear(container);
  const bar = el('div', 'inv-toolbar');
  for (const [id, label] of FILTERS) {
    const b = el('button', 'inv-filter' + (filter === id ? ' on' : ''), label);
    b.onclick = () => { filter = id; AudioManager.sfx('ui'); ctx.refresh(); };
    bar.appendChild(b);
  }
  const sort = el('select', 'inv-sort');
  for (const [v, l] of [['category', 'По типу'], ['rarity', 'По редкости'], ['name', 'По имени']]) {
    const o = el('option', '', l); o.value = v; if (v === sortMode) o.selected = true; sort.appendChild(o);
  }
  sort.onchange = () => { sortMode = sort.value; InventorySystem.sort(sortMode); ctx.refresh(); };
  bar.appendChild(sort);
  container.appendChild(bar);

  const grid = el('div', 'inv-grid');
  const items = GameState.data.inventory.filter((s) => matches(DB.items[s.itemId]));
  if (!items.length) grid.appendChild(el('div', '', '<span style="color:var(--muted2)">Пусто. Собирайте травы, добывайте трофеи, покупайте зелья.</span>'));
  for (const s of items) {
    const it = DB.items[s.itemId];
    const cell = el('div', `inv-cell rarity-${it.rarity}` + (selected === s.itemId ? ' sel' : ''));
    cell.appendChild(iconCanvas(it.icon, 40));
    if (s.qty > 1) cell.appendChild(el('span', 'ic-count', s.qty));
    if (EquipmentSystem.isEquipped(s.itemId)) cell.appendChild(el('span', 'ic-eq', '✔'));
    cell.title = it.name;
    cell.onclick = () => { selected = s.itemId; AudioManager.sfx('ui'); ctx.refresh(); };
    grid.appendChild(cell);
  }
  container.appendChild(grid);

  if (selected && InventorySystem.has(selected)) {
    const it = DB.items[selected];
    const d = el('div', 'item-detail');
    d.appendChild(el('div', '', `<span class="id-name rar-${it.rarity}">${it.name}</span><span class="id-cat">${CATEGORY_RU[it.category]} · ${RARITY[it.rarity]}</span>`));
    d.appendChild(el('div', 'id-desc', it.desc));
    if (it.stats) d.appendChild(el('div', 'id-stats', Object.entries(it.stats).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join(' · ')));
    if (it.effect?.hp) d.appendChild(el('div', 'id-stats', `Восстанавливает ${it.effect.hp} HP`));
    if (it.effect?.mp) d.appendChild(el('div', 'id-stats', `Восстанавливает ${it.effect.mp} MP`));
    const actions = el('div', 'id-actions');
    if (it.category === 'potion') {
      const b = el('button', 'btn small primary', 'Использовать');
      b.onclick = () => { InventorySystem.use(selected); AudioManager.sfx('potion'); ctx.refresh(); };
      actions.appendChild(b);
    }
    if (EquipmentSystem.canEquip(selected)) {
      const b = el('button', 'btn small', EquipmentSystem.isEquipped(selected) ? 'Снять' : 'Экипировать');
      b.onclick = () => {
        if (EquipmentSystem.isEquipped(selected)) EquipmentSystem.unequip(it.slot);
        else EquipmentSystem.equip(selected);
        AudioManager.sfx('ui'); ctx.refresh();
      };
      actions.appendChild(b);
    }
    if (!it.unique && it.category !== 'quest') {
      const b = el('button', 'btn small danger', 'Выбросить');
      b.onclick = () => { InventorySystem.drop(selected, 1); selected = null; AudioManager.sfx('ui_close'); ctx.refresh(); };
      actions.appendChild(b);
    }
    d.appendChild(actions);
    container.appendChild(d);
  }
}
