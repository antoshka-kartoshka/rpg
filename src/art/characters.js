import { PAL as P } from './palette.js';
import { makeCanvas, px, ellipse } from './draw.js';

/**
 * Параметрический генератор гуманоидных спрайтов 16×24.
 * Лист: 4 кадра (стойка, шаг A, стойка, шаг B) × 4 направления (down, left, right, up).
 * Единая точка опоры: низ спрайта (ноги на y=23).
 */
export const CHAR_W = 16, CHAR_H = 24, CHAR_FRAMES = 4;
export const DIRS = ['down', 'left', 'right', 'up'];

const OUTFITS = {
  student: { top: P.white, topHi: '#ffffff', trim: P.cloth, trimHi: P.clothHi, legs: P.clothLo, shoes: P.trunkLo },
  robe: { top: P.robe, topHi: P.robeHi, trim: P.gold, trimHi: P.goldHi, legs: P.robeLo, shoes: P.robeLo, long: true },
  armor: { top: P.steel, topHi: P.steelHi, trim: P.red, trimHi: '#ff7c92', legs: P.steelLo, shoes: P.outline },
  apron: { top: P.greenLo, topHi: P.green, trim: P.white, trimHi: P.white, legs: P.trunkLo, shoes: P.trunk },
  leather: { top: P.leather, topHi: P.leatherHi, trim: P.gold, trimHi: P.goldHi, legs: P.leatherLo, shoes: P.trunkLo },
  cloak: { top: '#4a4460', topHi: '#5c5678', trim: P.crystalViolet, trimHi: P.crystalVioletHi, legs: '#38334a', shoes: P.outline, long: true },
  dress: { top: P.red, topHi: '#ff7c92', trim: P.white, trimHi: P.white, legs: P.redLo, shoes: P.trunkLo, long: true },
  guard: { top: P.steel, topHi: P.steelHi, trim: P.roofBlue, trimHi: P.roofBlueHi, legs: P.steelLo, shoes: P.outline },
  scholar: { top: '#3c5a96', topHi: '#5070bc', trim: P.gold, trimHi: P.goldHi, legs: '#2c447c', shoes: P.trunkLo, long: true }
};

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} o {skin, skinShade, hair, hairShade, style, outfit, body}
 */
