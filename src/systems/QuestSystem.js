import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV, QUEST_STATE } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { InventorySystem } from './InventorySystem.js';
import { EconomySystem } from './EconomySystem.js';
import { ProgressionSystem } from './ProgressionSystem.js';

/**
 * Квесты: состояния, цели, прогресс через события, награды (однократно).
 * Не управляет UI и NPC напрямую — только событиями.
 */
class QuestSystemClass {
  constructor() {
    const on = (ev, fn) => EventBus.on(ev, fn);
    on(EV.ENEMY_DEFEATED, ({ enemyId }) => this.progress('kill', enemyId, 1));
    on(EV.BOSS_DEFEATED, ({ bossId }) => this.progress('boss', bossId, 1));
    on(EV.ITEM_COLLECTED, ({ itemId, qty }) => this.progress('collect', itemId, qty));
    on(EV.NPC_INTERACTED, ({ npcId }) => this.progress('talk', npcId, 1));
    on(EV.LOCATION_ENTERED, ({ mapId }) => this.progress('visit', mapId, 1));
    on(EV.SPELL_USED, ({ spellId }) => this.progress('spell', spellId, 1));
    on(EV.INTERACTABLE_USED, ({ id, kind }) => { this.progress('interact', id, 1); this.progress('interact', kind, 1); });
    on(EV.FLAG_SET, ({ flag, value }) => { if (value) this.progress('flag', flag, 1); });
    on(EV.INVENTORY_CHANGED, () => this.refreshHave());
  }

  state(id) { return GameState.quests[id]?.state ?? QUEST_STATE.LOCKED; }
  get active() { return Object.entries(GameState.quests).filter(([, q]) => q.state === QUEST_STATE.ACTIVE || q.state === QUEST_STATE.READY); }

  /** Инициализация при новой игре / загрузке: открыть доступные, активировать авто. */
  refreshAvailability() {
    for (const q of Object.values(DB.quests)) {
      const cur = GameState.quests[q.id];
      if (cur && cur.state !== QUEST_STATE.LOCKED) continue;
      const cond = q.startCond ?? {};
      let open = false;
      if (cond.auto) open = true;
      else if (cond.questCompleted && this.state(cond.questCompleted) === QUEST_STATE.COMPLETED) open = true;
      else if (cond.flag && GameState.hasFlag(cond.flag)) open = true;
      if (!open) { if (!cur) GameState.quests[q.id] = { state: QUEST_STATE.LOCKED, progress: q.objectives.map(() => 0) }; continue; }
      const autoActive = q.category === 'main' || cond.auto;
      GameState.quests[q.id] = { state: autoActive ? QUEST_STATE.ACTIVE : QUEST_STATE.AVAILABLE, progress: q.objectives.map(() => 0) };
      if (autoActive) EventBus.emit(EV.QUEST_STARTED, { questId: q.id });
    }
    this.refreshHave();
  }

  start(id) {
    const q = DB.quests[id];
    if (!q || this.state(id) === QUEST_STATE.ACTIVE || this.state(id) === QUEST_STATE.COMPLETED) return false;
    GameState.quests[id] = { state: QUEST_STATE.ACTIVE, progress: q.objectives.map(() => 0) };
    EventBus.emit(EV.QUEST_STARTED, { questId: id });
    EventBus.emit(EV.SOUND, { name: 'quest' });
    GameState.addJournal(`Новое задание: «${q.title}».`);
    this.refreshHave();
    return true;
  }

  progress(type, target, amount) {
    let changed = false;
    for (const [id, qs] of Object.entries(GameState.quests)) {
      if (qs.state !== QUEST_STATE.ACTIVE) continue;
      const q = DB.quests[id];
      q.objectives.forEach((o, i) => {
        if (o.type !== type || o.target !== target) return;
        const req = o.required ?? 1;
        if (qs.progress[i] >= req) return;
        qs.progress[i] = Math.min(req, qs.progress[i] + amount);
        changed = true;
      });
      this.checkComplete(id);
    }
    if (changed) EventBus.emit(EV.QUEST_PROGRESS, {});
  }

  refreshHave() {
    for (const [id, qs] of Object.entries(GameState.quests)) {
      if (qs.state !== QUEST_STATE.ACTIVE && qs.state !== QUEST_STATE.READY) continue;
      const q = DB.quests[id];
      q.objectives.forEach((o, i) => {
        if (o.type === 'have') qs.progress[i] = Math.min(o.required ?? 1, InventorySystem.count(o.target));
      });
      // предметы пропали (продали/выбросили) — сдача снова недоступна
      if (qs.state === QUEST_STATE.READY && !this.objectivesDone(id)) qs.state = QUEST_STATE.ACTIVE;
      this.checkComplete(id);
    }
    EventBus.emit(EV.QUEST_PROGRESS, {});
  }

  objectivesDone(id) {
    const q = DB.quests[id], qs = GameState.quests[id];
    if (!q || !qs) return false;
    return q.objectives.every((o, i) => qs.progress[i] >= (o.required ?? 1));
  }

  checkComplete(id) {
    const qs = GameState.quests[id];
    const q = DB.quests[id];
    if (!qs || qs.state !== QUEST_STATE.ACTIVE || !this.objectivesDone(id)) return;
    if (q.turnIn) {
      qs.state = QUEST_STATE.READY;
      EventBus.emit(EV.QUEST_READY, { questId: id });
      EventBus.emit(EV.TOAST, { text: `«${q.title}»: вернитесь к ${DB.npcs[q.turnIn]?.name ?? 'заказчику'}`, kind: 'cyan' });
    } else {
      this.complete(id);
    }
  }

  /** Выдача наград строго один раз. */
  complete(id) {
    const qs = GameState.quests[id];
    const q = DB.quests[id];
    if (!q || !qs || qs.state === QUEST_STATE.COMPLETED) return false;
    qs.state = QUEST_STATE.COMPLETED;
    const r = q.rewards ?? {};
    if (r.gold) EconomySystem.addGold(r.gold);
    if (r.xp) ProgressionSystem.addXp(r.xp);
    for (const it of r.items ?? []) InventorySystem.add(it.id ?? it.itemId, it.qty ?? 1);
    GameState.data.stats.questsDone++;
    GameState.data.reputation.guildPoints += q.category === 'guild' ? 12 : 6;
    EventBus.emit(EV.QUEST_COMPLETED, { questId: id, rewards: r });
    EventBus.emit(EV.SOUND, { name: 'quest_done' });
    EventBus.emit(EV.TOAST, { text: `Задание выполнено: «${q.title}»`, kind: 'gold' });
    GameState.addJournal(`Задание «${q.title}» выполнено.`);
    for (const next of q.next ?? []) {
      if (this.state(next) === QUEST_STATE.LOCKED) this.start(next);
    }
    this.refreshAvailability();
    EventBus.emit(EV.SAVE_DONE, { request: true });
    return true;
  }

  /** Активный квест для трекера: ближайший основной, иначе любой. */
  tracked() {
    const mains = this.active.filter(([id]) => DB.quests[id].category === 'main');
    const pick = mains[0] ?? this.active[0];
    if (!pick) return null;
    const [id, qs] = pick;
    const q = DB.quests[id];
    const idx = q.objectives.findIndex((o, i) => qs.progress[i] < (o.required ?? 1));
    const o = q.objectives[idx === -1 ? 0 : idx];
    return { id, q, qs, objective: o, index: idx === -1 ? 0 : idx, ready: qs.state === QUEST_STATE.READY };
  }
}
export const QuestSystem = new QuestSystemClass();
