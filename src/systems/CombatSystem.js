import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { ProgressionSystem } from './ProgressionSystem.js';
import { clamp } from '../utils/MathUtils.js';

/**
 * Боевая система: формулы урона, криты, стихии, статусы, баффы, щиты.
 * Работает с абстрактными целями (игрок/враг), визуал делает сцена.
 */
class CombatSystemClass {
  constructor() {
    EventBus.on(EV.ITEM_USED, ({ effect }) => this.applyItemEffect(effect));
  }

  /** Итоговый урон с учётом защиты, стихии и крита. */
  computeDamage({ base, scale = 0, atk = 0, def = 0, element = 'none', weak = {}, resist = {}, crit = 0, kind = 'physical' }) {
    const raw = base + atk * scale;
    const mitigated = Math.max(1, raw - def * (kind === 'magic' ? 0.4 : 0.5));
    const elemMult = (weak[element] ?? 1) * (resist[element] ?? 1);
    const isCrit = Math.random() * 100 < crit;
    const variance = 0.9 + Math.random() * 0.2;
    let dmg = mitigated * elemMult * variance * (isCrit ? DB.balance.critMult : 1);
    return { amount: Math.max(1, Math.round(dmg)), crit: isCrit };
  }

  /** Применить урон к цели. Цель: {hp, isPlayer, onDamaged, onDeath, x, y}. */
  hit(target, amount, opts = {}) {
    if (target.dead) return 0;
    if (target.isPlayer && target.iframes > 0) return 0;
    let dmg = amount;
    if (target.isPlayer) {
      const shield = GameState.data.cooldowns.shield;
      if (shield?.amount > 0) {
        const absorbed = Math.min(shield.amount, dmg);
        shield.amount -= absorbed; dmg -= absorbed;
        if (shield.amount <= 0) delete GameState.data.cooldowns.shield;
        EventBus.emit(EV.STATS_CHANGED);
      }
      if (dmg > 0) {
        const st = ProgressionSystem.getStats();
        dmg = Math.max(1, Math.round(dmg - st.def * 0.3));
      }
    }
    target.hp = Math.max(0, target.hp - dmg);
    if (target.isPlayer) GameState.player.hp = target.hp;
    target.lastCombat = GameState.data.playtime;
    target.onDamaged?.(dmg, opts);
    if (target.isPlayer) {
      EventBus.emit(EV.PLAYER_DAMAGED, { amount: dmg, source: opts.source });
      if (target.hp <= 0) { target.dead = true; target.onDeath?.(); EventBus.emit(EV.PLAYER_DIED); }
    } else {
      GameState.data.stats.damageDealt += dmg;
      if (target.hp <= 0 && !target.dead) { target.dead = true; target.onDeath?.(opts); }
    }
    return dmg;
  }

  applyItemEffect(effect) {
    if (!effect) return;
    const p = GameState.player;
    const st = ProgressionSystem.getStats();
    if (effect.hp) { p.hp = clamp(p.hp + effect.hp, 0, st.hp); EventBus.emit(EV.PLAYER_HEALED, { amount: effect.hp }); }
    if (effect.mp) p.mp = clamp(p.mp + effect.mp, 0, st.mp);
    if (effect.cure === 'poison') delete GameState.data.cooldowns.poison;
    if (effect.buff) this.addBuff(effect.buff.id, effect.buff, effect.buff.dur);
    EventBus.emit(EV.SOUND, { name: 'potion' });
    EventBus.emit(EV.STATS_CHANGED);
  }

  addBuff(id, stats, dur) {
    const buffs = GameState.data.cooldowns.buffs ?? (GameState.data.cooldowns.buffs = {});
    buffs[id] = { ...stats, until: GameState.data.playtime + dur };
    EventBus.emit(EV.STATS_CHANGED);
  }
  addPoison(dps, dur) {
    GameState.data.cooldowns.poison = { dps, until: GameState.data.playtime + dur, tick: 0 };
  }
  addShield(amount) {
    GameState.data.cooldowns.shield = { amount };
    EventBus.emit(EV.STATS_CHANGED);
  }

  /** Тик статусов игрока (вызывается сценой). */
  tick(dt) {
    const cd = GameState.data.cooldowns;
    const now = GameState.data.playtime;
    if (cd.buffs) {
      for (const [id, b] of Object.entries(cd.buffs)) if (now >= b.until) { delete cd.buffs[id]; EventBus.emit(EV.STATS_CHANGED); }
    }
    if (cd.poison) {
      if (now >= cd.poison.until) delete cd.poison;
      else {
        cd.poison.tick += dt;
        if (cd.poison.tick >= DB.balance.poisonTick) {
          cd.poison.tick = 0;
          const p = GameState.player;
          p.hp = Math.max(1, p.hp - cd.poison.dps);
          EventBus.emit(EV.PLAYER_DAMAGED, { amount: cd.poison.dps, source: 'poison', noFx: true });
        }
      }
    }
    // регенерация
    const p = GameState.player;
    const st = ProgressionSystem.getStats();
    const inCombat = now - (p.lastCombat ?? -99) < DB.balance.combatTimeout;
    p.mp = clamp(p.mp + DB.balance.manaRegen * dt, 0, st.mp);
    if (!inCombat) p.hp = clamp(p.hp + DB.balance.hpRegen * dt, 0, st.hp);
  }

  inCombat() {
    return GameState.data.playtime - (GameState.player.lastCombat ?? -99) < DB.balance.combatTimeout;
  }
}
export const CombatSystem = new CombatSystemClass();
