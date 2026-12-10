import { PAL as P } from './palette.js';
import { makeCanvas, px, circle, ellipse, outlineRect } from './draw.js';

/** Иконки предметов и заклинаний 16×16, единый стиль с тёмным контуром. */
const D = {};
const bottle = (c, liquid, hi, big = false) => {
  px(c, 6, 1, 4, 2, P.trunkLo); px(c, 7, 3, 2, 2, P.whiteLo);
  if (big) { ellipse(c, 8, 10, 5, 5, P.outline); ellipse(c, 8, 10, 4, 4, liquid); ellipse(c, 6, 8, 2, 2, hi); px(c, 7, 3, 2, 3, P.whiteLo); }
  else { ellipse(c, 8, 10, 4, 4, P.outline); ellipse(c, 8, 10, 3, 3, liquid); ellipse(c, 7, 9, 1, 1, hi); }
  px(c, 6, 5, 4, 2, 'rgba(255,255,255,.35)');
};
D.potion_red = (c) => bottle(c, P.red, '#ff9cb0');
D.potion_crimson = (c) => bottle(c, '#c22743', '#ff5d73', true);
D.potion_blue = (c) => bottle(c, P.mp, P.waterMagicHi);
D.potion_green = (c) => bottle(c, P.green, '#b0ffc0');
D.potion_orange = (c) => bottle(c, P.ember, P.fireHi);
D.potion_steel = (c) => bottle(c, P.steel, P.steelHi);
D.herb = (c) => {
  px(c, 7, 6, 2, 8, P.greenLo); px(c, 5, 4, 2, 4, P.green); px(c, 9, 3, 2, 5, P.green);
  px(c, 4, 3, 2, 2, P.greenHi ?? '#9fe8a4'); px(c, 10, 2, 2, 2, '#9fe8a4');
  px(c, 6, 1, 4, 3, P.crystal); px(c, 7, 1, 2, 1, P.crystalHi); px(c, 7, 13, 2, 1, P.outline);
};
D.gel = (c) => { ellipse(c, 8, 10, 6, 4, P.slimeLo); ellipse(c, 8, 9, 5, 4, P.slime); ellipse(c, 6, 7, 2, 2, P.slimeHi); px(c, 2, 13, 12, 1, P.outline); };
D.fang = (c) => { px(c, 6, 2, 4, 3, P.white); px(c, 7, 5, 3, 5, P.white); px(c, 8, 10, 2, 3, P.whiteLo); px(c, 8, 13, 1, 1, P.outline); px(c, 6, 2, 1, 3, P.whiteLo); };
D.shard = (c) => { px(c, 7, 1, 2, 4, P.spirit); px(c, 5, 5, 5, 5, P.spirit); px(c, 6, 10, 3, 4, P.spiritLo); px(c, 6, 5, 2, 4, P.spiritHi); px(c, 7, 13, 1, 1, P.outline); };
D.bone = (c) => { px(c, 4, 7, 8, 2, P.bone); px(c, 3, 5, 3, 3, P.bone); px(c, 3, 9, 3, 3, P.boneLo); px(c, 10, 5, 3, 3, P.bone); px(c, 10, 9, 3, 3, P.boneLo); };
D.crystal = (c) => { px(c, 6, 2, 4, 11, P.crystalLo); px(c, 7, 1, 2, 12, P.crystal); px(c, 7, 1, 1, 6, P.crystalHi); px(c, 4, 8, 2, 5, P.crystalLo); px(c, 10, 9, 2, 4, P.crystalLo); px(c, 5, 13, 6, 1, P.outline); };
D.crystal_violet = (c) => { px(c, 6, 2, 4, 11, P.crystalVioletLo); px(c, 7, 1, 2, 12, P.crystalViolet); px(c, 7, 1, 1, 6, P.crystalVioletHi); px(c, 4, 8, 2, 5, P.crystalVioletLo); px(c, 10, 9, 2, 4, P.crystalVioletLo); px(c, 5, 13, 6, 1, P.outline); };
D.sword = (c) => { px(c, 7, 1, 2, 9, P.steel); px(c, 7, 1, 1, 9, P.steelHi); px(c, 5, 10, 6, 2, P.goldLo); px(c, 7, 12, 2, 3, P.trunkLo); px(c, 6, 14, 4, 1, P.gold); };
D.staff = (c) => { px(c, 7, 4, 2, 11, P.trunk); px(c, 7, 4, 1, 11, P.trunkHi); circle(c, 8, 3, 3, P.robeLo); circle(c, 8, 3, 2, P.crystalViolet); px(c, 7, 2, 1, 1, P.crystalVioletHi); };
D.wand = (c) => { px(c, 5, 8, 2, 7, P.trunk); px(c, 6, 7, 2, 2, P.trunkHi); px(c, 8, 3, 2, 5, P.gold); px(c, 9, 1, 2, 3, P.fireHi); px(c, 10, 2, 1, 1, P.white); px(c, 7, 4, 1, 2, P.fire); };
D.orb = (c) => { circle(c, 8, 8, 5, P.outline); circle(c, 8, 8, 4, P.fireLo); circle(c, 8, 8, 3, P.fire); circle(c, 7, 7, 1, P.fireHi); px(c, 5, 12, 6, 2, P.goldLo); };
D.robe = (c) => { px(c, 5, 2, 6, 3, P.robeHi); px(c, 4, 4, 8, 9, P.robe); px(c, 3, 5, 2, 6, P.robeLo); px(c, 11, 5, 2, 6, P.robeLo); px(c, 7, 4, 2, 9, P.gold); px(c, 4, 13, 8, 1, P.outline); };
D.vest = (c) => { px(c, 4, 3, 8, 10, P.leather); px(c, 4, 3, 8, 2, P.leatherHi); px(c, 7, 3, 2, 10, P.leatherLo); px(c, 5, 6, 2, 2, P.gold); px(c, 9, 6, 2, 2, P.gold); px(c, 4, 13, 8, 1, P.outline); };
D.charm = (c) => { circle(c, 8, 9, 4, P.goldLo); circle(c, 8, 9, 3, P.gold); circle(c, 8, 9, 2, P.green); px(c, 7, 8, 1, 1, '#b0ffc0'); px(c, 7, 2, 2, 3, P.goldLo); px(c, 6, 1, 4, 1, P.red); };
D.boots = (c) => { px(c, 3, 4, 4, 7, P.leather); px(c, 9, 4, 4, 7, P.leather); px(c, 2, 11, 6, 3, P.leatherLo); px(c, 8, 11, 6, 3, P.leatherLo); px(c, 3, 4, 4, 2, P.leatherHi); px(c, 9, 4, 4, 2, P.leatherHi); px(c, 2, 13, 12, 1, P.outline); };
D.note = (c) => { px(c, 3, 2, 10, 12, P.whiteLo); px(c, 4, 3, 8, 10, P.white); for (let i = 0; i < 4; i++) px(c, 5, 4 + i * 2, 6, 1, '#8890b8'); px(c, 3, 13, 10, 1, P.outline); px(c, 10, 2, 3, 3, P.goldLo); };
D.book = (c) => { px(c, 3, 2, 10, 12, P.roofBlueLo); px(c, 4, 3, 8, 10, P.roofBlue); px(c, 4, 3, 2, 10, P.roofBlueLo); px(c, 7, 5, 4, 4, P.gold); px(c, 8, 6, 2, 2, P.roofBlueLo); px(c, 3, 13, 10, 1, P.outline); };
D.book_green = (c) => { px(c, 3, 2, 10, 12, P.greenLo); px(c, 4, 3, 8, 10, '#3aa04a'); px(c, 4, 3, 2, 10, P.greenLo); px(c, 7, 5, 4, 4, P.gold); px(c, 3, 13, 10, 1, P.outline); };
D.coin = (c) => { circle(c, 8, 8, 6, P.goldLo); circle(c, 8, 8, 5, P.gold); circle(c, 8, 8, 3, P.goldHi); px(c, 7, 6, 2, 4, P.goldLo); };
D.heart = (c) => { px(c, 3, 4, 4, 4, P.bossCore); px(c, 9, 4, 4, 4, P.bossCore); px(c, 3, 7, 10, 4, P.bossCore); px(c, 5, 11, 6, 2, P.bossCore); px(c, 7, 13, 2, 1, P.bossCore); px(c, 4, 5, 2, 2, P.bossCoreHi); px(c, 7, 6, 2, 6, P.greenLo); px(c, 2, 4, 1, 4, P.outline); px(c, 13, 4, 1, 4, P.outline); };
D.flower = (c) => { px(c, 7, 7, 2, 7, P.greenLo); px(c, 5, 9, 2, 2, P.green); const pc = P.white; px(c, 6, 2, 4, 3, pc); px(c, 4, 4, 3, 3, pc); px(c, 9, 4, 3, 3, pc); px(c, 6, 6, 4, 2, pc); px(c, 7, 4, 2, 2, P.crystalHi); px(c, 7, 13, 2, 1, P.outline); };
D.star = (c) => { px(c, 7, 1, 2, 5, P.lightHi); px(c, 1, 6, 14, 2, P.lightHi); px(c, 4, 8, 3, 4, P.light); px(c, 9, 8, 3, 4, P.light); px(c, 6, 5, 4, 4, P.white); px(c, 7, 12, 2, 2, P.light); };
D.apple = (c) => { circle(c, 8, 9, 5, P.redLo); circle(c, 8, 9, 4, P.red); circle(c, 6, 7, 1, '#ff9cb0'); px(c, 8, 2, 1, 3, P.trunkLo); px(c, 9, 2, 3, 2, P.green); };
D.key = (c) => { circle(c, 5, 5, 3, P.goldLo); circle(c, 5, 5, 2, P.gold); circle(c, 5, 5, 1, P.outline); px(c, 7, 7, 6, 2, P.gold); px(c, 11, 9, 2, 2, P.gold); px(c, 9, 9, 1, 2, P.gold); };

