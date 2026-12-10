import { GameState } from '../core/GameState.js';
import { DB } from '../data/DataLoader.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { RelationshipSystem } from '../systems/RelationshipSystem.js';
import { Portraits } from '../core/AssetManager.js';
import { NPC_LOOKS } from '../art/characters.js';
import { formatTime } from '../utils/MathUtils.js';
import { el, clear } from './dom.js';

/** Вкладка «Репутация»: ранг гильдии, репутация, знания. */
export function renderReputation(container, ctx) {
  clear(container);
  const rep = GameState.data.reputation;
  const rankDef = DB.progression.ranks[rep.guildRank];
  const head = el('div', '', `<div style="display:flex;gap:16px;align-items:center;margin-bottom:14px">
    <div class="rank-badge">${rep.guildRank}</div>
    <div><div style="font-family:var(--font-display);font-size:18px;color:var(--gold-hi)">${rankDef?.name ?? ''}</div>
    <div style="color:var(--muted);font-size:13px">Гильдия приключенцев · очки гильдии: ${rep.guildPoints}</div></div></div>`);
  container.appendChild(head);
  const prog = ProgressionSystem.rankProgress();
  if (!prog.max) {
    container.appendChild(el('h3', '', `До ранга ${prog.next}`));
    const mk = (label, cur, req) => {
      const pct = Math.min(100, cur / req * 100);
      return el('div', '', `<div class="stat-row"><span class="sn">${label}</span><span class="sv">${cur}/${req}</span></div><div class="rep-bar"><div class="fill" style="width:${pct}%"></div></div>`);
    };
    container.appendChild(mk('Выполнено заданий', prog.quests, prog.questsReq));
    container.appendChild(mk('Очки гильдии', prog.points, prog.pointsReq));
    if (prog.flag) container.appendChild(el('div', 'stat-row', `<span class="sn">Особое испытание</span><span class="sv" style="color:${prog.flagOk ? 'var(--green)' : 'var(--muted2)'}">${prog.flagOk ? '✔ выполнено' : 'не выполнено'}</span>`));
    container.appendChild(el('div', 'qi-desc', prog.ready ? 'Требования выполнены! Поговорите с Родериком для повышения.' : 'Повышение ранга требует заданий, репутации и испытаний — не только опыта.'));
  } else {
    container.appendChild(el('div', 'qi-desc', 'Вы достигли вершины гильдии. Легенда Эйларии.'));
  }
  container.appendChild(el('h3', '', 'Репутация'));
  container.appendChild(el('div', 'stat-row', `<span class="sn">Академия Астра</span><span class="sv">${rep.academy}</span>`));
  container.appendChild(el('div', 'rep-bar', `<div class="fill" style="width:${Math.min(100, rep.academy)}%"></div>`));
  container.appendChild(el('div', 'stat-row', `<span class="sn">Гильдия</span><span class="sv">${rep.guild}</span>`));
  container.appendChild(el('div', 'rep-bar', `<div class="fill" style="width:${Math.min(100, rep.guild)}%"></div>`));
}

/** Вкладка «Отношения». */
export function renderRelationships(container, ctx) {
  clear(container);
  container.appendChild(el('div', 'qi-desc', 'Отношения меняются от диалогов, помощи и решений. Точные числа скрыты — доверие зарабатывается делами.'));
  for (const { npc, tier } of RelationshipSystem.all()) {
    const row = el('div', 'rel-row');
    const c = document.createElement('canvas'); c.width = 42; c.height = 42;
    c.getContext('2d').drawImage(Portraits.get(npc.look, NPC_LOOKS[npc.look], npc.look), 0, 0, 42, 42);
    row.appendChild(c);
    row.appendChild(el('div', '', `<div class="rr-name">${npc.name}</div><div class="rr-role">${npc.roleRu}</div>`));
    row.appendChild(el('div', 'rr-tier', tier.label));
    row.querySelector('.rr-tier').style.color = tier.color;
    row.querySelector('.rr-tier').style.borderColor = tier.color + '66';
    container.appendChild(row);
  }
}

/** Вкладка «Журнал». */
export function renderJournal(container, ctx) {
  clear(container);
  const j = GameState.data.journal;
  if (!j.length) container.appendChild(el('div', '', '<span style="color:var(--muted2)">Журнал пуст. Ваши приключения будут записаны здесь.</span>'));
  for (const e of j) {
    container.appendChild(el('div', 'journal-entry', `<div class="je-time">День ${e.day} · ${formatTime(e.minutes)}</div><div class="je-text">${e.text}</div>`));
  }
}