function drawChar(ctx, ox, oy, dir, frame, o) {
  const of = OUTFITS[o.outfit] ?? OUTFITS.student;
  const step = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  const bob = step !== 0 ? 1 : 0;
  const X = (x) => ox + x, Y = (y) => oy + y + bob;
  const skin = o.skin, skinS = o.skinShade, hair = o.hair, hairS = o.hairShade;
  const side = dir === 'left' || dir === 'right';
  const flip = dir === 'left';
  const fx = (x) => X(flip ? 15 - x : x); // зеркалим правый профиль для левого

  // ---- ноги ----
  if (!of.long) {
    const l1 = step === 1 ? 1 : 0, l2 = step === -1 ? 1 : 0;
    px(ctx, X(5), Y(18 - l1), 2, 4 + l1 - bob, of.legs);
    px(ctx, X(9), Y(18 - l2), 2, 4 + l2 - bob, of.legs);
    px(ctx, X(5), Y(22 - bob), 2, 1, of.shoes);
    px(ctx, X(9), Y(22 - bob), 2, 1, of.shoes);
  } else {
    // длинная одежда: подол с шагом
    px(ctx, X(4), Y(15), 8, 7 - bob, of.legs);
    px(ctx, X(4), Y(15), 8, 2, of.top);
    px(ctx, X(4 + (step === 1 ? 0 : step === -1 ? 1 : 0)), Y(21 - bob), 3, 1, of.shoes);
    px(ctx, X(9), Y(21 - bob), 3, 1, of.shoes);
    px(ctx, X(4), Y(22 - bob), 8, 1, P.outline);
  }
  // ---- тело ----
  px(ctx, X(4), Y(11), 8, 7, of.top);
  px(ctx, X(4), Y(11), 8, 1, of.topHi);
  px(ctx, X(4), Y(17), 8, 1, of.trim);
  if (o.outfit === 'student') { px(ctx, X(7), Y(11), 2, 4, of.trim); px(ctx, X(7), Y(11), 1, 1, P.red); }
  if (o.outfit === 'apron') { px(ctx, X(5), Y(12), 6, 6, of.trim); px(ctx, X(5), Y(12), 6, 1, P.whiteLo); }
  if (o.outfit === 'armor' || o.outfit === 'guard') { px(ctx, X(5), Y(12), 6, 2, of.topHi); px(ctx, X(7), Y(14), 2, 3, of.trim); }
  if (o.outfit === 'robe' || o.outfit === 'scholar') { px(ctx, X(7), Y(11), 2, 7, of.trim); }
  // руки
  const armSwing = step;
  if (side) {
    px(ctx, fx(8), Y(12 + armSwing), 2, 5, of.top);
    px(ctx, fx(8), Y(16 + armSwing), 2, 2, skin);
  } else {
    px(ctx, X(3), Y(12 + armSwing), 1, 4, of.top); px(ctx, X(3), Y(16 + armSwing), 1, 1, skin);
    px(ctx, X(12), Y(12 - armSwing), 1, 4, of.top); px(ctx, X(12), Y(16 - armSwing), 1, 1, skin);
  }
  // ---- голова ----
  px(ctx, X(3), Y(2), 10, 9, skin);
  px(ctx, X(3), Y(10), 10, 1, skinS);
  px(ctx, X(2), Y(4), 1, 5, skinS); px(ctx, X(13), Y(4), 1, 5, skinS);
  // контур головы
  px(ctx, X(3), Y(1), 10, 1, P.outline); px(ctx, X(2), Y(2), 1, 9, P.outline); px(ctx, X(13), Y(2), 1, 9, P.outline);
  px(ctx, X(3), Y(11), 10, 1, P.outline);
  // ---- волосы / головной убор ----
  drawHair(ctx, X, Y, fx, dir, o, hair, hairS, flip);
  // ---- лицо ----
  if (dir === 'down') {
    px(ctx, X(5), Y(6), 2, 3, P.white); px(ctx, X(9), Y(6), 2, 3, P.white);
    px(ctx, X(5), Y(7), 2, 2, o.eye ?? P.eye); px(ctx, X(9), Y(7), 2, 2, o.eye ?? P.eye);
    px(ctx, X(5), Y(7), 1, 1, '#8fb4ff'); px(ctx, X(9), Y(7), 1, 1, '#8fb4ff');
    px(ctx, X(7), Y(9), 2, 1, skinS);
    if (o.beard) { px(ctx, X(4), Y(8), 8, 3, hair); px(ctx, X(6), Y(9), 4, 1, skinS); }
    if (o.glasses) { px(ctx, X(4), Y(6), 4, 3, P.goldLo); px(ctx, X(8), Y(6), 4, 3, P.goldLo); px(ctx, X(5), Y(7), 2, 1, P.crystalHi); px(ctx, X(9), Y(7), 2, 1, P.crystalHi); }
  } else if (side) {
    px(ctx, fx(9), Y(6), 2, 3, P.white); px(ctx, fx(9), Y(7), 2, 2, o.eye ?? P.eye);
    px(ctx, fx(11), Y(9), 1, 1, skinS);
    if (o.beard) px(ctx, fx(8), Y(8), 4, 3, hair);
    if (o.glasses) { px(ctx, fx(8), Y(6), 4, 3, P.goldLo); px(ctx, fx(9), Y(7), 2, 1, P.crystalHi); }
  }
}

