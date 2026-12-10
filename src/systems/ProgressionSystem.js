import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV, RANKS } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';

/**
 * Прогрессия: характеристики, опыт, уровни, очки развития, ранги гильдии.
 * Все числа берутся из data/progression — сцена не хранит баланс.
 */
class ProgressionSystemClass {
  /** Полные характеристики с учётом экипировки и баффов. */
  getStats() {
    const p = GameState.player;
    const pr = DB.progression;
    const base = { ...pr.baseStats };
    const spec = pr.specs[p.spec]?.bonus ?? {};
    for (const [k, v] of Object.entries(spec)) base[k] = (base[k] ?? 0) + v;
    const lv = p.level - 1;
    for (const [k, v] of Object.entries(pr.growth)) base[k] = (base[k] ?? 0) + v * lv;
    for (const [stat, pts] of Object.entries(p.allocated)) {
      const eff = pr.allocation[stat] ?? {};
      for (const [k, v] of Object.entries(eff)) base[k] = (base[k] ?? 0) + v * pts;
    }
    // экипировка
    const equipBonus = {};
    for (const itemId of Object.values(GameState.data.equipment)) {
      if (!itemId) continue;
      const it = DB.items[itemId];
      for (const [k, v] of Object.entries(it?.stats ?? {})) equipBonus[k] = (equipBonus[k] ?? 0) + v;
    }
    // баффы
    const buffBonus = {};
    for (const b of Object.values(GameState.data.cooldowns.buffs ?? {})) {
      for (const [k, v] of Object.entries(b)) if (['atk', 'matk', 'def', 'mdef', 'spd', 'crit', 'luck', 'hp', 'mp'].includes(k)) buffBonus[k] = (buffBonus[k] ?? 0) + v;
    }
    const total = {};
    for (const k of Object.keys(base)) total[k] = Math.round((base[k] + (equipBonus[k] ?? 0) + (buffBonus[k] ?? 0)) * 10) / 10;
    total.equipBonus = equipBonus;
    return total;
  }

  xpNeeded(level) {
    const pr = DB.progression;
    return Math.round(pr.xpBase * Math.pow(level, pr.xpPow));
  }

  addXp(amount) {
    const p = GameState.player;
    if (p.level >= DB.progression.maxLevel) return;
    p.xp += amount;
    EventBus.emit(EV.XP_GAINED, { amount });
    let leveled = false;
    while (p.xp >= this.xpNeeded(p.level) && p.level < DB.progression.maxLevel) {
      p.xp -= this.xpNeeded(p.level);
      p.level++;
      p.statPoints += DB.progression.statPointsPerLevel;
      leveled = true;
    }
    if (leveled) {
      const st = this.getStats();
      p.hp = st.hp; p.mp = st.mp;
      EventBus.emit(EV.LEVEL_UP, { level: p.level });
      GameState.addJournal(`Достигнут уровень ${p.level}. Стало сильнее.`);
    }
    EventBus.emit(EV.STATS_CHANGED);
  }

  allocate(stat) {
    const p = GameState.player;
    if (p.statPoints <= 0 || !(stat in DB.progression.allocation)) return false;
    p.statPoints--; p.allocated[stat] = (p.allocated[stat] ?? 0) + 1;
    const st = this.getStats();
    p.hp = Math.min(p.hp + (DB.progression.allocation[stat].hp ?? 0), st.hp);
    p.mp = Math.min(p.mp + (DB.progression.allocation[stat].mp ?? 0), st.mp);
    EventBus.emit(EV.STATS_CHANGED);
    return true;
  }

  /** Проверка требований следующего ранга. */
  rankProgress() {
    const rep = GameState.data.reputation;
    const def = DB.progression.ranks[rep.guildRank];
    if (!def?.next) return { max: true };
    const req = def.req;
    const quests = GameState.data.stats.questsDone;
    return {
      next: def.next, quests, questsReq: req.quests ?? 0,
      points: rep.guildPoints, pointsReq: req.guildPoints ?? 0,
      flag: req.flag, flagOk: !req.flag || GameState.hasFlag(req.flag),
      ready: quests >= (req.quests ?? 0) && rep.guildPoints >= (req.guildPoints ?? 0) && (!req.flag || GameState.hasFlag(req.flag))
    };
  }

  tryRankUp() {
    const prog = this.rankProgress();
    if (!prog.ready) return false;
    const rep = GameState.data.reputation;
    rep.guildRank = prog.next;
    EventBus.emit(EV.RANK_UP, { rank: prog.next });
    GameState.addJournal(`Повышение в гильдии: ранг ${prog.next}!`);
    return true;
  }

  get rankIndex() { return RANKS.indexOf(GameState.data.reputation.guildRank); }
  hasRank(min) { return this.rankIndex >= RANKS.indexOf(min); }
}
export const ProgressionSystem = new ProgressionSystemClass();
