import { GameState } from '../core/GameState.js';
import { DB } from '../data/DataLoader.js';
import { QuestSystem } from '../systems/QuestSystem.js';
import { QUEST_STATE } from '../config/constants.js';
import { el, clear } from './dom.js';
import { AudioManager } from '../audio/AudioManager.js';

const CAT_RU = { main: 'Сюжет', guild: 'Гильдия', academy: 'Академия', personal: 'Личное' };
const STATE_RU = { active: 'В процессе', ready: 'Готово к сдаче', completed: 'Выполнено', available: 'Доступно', locked: 'Закрыто' };

function questCard(id, qs, ctx, showAccept = false) {
  const q = DB.quests[id];
  const card = el('div', `quest-item ${q.category === 'main' ? 'main' : ''} ${qs.state === 'completed' ? 'done' : ''}`);
  card.appendChild(el('div', 'qi-title', `${q.title}<span class="qi-cat">${CAT_RU[q.category] ?? q.category}</span><span class="qi-cat">${STATE_RU[qs.state]}</span>`));
  card.appendChild(el('div', 'qi-desc', q.details ?? q.desc));
  if (qs.state !== 'completed') {
    const obj = el('div', 'qi-obj');
    q.objectives.forEach((o, i) => {
      const cur = qs.progress[i] ?? 0, req = o.required ?? 1;
      const done = cur >= req;
      obj.appendChild(el('div', 'obj' + (done ? ' done' : ''), `<span class="ob-mark">${done ? '✔' : '○'}</span>${o.text} ${o.type !== 'flag' ? `<b>${cur}/${req}</b>` : ''}`));
    });
    card.appendChild(obj);
  }
  const r = q.rewards ?? {};
  const rw = [r.gold ? `${r.gold} зол.` : '', r.xp ? `${r.xp} опыта` : '', ...(r.items ?? []).map((i) => DB.items[i.id ?? i.itemId]?.name)].filter(Boolean).join(' · ');
  if (rw) card.appendChild(el('div', 'qi-reward', `Награда: ${rw}`));
  if (showAccept && qs.state === 'available') {
    const b = el('button', 'btn small primary', 'Принять поручение');
    b.style.marginTop = '8px';
    b.onclick = () => { QuestSystem.start(id); AudioManager.sfx('quest'); ctx.refresh(); };
    card.appendChild(b);
  }
  return card;
}

/** Вкладка «Квесты». */
export function renderQuests(container, ctx) {
  clear(container);
  const groups = [['active', 'Активные'], ['ready', 'Готово к сдаче'], ['available', 'Доступные'], ['completed', 'Выполненные']];
  let any = false;
  for (const [state, title] of groups) {
    const ids = Object.entries(GameState.quests).filter(([, q]) => q.state === state).map(([id]) => id);
    if (!ids.length) continue;
    any = true;
    container.appendChild(el('h3', '', title));
    for (const id of ids) container.appendChild(questCard(id, GameState.quests[id], ctx, state === 'available'));
  }
  if (!any) container.appendChild(el('div', '', '<span style="color:var(--muted2)">Заданий пока нет. Поговорите с жителями города.</span>'));
}

/** Доска заданий гильдии. */
export function renderBoard(container, ctx) {
  clear(container);
  container.appendChild(el('div', 'qi-desc', 'Поручения гильдии. Принимайте те, что по силам вашему рангу. Награда выдаётся по выполнении.'));
  const ids = Object.keys(DB.quests).filter((id) => {
    const q = DB.quests[id];
    const st = QuestSystem.state(id);
    return (q.giver === 'board' || q.category === 'guild') && (st === 'available' || st === 'active' || st === 'ready');
  });
  if (!ids.length) container.appendChild(el('div', '', '<span style="color:var(--muted2)">Доска пуста. Зарегистрируйтесь в гильдии и продвигайтесь по сюжету.</span>'));
  for (const id of ids) container.appendChild(questCard(id, GameState.quests[id] ?? { state: 'available', progress: [] }, ctx, true));
}
