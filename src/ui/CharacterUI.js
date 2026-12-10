import { GameState } from '../core/GameState.js';
import { DB } from '../data/DataLoader.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { EquipmentSystem } from '../systems/EquipmentSystem.js';
import { SLOT_RU, CATEGORY_RU, RARITY } from '../config/constants.js';
import { el, iconCanvas, clear, STAT_RU, STAT_HELP } from './dom.js';
import { AudioManager } from '../audio/AudioManager.js';

/** Вкладка «Персонаж»: характеристики, очки развития, экипировка. */
export function renderCharacter(container, ctx) {
  clear(container);
  const p = GameState.player;
  const st = ProgressionSystem.getStats();
  const spec = DB.progression.specs[p.spec];
  container.appendChild(el('h3', '', `${p.name} · ${spec?.name ?? ''} · Уровень ${p.level}`));
  if (p.statPoints > 0) {
    container.appendChild(el('div', 'points-banner', `Свободных очков развития: ${p.statPoints} — распределите их`));
  }
  const grid = el('div', 'char-grid');
  // характеристики
  const left = el('div');
  left.appendChild(el('h3', '', 'Характеристики'));
  for (const key of ['hp', 'mp', 'atk', 'matk', 'def', 'mdef', 'spd', 'crit', 'luck']) {
    const bonus = st.equipBonus?.[key] ?? 0;
    const row = el('div', 'stat-row');
    row.innerHTML = `<span class="stat-help" title="${STAT_HELP[key]}">?</span><span class="sn">${STAT_RU[key]}</span><span class="sv">${st[key]}${bonus ? `<span class="bonus">+${bonus}</span>` : ''}</span>`;
    left.appendChild(row);
  }
  // очки
  left.appendChild(el('h3', '', 'Развитие'));
  for (const [stat, label] of Object.entries(DB.progression.allocationRu)) {
    const row = el('div', 'stat-row');
    const eff = Object.entries(DB.progression.allocation[stat]).map(([k, v]) => `+${v} ${STAT_RU[k] ?? k}`).join(', ');
    row.innerHTML = `<span class="sn" title="${eff}">${label} <small style="color:var(--muted2)">(${p.allocated[stat] ?? 0})</small></span>`;
    const plus = el('button', 'stat-plus', '+');
    plus.disabled = p.statPoints <= 0;
    plus.onclick = () => { if (ProgressionSystem.allocate(stat)) { AudioManager.sfx('ui'); ctx.refresh(); } };
    row.appendChild(plus);
    left.appendChild(row);
  }
  grid.appendChild(left);
  // экипировка
  const right = el('div');
  right.appendChild(el('h3', '', 'Экипировка'));
  const eq = el('div', 'equip-grid');
  for (const [slot, label] of Object.entries(SLOT_RU)) {
    const itemId = GameState.data.equipment[slot];
    const it = itemId ? DB.items[itemId] : null;
    const cell = el('div', 'equip-slot' + (it ? '' : ' empty'));
    const ic = el('div', 'es-icon');
    if (it) ic.appendChild(iconCanvas(it.icon, 30));
    cell.appendChild(ic);
    cell.appendChild(el('div', '', `<div class="es-slot">${label}</div><div class="es-name ${it ? 'rar-' + it.rarity : ''}">${it ? it.name : 'пусто'}</div>`));
    if (it) {
      cell.title = 'Снять';
      cell.onclick = () => { EquipmentSystem.unequip(slot); AudioManager.sfx('ui_close'); ctx.refresh(); };
    }
    eq.appendChild(cell);
  }
  right.appendChild(eq);
  right.appendChild(el('h3', '', 'Опыт'));
  const need = ProgressionSystem.xpNeeded(p.level);
  right.appendChild(el('div', 'stat-row', `<span class="sn">До уровня ${p.level + 1}</span><span class="sv">${p.xp}/${need}</span>`));
  right.appendChild(el('div', 'stat-row', `<span class="sn">Золото</span><span class="sv" style="color:var(--gold-hi)">${p.gold}</span>`));
  grid.appendChild(right);
  container.appendChild(grid);
}
