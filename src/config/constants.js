/** Общие константы и имена событий Эйларии. */
export const TILE = 16;
export const SAVE_VERSION = 1;
export const GAME_VERSION = '0.1.0';

/** Централизованные имена игровых событий (EventBus). */
export const EV = Object.freeze({
  PLAYER_MOVED: 'playerMoved',
  PLAYER_DAMAGED: 'playerDamaged',
  PLAYER_DIED: 'playerDied',
  PLAYER_HEALED: 'playerHealed',
  ENEMY_DEFEATED: 'enemyDefeated',
  BOSS_DEFEATED: 'bossDefeated',
  ITEM_COLLECTED: 'itemCollected',
  ITEM_USED: 'itemUsed',
  GOLD_CHANGED: 'goldChanged',
  QUEST_STARTED: 'questStarted',
  QUEST_PROGRESS: 'questProgressChanged',
  QUEST_COMPLETED: 'questCompleted',
  QUEST_READY: 'questReadyToTurnIn',
  NPC_INTERACTED: 'npcInteracted',
  RELATIONSHIP_CHANGED: 'relationshipChanged',
  LOCATION_ENTERED: 'locationEntered',
  SPELL_USED: 'spellUsed',
  SPELL_LEARNED: 'spellLearned',
  LEVEL_UP: 'levelUp',
  XP_GAINED: 'xpGained',
  STATS_CHANGED: 'statsChanged',
  INVENTORY_CHANGED: 'inventoryChanged',
  EQUIPMENT_CHANGED: 'equipmentChanged',
  TIME_PHASE: 'timePhaseChanged',
  TIME_TICK: 'timeTick',
  FLAG_SET: 'flagSet',
  INTERACTABLE_USED: 'interactableUsed',
  DIALOGUE_STARTED: 'dialogueStarted',
  DIALOGUE_ENDED: 'dialogueEnded',
  UI_OPENED: 'uiOpened',
  UI_CLOSED: 'uiClosed',
  SAVE_DONE: 'saveDone',
  SAVE_FAILED: 'saveFailed',
  TOAST: 'toast',
  RANK_UP: 'rankUp',
  KNOWLEDGE_GAINED: 'knowledgeGained',
  RECIPE_LEARNED: 'recipeLearned',
  ZONE_DISCOVERED: 'zoneDiscovered',
  SHAKE: 'cameraShake',
  SOUND: 'sound'
});

export const RARITY = ['Обычный', 'Необычный', 'Редкий', 'Эпический', 'Легендарный', 'Мифический'];
export const RARITY_COLOR = ['#c6cdea', '#7fe08c', '#5ecbe8', '#b79bff', '#ffd98a', '#f08cdd'];
export const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
export const PHASES = ['night', 'morning', 'day', 'evening'];
export const PHASE_RU = { night: 'Ночь', morning: 'Утро', day: 'День', evening: 'Вечер' };
export const ELEMENT_RU = { fire: 'Огонь', water: 'Вода', wind: 'Ветер', earth: 'Земля', light: 'Свет', dark: 'Тьма', none: '—' };
export const SLOT_RU = { weapon: 'Оружие', focus: 'Фокус', head: 'Голова', armor: 'Броня', gloves: 'Перчатки', boots: 'Обувь', accessory: 'Аксессуар' };
export const CATEGORY_RU = {
  weapon: 'Оружие', focus: 'Фокус', armor: 'Броня', accessory: 'Аксессуар',
  potion: 'Зелье', material: 'Материал', quest: 'Квестовый', book: 'Книга', artifact: 'Артефакт', food: 'Еда'
};
export const QUEST_STATE = { LOCKED: 'locked', AVAILABLE: 'available', ACTIVE: 'active', READY: 'ready', COMPLETED: 'completed', FAILED: 'failed' };
export const AI_STATE = { IDLE: 'idle', PATROL: 'patrol', ALERT: 'alert', CHASE: 'chase', ATTACK: 'attack', HURT: 'hurt', RETREAT: 'retreat', DEAD: 'dead' };
