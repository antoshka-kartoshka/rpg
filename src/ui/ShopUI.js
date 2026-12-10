import { DB } from '../data/DataLoader.js';
import { GameState } from '../core/GameState.js';
import { EconomySystem } from '../systems/EconomySystem.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { el, iconCanvas, clear } from './dom.js';
import { AudioManager } from '../audio/AudioManager.js';

let tab = 'buy';

/** Торговое окно: покупка/продажа, атомарные операции. */
export function renderShop(container, ctx) {
  clear(container);
  const shop = DB.shops[ctx.shopId];
  if (!shop) { container.appendChild(el('div', '', 'Магазин закрыт.')); return; }
  container.appendChild(el('div', 'shop-gold-line', `🪙 Ваше золото: ${GameState.player.gold}`));
  const tabs = el('div', 'shop-tabs');
  for (const [id, label] of [['buy', 'Купить'], ['sell', 'Продать']]) {
    const b = el('button', 'inv-filter' + (tab === id ? ' on' : ''), label);
    b.onclick = () => { tab = id; AudioManager.sfx('ui'); ctx.refresh(); };
    tabs.appendChild(b);
  }
  container.appendChild(tabs);
  container.appendChild(el('h3', '', shop.name));
  const list = el('div', 'shop-list');
  if (tab === 'buy') {
    for (const s of shop.stock) {
      const it = DB.items[s.itemId];
      const avail = EconomySystem.available(ctx.shopId, s.itemId);
      const afford = EconomySystem.gold >= s.price;
      const row = el('div', 'shop-row' + (!avail || !afford ? ' cant' : ''));
      row.appendChild(iconCanvas(it.icon, 32));
      row.appendChild(el('div', 'sr-name', `${it.name}<small>${avail ? (it.desc.slice(0, 48) + '…') : 'Нужен ранг ' + s.minRank}</small>`));
      row.appendChild(el('div', 'sr-price', `${s.price} 🪙`));
      row.onclick = () => {
        const r = EconomySystem.buy(ctx.shopId, s.itemId, 1);
        ctx.toast(r.msg, r.ok ? 'green' : 'red');
        if (r.ok) ctx.refresh(); else AudioManager.sfx('error');
      };
      list.appendChild(row);
    }
  } else {
    const sellable = GameState.data.inventory.filter((s) => {
      const it = DB.items[s.itemId];
      return it && !it.noSell && !it.unique && it.price > 0;
    });
    if (!sellable.length) list.appendChild(el('div', '', '<span style="color:var(--muted2)">Нечего продавать. Материалы и трофеи можно сбыть торговцам.</span>'));
    for (const s of sellable) {
      const it = DB.items[s.itemId];
      const price = EconomySystem.sellPrice(s.itemId);
      const row = el('div', 'shop-row');
      row.appendChild(iconCanvas(it.icon, 32));
      row.appendChild(el('div', 'sr-name', `${it.name} ×${s.qty}<small>продажа: ${price} 🪙 за шт.</small>`));
      row.appendChild(el('div', 'sr-price', `+${price} 🪙`));
      row.onclick = () => {
        const r = EconomySystem.sell(s.itemId, 1);
        ctx.toast(r.msg, r.ok ? 'green' : 'red');
        if (r.ok) ctx.refresh();
      };
      list.appendChild(row);
    }
  }
  container.appendChild(list);
}
