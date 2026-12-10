import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { ProgressionSystem } from './ProgressionSystem.js';
import { CombatSystem } from './CombatSystem.js';

/** Магия: изучение, слоты, мана, перезарядки. Визуал заклинаний создаёт сцена по SPELL_USED. */
class MagicSystemClass {
  get learned() { return GameState.data.spells.learned; }
  has(id) { return this.learned.includes(id); }

  learn(id) {
    if (!DB.spells[id] || this.has(id)) return false;
    this.learned.push(id);
    const slots = GameState.data.spells.slots;
    if (!slots.spell1) slots.spell1 = id;
    else if (!slots.spell2) slots.spell2 = id;
    EventBus.emit(EV.SPELL_LEARNED, { spellId: id });
    EventBus.emit(EV.SOUND, { name: 'learn' });
    GameState.addJournal(`Изучено заклинание: ${DB.spells[id].name}.`);
    return true;
  }

  assign(id, slot) {
    if (!this.has(id) || !['spell1', 'spell2'].includes(slot)) return;
    GameState.data.spells.slots[slot] = id;
    EventBus.emit(EV.STATS_CHANGED);
  }

  cooldownLeft(id) {
    const ready = GameState.data.cooldowns.spells?.[id] ?? 0;
    return Math.max(0, ready - GameState.data.playtime);
  }

  canCast(id) {
    const sp = DB.spells[id];
    if (!sp || !this.has(id)) return { ok: false, msg: 'Не изучено' };
    if (this.cooldownLeft(id) > 0) return { ok: false, msg: 'Перезарядка' };
    if (GameState.player.mp < sp.manaCost) return { ok: false, msg: 'Не хватает маны' };
    return { ok: true };
  }

  /** @returns {object|null} описание заклинания для сцены */
  cast(id) {
    const check = this.canCast(id);
    if (!check.ok) { EventBus.emit(EV.TOAST, { text: check.msg, kind: 'red' }); EventBus.emit(EV.SOUND, { name: 'error' }); return null; }
    const sp = DB.spells[id];
    GameState.player.mp -= sp.manaCost;
    GameState.data.cooldowns.spells ??= {};
    GameState.data.cooldowns.spells[id] = GameState.data.playtime + sp.cooldown;
    EventBus.emit(EV.SPELL_USED, { spellId: id, spell: sp });
    EventBus.emit(EV.STATS_CHANGED);
    return sp;
  }

  /** Мгновенные заклинания (лечение/щит) применяются сразу; снаряды — сценой. */
  resolveInstant(sp) {
    const st = ProgressionSystem.getStats();
    if (sp.type === 'heal') {
      const amount = Math.round(sp.heal + st.matk * sp.scale);
      GameState.player.hp = Math.min(st.hp, GameState.player.hp + amount);
      EventBus.emit(EV.PLAYER_HEALED, { amount });
      EventBus.emit(EV.SOUND, { name: 'heal' });
    } else if (sp.type === 'shield') {
      CombatSystem.addShield(Math.round(sp.shield + st.matk * sp.scale));
      EventBus.emit(EV.SOUND, { name: 'earth' });
    }
  }
}
export const MagicSystem = new MagicSystemClass();
