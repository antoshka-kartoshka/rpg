import { GameState } from '../core/GameState.js';
import { DB } from '../data/DataLoader.js';
import { worldMapData } from '../world/WorldMap.js';
import { el, clear } from './dom.js';

/** Вкладка «Карта»: карта мира + список открытых локаций. */
export function renderMap(container, ctx) {
  clear(container);
  const wrap = el('div', 'map-wrap');
  const canvasWrap = el('div', 'map-canvas-wrap');
  const canvas = el('canvas', ''); canvas.id = 'map-canvas'; canvas.width = 560; canvas.height = 420;
  canvasWrap.appendChild(canvas);
  wrap.appendChild(canvasWrap);
  const side = el('div', 'map-side');
  const regions = worldMapData();
  for (const r of regions) {
    if (r.locked) {
      side.appendChild(el('div', 'map-loc locked', `<b>${r.name}</b><small>${r.desc}</small>`));
      continue;
    }
    for (const loc of r.locs) {
      if (!loc.discovered) continue;
      side.appendChild(el('div', 'map-loc' + (loc.here ? ' here' : ''), `<b>${loc.short}</b><small>${r.name}${loc.here ? ' · вы здесь' : ''}</small>`));
    }
  }
  side.appendChild(el('div', 'map-legend', `<i style="background:#ffd166"></i>вы здесь<br><i style="background:#5ecbe8"></i>открытая локация<br><i style="background:#3a4478"></i>не исследовано<br><br>Секретные места не показываются, пока вы их не найдёте.`));
  wrap.appendChild(side);
  container.appendChild(wrap);
  drawWorldMap(canvas, regions);
}

function drawWorldMap(canvas, regions) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  // пергаментно-ночной фон
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#101430'); g.addColorStop(1, '#0a0d20');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // сетка-параллели
  ctx.strokeStyle = 'rgba(58,68,120,.25)'; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // связи между регионами
  const pos = {};
  for (const r of regions) pos[r.id] = { x: r.x / 100 * W, y: r.y / 100 * H };
  ctx.strokeStyle = 'rgba(139,92,246,.4)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
  const links = [['lumen', 'forest'], ['forest', 'catacombs'], ['lumen', 'mountains']];
  for (const [a, b] of links) {
    if (!pos[a] || !pos[b]) continue;
    ctx.beginPath(); ctx.moveTo(pos[a].x, pos[a].y); ctx.lineTo(pos[b].x, pos[b].y); ctx.stroke();
  }
  ctx.setLineDash([]);
  // регионы
  for (const r of regions) {
    const p = pos[r.id];
    const discovered = r.discovered;
    ctx.beginPath();
    ctx.fillStyle = r.locked ? 'rgba(42,50,96,.5)' : discovered ? 'rgba(139,92,246,.25)' : 'rgba(42,50,96,.6)';
    ctx.arc(p.x, p.y, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = r.locked ? '#3a4478' : discovered ? '#8b5cf6' : '#3a4478';
    ctx.lineWidth = 2; ctx.stroke();
    // точки локаций
    for (const loc of r.locs) {
      if (!loc.discovered) continue;
      const ang = r.locs.indexOf(loc) * 1.1;
      const lx = p.x + Math.cos(ang) * 16, ly = p.y + Math.sin(ang) * 16;
      ctx.fillStyle = loc.here ? '#ffd166' : '#5ecbe8';
      ctx.beginPath(); ctx.arc(lx, ly, loc.here ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
      if (loc.here) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
    ctx.fillStyle = r.locked ? '#6b74a0' : discovered ? '#f2ecdc' : '#6b74a0';
    ctx.font = '13px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(r.locked ? r.name + ' 🔒' : r.name, p.x, p.y + 46);
  }
  ctx.fillStyle = '#9aa3c7'; ctx.font = '12px "Pixelify Sans", monospace'; ctx.textAlign = 'left';
  ctx.fillText('ЭЙЛАРИЯ · карта известных земель', 14, 24);
}