function drawHair(ctx, X, Y, fx, dir, o, hair, hairS, flip) {
  const st = o.style ?? 'short';
  if (st === 'hood') {
    px(ctx, X(2), Y(1), 12, 10, o.hoodColor ?? '#4a4460');
    px(ctx, X(2), Y(1), 12, 2, '#5c5678');
    if (dir === 'down') { px(ctx, X(4), Y(4), 8, 7, o.skin); px(ctx, X(4), Y(4), 8, 1, o.skinShade); }
    else if (dir !== 'up') { px(ctx, fx(6), Y(4), 7, 7, o.skin); }
    px(ctx, X(2), Y(10), 12, 1, P.outline);
    return;
  }
  if (st === 'bald') {
    px(ctx, X(4), Y(1), 8, 2, o.skinShade);
    if (dir === 'up') px(ctx, X(3), Y(2), 10, 6, o.skinShade);
    return;
  }
  // базовая шапка волос
  px(ctx, X(3), Y(1), 10, 3, hair);
  px(ctx, X(2), Y(2), 1, 4, hair); px(ctx, X(13), Y(2), 1, 4, hair);
  px(ctx, X(3), Y(1), 10, 1, hairS);
  if (dir === 'up') { px(ctx, X(3), Y(2), 10, 8, hair); px(ctx, X(4), Y(2), 3, 7, hairS); px(ctx, X(3), Y(9), 10, 1, hairS); }
  if (dir === 'down') {
    px(ctx, X(3), Y(3), 2, 2, hair); px(ctx, X(11), Y(3), 2, 2, hair);
    px(ctx, X(5), Y(3), 2, 1, hair); px(ctx, X(9), Y(3), 2, 1, hair);
    if (st === 'spiky') { px(ctx, X(4), Y(0), 2, 2, hair); px(ctx, X(8), Y(0), 2, 2, hair); px(ctx, X(11), Y(0), 2, 2, hairS); }
  }
  if (dir === 'left' || dir === 'right') {
    px(ctx, fx(3), Y(3), 4, 5, hair); px(ctx, fx(3), Y(3), 2, 5, hairS);
    px(ctx, fx(9), Y(3), 3, 1, hair);
    if (st === 'spiky') { px(ctx, fx(5), Y(0), 2, 2, hair); px(ctx, fx(9), Y(0), 2, 2, hair); }
  }
  if (st === 'long') {
    if (dir === 'up') { px(ctx, X(3), Y(2), 10, 13, hair); px(ctx, X(4), Y(3), 2, 11, hairS); px(ctx, X(10), Y(3), 2, 11, hairS); }
    else { px(ctx, X(2), Y(4), 2, 9, hair); px(ctx, X(12), Y(4), 2, 9, hair); px(ctx, X(2), Y(12), 2, 1, hairS); px(ctx, X(12), Y(12), 2, 1, hairS); }
  }
  if (st === 'ponytail') {
    if (dir === 'up') { px(ctx, X(7), Y(3), 3, 3, hairS); px(ctx, X(8), Y(6), 2, 7, hair); px(ctx, X(8), Y(12), 2, 1, hairS); }
    else if (dir === 'down') { px(ctx, X(12), Y(3), 3, 2, hair); px(ctx, X(13), Y(5), 2, 6, hair); }
    else { px(ctx, fx(2), Y(3), 3, 2, hair); px(ctx, fx(1), Y(5), 2, 6, hair); }
  }
  if (st === 'bob') {
    if (dir !== 'up') { px(ctx, X(2), Y(4), 2, 6, hair); px(ctx, X(12), Y(4), 2, 6, hair); px(ctx, X(2), Y(9), 2, 1, hairS); px(ctx, X(12), Y(9), 2, 1, hairS); }
    else { px(ctx, X(3), Y(2), 10, 8, hair); px(ctx, X(3), Y(9), 10, 1, hairS); }
  }
  if (st === 'bun') {
    px(ctx, X(6), Y(0), 4, 2, hair); px(ctx, X(6), Y(0), 4, 1, hairS);
  }
}

/** Строит лист спрайта персонажа. */
export function buildCharSheet(opts) {
  const { canvas, ctx } = makeCanvas(CHAR_W * CHAR_FRAMES, CHAR_H * 4);
  for (let d = 0; d < 4; d++) for (let f = 0; f < CHAR_FRAMES; f++) {
    drawChar(ctx, f * CHAR_W, d * CHAR_H, DIRS[d], f, opts);
  }
  return canvas;
}

/** Скелет: тот же скелет геометрии, костяная палитра, череп. */
export function buildSkeletonSheet() {
  const { canvas, ctx } = makeCanvas(CHAR_W * CHAR_FRAMES, CHAR_H * 4);
  for (let d = 0; d < 4; d++) for (let f = 0; f < CHAR_FRAMES; f++) {
    const ox = f * CHAR_W, oy = d * CHAR_H;
    const dir = DIRS[d], step = f === 1 ? 1 : f === 3 ? -1 : 0, bob = step ? 1 : 0;
    const X = (x) => ox + x, Y = (y) => oy + y + bob;
    // ноги
    px(ctx, X(5), Y(18), 2, 4 - bob, P.bone); px(ctx, X(9), Y(18), 2, 4 - bob, P.bone);
    px(ctx, X(5), Y(22 - bob), 2, 1, P.boneLo); px(ctx, X(9), Y(22 - bob), 2, 1, P.boneLo);
    // рёбра
    px(ctx, X(4), Y(11), 8, 7, P.boneLo);
    for (let i = 0; i < 3; i++) px(ctx, X(4), Y(12 + i * 2), 8, 1, P.bone);
    px(ctx, X(7), Y(11), 2, 7, P.bone);
    // руки
    px(ctx, X(3), Y(12 + step), 1, 5, P.bone); px(ctx, X(12), Y(12 - step), 1, 5, P.bone);
    // меч в правой руке
    px(ctx, X(13), Y(8 - step), 1, 8, P.steel); px(ctx, X(13), Y(8 - step), 1, 2, P.steelHi); px(ctx, X(12), Y(15 - step), 3, 1, P.goldLo);
    // череп
    px(ctx, X(3), Y(2), 10, 9, P.bone); px(ctx, X(3), Y(10), 10, 1, P.boneLo);
    px(ctx, X(3), Y(1), 10, 1, P.outline); px(ctx, X(2), Y(2), 1, 9, P.outline); px(ctx, X(13), Y(2), 1, 9, P.outline); px(ctx, X(3), Y(11), 10, 1, P.outline);
    if (dir === 'down') {
      px(ctx, X(5), Y(6), 2, 3, P.outline); px(ctx, X(9), Y(6), 2, 3, P.outline);
      px(ctx, X(5), Y(7), 1, 1, P.crystalViolet); px(ctx, X(9), Y(7), 1, 1, P.crystalViolet);
      px(ctx, X(6), Y(10), 4, 1, P.boneLo); px(ctx, X(7), Y(9), 1, 1, P.outline);
    } else if (dir === 'up') {
      px(ctx, X(4), Y(3), 8, 6, P.boneLo); px(ctx, X(5), Y(4), 6, 4, P.bone);
    } else {
      const fx = (x) => X(dir === 'left' ? 15 - x : x);
      px(ctx, fx(9), Y(6), 2, 3, P.outline); px(ctx, fx(9), Y(7), 1, 1, P.crystalViolet);
      px(ctx, fx(10), Y(10), 3, 1, P.boneLo);
    }
  }
  return canvas;
}

