import { DB } from '../data/DataLoader.js';

/** Метаданные регионов и сцены для типа локации. */
export function sceneKeyFor(mapId) {
  const loc = DB.locations[mapId];
  if (!loc) return 'WorldScene';
  if (loc.type === 'interior') return 'InteriorScene';
  if (loc.type === 'dungeon' || loc.type === 'boss') return 'DungeonScene';
  return 'WorldScene';
}
export function regionOf(mapId) {
  const loc = DB.locations[mapId];
  return DB.regions[loc?.region] ?? null;
}
