import { DB } from '../data/DataLoader.js';
import { GameState } from '../core/GameState.js';
import { ExplorationSystem } from '../systems/ExplorationSystem.js';
import { props } from './MapLoader.js';

/** Данные для карты мира и мини-карты. */
export function worldMapData() {
  return Object.values(DB.regions).map((r) => ({
    ...r,
    discovered: r.locations.some((l) => ExplorationSystem.isDiscovered(l)),
    locs: r.locations.map((id) => ({ id, ...DB.locations[id], discovered: ExplorationSystem.isDiscovered(id), here: GameState.player.pos.map === id }))
  }));
}

/** Рисует мини-карту текущей локации на canvas. */
export function drawMinimap(canvas, mapData, player, entities) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  if (!mapData) return;
  const sx = W / mapData.w, sy = H / mapData.h;
  const explored = ExplorationSystem.exploredSet(GameState.player.pos.map);
  const ground = mapData.layers.ground?.layer.data;
  const buildings = mapData.layers.buildings?.layer.data;
  for (let y = 0; y < mapData.h; y++) for (let x = 0; x < mapData.w; x++) {
    const idx = y * mapData.w + x;
    const vis = explored.has(idx);
    const g = ground?.[y]?.[x]?.index ?? 0;
    const b = buildings?.[y]?.[x]?.index ?? 0;
    let col = '#0a0d20';
    if (vis) {
      col = g === 8 || g === 9 ? '#2f6fb0' : (b >= 28 && b <= 31) ? '#7c4030' : (b === 16 || b === 17 || b === 74) ? '#2a2638' : (g === 14 || g === 15 || g === 75) ? '#443f52' : (g === 18 || g === 19) ? '#6c5030' : (g === 6 || g === 7) ? '#666c86' : (g === 1 || g === 2 || g === 3) ? '#3c8c4a' : (g === 11 || g === 12 || g === 13) ? '#28603c' : '#3c8c4a';
      if (b === 60) col = '#e8b64c';
    }
    ctx.fillStyle = col;
    ctx.fillRect(Math.floor(x * sx), Math.floor(y * sy), Math.ceil(sx), Math.ceil(sy));
  }
  // точки интереса (квесты)
  ctx.fillStyle = '#ffd166';
  for (const it of mapData.interactables) {
    const tx = Math.floor(it.x / 16), ty = Math.floor(it.y / 16);
    if (explored.has(ty * mapData.w + tx) && ['chest', 'rift', 'board', 'gate'].includes(props(it).kind)) {
      ctx.fillRect(tx * sx - 1, ty * sy - 1, 3, 3);
    }
  }
  // враги
  ctx.fillStyle = '#ff4d6d';
  for (const e of entities.enemies) if (!e.dead) ctx.fillRect((e.x / 16) * sx - 1, (e.y / 16) * sy - 1, 2, 2);
  // NPC
  ctx.fillStyle = '#5ecbe8';
  for (const n of entities.npcs) ctx.fillRect((n.x / 16) * sx - 1, (n.y / 16) * sy - 1, 2, 2);
  // игрок
  ctx.fillStyle = '#ffffff';
  ctx.fillRect((player.x / 16) * sx - 1.5, (player.y / 16) * sy - 1.5, 3, 3);
}
