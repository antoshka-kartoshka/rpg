import { PAL as P } from './palette.js';
import { makeCanvas, px, circle, ellipse, outlineRect } from './draw.js';

/** Спрайты интерактивных объектов. */
export function buildChest(open = false) {
  const { canvas, ctx } = makeCanvas(16, 16);
  px(ctx, 2, 7, 12, 7, P.trunkLo); px(ctx, 2, 7, 12, 6, P.trunk); px(ctx, 2, 7, 12, 1, P.trunkHi);
  if (open) {
    px(ctx, 2, 2, 12, 4, P.trunkLo); px(ctx, 3, 3, 10, 2, P.trunk);
    px(ctx, 4, 6, 8, 2, P.goldHi); px(ctx, 5, 5, 2, 2, P.gold); px(ctx, 9, 5, 2, 2, P.crystal);
  } else {
    px(ctx, 2, 4, 12, 4, P.trunkLo); px(ctx, 2, 4, 12, 3, P.trunkHi);
    px(ctx, 7, 4, 2, 8, P.goldLo); px(ctx, 6, 7, 4, 3, P.gold); px(ctx, 7, 8, 2, 1, P.trunkLo);
  }
  px(ctx, 2, 13, 12, 1, P.outline); outlineRect(ctx, 2, open ? 2 : 4, 12, open ? 12 : 10, P.outline);
  return canvas;
}
export function buildHerb() {
  const { canvas, ctx } = makeCanvas(16, 16);
  ellipse(ctx, 8, 13, 4, 1, 'rgba(10,10,20,.3)');
  px(ctx, 7, 7, 2, 7, P.greenLo);
  px(ctx, 4, 5, 3, 4, P.green); px(ctx, 9, 4, 3, 5, P.green);
  px(ctx, 3, 4, 2, 2, '#9fe8a4'); px(ctx, 10, 3, 2, 2, '#9fe8a4');
  circle(ctx, 8, 3, 2, P.crystal); px(ctx, 7, 2, 1, 1, P.crystalHi);
  px(ctx, 5, 8, 1, 1, P.crystalHi); px(ctx, 11, 7, 1, 1, P.crystalHi);
  return canvas;
}
export function buildTarget() {
  const { canvas, ctx } = makeCanvas(16, 24);
  ellipse(ctx, 8, 22, 5, 1, 'rgba(10,10,20,.3)');
  px(ctx, 7, 12, 2, 10, P.trunkLo);
  circle(ctx, 8, 8, 6, P.whiteLo); circle(ctx, 8, 8, 5, P.white);
  circle(ctx, 8, 8, 3, P.red); circle(ctx, 8, 8, 1, P.white);
  px(ctx, 2, 8, 12, 1, P.redLo); px(ctx, 8, 2, 1, 12, P.redLo);
  return canvas;
}
export function buildPedestal() {
  const { canvas, ctx } = makeCanvas(16, 24);
  ellipse(ctx, 8, 22, 6, 1, 'rgba(10,10,20,.3)');
  px(ctx, 4, 14, 8, 8, P.rockLo); px(ctx, 5, 14, 6, 8, P.rock); px(ctx, 5, 14, 2, 8, P.rockHi);
  px(ctx, 3, 12, 10, 3, P.rockHi); px(ctx, 3, 21, 10, 1, P.outline);
  px(ctx, 6, 4, 4, 8, P.crystalVioletLo); px(ctx, 7, 3, 2, 9, P.crystalViolet); px(ctx, 7, 3, 1, 4, P.crystalVioletHi);
  circle(ctx, 8, 3, 2, P.crystalVioletHi);
  return canvas;
}
export function buildNote() {
  const { canvas, ctx } = makeCanvas(12, 12);
  px(ctx, 2, 1, 8, 10, P.whiteLo); px(ctx, 3, 2, 6, 8, P.white);
  for (let i = 0; i < 4; i++) px(ctx, 4, 3 + i * 2, 4, 1, '#8890b8');
  px(ctx, 2, 10, 8, 1, P.outline);
  return canvas;
}
export function buildCrystalNode() {
  const { canvas, ctx } = makeCanvas(16, 16);
  ellipse(ctx, 8, 14, 5, 1, 'rgba(10,10,20,.3)');
  px(ctx, 6, 3, 4, 10, P.crystalVioletLo); px(ctx, 7, 2, 2, 11, P.crystalViolet); px(ctx, 7, 2, 1, 5, P.crystalVioletHi);
  px(ctx, 3, 8, 3, 5, P.crystalVioletLo); px(ctx, 11, 9, 2, 4, P.crystalVioletLo);
  px(ctx, 5, 13, 7, 1, P.outline);
  return canvas;
}
