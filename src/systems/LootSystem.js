import { DB } from '../data/DataLoader.js';
import { makeRng } from '../utils/rng.js';
import { randInt, chance } from '../utils/MathUtils.js';

/** Таблицы добычи: тип врага, редкость, удача. Ценное не гарантировано рядовым врагам. */
class LootSystemClass {
  roll(enemyId, luck = 0) {
    const table = DB.loot[enemyId];
    if (!table) return { gold: 0, items: [] };
    const rng = makeRng((Date.now() ^ (enemyId.length * 7919)) >>> 0);
    const luckBonus = 1 + luck * 0.01;
    const gold = randInt(rng, table.gold[0], table.gold[1]);
    const items = [];
    for (const e of table.entries) {
      if (chance(rng, Math.min(1, e.chance * luckBonus))) {
        items.push({ itemId: e.itemId, qty: randInt(rng, e.qty[0], e.qty[1]) });
      }
    }
    return { gold, items };
  }
}
export const LootSystem = new LootSystemClass();
