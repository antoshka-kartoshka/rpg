import { PAL as P } from './palette.js';
import { makeCanvas, px } from './draw.js';

/**
 * Портреты NPC 64×64 (рисуются в сетке 32×32 «двойными пикселями»).
 * Аниме-стиль: крупные глаза, читаемые силуэты, тематический фон.
 */
const THEMES = {
  mira: ['#c4503c', '#7c2c1e'], elara: ['#4a5fc4', '#2c3a7c'], arden: ['#8890b8', '#4a5070'],
  roderick: ['#a03c50', '#5c1e2c'], neris: ['#3aa04a', '#1e5c2c'], borin: ['#c98f2e', '#7c5a1e'],
  celine: ['#7c52cc', '#44287c'], kael: ['#5ecbe8', '#2c6c8c'], guard: ['#666c86', '#383c50'],
  player: ['#8b5cf6', '#44287c'], traveler: ['#4a4460', '#2a2638'],
  student_m: ['#4a5fc4', '#2c3a7c'], student_f: ['#b06ce8', '#5c3a9c'],
  villager_m: ['#3aa04a', '#1e5c2c'], villager_f: ['#e0506a', '#7c2c3e']
};

/**
 * @param {object} look параметры внешности (как NPC_LOOKS)
 * @param {string} theme ключ темы фона
 */
