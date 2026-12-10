import { GameState } from '../core/GameState.js';
import { DB } from '../data/DataLoader.js';

/** Отношения: уровни доверия. Точные числа игроку не показываются. */
const TIERS = [
  { min: 60, label: 'Близкий друг', color: '#7fe08c' },
  { min: 35, label: 'Доверие', color: '#5ecbe8' },
  { min: 15, label: 'Дружелюбие', color: '#9fe8b4' },
  { min: -10, label: 'Знакомство', color: '#9aa3c7' },
  { min: -40, label: 'Настороженность', color: '#ffc94d' },
  { min: -Infinity, label: 'Неприязнь', color: '#ff4d6d' }
];
class RelationshipSystemClass {
  tier(npcId) {
    const v = GameState.getRelationship(npcId);
    return TIERS.find((t) => v >= t.min) ?? TIERS[TIERS.length - 1];
  }
  all() {
    return Object.values(DB.npcs).filter((n) => n.relationshipEnabled).map((n) => ({
      npc: n, value: GameState.getRelationship(n.id), tier: this.tier(n.id)
    }));
  }
}
export const RelationshipSystem = new RelationshipSystemClass();
