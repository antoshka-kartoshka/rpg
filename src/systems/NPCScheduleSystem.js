import { DB } from '../data/DataLoader.js';
import { TILE } from '../config/constants.js';

/** Расписания NPC из данных. Возвращает локацию/точку для текущей фазы. */
class NPCScheduleSystemClass {
  /** @returns {{map:string|null,x:number,y:number}} позиция в пикселях */
  resolve(npcId, phase) {
    const npc = DB.npcs[npcId];
    if (!npc) return { map: null, x: 0, y: 0 };
    const entry = npc.schedule.find((s) => s.phase === phase) ?? npc.schedule[0];
    if (!entry || !entry.map) return { map: null, x: 0, y: 0 };
    return { map: entry.map, x: entry.x * TILE + TILE / 2, y: entry.y * TILE + TILE / 2 };
  }
  npcsInMap(mapId, phase) {
    return Object.values(DB.npcs).filter((n) => this.resolve(n.id, phase).map === mapId);
  }
}
export const NPCScheduleSystem = new NPCScheduleSystemClass();
