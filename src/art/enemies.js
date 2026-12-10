import { PAL as P } from './palette.js';
import { makeCanvas, px, circle, ellipse, speckle } from './draw.js';
import { makeRng } from '../utils/rng.js';

/** Лесной слизень: 16×16, 4 кадра пульсации. */
export function buildSlime() {
  const { canvas, ctx } = makeCanvas(16 * 4, 16);
  const shapes = [[7, 5, 8], [8, 4, 7], [7, 5, 8], [6, 6, 9]];
  for (let f = 0; f < 4; f++) {
    const [rx, ry, cy] = shapes[f], ox = f * 16;
    ellipse(ctx, ox + 8, cy + 3, rx, 1, 'rgba(10,10,20,.3)');
    ellipse(ctx, ox + 8, cy, rx, ry, P.slimeLo);
    ellipse(ctx, ox + 8, cy - 1, rx - 1, ry - 1, P.slime);
    ellipse(ctx, ox + 6, cy - 2, 2, 2, P.slimeHi);
    px(ctx, ox + 5, cy - 1, 2, 2, P.outline); px(ctx, ox + 9, cy - 1, 2, 2, P.outline);
    px(ctx, ox + 5, cy - 1, 1, 1, '#ffffff'); px(ctx, ox + 9, cy - 1, 1, 1, '#ffffff');
    px(ctx, ox + 7, cy + 2, 2, 1, P.slimeLo);
    px(ctx, ox + 8 - rx, cy + ry - 1, rx * 2 + 1, 1, P.outline);
  }
  return canvas;
}

/** Лесной волк: 24×16, 4 кадра бега, смотрит вправо (лево — flipX). */
export function buildWolf() {
  const { canvas, ctx } = makeCanvas(24 * 4, 16);
  for (let f = 0; f < 4; f++) {
    const ox = f * 24, leg = f === 1 ? 1 : f === 3 ? -1 : 0;
    ellipse(ctx, ox + 12, 14, 9, 1, 'rgba(10,10,20,.3)');
    // тело
    ellipse(ctx, ox + 11, 8, 8, 4, P.wolfLo);
    ellipse(ctx, ox + 11, 7, 7, 3, P.wolf);
    px(ctx, ox + 5, 5, 8, 2, P.wolfHi);
    // хвост
    px(ctx, ox + 2, 4 + (f % 2), 3, 2, P.wolfLo); px(ctx, ox + 1, 3 + (f % 2), 2, 2, P.wolf);
    // голова
    px(ctx, ox + 15, 3, 7, 6, P.wolf); px(ctx, ox + 15, 3, 7, 2, P.wolfHi);
    px(ctx, ox + 20, 6, 3, 3, P.wolfLo); px(ctx, ox + 22, 7, 1, 1, P.outline); // морда
    px(ctx, ox + 16, 1, 2, 3, P.wolfLo); px(ctx, ox + 19, 1, 2, 3, P.wolfLo); // уши
    px(ctx, ox + 18, 5, 2, 2, P.red); px(ctx, ox + 18, 5, 1, 1, '#ffb3c1'); // глаз
    // ноги
    px(ctx, ox + 6, 10, 2, 4 + leg, P.wolfLo); px(ctx, ox + 10, 10, 2, 4 - leg, P.wolfLo);
    px(ctx, ox + 14, 10, 2, 4 + leg, P.wolfLo); px(ctx, ox + 17, 10, 2, 4 - leg, P.wolfLo);
    px(ctx, ox + 6, 13 + leg, 2, 1, P.outline); px(ctx, ox + 17, 13 - leg, 2, 1, P.outline);
  }
  return canvas;
}

