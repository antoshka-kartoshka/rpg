import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { InventorySystem } from './InventorySystem.js';
import { ProgressionSystem } from './ProgressionSystem.js';

/** Торговля: атомарные покупка/продажа, проверка баланса, ранга и места. */
class EconomySystemClass {
  get gold() { return GameState.player.gold; }

  addGold(n) {
    GameState.player.gold = Math.max(0, GameState.player.gold + n);
    EventBus.emit(EV.GOLD_CHANGED, { gold: GameState.player.gold });
  }

  priceOf(shopId, itemId) {
    const shop = DB.shops[shopId];
    const s = shop?.stock.find((x) => x.itemId === itemId);
    return s?.price ?? DB.items[itemId]?.price ?? 0;
  }
  sellPrice(itemId) {
    const it = DB.items[itemId];
    if (!it || it.noSell || it.price <= 0) return 0;
    return Math.max(1, Math.floor(it.price * DB.balance.sellPricePct));
  }
  available(shopId, itemId) {
    const s = DB.shops[shopId]?.stock.find((x) => x.itemId === itemId);
    return s && (!s.minRank || ProgressionSystem.hasRank(s.minRank));
  }

  buy(shopId, itemId, qty = 1) {
    if (!this.available(shopId, itemId)) return { ok: false, msg: 'Недоступно на вашем ранге' };
    const price = this.priceOf(shopId, itemId) * qty;
    if (this.gold < price) return { ok: false, msg: 'Не хватает золота' };
    const it = DB.items[itemId];
    if ((it.stack ?? 1) === 1 && InventorySystem.list.length >= 40) return { ok: false, msg: 'Инвентарь переполнен' };
    this.addGold(-price);
    InventorySystem.add(itemId, qty);
    EventBus.emit(EV.SOUND, { name: 'coin' });
    return { ok: true, msg: `Куплено: ${it.name}` };
  }

  sell(itemId, qty = 1) {
    const it = DB.items[itemId];
    if (it?.noSell || it?.unique) return { ok: false, msg: 'Это нельзя продать' };
    if (!InventorySystem.has(itemId, qty)) return { ok: false, msg: 'Нет предмета' };
    const price = this.sellPrice(itemId) * qty;
    if (price <= 0) return { ok: false, msg: 'Не имеет цены' };
    InventorySystem.remove(itemId, qty);
    this.addGold(price);
    EventBus.emit(EV.SOUND, { name: 'coin' });
    return { ok: true, msg: `Продано за ${price} зол.` };
  }
}
export const EconomySystem = new EconomySystemClass();
