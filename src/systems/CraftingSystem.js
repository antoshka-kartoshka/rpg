import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { InventorySystem } from './InventorySystem.js';

/** Алхимия и ремесло: варка по изученным рецептам. */
class CraftingSystemClass {
  knownRecipes() {
    return GameState.data.recipes.map((id) => DB.recipes[id]).filter(Boolean);
  }
  canCraft(recipeId) {
    const r = DB.recipes[recipeId];
    if (!r || !GameState.data.recipes.includes(recipeId)) return false;
    return r.components.every((c) => InventorySystem.has(c.itemId, c.qty));
  }
  craft(recipeId) {
    const r = DB.recipes[recipeId];
    if (!r) return { ok: false, msg: 'Рецепт неизвестен' };
    if (!GameState.data.recipes.includes(recipeId)) return { ok: false, msg: 'Рецепт не изучен' };
    if (!this.canCraft(recipeId)) return { ok: false, msg: 'Не хватает компонентов' };
    for (const c of r.components) InventorySystem.remove(c.itemId, c.qty);
    InventorySystem.add(r.result, r.qty ?? 1);
    GameState.addKnowledge('alchemy', 1);
    EventBus.emit(EV.SOUND, { name: 'potion' });
    return { ok: true, msg: `Сварено: ${DB.items[r.result].name}` };
  }
  learn(recipeId) {
    if (!DB.recipes[recipeId] || GameState.data.recipes.includes(recipeId)) return;
    GameState.data.recipes.push(recipeId);
    EventBus.emit(EV.RECIPE_LEARNED, { recipeId });
  }
}
export const CraftingSystem = new CraftingSystemClass();
