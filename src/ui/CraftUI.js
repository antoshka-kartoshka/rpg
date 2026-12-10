import { DB } from '../data/DataLoader.js';
import { CraftingSystem } from '../systems/CraftingSystem.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { el, iconCanvas, clear } from './dom.js';
import { AudioManager } from '../audio/AudioManager.js';

/** Вкладка «Ремесло»: варка зелий по изученным рецептам. */
export function renderCraft(container, ctx) {
  clear(container);
  container.appendChild(el('div', 'qi-desc', 'Алхимия: комбинируйте компоненты по изученным рецептам. Новые рецепты открываются у Нерис и за знания алхимии.'));
  const recipes = CraftingSystem.knownRecipes();
  if (!recipes.length) container.appendChild(el('div', '', '<span style="color:var(--muted2)">Рецептов пока нет. Поговорите с Нерис об алхимии.</span>'));
  for (const r of recipes) {
    const can = CraftingSystem.canCraft(r.id);
    const card = el('div', 'quest-item');
    const head = el('div', 'qi-title');
    head.appendChild(iconCanvas(DB.items[r.result].icon, 24));
    head.appendChild(el('span', '', `${r.name} ×${r.qty ?? 1}`));
    card.appendChild(head);
    card.appendChild(el('div', 'qi-desc', r.desc));
    const comps = el('div', 'qi-obj');
    for (const c of r.components) {
      const have = InventorySystem.count(c.itemId);
      const ok = have >= c.qty;
      comps.appendChild(el('div', 'obj' + (ok ? ' done' : ''), `<span class="ob-mark">${ok ? '✔' : '○'}</span>${DB.items[c.itemId].name} <b>${have}/${c.qty}</b>`));
    }
    card.appendChild(comps);
    const b = el('button', 'btn small primary', 'Сварить');
    b.style.marginTop = '8px'; b.disabled = !can;
    b.onclick = () => { const res = CraftingSystem.craft(r.id); ctx.toast(res.msg, res.ok ? 'green' : 'red'); if (res.ok) ctx.refresh(); };
    card.appendChild(b);
    container.appendChild(card);
  }
}