/* иконки заклинаний */
D.sp_fire = (c) => { px(c, 7, 1, 2, 3, P.fireHi); px(c, 5, 4, 6, 6, P.fire); px(c, 4, 7, 8, 5, P.fireLo); px(c, 6, 6, 4, 5, P.fire); px(c, 7, 8, 2, 3, P.fireHi); px(c, 4, 12, 8, 1, P.outline); };
D.sp_water = (c) => { px(c, 7, 1, 2, 3, P.waterMagic); px(c, 6, 4, 4, 3, P.waterMagic); ellipse(c, 8, 9, 4, 4, P.mp); ellipse(c, 8, 9, 3, 3, P.waterMagic); ellipse(c, 7, 8, 1, 1, P.waterMagicHi); };
D.sp_wind = (c) => { px(c, 3, 4, 8, 2, P.wind); px(c, 9, 2, 3, 2, P.windHi); px(c, 2, 8, 10, 2, P.windHi); px(c, 10, 10, 3, 2, P.wind); px(c, 4, 12, 7, 2, P.wind); };
D.sp_shield = (c) => { px(c, 4, 2, 8, 3, P.earthHi); px(c, 3, 4, 10, 6, P.earth); px(c, 5, 10, 6, 3, P.earth); px(c, 7, 13, 2, 1, P.earth); px(c, 6, 5, 4, 4, P.earthHi); px(c, 7, 6, 2, 2, P.trunkLo); };
D.sp_heal = (c) => { px(c, 6, 3, 4, 10, P.green); px(c, 3, 6, 10, 4, P.green); px(c, 7, 4, 2, 8, '#b0ffc0'); px(c, 4, 7, 8, 2, '#b0ffc0'); px(c, 2, 2, 2, 2, P.lightHi); px(c, 12, 12, 2, 2, P.lightHi); };
D.sp_locked = (c) => { px(c, 5, 7, 6, 6, P.muted2 ?? '#6b74a0'); px(c, 6, 3, 4, 4, 'rgba(107,116,160,.6)'); px(c, 7, 4, 2, 3, '#101430'); px(c, 7, 9, 2, 2, '#101430'); };

export function buildIcon(type) {
  const { canvas, ctx } = makeCanvas(16, 16);
  (D[type] ?? D.coin)(ctx);
  return canvas;
}
export const ICON_TYPES = Object.keys(D);
