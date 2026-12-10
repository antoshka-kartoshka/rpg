import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV, RANKS } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { InventorySystem } from './InventorySystem.js';
import { EconomySystem } from './EconomySystem.js';
import { ProgressionSystem } from './ProgressionSystem.js';
import { MagicSystem } from './MagicSystem.js';
import { CraftingSystem } from './CraftingSystem.js';
import { QuestSystem } from './QuestSystem.js';

/**
 * Диалоги: ветвление по условиям мира, эффекты, квестовые флаги, отношения.
 * Данные — в JSON. Система не рисует UI, а отдаёт состояние и шлёт события.
 */
class DialogueSystemClass {
  constructor() { this.reset(); }
  reset() {
    this.active = false; this.npcId = null; this.dialogueId = null;
    this.speaker = ''; this.roleRu = ''; this.portraitKey = null;
    this.nodeId = null; this.lineIndex = 0; this.lines = []; this.choices = [];
  }

  checkCond(c) {
    if (!c) return true;
    if (c.flag && !GameState.hasFlag(c.flag)) return false;
    if (c.notFlag && GameState.hasFlag(c.notFlag)) return false;
    if (c.questActive && QuestSystem.state(c.questActive) !== 'active') return false;
    if (c.questReady && QuestSystem.state(c.questReady) !== 'ready') return false;
    if (c.questDone && QuestSystem.state(c.questDone) !== 'completed') return false;
    if (c.questAvailable && QuestSystem.state(c.questAvailable) !== 'available') return false;
    if (c.relMin && GameState.getRelationship(c.relMin[0]) < c.relMin[1]) return false;
    if (c.rank && RANKS.indexOf(GameState.data.reputation.guildRank) < RANKS.indexOf(c.rank)) return false;
    if (c.phase && currentPhase() !== c.phase) return false;
    if (c.hasItem && !InventorySystem.has(c.hasItem[0], c.hasItem[1] ?? 1)) return false;
    if (c.knowledgeMin && (GameState.data.knowledge[c.knowledgeMin[0]] ?? 0) < c.knowledgeMin[1]) return false;
    return true;
  }

  pickRoot(d) {
    for (const b of d.branches ?? []) if (this.checkCond(b.cond)) return b.root;
    return d.root;
  }

  startForNpc(npcId) {
    const npc = DB.npcs[npcId];
    if (!npc) return;
    const d = DB.dialogues[npc.dialogueId];
    if (!d) return;
    this.npcId = npcId; this.dialogueId = npc.dialogueId;
    this.speaker = npc.name; this.roleRu = npc.roleRu; this.portraitKey = npc.look;
    this.active = true;
    EventBus.emit(EV.NPC_INTERACTED, { npcId });
    EventBus.emit(EV.DIALOGUE_STARTED, { npcId });
    EventBus.emit(EV.SOUND, { name: 'ui_open' });
    this.goto(this.pickRoot(d));
  }

  startDialogue(dialogueId, speaker = '', portraitKey = null) {
    const d = DB.dialogues[dialogueId];
    if (!d) return;
    this.npcId = null; this.dialogueId = dialogueId;
    this.speaker = speaker; this.roleRu = ''; this.portraitKey = portraitKey;
    this.active = true;
    EventBus.emit(EV.DIALOGUE_STARTED, { dialogueId });
    this.goto(this.pickRoot(d));
  }

  goto(nodeId) {
    const d = DB.dialogues[this.dialogueId];
    const node = d?.nodes[nodeId];
    if (!node) { this.end(); return; }
    this.nodeId = nodeId; this.lineIndex = 0;
    this.lines = node.lines ?? [];
    if (node.speaker) this.speaker = node.speaker;
    this.applyEffects(node.effects);
    this.refreshChoices(node);
    EventBus.emit(EV.DIALOGUE_STARTED, { refresh: true });
  }

  refreshChoices(node) {
    const isLast = this.lineIndex >= this.lines.length - 1;
    this.choices = isLast ? (node.choices ?? []).filter((c) => this.checkCond(c.cond)) : [];
  }

  get currentText() { return this.lines[this.lineIndex] ?? ''; }
  get atEnd() { return this.lineIndex >= this.lines.length - 1; }

  advance() {
    if (!this.active) return;
    const d = DB.dialogues[this.dialogueId];
    const node = d.nodes[this.nodeId];
    if (this.lineIndex < this.lines.length - 1) {
      this.lineIndex++;
      this.refreshChoices(node);
      EventBus.emit(EV.DIALOGUE_STARTED, { refresh: true });
      EventBus.emit(EV.SOUND, { name: 'ui' });
      return;
    }
    if (this.choices.length > 0) return; // ждём выбора
    if (node.next) this.goto(node.next);
    else this.end();
  }

  choose(i) {
    const c = this.choices[i];
    if (!c) return;
    this.applyEffects(c.effects);
    EventBus.emit(EV.SOUND, { name: 'ui' });
    if (c.next) this.goto(c.next);
    else this.end();
  }

  end() {
    this.active = false;
    EventBus.emit(EV.DIALOGUE_ENDED, {});
    EventBus.emit(EV.SOUND, { name: 'ui_close' });
    this.reset();
  }

  applyEffects(effects) {
    for (const e of effects ?? []) {
      if (e.flag) GameState.setFlag(e.flag);
      if (e.rel) GameState.addRelationship(e.rel[0], e.rel[1]);
      if (e.startQuest) QuestSystem.start(e.startQuest);
      if (e.completeQuest) QuestSystem.complete(e.completeQuest);
      if (e.giveItem) InventorySystem.add(e.giveItem[0], e.giveItem[1] ?? 1);
      if (e.takeItem) InventorySystem.remove(e.takeItem[0], e.takeItem[1] ?? 1);
      if (e.gold) EconomySystem.addGold(e.gold);
      if (e.xp) ProgressionSystem.addXp(e.xp);
      if (e.learnSpell) MagicSystem.learn(e.learnSpell);
      if (e.learnRecipe) CraftingSystem.learn(e.learnRecipe);
      if (e.knowledge) GameState.addKnowledge(e.knowledge[0], e.knowledge[1]);
      if (e.rep) GameState.addReputation(e.rep[0], e.rep[1]);
      if (e.guildPoints) GameState.data.reputation.guildPoints += e.guildPoints;
      if (e.rankUp) ProgressionSystem.tryRankUp();
      if (e.journal) GameState.addJournal(e.journal);
      if (e.action) EventBus.emit('ui:open', { panel: e.action, shop: e.shop });
    }
  }
}
function currentPhase() {
  const h = Math.floor(GameState.time.minutes / 60) % 24;
  if (h >= 6 && h < 11) return 'morning';
  if (h >= 11 && h < 17) return 'day';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}
export const DialogueSystem = new DialogueSystemClass();
export { currentPhase };
