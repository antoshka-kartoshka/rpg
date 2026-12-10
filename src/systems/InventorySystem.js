import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';

/** Инвентарь: стеки, добавление/удаление, использование. Не знает о UI торговли. */
class InventorySystemClass {
  get list() { return GameState.data.inventory; }

  count(itemId) {
    return this.list.filter((s) => s.itemId === itemId).reduce((a, s) => a + s.qty, 0);
  }
  has(itemId, qty = 1) { return this.count(itemId) >= qty; }

  /** @returns {number} сколько реально добавлено */
  add(itemId, qty = 1, silent = false) {
    const it = DB.items[itemId];
    if (!it || qty <= 0) return 0;
    const max = it.stack ?? 1;
    let left = qty;
    if (max > 1) {
      for (const s of this.list) {
        if (s.itemId === itemId && s.qty < max) {
          const take = Math.min(max - s.qty, left);
          s.qty += take; left -= take;
          if (left <= 0) break;
        }
      }
    }
    while (left > 0) {
      const take = Math.min(max, left);
      this.list.push({ itemId, qty: take });
      left -= take;
    }
    if (!silent) {
      EventBus.emit(EV.INVENTORY_CHANGED);
      EventBus.emit(EV.ITEM_COLLECTED, { itemId, qty });
    }
    return qty;
  }

  remove(itemId, qty = 1) {
    if (!this.has(itemId, qty)) return false;
    let left = qty;
    for (let i = this.list.length - 1; i >= 0 && left > 0; i--) {
      const s = this.list[i];
      if (s.itemId !== itemId) continue;
      const take = Math.min(s.qty, left);
      s.qty -= take; left -= take;
      if (s.qty <= 0) this.list.splice(i, 1);
    }
    EventBus.emit(EV.INVENTORY_CHANGED);
    return true;
  }

  /** Использование расходника. Эффект применяет боевая система через событие. */
  use(itemId) {
    const it = DB.items[itemId];
    if (!it || it.category !== 'potion' || !this.has(itemId)) return false;
    this.remove(itemId, 1);
    EventBus.emit(EV.ITEM_USED, { itemId, effect: it.effect });
    return true;
  }

  drop(itemId, qty = 1) {
    const it = DB.items[itemId];
    if (it?.unique || it?.category === 'quest') return false;
    return this.remove(itemId, qty);
  }

  sort(mode = 'category') {
    const order = { weapon: 0, focus: 1, armor: 2, accessory: 3, potion: 4, material: 5, artifact: 6, book: 7, quest: 8 };
    this.list.sort((a, b) => {
      const ia = DB.items[a.itemId], ib = DB.items[b.itemId];
      if (mode === 'rarity') return (ib?.rarity ?? 0) - (ia?.rarity ?? 0);
      if (mode === 'name') return (ia?.name ?? '').localeCompare(ib?.name ?? '', 'ru');
      return (order[ia?.category] ?? 9) - (order[ib?.category] ?? 9);
    });
    EventBus.emit(EV.INVENTORY_CHANGED);
  }
}
export const InventorySystem = new InventorySystemClass();