/** Шипастый дух: 16×20, 2 кадра парения. */
export function buildSpirit() {
  const { canvas, ctx } = makeCanvas(16 * 2, 20);
  for (let f = 0; f < 2; f++) {
    const ox = f * 16, dy = f;
    ellipse(ctx, ox + 8, 18, 5, 1, 'rgba(10,10,20,.3)');
    // шипы
    const spikes = [[8, 1], [3, 4], [13, 4], [1, 9], [15, 9], [4, 14], [12, 14]];
    for (const [sx, sy] of spikes) { px(ctx, ox + sx - 1, sy + dy, 3, 3, P.spiritLo); px(ctx, ox + sx, sy + dy - 1, 1, 2, P.spirit); }
    circle(ctx, ox + 8, 9 + dy, 6, P.spiritLo);
    circle(ctx, ox + 8, 8 + dy, 5, P.spirit);
    circle(ctx, ox + 6, 6 + dy, 2, P.spiritHi);
    px(ctx, ox + 5, 8 + dy, 2, 2, P.outline); px(ctx, ox + 9, 8 + dy, 2, 2, P.outline);
    px(ctx, ox + 5, 8 + dy, 1, 1, P.crystalHi); px(ctx, ox + 9, 8 + dy, 1, 1, P.crystalHi);
    px(ctx, ox + 6, 12 + dy, 4, 1, P.spiritLo);
    // призрачный хвост
    px(ctx, ox + 6, 14 + dy, 2, 2, P.spiritLo); px(ctx, ox + 9, 15 + dy, 2, 2, P.spiritLo);
    px(ctx, ox + 7, 17 + dy, 2, 1, P.spiritLo);
  }
  return canvas;
}

/** Корневой страж (босс): 48×48, 4 кадра (idle×2, замах, удар). */
export function buildBoss() {
  const { canvas, ctx } = makeCanvas(48 * 4, 48);
  const r = makeRng(999);
  for (let f = 0; f < 4; f++) {
    const ox = f * 48, sway = f % 2, raise = f === 2 ? 4 : f === 3 ? -2 : 0;
    ellipse(ctx, ox + 24, 45, 16, 2, 'rgba(10,10,20,.4)');
    // корни-ноги
    for (const [lx, lw] of [[10, 4], [17, 5], [26, 5], [34, 4]]) {
      px(ctx, ox + lx, 36, lw, 9, P.bossRootLo); px(ctx, ox + lx, 36, 2, 9, P.bossRoot);
      px(ctx, ox + lx - 2, 43, lw + 4, 2, P.bossRootLo);
    }
    // ствол-торс
    ellipse(ctx, ox + 24, 26 + sway, 13, 14, P.bossRootLo);
    ellipse(ctx, ox + 24, 25 + sway, 11, 12, P.bossRoot);
    ellipse(ctx, ox + 20, 20 + sway, 5, 6, P.bossRootHi);
    speckle(ctx, ox + 14, 16, 20, 20, r, [P.bossRootLo, P.bossRootHi], 14);
    // руки-ветви
    px(ctx, ox + 6, 20 + sway - raise, 6, 4, P.bossRootLo); px(ctx, ox + 2, 16 + sway - raise * 2, 6, 5, P.bossRoot);
    px(ctx, ox + 36, 20 + sway - raise, 6, 4, P.bossRootLo); px(ctx, ox + 40, 16 + sway - raise * 2, 6, 5, P.bossRoot);
    px(ctx, ox + 1, 13 + sway - raise * 2, 3, 4, P.bossRootHi); px(ctx, ox + 44, 13 + sway - raise * 2, 3, 4, P.bossRootHi);
    // крона
    ellipse(ctx, ox + 24, 9 + sway, 14, 7, P.dleafLo);
    ellipse(ctx, ox + 24, 8 + sway, 12, 6, P.dleaf);
    ellipse(ctx, ox + 19, 6 + sway, 5, 3, P.dleafHi);
    speckle(ctx, ox + 12, 3, 24, 9, r, [P.dleafLo, P.leafHi], 10);
    // глаза
    px(ctx, ox + 18, 18 + sway, 4, 3, P.outline); px(ctx, ox + 27, 18 + sway, 4, 3, P.outline);
    px(ctx, ox + 19, 19 + sway, 2, 1, f === 3 ? P.red : P.bossCore); px(ctx, ox + 28, 19 + sway, 2, 1, f === 3 ? P.red : P.bossCore);
    // ядро
    circle(ctx, ox + 24, 29 + sway, 4, P.outline);
    circle(ctx, ox + 24, 29 + sway, 3, f >= 2 ? P.red : P.bossCore);
    circle(ctx, ox + 23, 28 + sway, 1, f >= 2 ? '#ffb3c1' : P.bossCoreHi);
    // рот
    px(ctx, ox + 21, 23 + sway, 7, 2, P.outline);
    px(ctx, ox + 22, 23 + sway, 1, 1, P.bossCoreHi); px(ctx, ox + 26, 23 + sway, 1, 1, P.bossCoreHi);
  }
  return canvas;
}
