import { PAL as P } from './palette.js';
import { makeCanvas, px, circle, ellipse, speckle, outlineRect } from './draw.js';
import { T, TILESET_COLS, TILESET_ROWS } from './tileIndex.js';
import { makeRng } from '../utils/rng.js';

/**
 * Генератор тайлсета 16×16. Каждый тайл рисуется детерминированно,
 * стиль единый: тёмный контур, 3 тона на материал, мягкий шум.
 */
const D = {};

const grassBase = (c, r, hi, lo) => {
  px(c, 0, 0, 16, 16, P.grass === hi ? P.grass : hi);
  speckle(c, 0, 0, 16, 16, r, [lo, P.grassHi], 14);
};
D[T.GRASS] = (c, r) => { px(c, 0, 0, 16, 16, P.grass); speckle(c, 0, 0, 16, 16, r, [P.grassLo, P.grassHi], 12); };
D[T.GRASS_V1] = (c, r) => { D[T.GRASS](c, r); for (let i = 0; i < 4; i++) { const x = 2 + Math.floor(r() * 12), y = 3 + Math.floor(r() * 10); px(c, x, y, 1, 3, P.grassDk); px(c, x + 1, y + 1, 1, 2, P.grassHi); } };
D[T.GRASS_V2] = (c, r) => { D[T.GRASS](c, r); const cols = [P.flowerRed, P.flowerYellow, P.flowerWhite]; for (let i = 0; i < 3; i++) { const x = 2 + Math.floor(r() * 11), y = 2 + Math.floor(r() * 11); px(c, x, y + 1, 1, 2, P.grassDk); px(c, x - 1, y, 3, 1, cols[i]); px(c, x, y - 1, 1, 3, cols[i]); px(c, x, y, 1, 1, P.flowerYellow); } };
D[T.DIRT] = (c, r) => { px(c, 0, 0, 16, 16, P.dirt); speckle(c, 0, 0, 16, 16, r, [P.dirtLo, P.dirtHi], 14); };
D[T.DIRT_V] = (c, r) => { D[T.DIRT](c, r); px(c, 3 + Math.floor(r() * 8), 4 + Math.floor(r() * 8), 2, 1, P.dirtLo); px(c, 2 + Math.floor(r() * 10), 2 + Math.floor(r() * 10), 1, 1, P.rockLo); };
D[T.COBBLE] = (c, r) => {
  px(c, 0, 0, 16, 16, P.cobble);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const ox = (y % 2) * 2;
    px(c, x * 4 + ox, y * 4, 3, 3, r() < .3 ? P.cobbleHi : P.cobble);
    px(c, x * 4 + ox, y * 4 + 3, 4, 1, P.cobbleLine);
    px(c, x * 4 + ox + 3, y * 4, 1, 3, P.cobbleLine);
  }
  speckle(c, 0, 0, 16, 16, r, [P.cobbleLo], 6);
};
D[T.COBBLE_V] = (c, r) => { D[T.COBBLE](c, r); px(c, 2 + Math.floor(r() * 10), 2 + Math.floor(r() * 10), 2, 2, P.cobbleLo); px(c, 1 + Math.floor(r() * 12), 1 + Math.floor(r() * 12), 1, 1, P.grassLo); };
const water = (c, r, phase) => {
  px(c, 0, 0, 16, 16, P.water);
  speckle(c, 0, 0, 16, 16, r, [P.waterLo], 8);
  for (let i = 0; i < 3; i++) { const x = Math.floor(r() * 12), y = 2 + Math.floor(r() * 12); px(c, x + phase, y, 3, 1, P.waterHi); px(c, x + 1 + phase, y + 1, 2, 1, P.waterFoam); }
};
D[T.WATER_A] = (c, r) => water(c, r, 0);
D[T.WATER_B] = (c, r) => water(c, makeRng(77), 1);
D[T.SAND] = (c, r) => { px(c, 0, 0, 16, 16, P.sand); speckle(c, 0, 0, 16, 16, r, [P.sandLo], 10); };
D[T.DGRASS] = (c, r) => { px(c, 0, 0, 16, 16, P.dgrass); speckle(c, 0, 0, 16, 16, r, [P.dgrassLo, P.dgrassHi], 12); };
D[T.DGRASS_V] = (c, r) => { D[T.DGRASS](c, r); for (let i = 0; i < 3; i++) { const x = 2 + Math.floor(r() * 12), y = 3 + Math.floor(r() * 10); px(c, x, y, 1, 3, P.forestLo); px(c, x + 1, y + 1, 1, 2, P.dgrassHi); } };
D[T.FOREST] = (c, r) => { px(c, 0, 0, 16, 16, P.forest); speckle(c, 0, 0, 16, 16, r, [P.forestLo, P.forestHi], 12); px(c, Math.floor(r() * 12), Math.floor(r() * 12), 2, 1, P.forestLo); };
D[T.CAVE] = (c, r) => { px(c, 0, 0, 16, 16, P.cave); speckle(c, 0, 0, 16, 16, r, [P.caveLo, P.caveHi], 12); };
D[T.CAVE_V] = (c, r) => { D[T.CAVE](c, r); px(c, 2 + Math.floor(r() * 9), 3 + Math.floor(r() * 9), 3, 1, P.caveLo); px(c, 1 + Math.floor(r() * 11), 1 + Math.floor(r() * 11), 1, 1, P.caveWallHi); };
D[T.CAVEWALL_TOP] = (c, r) => { px(c, 0, 0, 16, 16, P.caveWall); speckle(c, 0, 0, 16, 16, r, [P.caveWallLo, P.caveWallHi], 10); };
D[T.CAVEWALL_FACE] = (c, r) => {
  px(c, 0, 0, 16, 16, P.caveWallHi); px(c, 0, 0, 16, 3, P.caveWall);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) { const ox = (y % 2) * 4; px(c, x * 8 + ox, 3 + y * 4, 7, 3, P.caveWall); px(c, x * 8 + ox, 3 + y * 4, 7, 1, P.caveWallHi); }
  px(c, 0, 15, 16, 1, P.outline); speckle(c, 0, 3, 16, 12, r, [P.caveWallLo], 6);
};
D[T.WOOD] = (c, r) => {
  px(c, 0, 0, 16, 16, P.wood);
  for (let y = 0; y < 4; y++) { px(c, 0, y * 4 + 3, 16, 1, P.woodLine); px(c, (y % 2) * 8 + 4, y * 4, 1, 3, P.woodLine); }
  speckle(c, 0, 0, 16, 16, r, [P.woodHi], 6);
};
D[T.WOOD_V] = (c, r) => { D[T.WOOD](c, r); px(c, 3 + Math.floor(r() * 9), 1 + Math.floor(r() * 12), 2, 1, P.woodLo); };
D[T.CARPET_R] = (c, r) => { px(c, 0, 0, 16, 16, P.carpetRed); speckle(c, 0, 0, 16, 16, r, [P.carpetRedLo], 8); px(c, 0, 0, 16, 1, P.carpetRedHi); px(c, 0, 15, 16, 1, P.carpetRedLo); };
D[T.CARPET_B] = (c, r) => { px(c, 0, 0, 16, 16, P.carpetBlue); speckle(c, 0, 0, 16, 16, r, [P.carpetBlueLo], 8); px(c, 0, 0, 16, 1, P.carpetBlueHi); px(c, 0, 15, 16, 1, P.carpetBlueLo); };
const wallFace = (c, r, base, hi, lo, line) => {
  px(c, 0, 0, 16, 16, base);
  for (let y = 0; y < 4; y++) { const ox = (y % 2) * 4; for (let x = -1; x < 3; x++) { px(c, x * 8 + ox, y * 4, 7, 3, base); px(c, x * 8 + ox, y * 4 + 3, 8, 1, line); px(c, x * 8 + ox + 7, y * 4, 1, 4, line); px(c, x * 8 + ox, y * 4, 7, 1, hi); } }
  speckle(c, 0, 0, 16, 16, r, [lo], 5); px(c, 0, 15, 16, 1, P.outline);
};
D[T.WALL_STONE_FACE] = (c, r) => wallFace(c, r, P.wallStone, P.wallStoneHi, P.wallStoneLo, P.wallStoneLine);
D[T.WALL_STONE_TOP] = (c, r) => { px(c, 0, 0, 16, 16, P.wallStoneLo); speckle(c, 0, 0, 16, 16, r, [P.wallStone, P.wallStoneLine], 10); };
D[T.WALL_WOOD_FACE] = (c, r) => {
  px(c, 0, 0, 16, 16, P.wallWood);
  for (let x = 0; x < 4; x++) { px(c, x * 4, 0, 1, 16, P.wallWoodLine); px(c, x * 4 + 1, 0, 1, 16, P.wallWoodHi); }
  px(c, 0, 0, 16, 2, P.wallWoodLo); px(c, 0, 14, 16, 2, P.wallWoodLo); px(c, 0, 15, 16, 1, P.outline);
  speckle(c, 0, 2, 16, 12, r, [P.wallWoodLo], 4);
};
D[T.WALL_WOOD_TOP] = (c, r) => { px(c, 0, 0, 16, 16, P.wallWoodLo); speckle(c, 0, 0, 16, 16, r, [P.wallWoodLine], 8); };
D[T.WALL_ACAD_FACE] = (c, r) => wallFace(c, r, P.wallAcademy, P.wallAcademyHi, P.wallAcademyLo, P.wallAcademyLine);
D[T.WALL_ACAD_TOP] = (c, r) => { px(c, 0, 0, 16, 16, P.wallAcademyLo); speckle(c, 0, 0, 16, 16, r, [P.wallAcademyLine], 8); };
const roof = (c, r, base, hi, lo, edge) => {
  px(c, 0, 0, 16, 16, base);
  for (let y = 0; y < 4; y++) {
    px(c, 0, y * 4 + 3, 16, 1, lo);
    for (let x = 0; x < 4; x++) { const ox = (y % 2) * 2; px(c, x * 4 + ox, y * 4, 3, 1, hi); px(c, x * 4 + ox + 3, y * 4, 1, 3, lo); }
  }
  if (edge) { px(c, 0, 13, 16, 3, lo); px(c, 0, 13, 16, 1, hi); px(c, 0, 15, 16, 1, P.outline); }
  speckle(c, 0, 0, 16, 13, r, [lo], 4);
};
D[T.ROOF_RED] = (c, r) => roof(c, r, P.roofRed, P.roofRedHi, P.roofRedLo, false);
D[T.ROOF_RED_EDGE] = (c, r) => roof(c, r, P.roofRed, P.roofRedHi, P.roofRedLo, true);
D[T.ROOF_BLUE] = (c, r) => roof(c, r, P.roofBlue, P.roofBlueHi, P.roofBlueLo, false);
D[T.ROOF_BLUE_EDGE] = (c, r) => roof(c, r, P.roofBlue, P.roofBlueHi, P.roofBlueLo, true);
const trunk = (c, r, dark) => {
  const g = dark ? P.dgrass : P.grass;
  px(c, 0, 0, 16, 16, g); speckle(c, 0, 0, 16, 16, r, [dark ? P.dgrassLo : P.grassLo], 8);
  px(c, 5, 2, 6, 13, P.trunk); px(c, 5, 2, 2, 13, P.trunkHi); px(c, 9, 2, 2, 13, P.trunkLo);
  px(c, 4, 13, 8, 2, P.trunkLo); px(c, 3, 14, 10, 1, P.outline);
  px(c, 7, 6, 1, 3, P.trunkLo); px(c, 6, 10, 1, 2, P.trunkLo);
};
D[T.TRUNK] = (c, r) => trunk(c, r, false);
D[T.DTRUNK] = (c, r) => trunk(c, r, true);
const canopy = (c, r, part, dark) => {
  const base = dark ? P.dleaf : P.leaf, hi = dark ? P.dleafHi : P.leafHi, lo = dark ? P.dleafLo : P.leafLo;
  const cx = part % 2 === 0 ? 14 : 1, cy = part < 2 ? 14 : 2;
  ellipse(c, cx, cy, 15, 13, lo);
  ellipse(c, cx, cy - 1, 13, 11, base);
  ellipse(c, cx - (part % 2 === 0 ? 3 : -3), cy - 3, 8, 6, hi);
  speckle(c, 0, 0, 16, 16, r, [lo, hi], 10);
  // контур по внешнему краю
  if (part === 0 || part === 2) px(c, 0, part < 2 ? 4 : 0, 1, 12, P.outline);
  if (part === 1 || part === 3) px(c, 15, part < 2 ? 4 : 0, 1, 12, P.outline);
  if (part < 2) px(c, part === 0 ? 2 : 0, 0, 14, 1, P.outline);
};
D[T.CANOPY_TL] = (c, r) => canopy(c, r, 0, false);
D[T.CANOPY_TR] = (c, r) => canopy(c, r, 1, false);
D[T.CANOPY_BL] = (c, r) => canopy(c, r, 2, false);
D[T.CANOPY_BR] = (c, r) => canopy(c, r, 3, false);
D[T.DCAN_TL] = (c, r) => canopy(c, r, 0, true);
D[T.DCAN_TR] = (c, r) => canopy(c, r, 1, true);
D[T.DCAN_BL] = (c, r) => canopy(c, r, 2, true);
D[T.DCAN_BR] = (c, r) => canopy(c, r, 3, true);
D[T.BUSH] = (c, r) => {
  D[T.GRASS](c, r);
  ellipse(c, 8, 10, 7, 5, P.leafLo); ellipse(c, 8, 9, 6, 4, P.leaf); ellipse(c, 6, 7, 3, 2, P.leafHi);
  px(c, 1, 13, 14, 1, P.outline); speckle(c, 2, 5, 12, 8, r, [P.leafLo], 5);
  if (r() < .5) { px(c, 5, 8, 1, 1, P.flowerRed); px(c, 10, 10, 1, 1, P.flowerRed); }
};
D[T.FLOWERS] = (c, r) => { D[T.GRASS_V2](c, makeRng(41)); };
D[T.ROCK] = (c, r) => {
  D[T.GRASS](c, r);
  ellipse(c, 8, 11, 6, 4, P.rockLo); ellipse(c, 8, 9, 5, 4, P.rock); ellipse(c, 6, 7, 3, 2, P.rockHi);
  px(c, 2, 13, 12, 1, P.outline); px(c, 9, 9, 2, 1, P.rockLo);
};
D[T.STUMP] = (c, r) => {
  D[T.GRASS](c, r);
  px(c, 4, 8, 8, 6, P.trunkLo); ellipse(c, 8, 8, 4, 2, P.trunk); ellipse(c, 8, 8, 2, 1, P.trunkHi);
  px(c, 3, 13, 10, 1, P.outline);
};
D[T.FENCE_H] = (c, r) => {
  D[T.GRASS](c, r);
  px(c, 0, 6, 16, 2, P.wallWood); px(c, 0, 11, 16, 2, P.wallWood);
  px(c, 2, 3, 3, 11, P.wallWoodHi); px(c, 11, 3, 3, 11, P.wallWoodHi);
  px(c, 2, 3, 3, 1, P.wallWoodLo); px(c, 11, 3, 3, 1, P.wallWoodLo);
  px(c, 2, 13, 3, 1, P.outline); px(c, 11, 13, 3, 1, P.outline);
};
D[T.FENCE_V] = (c, r) => {
  D[T.GRASS](c, r);
  px(c, 6, 0, 3, 16, P.wallWood); px(c, 7, 0, 1, 16, P.wallWoodHi);
  px(c, 5, 2, 5, 3, P.wallWoodHi); px(c, 5, 10, 5, 3, P.wallWoodHi); px(c, 5, 14, 5, 1, P.outline);
};
const fountain = (c, r, part) => {
  px(c, 0, 0, 16, 16, P.cobble); speckle(c, 0, 0, 16, 16, r, [P.cobbleLo], 5);
  const cx = part % 2 === 0 ? 15 : 0, cy = part < 2 ? 15 : 0;
  circle(c, cx, cy, 14, P.rockLo); circle(c, cx, cy, 12, P.rock); circle(c, cx, cy, 9, P.water);
  circle(c, cx, cy, 7, P.waterHi);
  if (part === 0) { px(c, 12, 12, 4, 4, P.rockHi); }
  if (part === 3) { px(c, 0, 0, 3, 3, P.waterFoam); }
};
D[T.FOUNT_TL] = (c, r) => fountain(c, r, 0);
D[T.FOUNT_TR] = (c, r) => fountain(c, r, 1);
D[T.FOUNT_BL] = (c, r) => fountain(c, r, 2);
D[T.FOUNT_BR] = (c, r) => fountain(c, r, 3);
D[T.LAMP] = (c, r) => {
  D[T.COBBLE](c, r);
  px(c, 7, 5, 2, 10, P.outline); px(c, 6, 14, 4, 1, P.outline);
  px(c, 5, 1, 6, 5, P.goldLo); px(c, 6, 2, 4, 3, P.goldHi); px(c, 5, 0, 6, 1, P.outline);
  px(c, 4, 1, 1, 4, P.outline); px(c, 11, 1, 1, 4, P.outline);
};
D[T.BRIDGE] = (c, r) => {
  px(c, 0, 0, 16, 16, P.water);
  px(c, 0, 2, 16, 12, P.wood);
  for (let x = 0; x < 4; x++) px(c, x * 4 + 3, 2, 1, 12, P.woodLine);
  px(c, 0, 1, 16, 2, P.woodLo); px(c, 0, 13, 16, 2, P.woodLo);
  speckle(c, 0, 3, 16, 10, r, [P.woodHi], 5);
};
D[T.TALLGRASS] = (c, r) => { D[T.DGRASS](c, r); for (let i = 0; i < 6; i++) { const x = 1 + Math.floor(r() * 14), y = 4 + Math.floor(r() * 8); px(c, x, y, 1, 4, P.forestLo); px(c, x + 1, y + 1, 1, 3, P.dgrassHi); px(c, x - 1, y + 2, 1, 2, P.forestHi); } };
D[T.MUSHROOM] = (c, r) => { D[T.DGRASS](c, r); const x = 4 + Math.floor(r() * 7), y = 6 + Math.floor(r() * 5); px(c, x + 1, y + 2, 2, 3, P.whiteLo); ellipse(c, x + 2, y + 1, 3, 2, P.red); px(c, x + 1, y, 1, 1, P.white); px(c, x + 3, y + 1, 1, 1, P.white); };
D[T.CRYSTAL] = (c, r) => {
  D[T.DGRASS](c, r);
  px(c, 6, 3, 4, 10, P.crystalLo); px(c, 7, 2, 2, 11, P.crystal); px(c, 7, 2, 1, 6, P.crystalHi);
  px(c, 3, 8, 3, 5, P.crystalLo); px(c, 4, 7, 1, 6, P.crystal);
  px(c, 11, 9, 2, 4, P.crystalLo); px(c, 5, 13, 7, 1, P.outline);
};
D[T.CAVE_CRYSTAL] = (c, r) => {
  D[T.CAVE](c, r);
  px(c, 6, 4, 4, 9, P.crystalVioletLo); px(c, 7, 3, 2, 10, P.crystalViolet); px(c, 7, 3, 1, 5, P.crystalVioletHi);
  px(c, 3, 9, 3, 4, P.crystalVioletLo); px(c, 11, 10, 2, 3, P.crystalVioletLo); px(c, 5, 13, 7, 1, P.outline);
};
D[T.BOOKSHELF] = (c, r) => {
  px(c, 0, 0, 16, 16, P.wallWoodLo); px(c, 1, 1, 14, 14, P.wallWood);
  for (let s = 0; s < 2; s++) {
    const y = 2 + s * 7;
    px(c, 2, y + 4, 12, 1, P.wallWoodLine);
    const cols = [P.red, P.roofBlue, P.greenLo, P.gold, P.robe];
    for (let b = 0; b < 5; b++) px(c, 2 + b * 2 + (b > 2 ? 1 : 0), y + (r() < .3 ? 1 : 0), 2, 4, cols[Math.floor(r() * cols.length)]);
  }
  px(c, 0, 15, 16, 1, P.outline);
};
D[T.TABLE] = (c, r) => {
  D[T.WOOD](c, r);
  px(c, 1, 3, 14, 8, P.woodLo); px(c, 1, 3, 14, 6, P.woodHi); px(c, 1, 3, 14, 1, P.wood);
  px(c, 2, 11, 2, 3, P.woodLine); px(c, 12, 11, 2, 3, P.woodLine); px(c, 1, 13, 14, 1, P.outline);
};
D[T.CHAIR] = (c, r) => {
  D[T.WOOD](c, r);
  px(c, 4, 3, 8, 3, P.woodHi); px(c, 4, 6, 8, 5, P.woodLo); px(c, 4, 6, 8, 1, P.wood);
  px(c, 4, 11, 2, 3, P.woodLine); px(c, 10, 11, 2, 3, P.woodLine); px(c, 4, 13, 8, 1, P.outline);
};
D[T.BED] = (c, r) => {
  D[T.WOOD](c, r);
  px(c, 2, 1, 12, 14, P.wallWoodLo); px(c, 3, 2, 10, 4, P.white); px(c, 3, 6, 10, 8, P.carpetBlue);
  px(c, 3, 6, 10, 2, P.carpetBlueHi); px(c, 3, 12, 10, 2, P.carpetBlueLo); px(c, 2, 14, 12, 1, P.outline);
};
D[T.COUNTER] = (c, r) => {
  D[T.WOOD](c, r);
  px(c, 0, 2, 16, 12, P.wallWood); px(c, 0, 2, 16, 3, P.wallWoodHi); px(c, 0, 5, 16, 1, P.wallWoodLine);
  for (let x = 0; x < 4; x++) px(c, x * 4, 6, 1, 8, P.wallWoodLine);
  px(c, 0, 14, 16, 1, P.outline);
};
D[T.STAIRS_DOWN] = (c, r) => {
  px(c, 0, 0, 16, 16, P.caveWallLo);
  for (let i = 0; i < 4; i++) { px(c, 1, i * 4, 14, 3, i % 2 ? P.cave : P.caveHi); px(c, 1, i * 4 + 2, 14, 1, P.caveLo); }
  px(c, 0, 0, 1, 16, P.outline); px(c, 15, 0, 1, 16, P.outline); px(c, 0, 15, 16, 1, P.outline);
};
D[T.STAIRS_UP] = (c, r) => {
  px(c, 0, 0, 16, 16, P.cave);
  for (let i = 0; i < 4; i++) { px(c, 1, 12 - i * 4, 14, 3, i % 2 ? P.caveHi : P.caveWallHi); px(c, 1, 12 - i * 4, 14, 1, P.whiteLo); }
  px(c, 0, 0, 1, 16, P.outline); px(c, 15, 0, 1, 16, P.outline);
};
D[T.DOOR] = (c, r) => {
  px(c, 0, 0, 16, 16, P.wallWoodLo);
  px(c, 2, 1, 12, 15, P.trunk); px(c, 3, 2, 10, 14, P.trunkHi);
  px(c, 7, 2, 1, 14, P.trunkLo); px(c, 3, 8, 10, 1, P.trunkLo);
  px(c, 11, 9, 2, 2, P.gold); px(c, 2, 0, 12, 1, P.outline); px(c, 1, 0, 1, 16, P.outline); px(c, 14, 0, 1, 16, P.outline);
};
D[T.WINDOW] = (c, r) => {
  D[T.WALL_WOOD_FACE](c, r);
  px(c, 3, 3, 10, 9, P.wallWoodLine); px(c, 4, 4, 8, 7, P.waterHi);
  px(c, 7, 4, 1, 7, P.wallWoodLine); px(c, 4, 7, 8, 1, P.wallWoodLine);
  px(c, 4, 4, 3, 3, P.crystalHi);
};
D[T.WINDOW_ACAD] = (c, r) => {
  D[T.WALL_ACAD_FACE](c, r);
  px(c, 3, 2, 10, 11, P.wallAcademyLine); px(c, 4, 3, 8, 9, P.crystal);
  px(c, 7, 3, 1, 9, P.wallAcademyLine); px(c, 4, 7, 8, 1, P.wallAcademyLine);
  px(c, 4, 3, 3, 4, P.crystalHi); px(c, 3, 1, 10, 1, P.gold);
};
D[T.PILLAR] = (c, r) => {
  D[T.WOOD](c, r);
  px(c, 4, 0, 8, 15, P.wallStoneLo); px(c, 5, 0, 5, 15, P.wallStone); px(c, 5, 0, 2, 15, P.wallStoneHi);
  px(c, 3, 0, 10, 2, P.wallStoneHi); px(c, 3, 13, 10, 2, P.wallStoneHi); px(c, 3, 14, 10, 1, P.outline);
};
D[T.BANNER] = (c, r) => {
  D[T.WALL_STONE_FACE](c, r);
  px(c, 4, 1, 8, 12, P.robe); px(c, 5, 2, 6, 10, P.robeHi);
  px(c, 6, 4, 4, 4, P.gold); px(c, 7, 5, 2, 2, P.robeLo);
  px(c, 4, 13, 3, 2, P.robe); px(c, 9, 13, 3, 2, P.robe); px(c, 4, 0, 8, 1, P.goldLo);
};
D[T.ANVIL] = (c, r) => {
  D[T.WOOD](c, r);
  px(c, 3, 5, 11, 3, P.steelLo); px(c, 2, 4, 12, 2, P.steel); px(c, 2, 4, 12, 1, P.steelHi);
  px(c, 6, 8, 4, 3, P.steelLo); px(c, 4, 11, 8, 2, P.steel); px(c, 3, 13, 10, 1, P.outline);
};
D[T.BARREL] = (c, r) => {
  D[T.WOOD](c, r);
  px(c, 3, 2, 10, 12, P.wallWood); px(c, 4, 2, 3, 12, P.wallWoodHi);
  px(c, 3, 4, 10, 1, P.steelLo); px(c, 3, 10, 10, 1, P.steelLo);
  ellipse(c, 8, 2, 5, 1, P.wallWoodLo); px(c, 3, 13, 10, 1, P.outline);
};
D[T.CRATE] = (c, r) => {
  D[T.WOOD](c, r);
  px(c, 2, 3, 12, 11, P.wallWood); outlineRect(c, 2, 3, 12, 11, P.wallWoodLine);
  px(c, 2, 3, 12, 1, P.wallWoodHi);
  for (let i = 0; i < 10; i++) px(c, 3 + i, 4 + i, 1, 1, P.wallWoodLine);
  px(c, 2, 13, 12, 1, P.outline);
};
D[T.CAULDRON] = (c, r) => {
  D[T.WOOD](c, r);
  ellipse(c, 8, 9, 6, 5, P.outline); ellipse(c, 8, 8, 5, 4, '#2c2c38');
  ellipse(c, 8, 6, 4, 2, P.greenLo); ellipse(c, 7, 6, 2, 1, P.green);
  px(c, 3, 12, 2, 2, P.outline); px(c, 11, 12, 2, 2, P.outline);
  px(c, 6, 3, 1, 2, P.green); px(c, 10, 2, 1, 2, P.greenLo);
};
D[T.DESK] = (c, r) => {
  D[T.WOOD](c, r);
  px(c, 1, 4, 14, 7, P.woodLo); px(c, 1, 4, 14, 5, P.woodHi);
  px(c, 3, 5, 5, 3, P.white); px(c, 4, 6, 3, 1, P.muted ?? '#8890b8');
  px(c, 10, 5, 2, 3, P.robeHi); px(c, 2, 11, 2, 3, P.woodLine); px(c, 12, 11, 2, 3, P.woodLine);
  px(c, 1, 13, 14, 1, P.outline);
};
D[T.RUG] = (c, r) => { D[T.WOOD](c, r); px(c, 1, 1, 14, 14, P.carpetRedLo); px(c, 2, 2, 12, 12, P.carpetRed); outlineRect(c, 3, 3, 10, 10, P.gold); px(c, 6, 6, 4, 4, P.carpetRedHi); };
D[T.MOSAIC] = (c, r) => {
  D[T.COBBLE](c, r);
  circle(c, 8, 8, 6, P.roofBlueLo); circle(c, 8, 8, 5, P.roofBlue); circle(c, 8, 8, 3, P.gold);
  px(c, 7, 5, 2, 6, P.roofBlueHi); px(c, 5, 7, 6, 2, P.roofBlueHi); px(c, 7, 7, 2, 2, P.goldHi);
};
D[T.RUBBLE] = (c, r) => { D[T.CAVE](c, r); for (let i = 0; i < 5; i++) { const x = 1 + Math.floor(r() * 12), y = 2 + Math.floor(r() * 11); px(c, x, y, 2, 2, P.caveWallHi); px(c, x, y + 1, 2, 1, P.caveWallLo); } };
D[T.BONES] = (c, r) => { D[T.CAVE](c, r); px(c, 3, 8, 6, 1, P.bone); px(c, 3, 7, 1, 3, P.bone); px(c, 8, 7, 1, 3, P.bone); px(c, 10, 5, 3, 3, P.bone); px(c, 11, 6, 1, 1, P.caveWallLo); px(c, 10, 9, 4, 1, P.boneLo); };
D[T.ROOTWALL] = (c, r) => {
  px(c, 0, 0, 16, 16, P.rootLo); speckle(c, 0, 0, 16, 16, r, [P.root, P.rootLo], 10);
  for (let i = 0; i < 3; i++) { const x = 2 + Math.floor(r() * 11); px(c, x, 0, 2, 16, P.root); px(c, x, 0, 1, 16, P.rootHi); }
  px(c, 0, 15, 16, 1, P.outline);
};
D[T.ROOTFLOOR] = (c, r) => { px(c, 0, 0, 16, 16, '#4a4038'); speckle(c, 0, 0, 16, 16, r, ['#3c342c', '#5a5044'], 12); if (r() < .4) { px(c, Math.floor(r() * 12), Math.floor(r() * 14), 4, 1, P.rootLo); } };
D[T.VINES] = (c, r) => { D[T.CAVE](c, r); for (let i = 0; i < 3; i++) { const x = 2 + Math.floor(r() * 12); px(c, x, 0, 1, 6 + Math.floor(r() * 8), P.dleafLo); px(c, x + 1, 3 + Math.floor(r() * 6), 1, 2, P.dleaf); } };
D[T.TORCH] = (c, r) => {
  D[T.CAVEWALL_FACE](c, r);
  px(c, 7, 6, 2, 6, P.trunkLo); px(c, 6, 4, 4, 3, P.fireLo); px(c, 7, 2, 2, 3, P.fire); px(c, 7, 1, 1, 2, P.fireHi);
};
D[T.STATUE] = (c, r) => {
  D[T.COBBLE](c, r);
  px(c, 4, 12, 8, 3, P.rockLo); px(c, 5, 2, 6, 10, P.rock); px(c, 6, 1, 4, 3, P.rockHi);
  px(c, 5, 5, 6, 2, P.rockHi); px(c, 7, 7, 2, 4, P.rockLo); px(c, 4, 14, 8, 1, P.outline);
  px(c, 6, 2, 1, 1, P.crystal);
};
D[T.RIFT] = (c, r) => {
  D[T.FOREST](c, r);
  px(c, 6, 1, 3, 14, P.crystalVioletLo); px(c, 7, 2, 1, 12, P.crystalViolet);
  px(c, 5, 4, 1, 3, P.crystalVioletHi); px(c, 10, 8, 1, 4, P.crystalVioletHi);
  px(c, 8, 5, 1, 2, P.white); speckle(c, 3, 2, 10, 12, r, [P.crystalVioletHi], 4);
};
D[T.CIRCLE] = (c, r) => {
  D[T.CAVE](c, r);
  circle(c, 8, 8, 7, P.crystalVioletLo); circle(c, 8, 8, 6, P.cave);
  px(c, 8, 1, 1, 3, P.crystalViolet); px(c, 8, 12, 1, 3, P.crystalViolet);
  px(c, 1, 8, 3, 1, P.crystalViolet); px(c, 12, 8, 3, 1, P.crystalViolet);
  px(c, 7, 7, 2, 2, P.crystalVioletHi);
};
D[T.HEDGE] = (c, r) => {
  D[T.GRASS](c, r);
  px(c, 0, 2, 16, 12, P.leafLo); px(c, 0, 2, 16, 9, P.leaf); px(c, 0, 2, 16, 3, P.leafHi);
  speckle(c, 0, 2, 16, 11, r, [P.leafLo, P.leafHi], 8); px(c, 0, 13, 16, 1, P.outline);
};
D[T.WELL] = (c, r) => {
  D[T.GRASS](c, r);
  ellipse(c, 8, 10, 6, 4, P.rockLo); ellipse(c, 8, 9, 5, 3, P.rock); ellipse(c, 8, 9, 3, 2, P.waterLo);
  px(c, 3, 2, 2, 7, P.trunkLo); px(c, 11, 2, 2, 7, P.trunkLo); px(c, 2, 1, 12, 2, P.roofRedLo); px(c, 2, 1, 12, 1, P.roofRed);
  px(c, 2, 13, 12, 1, P.outline);
};
const stall = (c, r, col, colHi, colLo) => {
  D[T.COBBLE](c, r);
  px(c, 1, 8, 14, 6, P.wallWood); px(c, 1, 8, 14, 2, P.wallWoodHi); px(c, 1, 13, 14, 1, P.outline);
  px(c, 0, 1, 16, 5, colLo);
  for (let x = 0; x < 4; x++) px(c, x * 4, 1, 2, 5, col);
  px(c, 0, 1, 16, 1, colHi); px(c, 0, 6, 16, 1, P.outline);
  px(c, 3, 9, 3, 2, P.gold); px(c, 8, 9, 3, 2, P.green); px(c, 12, 9, 2, 2, P.red);
};
D[T.STALL_R] = (c, r) => stall(c, r, P.roofRed, P.roofRedHi, P.roofRedLo);
D[T.STALL_B] = (c, r) => stall(c, r, P.roofBlue, P.roofBlueHi, P.roofBlueLo);
D[T.POTTED] = (c, r) => {
  D[T.WOOD](c, r);
  px(c, 5, 9, 6, 5, P.roofRedLo); px(c, 4, 9, 8, 2, P.roofRed); px(c, 5, 13, 6, 1, P.outline);
  px(c, 7, 4, 2, 5, P.greenLo); ellipse(c, 8, 4, 4, 3, P.leaf); ellipse(c, 7, 3, 2, 1, P.leafHi);
  px(c, 6, 2, 1, 1, P.flowerRed); px(c, 10, 3, 1, 1, P.flowerYellow);
};
D[T.GRAVE] = (c, r) => {
  D[T.DGRASS](c, r);
  px(c, 4, 4, 8, 10, P.rockLo); px(c, 5, 3, 6, 10, P.rock); px(c, 5, 3, 6, 2, P.rockHi);
  px(c, 7, 6, 2, 4, P.rockLo); px(c, 6, 7, 4, 1, P.rockLo); px(c, 3, 13, 10, 1, P.outline);
};
D[T.CAVE_EXIT] = (c, r) => {
  D[T.CAVE](c, r);
  px(c, 2, 2, 12, 12, P.caveWallLo); px(c, 3, 3, 10, 10, P.crystalHi);
  px(c, 5, 5, 6, 6, P.white); speckle(c, 3, 3, 10, 10, r, [P.crystal], 5);
  px(c, 2, 14, 12, 1, P.outline);
};
D[T.LILY] = (c, r) => { D[T.WATER_A](c, r); ellipse(c, 8, 8, 4, 2, P.greenLo); ellipse(c, 8, 7, 3, 1, P.green); px(c, 7, 6, 2, 1, P.flowerWhite); px(c, 7, 5, 1, 1, P.flowerRed); };
D[T.CATTAIL] = (c, r) => { D[T.WATER_A](c, r); px(c, 5, 4, 1, 9, P.greenLo); px(c, 5, 2, 2, 4, P.trunkLo); px(c, 10, 6, 1, 7, P.greenLo); px(c, 10, 4, 2, 3, P.trunkLo); px(c, 6, 8, 1, 3, P.green); };

/** Собирает полный тайлсет в canvas. */
export function buildTileset() {
  const { canvas, ctx } = makeCanvas(TILESET_COLS * 16, TILESET_ROWS * 16);
  for (const [gidStr, fn] of Object.entries(D)) {
    const gid = Number(gidStr);
    const col = (gid - 1) % TILESET_COLS, row = Math.floor((gid - 1) / TILESET_COLS);
    ctx.save();
    ctx.translate(col * 16, row * 16);
    ctx.beginPath(); ctx.rect(0, 0, 16, 16); ctx.clip();
    fn(ctx, makeRng(gid * 1013 + 7));
    ctx.restore();
  }
  return canvas;
}
