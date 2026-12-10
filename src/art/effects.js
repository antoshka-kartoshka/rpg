import { PAL as P } from './palette.js';
import { makeCanvas, px, circle, ellipse } from './draw.js';

/** Снаряды и боевые эффекты. Всё в пиксельном стиле, без размытия. */

export function buildProjectiles() {
  // лист 8 кадров по 12×12: fire, water, wind, thorn, seed, bone, spark, void
  const { canvas, ctx } = makeCanvas(12 * 8, 12);
  const at = (i) => i * 12;
  // fire
  circle(ctx, at(0) + 6, 6, 4, P.fireLo); circle(ctx, at(0) + 6, 6, 3, P.fire); circle(ctx, at(0) + 5, 5, 1, P.fireHi);
  px(ctx, at(0) + 1, 5, 2, 2, P.fireLo); px(ctx, at(0) + 2, 3, 1, 1, P.fire);
  // water
  circle(ctx, at(1) + 6, 6, 4, P.mp ?? '#1f6fb0'); circle(ctx, at(1) + 6, 6, 3, P.waterMagic); circle(ctx, at(1) + 5, 5, 1, P.waterMagicHi);
  px(ctx, at(1) + 9, 3, 1, 2, P.waterMagicHi);
  // wind crescent
  px(ctx, at(2) + 3, 2, 2, 1, P.windHi); px(ctx, at(2) + 5, 3, 2, 2, P.wind); px(ctx, at(2) + 6, 5, 2, 3, P.windHi);
  px(ctx, at(2) + 5, 8, 2, 2, P.wind); px(ctx, at(2) + 3, 10, 2, 1, P.windHi);
  // thorn
  px(ctx, at(3) + 5, 2, 2, 8, P.spiritLo); px(ctx, at(3) + 2, 5, 8, 2, P.spiritLo);
  px(ctx, at(3) + 5, 4, 2, 4, P.spirit); px(ctx, at(3) + 4, 5, 4, 2, P.spirit); px(ctx, at(3) + 5, 5, 1, 1, P.spiritHi);
  // seed (boss)
  circle(ctx, at(4) + 6, 6, 3, P.bossRootLo); circle(ctx, at(4) + 6, 6, 2, P.bossCore); px(ctx, at(4) + 5, 5, 1, 1, P.bossCoreHi);
  // bone
  px(ctx, at(5) + 2, 5, 8, 2, P.bone); px(ctx, at(5) + 2, 4, 2, 4, P.bone); px(ctx, at(5) + 8, 4, 2, 4, P.bone);
  // spark
  px(ctx, at(6) + 5, 2, 2, 8, P.lightHi); px(ctx, at(6) + 2, 5, 8, 2, P.lightHi); px(ctx, at(6) + 4, 4, 4, 4, P.light);
  // void
  circle(ctx, at(7) + 6, 6, 4, P.spiritLo); circle(ctx, at(7) + 6, 6, 2, P.outline); px(ctx, at(7) + 4, 4, 1, 1, P.darkHi);
  return canvas;
}
export const PROJ_FRAME = { fire: 0, water: 1, wind: 2, thorn: 3, seed: 4, bone: 5, spark: 6, void: 7 };

/** Вспышка попадания: 4 кадра 16×16. */
export function buildHit() {
  const { canvas, ctx } = makeCanvas(16 * 4, 16);
  const sizes = [2, 5, 7, 4];
  for (let f = 0; f < 4; f++) {
    const ox = f * 16, s = sizes[f];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + f * .3;
      const x = Math.round(8 + Math.cos(a) * s), y = Math.round(8 + Math.sin(a) * s);
      px(ctx, ox + x - 1, y - 1, 2, 2, f < 2 ? P.lightHi : P.fireHi);
    }
    if (f < 2) circle(ctx, ox + 8, 8, 3 - f, P.white);
  }
  return canvas;
}

/** Взмах melee: 3 кадра 24×24 (дуга справа). */
export function buildSlash() {
  const { canvas, ctx } = makeCanvas(24 * 3, 24);
  for (let f = 0; f < 3; f++) {
    const ox = f * 24, r = 8 + f * 2;
    for (let a = -1.1; a <= 1.1; a += .12) {
      const x = Math.round(12 + Math.cos(a) * r), y = Math.round(12 + Math.sin(a) * r);
      px(ctx, ox + x, y, 2, 2, f === 1 ? P.white : P.steelHi);
    }
    for (let a = -.8; a <= .8; a += .15) {
      const x = Math.round(12 + Math.cos(a) * (r - 2)), y = Math.round(12 + Math.sin(a) * (r - 2));
      px(ctx, ox + x, y, 1, 1, P.crystalHi);
    }
  }
  return canvas;
}

/** Щит каменного барьера: 28×28. */
export function buildShield() {
  const { canvas, ctx } = makeCanvas(28, 28);
  circle(ctx, 14, 14, 13, 'rgba(216,180,124,.25)');
  for (let a = 0; a < Math.PI * 2; a += .22) {
    const x = Math.round(14 + Math.cos(a) * 12), y = Math.round(14 + Math.sin(a) * 12);
    px(ctx, x - 1, y - 1, 2, 2, P.earth);
  }
  for (let a = .3; a < Math.PI * 2; a += .9) {
    const x = Math.round(14 + Math.cos(a) * 9), y = Math.round(14 + Math.sin(a) * 9);
    px(ctx, x, y, 2, 2, P.earthHi);
  }
  return canvas;
}