/** Пресеты внешности NPC (все оригинальные). */
export const NPC_LOOKS = {
  mira: { style: 'ponytail', outfit: 'student', body: 1, hair: '#c4503c', hairShade: '#96382a', skin: P.skin[0], skinShade: P.skinShade[0], eye: '#3aa04a' },
  elara: { style: 'long', outfit: 'robe', body: 1, hair: '#5a7ac4', hairShade: '#3c5a96', skin: P.skin[0], skinShade: P.skinShade[0], eye: '#7c52cc' },
  arden: { style: 'bald', outfit: 'scholar', body: 0, hair: '#e8e8f0', hairShade: '#b8b8c8', skin: P.skin[1], skinShade: P.skinShade[1], beard: true, eye: '#3a5fc4' },
  roderick: { style: 'short', outfit: 'armor', body: 0, hair: '#3a3448', hairShade: '#26222f', skin: P.skin[1], skinShade: P.skinShade[1], beard: true, eye: '#6c5030' },
  neris: { style: 'bob', outfit: 'apron', body: 1, hair: '#4a955c', hairShade: '#2e7440', skin: P.skin[0], skinShade: P.skinShade[0], eye: '#3aa04a' },
  borin: { style: 'bald', outfit: 'leather', body: 0, hair: '#8a5a3a', hairShade: '#6c4228', skin: P.skin[1], skinShade: P.skinShade[1], beard: true, eye: '#6c5030' },
  celine: { style: 'bun', outfit: 'scholar', body: 1, hair: '#e8d8a0', hairShade: '#c4b478', skin: P.skin[0], skinShade: P.skinShade[0], glasses: true, eye: '#3a5fc4' },
  kael: { style: 'spiky', outfit: 'leather', body: 0, hair: '#e8e8f0', hairShade: '#b8b8c8', skin: P.skin[0], skinShade: P.skinShade[0], eye: '#c4503c' },
  guard: { style: 'short', outfit: 'guard', body: 0, hair: '#3a3448', hairShade: '#26222f', skin: P.skin[1], skinShade: P.skinShade[1] },
  student_m: { style: 'short', outfit: 'student', body: 0, hair: '#8a5a3a', hairShade: '#6c4228', skin: P.skin[0], skinShade: P.skinShade[0] },
  student_f: { style: 'bob', outfit: 'student', body: 1, hair: '#b06ce8', hairShade: '#7c52cc', skin: P.skin[1], skinShade: P.skinShade[1] },
  villager_m: { style: 'short', outfit: 'apron', body: 0, hair: '#6c5030', hairShade: '#4c3820', skin: P.skin[1], skinShade: P.skinShade[1] },
  villager_f: { style: 'long', outfit: 'dress', body: 1, hair: '#e8d8a0', hairShade: '#c4b478', skin: P.skin[0], skinShade: P.skinShade[0] },
  traveler: { style: 'hood', outfit: 'cloak', body: 0, hair: '#3a3448', hairShade: '#26222f', skin: P.skin[1], skinShade: P.skinShade[1], hoodColor: '#38334a' }
};
