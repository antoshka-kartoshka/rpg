import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';

/** Исследование: открытые локации, туман войны на мини-карте. */
class ExplorationSystemClass {
  constructor() {
    EventBus.on(EV.LOCATION_ENTERED, ({ mapId }) => this.discover(mapId));
  }
  discover(mapId) {
    if (!GameState.world.discovered.includes(mapId)) {
      GameState.world.discovered.push(mapId);
      EventBus.emit(EV.ZONE_DISCOVERED, { mapId });
    }
  }
  isDiscovered(mapId) { return GameState.world.discovered.includes(mapId); }

  markVisited(mapId, tx, ty, w) {
    const ex = GameState.world.explored;
    if (!ex[mapId]) ex[mapId] = [];
    const set = this._set ?? (this._set = new Map());
    if (!set.has(mapId)) set.set(mapId, new Set(ex[mapId]));
    const s = set.get(mapId);
    // открываем область 5×5 вокруг игрока; пишем в состояние только при изменении
    let changed = false;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const x = tx + i, y = ty + j;
      if (x >= 0 && y >= 0 && x < w) {
        const idx = y * w + x;
        if (!s.has(idx)) { s.add(idx); changed = true; }
      }
    }
    if (changed) ex[mapId] = [...s];
  }
  exploredSet(mapId) {
    const ex = GameState.world.explored;
    if (!ex[mapId]) return new Set();
    const set = this._set ?? (this._set = new Map());
    if (!set.has(mapId)) set.set(mapId, new Set(ex[mapId]));
    return set.get(mapId);
  }
  clearCache() { this._set = null; }

  discoveredLocations() {
    return Object.values(DB.locations).filter((l) => this.isDiscovered(l.id));
  }
}
export const ExplorationSystem = new ExplorationSystemClass();