/** Кольцо повышения уровня: 4 кадра 32×32. */
export function buildLevelRing() {
  const { canvas, ctx } = makeCanvas(32 * 4, 32);
  for (let f = 0; f < 4; f++) {
    const ox = f * 32, r = 6 + f * 4;
    for (let a = 0; a < Math.PI * 2; a += .16) {
      const x = Math.round(16 + Math.cos(a) * r), y = Math.round(16 + Math.sin(a) * r * .6);
      px(ctx, ox + x, y, 2, 2, f < 2 ? P.goldHi : P.gold);
    }
    for (let i = 0; i < 4; i++) px(ctx, ox + 8 + i * 5, 4 + f * 2, 1, 3, P.lightHi);
  }
  return canvas;
}

/** Блёстка подбора/сбора: 4 кадра 12×12. */
export function buildSparkle() {
  const { canvas, ctx } = makeCanvas(12 * 4, 12);
  const s = [1, 3, 4, 2];
  for (let f = 0; f < 4; f++) {
    const ox = f * 12, r = s[f];
    px(ctx, ox + 6, 6 - r, 1, r * 2 + 1, P.lightHi); px(ctx, ox + 6 - r, 6, r * 2 + 1, 1, P.lightHi);
    px(ctx, ox + 6 - 1, 6 - 1, 3, 3, P.white);
    if (f > 0) { px(ctx, ox + 2, 2, 1, 1, P.goldHi); px(ctx, ox + 9, 9, 1, 1, P.goldHi); }
  }
  return canvas;
}

/** Телеграф атаки босса: растущий круг предупреждения 48×48. */
export function buildTelegraph() {
  const { canvas, ctx } = makeCanvas(48, 48);
  for (let a = 0; a < Math.PI * 2; a += .1) {
    const x = Math.round(24 + Math.cos(a) * 22), y = Math.round(24 + Math.sin(a) * 22);
    px(ctx, x - 1, y - 1, 2, 2, P.red);
  }
  circle(ctx, 24, 24, 20, 'rgba(224,80,106,.18)');
  for (let a = 0; a < Math.PI * 2; a += .5) {
    const x = Math.round(24 + Math.cos(a) * 15), y = Math.round(24 + Math.sin(a) * 15);
    px(ctx, x, y, 2, 2, 'rgba(255,77,109,.5)');
  }
  return canvas;
}

/** Пиксельные цифры урона: 0-9 + '+' '!' (8×8). */
export function buildDigits() {
  const { canvas, ctx } = makeCanvas(8 * 12, 8);
  const glyphs = {
    '0': ['0110', '1001', '1001', '1001', '0110'], '1': ['0010', '0110', '0010', '0010', '0111'],
    '2': ['0110', '1001', '0010', '0100', '1111'], '3': ['1110', '0001', '0110', '0001', '1110'],
    '4': ['1001', '1001', '1111', '0001', '0001'], '5': ['1111', '1000', '1110', '0001', '1110'],
    '6': ['0110', '1000', '1110', '1001', '0110'], '7': ['1111', '0001', '0010', '0100', '0100'],
    '8': ['0110', '1001', '0110', '1001', '0110'], '9': ['0110', '1001', '0111', '0001', '0110'],
    '+': ['0000', '0010', '0111', '0010', '0000'], '!': ['0010', '0010', '0010', '0000', '0010']
  };
  const chars = '0123456789+!';
  for (let i = 0; i < chars.length; i++) {
    const g = glyphs[chars[i]];
    for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) {
      if (g[y][x] === '1') px(ctx, i * 8 + x * 2, 1 + y, 2, 1, '#ffffff');
    }
  }
  return canvas;
}
export const DIGIT_CHARS = '0123456789+!';

/** Монетка лута 8×8, 4 кадра вращения. */
export function buildCoin() {
  const { canvas, ctx } = makeCanvas(8 * 4, 8);
  const ws = [6, 4, 2, 4];
  for (let f = 0; f < 4; f++) {
    const ox = f * 8, w = ws[f];
    ellipse(ctx, ox + 4, 4, w / 2, 3, P.goldLo);
    ellipse(ctx, ox + 4, 3, Math.max(1, w / 2 - 1), 2, P.gold);
    px(ctx, ox + 3, 2, 1, 1, P.goldHi);
  }
  return canvas;
}

/** Мешочек/дроп предмета 10×10. */
export function buildDrop() {
  const { canvas, ctx } = makeCanvas(10, 10);
  ellipse(ctx, 5, 6, 4, 3, P.robeLo); ellipse(ctx, 5, 5, 3, 3, P.robe);
  px(ctx, 4, 1, 2, 2, P.robeLo); px(ctx, 3, 3, 4, 1, P.gold); px(ctx, 4, 4, 1, 1, P.robeHi);
  return canvas;
}
