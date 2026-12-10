import { GameState } from '../core/GameState.js';
import { DB } from '../data/DataLoader.js';
import { MagicSystem } from '../systems/MagicSystem.js';
import { ELEMENT_RU } from '../config/constants.js';
import { el, iconCanvas, clear } from './dom.js';
import { AudioManager } from '../audio/AudioManager.js';

/** Вкладка «Магия»: изученные заклинания, слоты, ветки развития. */
export function renderSpells(container, ctx) {
  clear(container);
  container.appendChild(el('h3', '', 'Быстрые слоты'));
  const slots = GameState.data.spells.slots;
  const slotRow = el('div', '', `<div style="display:flex;gap:14px;margin-bottom:8px">
    <div class="stat-row" style="flex:1"><span class="sn">Слот I (клавиша 1)</span><span class="sv elem-${DB.spells[slots.spell1]?.element ?? 'none'}">${DB.spells[slots.spell1]?.name ?? '—'}</span></div>
    <div class="stat-row" style="flex:1"><span class="sn">Слот II (клавиша 2)</span><span class="sv elem-${DB.spells[slots.spell2]?.element ?? 'none'}">${DB.spells[slots.spell2]?.name ?? '—'}</span></div></div>`);
  container.appendChild(slotRow);
  container.appendChild(el('h3', '', 'Гримуар'));
  const grid = el('div', 'spell-grid');
  for (const sp of Object.values(DB.spells)) {
    const learned = MagicSystem.has(sp.id);
    const card = el('div', 'spell-card' + (learned ? '' : ' locked'));
    const ic = el('div', 'sc-icon'); ic.appendChild(iconCanvas(learned ? sp.icon : 'sp_locked', 36));
    card.appendChild(ic);
    const info = el('div');
    info.appendChild(el('b', `elem-${sp.element}`, sp.name));
    info.appendChild(el('div', 'sc-meta', `${ELEMENT_RU[sp.element]} · ${sp.manaCost} MP · ${sp.cooldown}с`));
    info.appendChild(el('div', 'sc-desc', learned ? sp.desc : `🔒 ${sp.learnHint}`));
    if (learned) {
      const act = el('div', 'sc-actions');
      for (const [slot, label] of [['spell1', 'В слот I'], ['spell2', 'В слот II']]) {
        const b = el('button', 'btn small' + (slots[slot] === sp.id ? ' primary' : ''), label);
        b.onclick = () => { MagicSystem.assign(sp.id, slot); AudioManager.sfx('ui'); ctx.refresh(); };
        act.appendChild(b);
      }
      info.appendChild(act);
    }
    card.appendChild(info);
    grid.appendChild(card);
  }
  container.appendChild(grid);
  container.appendChild(el('h3', '', 'Знания академии'));
  const kn = GameState.data.knowledge;
  const KN_RU = { basics: 'Основы магии', elemental: 'Стихии', alchemy: 'Алхимия', theory: 'Маг. теория', practice: 'Практика', monsterology: 'Монстроведение' };
  const kgrid = el('div', 'char-grid');
  for (const [k, label] of Object.entries(KN_RU)) {
    kgrid.appendChild(el('div', 'stat-row', `<span class="sn">${label}</span><span class="sv">${kn[k] ?? 0}</span>`));
  }
  container.appendChild(kgrid);
}
