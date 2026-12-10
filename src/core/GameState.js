import { EventBus } from './EventBus.js';
import { EV, SAVE_VERSION } from '../config/constants.js';

/**
 * @typedef {Object} PlayerState
 * @property {string} name @property {number} body @property {number} hair @property {number} skin
 * @property {string} spec @property {number} level @property {number} xp @property {number} statPoints
 * @property {Object<string,number>} allocated @property {number} hp @property {number} mp @property {number} gold
 * @property {{map:string,x:number,y:number}} pos
 */

/** Создаёт чистое состояние новой игры. Все данные сериализуемы. */
export function createInitialState() {
  return {
    version: SAVE_VERSION,
    createdAt: Date.now(),
    playtime: 0,
    player: {
      name: 'Акира', body: 0, hair: 0, skin: 0, spec: 'elementalist',
      level: 1, xp: 0, statPoints: 0,
      allocated: { vit: 0, int: 0, str: 0, agi: 0, luk: 0 },
      hp: 100, mp: 40, gold: 30,
      pos: { map: 'lumen_plaza', x: 0, y: 0 },
      facing: 'down'
    },
    inventory: [],
    equipment: { weapon: null, focus: null, head: null, armor: null, gloves: null, boots: null, accessory: null },
    spells: { learned: [], slots: { spell1: null, spell2: null } },
    cooldowns: {},
    quests: {},
    flags: {},
    relationships: {},
    reputation: { academy: 0, guild: 0, guildRank: 'E', guildPoints: 0 },
    knowledge: { basics: 0, elemental: 0, alchemy: 0, theory: 0, practice: 0, monsterology: 0 },
    recipes: ['potion_hp_small'],
    time: { day: 1, minutes: 8 * 60 },
    world: {
      openedChests: [], collectedNodes: {}, defeatedBosses: [], triggeredEvents: [],
      discovered: ['lumen_plaza'], explored: {}, killCounts: {}, gatheredCounts: {}, enemyKills: {}
    },
    journal: [],
    stats: { kills: 0, questsDone: 0, deaths: 0, damageDealt: 0, gathered: 0 }
  };
}

/** Центральное игровое состояние. Мутируется только системами. */
class GameStateClass {
  constructor() { this.data = createInitialState(); this.started = false; }

  /** Полная замена состояния (новая игра / загрузка). */
  replace(data) {
    this.data = data;
    this.started = true;
    EventBus.emit(EV.STATS_CHANGED);
    EventBus.emit(EV.INVENTORY_CHANGED);
  }

  get player() { return this.data.player; }
  get quests() { return this.data.quests; }
  get flags() { return this.data.flags; }
  get world() { return this.data.world; }
  get time() { return this.data.time; }

  setFlag(flag, value = true) {
    if (this.data.flags[flag] === value) return;
    this.data.flags[flag] = value;
    EventBus.emit(EV.FLAG_SET, { flag, value });
  }
  hasFlag(flag) { return !!this.data.flags[flag]; }

  addJournal(text) {
    const t = this.data.time;
    this.data.journal.unshift({ day: t.day, minutes: Math.floor(t.minutes), text });
    if (this.data.journal.length > 60) this.data.journal.pop();
  }

  addRelationship(npcId, delta) {
    const cur = this.data.relationships[npcId] ?? 0;
    const next = Math.max(-100, Math.min(100, cur + delta));
    if (next === cur) return;
    this.data.relationships[npcId] = next;
    EventBus.emit(EV.RELATIONSHIP_CHANGED, { npcId, value: next, delta });
  }
  getRelationship(npcId) { return this.data.relationships[npcId] ?? 0; }

  addReputation(kind, delta) {
    this.data.reputation[kind] = Math.max(0, (this.data.reputation[kind] ?? 0) + delta);
  }

  addKnowledge(subject, amount) {
    if (!(subject in this.data.knowledge)) return;
    this.data.knowledge[subject] += amount;
    EventBus.emit(EV.KNOWLEDGE_GAINED, { subject, amount, total: this.data.knowledge[subject] });
  }

  serialize() { return JSON.parse(JSON.stringify(this.data)); }
}
export const GameState = new GameStateClass();
