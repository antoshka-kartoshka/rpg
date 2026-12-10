import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { InventorySystem } from './InventorySystem.js';
import { ProgressionSystem } from './ProgressionSystem.js';

/** Экипировка: слоты, бонусы. Бонусы учитываются в ProgressionSystem.getStats. */
class EquipmentSystemClass {
  get slots() { return GameState.data.equipment; }

  canEquip(itemId) {
    const it = DB.items[itemId];
    return it && ['weapon', 'focus', 'armor', 'accessory'].includes(it.category) && it.slot;
  }

  equip(itemId) {
    const it = DB.items[itemId];
    if (!this.canEquip(itemId) || !InventorySystem.has(itemId)) return false;
    const slot = it.slot;
    const prev = this.slots[slot];
    InventorySystem.remove(itemId, 1);
    if (prev) InventorySystem.add(prev, 1, true);
    this.slots[slot] = itemId;
    this.clampVitals();
    EventBus.emit(EV.EQUIPMENT_CHANGED);
    EventBus.emit(EV.INVENTORY_CHANGED);
    EventBus.emit(EV.STATS_CHANGED);
    return true;
  }

  unequip(slot) {
    const itemId = this.slots[slot];
    if (!itemId) return false;
    this.slots[slot] = null;
    InventorySystem.add(itemId, 1, true);
    this.clampVitals();
    EventBus.emit(EV.EQUIPMENT_CHANGED);
    EventBus.emit(EV.INVENTORY_CHANGED);
    EventBus.emit(EV.STATS_CHANGED);
    return true;
  }

  clampVitals() {
    const st = ProgressionSystem.getStats();
    const p = GameState.player;
    p.hp = Math.min(p.hp, st.hp);
    p.mp = Math.min(p.mp, st.mp);
  }

  isEquipped(itemId) { return Object.values(this.slots).includes(itemId); }
}
export const EquipmentSystem = new EquipmentSystemClass();