export function buildPortrait(look, theme = 'player') {
  const { canvas, ctx } = makeCanvas(64, 64);
  const u = (x, y, w, h, c) => px(ctx, x * 2, y * 2, w * 2, h * 2, c);
  const [c1, c2] = THEMES[theme] ?? THEMES.player;
  // фон полосами (пиксельный градиент) + рамка-лучи
  for (let y = 0; y < 32; y++) {
    const t = y / 32;
    u(0, y, 32, 1, t < .4 ? c2 : t < .75 ? c1 : c2);
  }
  for (let i = 0; i < 5; i++) u(3 + i * 6, 2 + (i % 3) * 2, 1, 1, 'rgba(255,255,255,.25)');
  const skin = look.skin ?? P.skin[0], skinS = look.skinShade ?? P.skinShade[0];
  const hair = look.hair ?? '#3a3448', hairS = look.hairShade ?? '#26222f';
  const st = look.style ?? 'short';
  const outfit = look.outfit ?? 'student';
  const oc = { student: P.cloth, robe: P.robe, armor: P.steel, apron: P.greenLo, leather: P.leather, cloak: '#4a4460', dress: P.red, guard: P.steel, scholar: '#3c5a96' }[outfit] ?? P.cloth;

  // плечи
  u(6, 26, 20, 6, oc); u(6, 26, 20, 1, P.white);
  u(4, 28, 4, 4, oc); u(24, 28, 4, 4, oc);
  if (outfit === 'robe' || outfit === 'scholar') { u(14, 26, 4, 6, P.gold); }
  if (outfit === 'armor' || outfit === 'guard') { u(8, 27, 16, 2, P.steelHi); u(14, 28, 4, 4, P.red); }
  if (outfit === 'student') { u(13, 26, 6, 2, P.white); u(15, 27, 2, 4, P.red); }
  // шея
  u(13, 23, 6, 4, skin); u(13, 23, 6, 1, skinS);
  // лицо
  u(8, 8, 16, 16, skin);
  u(8, 20, 16, 4, skin); u(10, 23, 12, 1, skinS);
  u(7, 12, 1, 8, skinS); u(24, 12, 1, 8, skinS);
  u(10, 24, 12, 1, skinS);
  // уши
  u(7, 14, 1, 4, skin); u(24, 14, 1, 4, skin);

  if (st === 'hood') {
    u(6, 5, 20, 20, look.hoodColor ?? '#4a4460');
    u(6, 5, 20, 2, '#5c5678');
    u(9, 9, 14, 15, skin); u(9, 9, 14, 2, skinS);
    u(6, 24, 20, 2, '#38334a');
  } else {
    // волосы: шапка
    u(7, 4, 18, 6, hair); u(6, 6, 2, 8, hair); u(24, 6, 2, 8, hair);
    u(7, 4, 18, 2, hairS);
    // чёлка
    u(8, 9, 3, 3, hair); u(13, 9, 2, 2, hair); u(17, 9, 2, 3, hair); u(21, 9, 3, 2, hair);
    if (st === 'spiky') { u(6, 2, 3, 4, hair); u(11, 1, 3, 4, hair); u(16, 2, 3, 3, hairS); u(21, 1, 3, 4, hair); u(25, 3, 2, 4, hairS); }
    if (st === 'long') { u(5, 8, 3, 18, hair); u(24, 8, 3, 18, hair); u(5, 24, 3, 2, hairS); u(24, 24, 3, 2, hairS); }
    if (st === 'bob') { u(6, 8, 2, 12, hair); u(24, 8, 2, 12, hair); u(6, 19, 2, 1, hairS); u(24, 19, 2, 1, hairS); }
    if (st === 'ponytail') { u(25, 6, 3, 3, hair); u(27, 9, 2, 12, hair); u(27, 20, 2, 2, hairS); }
    if (st === 'bun') { u(13, 1, 6, 4, hair); u(13, 1, 6, 1, hairS); }
    if (st === 'bald') { u(8, 4, 16, 3, skin); u(7, 5, 2, 4, skin); u(23, 5, 2, 4, skin); u(9, 4, 14, 1, skinS); }
  }
  // брови
  const brow = st === 'bald' ? hair : hairS;
  u(10, 12, 4, 1, brow); u(18, 12, 4, 1, brow);
  // глаза (крупные, аниме)
  const eye = look.eye ?? P.eye;
  u(10, 14, 4, 5, P.white); u(18, 14, 4, 5, P.white);
  u(11, 15, 3, 4, eye); u(19, 15, 3, 4, eye);
  u(11, 17, 3, 2, P.outline); u(19, 17, 3, 2, P.outline);
  u(11, 15, 1, 1, '#ffffff'); u(19, 15, 1, 1, '#ffffff');
  u(12, 16, 1, 1, 'rgba(255,255,255,.5)'); u(20, 16, 1, 1, 'rgba(255,255,255,.5)');
  // ресницы
  u(9, 14, 1, 1, P.outline); u(14, 14, 1, 1, P.outline); u(17, 14, 1, 1, P.outline); u(22, 14, 1, 1, P.outline);
  // нос и рот
  u(15, 18, 1, 2, skinS);
  u(14, 21, 4, 1, '#c47c6c');
  if (look.beard) { u(9, 19, 14, 5, hair); u(13, 20, 6, 2, skin); u(14, 21, 4, 1, '#c47c6c'); u(9, 23, 14, 1, hairS); }
  if (look.glasses) {
    u(9, 13, 6, 7, 'rgba(124,196,255,.2)'); u(17, 13, 6, 7, 'rgba(124,196,255,.2)');
    u(9, 13, 6, 1, P.goldLo); u(9, 19, 6, 1, P.goldLo); u(9, 13, 1, 7, P.goldLo); u(14, 13, 1, 7, P.goldLo);
    u(17, 13, 6, 1, P.goldLo); u(17, 19, 6, 1, P.goldLo); u(17, 13, 1, 7, P.goldLo); u(22, 13, 1, 7, P.goldLo);
    u(15, 15, 2, 1, P.goldLo);
  }
  // рамка
  px(ctx, 0, 0, 64, 2, 'rgba(255,255,255,.14)'); px(ctx, 0, 62, 64, 2, 'rgba(0,0,0,.4)');
  px(ctx, 0, 0, 2, 64, 'rgba(255,255,255,.08)'); px(ctx, 62, 0, 2, 64, 'rgba(0,0,0,.3)');
  return canvas;
}
