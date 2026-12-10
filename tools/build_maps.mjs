/**
 * Сборщик карт Эйларии в Tiled-JSON (совместим с Phaser).
 * Карты создаются вручную функциями-строителями; декор детерминирован (seed).
 * Запуск: npm run maps  → public/assets/maps/*.json
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { T, SOLID, TILESET_COLS, TILESET_ROWS, TILESET_NAME } from '../src/art/tileIndex.js';
import { makeRng } from '../src/utils/rng.js';

const OUT = new URL('../public/assets/maps/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

function createMap(id, w, h, props = {}) {
  const layer = (name, type = 'tilelayer') => type === 'tilelayer'
    ? { name, type, width: w, height: h, x: 0, y: 0, opacity: 1, visible: true, data: new Array(w * h).fill(0) }
    : { name, type: 'objectgroup', draworder: 'topdown', opacity: 1, visible: true, x: 0, y: 0, objects: [] };
  const m = {
    id, w, h,
    Ground: layer('Ground'), GroundDecoration: layer('GroundDecoration'), Buildings: layer('Buildings'),
    AbovePlayer: layer('AbovePlayer'),
    InteractableObjects: layer('InteractableObjects', 'obj'), NPCSpawn: layer('NPCSpawn', 'obj'),
    EnemySpawn: layer('EnemySpawn', 'obj'), ZoneTriggers: layer('ZoneTriggers', 'obj'), Spawns: layer('Spawns', 'obj'),
    props
  };
  return m;
}
const set = (L, x, y, g) => { if (x >= 0 && y >= 0 && x < L.width && y < L.height) L.data[y * L.width + x] = g; };
const get = (L, x, y) => (x >= 0 && y >= 0 && x < L.width && y < L.height) ? L.data[y * L.width + x] : 0;
const fill = (L, x, y, w, h, g) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(L, i, j, g); };
function scatter(m, L, x, y, w, h, gids, density, seed) {
  const r = makeRng(seed);
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    if (r() < density && get(L, i, j) !== 0) set(L, i, j, gids[Math.floor(r() * gids.length)]);
  }
}
function tree(m, x, y, dark = false) {
  set(m.Buildings, x, y, dark ? T.DTRUNK : T.TRUNK);
  const c = dark ? [T.DCAN_TL, T.DCAN_TR, T.DCAN_BL, T.DCAN_BR] : [T.CANOPY_TL, T.CANOPY_TR, T.CANOPY_BL, T.CANOPY_BR];
  set(m.AbovePlayer, x - 1, y - 2, c[0]); set(m.AbovePlayer, x, y - 2, c[1]);
  set(m.AbovePlayer, x - 1, y - 1, c[2]); set(m.AbovePlayer, x, y - 1, c[3]);
}
function building(m, x, y, w, h, roof, roofEdge, wall, win, doorX, doorY) {
  fill(m.Buildings, x, y, w, h - 1, roof);
  fill(m.Buildings, x, y + h - 2, w, 1, roofEdge);
  fill(m.Buildings, x, y + h - 1, w, 1, wall);
  for (let i = x + 1; i < x + w - 1; i += 3) if (i !== doorX) set(m.Buildings, i, y + h - 1, win);
  set(m.Buildings, doorX, doorY, T.DOOR);
}
function pathH(L, x1, x2, y, g, w = 1) { for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) for (let j = 0; j < w; j++) set(L, x, y + j, g); }
function pathV(L, y1, y2, x, g, w = 1) { for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) for (let i = 0; i < w; i++) set(L, x + i, y, g); }
function obj(m, layer, type, name, tx, ty, props = {}, tw = 1, th = 1) {
  m[layer].objects.push({ id: m[layer].objects.length + 1, name, type, x: tx * 16, y: ty * 16, width: tw * 16, height: th * 16, rotation: 0, visible: true, properties: Object.entries(props).map(([n, v]) => ({ name: n, type: typeof v === 'number' ? 'int' : typeof v === 'boolean' ? 'bool' : 'string', value: v })) });
}
const spawn = (m, name, tx, ty) => obj(m, 'Spawns', 'spawn', name, tx, ty);
const exit = (m, tx, ty, to, spawnName, tw = 1, th = 1, extra = {}) => obj(m, 'ZoneTriggers', 'exit', `to_${to}`, tx, ty, { to, spawn: spawnName, ...extra }, tw, th);
const npc = (m, id, tx, ty) => obj(m, 'NPCSpawn', 'npc', id, tx, ty, { npcId: id });
const enemy = (m, id, tx, ty, extra = {}) => obj(m, 'EnemySpawn', 'enemy', `${id}_${tx}_${ty}`, tx, ty, { enemyId: id, ...extra });
const inter = (m, kind, id, tx, ty, extra = {}) => obj(m, 'InteractableObjects', 'interactable', id, tx, ty, { kind, id, ...extra });

function finalize(m) {
  // Collision слой: все непроходимые тайлы Ground + Buildings
  const col = { name: 'Collision', type: 'tilelayer', width: m.w, height: m.h, x: 0, y: 0, opacity: 1, visible: false, data: new Array(m.w * m.h).fill(0) };
  for (let i = 0; i < m.w * m.h; i++) {
    const g = m.Ground.data[i], b = m.Buildings.data[i];
    if (SOLID.has(b) || (b === 0 && SOLID.has(g))) col.data[i] = 1; // 1 = маркер коллизии (тайл 1 = трава, невидим)
  }
  // двери проходимы: убираем коллизию там, где DOOR
  for (let i = 0; i < m.w * m.h; i++) if (m.Buildings.data[i] === T.DOOR) col.data[i] = 0;
  const tilelayer = (L) => ({ ...L, id: 0 });
  const json = {
    compressionlevel: -1, height: m.h, width: m.w, infinite: false,
    orientation: 'orthogonal', renderorder: 'right-down', type: 'map', version: '1.10', tiledversion: '1.10.2',
    tilewidth: 16, tileheight: 16, nextlayerid: 20, nextobjectid: 500,
    properties: Object.entries(m.props).map(([name, value]) => ({ name, type: typeof value === 'number' ? 'int' : 'string', value })),
    layers: [
      tilelayer(m.Ground), tilelayer(m.GroundDecoration), tilelayer(m.Buildings), col,
      m.InteractableObjects, m.NPCSpawn, m.EnemySpawn, m.ZoneTriggers, m.Spawns, tilelayer(m.AbovePlayer)
    ],
    tilesets: [{
      firstgid: 1, name: TILESET_NAME, tilewidth: 16, tileheight: 16, tilecount: TILESET_COLS * TILESET_ROWS,
      columns: TILESET_COLS, image: 'tiles.png', imagewidth: TILESET_COLS * 16, imageheight: TILESET_ROWS * 16, margin: 0, spacing: 0
    }]
  };
  writeFileSync(OUT + m.id + '.json', JSON.stringify(json));
  console.log('map', m.id, `${m.w}x${m.h}`, 'objects:', m.InteractableObjects.objects.length + m.NPCSpawn.objects.length + m.EnemySpawn.objects.length + m.ZoneTriggers.objects.length);
}

/* ================= ЛЮМЕНХОЛЬМ · ПЛОЩАДЬ ================= */
{
  const m = createMap('lumen_plaza', 48, 36, { music: 'city', ambient: 'dust', safe: 1 });
  fill(m.Ground, 0, 0, 48, 36, T.GRASS);
  scatter(m, m.GroundDecoration, 0, 0, 48, 36, [T.GRASS_V1, T.GRASS_V2, T.FLOWERS], .12, 11);
  fill(m.Ground, 8, 8, 32, 20, T.COBBLE);
  scatter(m, m.GroundDecoration, 8, 8, 32, 20, [T.COBBLE_V], .08, 12);
  fill(m.GroundDecoration, 22, 16, 4, 4, T.MOSAIC);
  // фонтан 2x2
  set(m.Buildings, 23, 17, T.FOUNT_TL); set(m.Buildings, 24, 17, T.FOUNT_TR);
  set(m.Buildings, 23, 18, T.FOUNT_BL); set(m.Buildings, 24, 18, T.FOUNT_BR);
  // дороги
  pathV(m.Ground, 8, 33, 23, T.DIRT, 2); pathH(m.Ground, 9, 36, 14, T.DIRT, 2);
  pathH(m.Ground, 8, 23, 22, T.DIRT, 2); pathV(m.Ground, 22, 28, 8, T.DIRT, 2);
  // здания
  building(m, 16, 2, 16, 6, T.ROOF_BLUE, T.ROOF_BLUE_EDGE, T.WALL_ACAD_FACE, T.WINDOW_ACAD, 23, 7);
  building(m, 36, 10, 10, 8, T.ROOF_RED, T.ROOF_RED_EDGE, T.WALL_STONE_FACE, T.WINDOW, 36, 14);
  building(m, 2, 10, 8, 6, T.ROOF_RED, T.ROOF_RED_EDGE, T.WALL_WOOD_FACE, T.WINDOW, 9, 13);
  building(m, 4, 24, 9, 7, T.ROOF_RED, T.ROOF_RED_EDGE, T.WALL_WOOD_FACE, T.WINDOW, 8, 24);
  building(m, 30, 26, 7, 6, T.ROOF_RED, T.ROOF_RED_EDGE, T.WALL_WOOD_FACE, T.WINDOW, 33, 31);
  building(m, 38, 26, 7, 6, T.ROOF_RED, T.ROOF_RED_EDGE, T.WALL_WOOD_FACE, T.WINDOW, 41, 31);
  // рыночные ряды
  set(m.Buildings, 14, 12, T.STALL_R); set(m.Buildings, 15, 12, T.STALL_R);
  set(m.Buildings, 33, 20, T.STALL_B); set(m.Buildings, 34, 20, T.STALL_B);
  // фонари, ограда, деревья
  for (const [x, y] of [[10, 10], [37, 10], [10, 25], [37, 25]]) set(m.Buildings, x, y, T.LAMP);
  for (let x = 12; x <= 35; x += 2) { if (x < 22 || x > 25) set(m.Buildings, x, 33, T.FENCE_H); }
  for (const [x, y] of [[3, 4], [6, 6], [12, 3], [40, 4], [44, 6], [3, 20], [45, 20], [14, 30], [44, 33], [2, 33]]) tree(m, x, y);
  set(m.Buildings, 33, 8, T.WELL);
  for (const [x, y] of [[12, 18], [35, 17], [19, 26], [28, 10]]) set(m.Buildings, x, y, T.POTTED);
  // городская стена по краям (декор + коллизия)
  fill(m.Buildings, 0, 0, 48, 1, T.WALL_STONE_TOP); fill(m.Buildings, 0, 35, 48, 1, T.WALL_STONE_TOP);
  fill(m.Buildings, 0, 0, 1, 36, T.WALL_STONE_TOP); fill(m.Buildings, 47, 0, 1, 36, T.WALL_STONE_TOP);
  // южные ворота
  fill(m.Buildings, 22, 35, 4, 1, 0); fill(m.Ground, 22, 34, 4, 2, T.DIRT);
  set(m.Buildings, 21, 34, T.PILLAR); set(m.Buildings, 26, 34, T.PILLAR);
  // объекты
  inter(m, 'sign', 'sign_plaza', 21, 20, { dialogue: 'sign_plaza' });
  exit(m, 23, 7, 'academy_hall', 'from_plaza');
  exit(m, 36, 14, 'guild_hall', 'from_plaza');
  exit(m, 9, 13, 'neris_shop', 'from_plaza');
  exit(m, 8, 24, 'borin_smith', 'from_plaza');
  exit(m, 22, 35, 'forest_outskirts', 'from_plaza', 4, 1);
  spawn(m, 'start', 23, 31); spawn(m, 'from_academy', 23, 9); spawn(m, 'from_guild', 34, 14);
  spawn(m, 'from_neris', 11, 13); spawn(m, 'from_borin', 8, 22); spawn(m, 'from_forest', 23, 32);
  npc(m, 'guard1', 12, 12); npc(m, 'guard2', 35, 24);
  npc(m, 'student_tom', 20, 14); npc(m, 'student_lia', 28, 16);
  npc(m, 'villager_otto', 14, 20); npc(m, 'villager_greta', 31, 22); npc(m, 'traveler', 23, 28);
  finalize(m);
}

/* ================= АКАДЕМИЯ · ГЛАВНЫЙ КОРПУС ================= */
{
  const m = createMap('academy_hall', 30, 22, { music: 'academy', ambient: 'dust', safe: 1 });
  fill(m.Ground, 0, 0, 30, 22, T.WOOD);
  scatter(m, m.GroundDecoration, 1, 1, 28, 20, [T.WOOD_V], .1, 21);
  fill(m.Ground, 13, 2, 3, 19, T.CARPET_B);
  fill(m.Ground, 3, 4, 8, 7, T.CARPET_R); // класс
  fill(m.Ground, 20, 4, 8, 9, T.RUG); // библиотека (ковёр)
  // стены
  fill(m.Buildings, 0, 0, 30, 1, T.WALL_ACAD_TOP); fill(m.Buildings, 0, 21, 30, 1, T.WALL_ACAD_FACE);
  fill(m.Buildings, 0, 0, 1, 22, T.WALL_ACAD_TOP); fill(m.Buildings, 29, 0, 1, 22, T.WALL_ACAD_TOP);
  for (let x = 3; x < 28; x += 4) set(m.Buildings, x, 21, T.WINDOW_ACAD);
  set(m.Buildings, 14, 21, T.DOOR); set(m.Buildings, 14, 0, T.DOOR);
  // класс: парты
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) set(m.Buildings, 4 + i * 3, 6 + j * 3, T.DESK);
  set(m.Buildings, 6, 3, T.COUNTER); // кафедра
  // библиотека
  for (let x = 20; x <= 27; x++) set(m.Buildings, x, 3, T.BOOKSHELF);
  for (let y = 5; y <= 11; y += 2) set(m.Buildings, 28, y, T.BOOKSHELF);
  set(m.Buildings, 23, 8, T.TABLE); set(m.Buildings, 22, 9, T.CHAIR); set(m.Buildings, 24, 9, T.CHAIR);
  // кабинет ректора
  set(m.Buildings, 13, 3, T.BANNER); set(m.Buildings, 16, 3, T.BANNER);
  set(m.Buildings, 14, 5, T.TABLE);
  // общежитие
  for (let i = 0; i < 3; i++) set(m.Buildings, 3 + i * 2, 17, T.BED);
  set(m.Buildings, 3, 15, T.CRATE);
  // стойка reception + колонны
  set(m.Buildings, 18, 17, T.COUNTER); set(m.Buildings, 19, 17, T.COUNTER);
  set(m.Buildings, 12, 9, T.PILLAR); set(m.Buildings, 17, 9, T.PILLAR);
  set(m.Buildings, 20, 17, T.POTTED); set(m.Buildings, 10, 17, T.POTTED);
  // объекты
  inter(m, 'book', 'book_theory_1', 21, 4, { dialogue: 'book_theory' });
  inter(m, 'book', 'book_basics_1', 25, 4, { dialogue: 'book_basics' });
  inter(m, 'chest', 'dorm_chest', 3, 15, { gold: 15, items: 'potion_hp_small:1' });
  exit(m, 14, 21, 'lumen_plaza', 'from_academy');
  exit(m, 14, 0, 'academy_yard', 'from_hall');
  spawn(m, 'from_plaza', 14, 19); spawn(m, 'from_yard', 14, 2);
  npc(m, 'elara', 6, 5); npc(m, 'arden', 14, 4); npc(m, 'celine', 23, 6); npc(m, 'mira', 16, 12);
  npc(m, 'student_tom', 8, 8); npc(m, 'student_lia', 9, 9);
  finalize(m);
}

/* ================= АКАДЕМИЯ · ТРЕНИРОВОЧНЫЙ ДВОР ================= */
{
  const m = createMap('academy_yard', 26, 18, { music: 'academy', ambient: 'leaves', safe: 1 });
  fill(m.Ground, 0, 0, 26, 18, T.GRASS);
  scatter(m, m.GroundDecoration, 0, 0, 26, 18, [T.GRASS_V1, T.GRASS_V2], .1, 31);
  fill(m.Ground, 10, 7, 6, 5, T.DIRT);
  fill(m.GroundDecoration, 11, 8, 4, 3, T.CIRCLE);
  pathV(m.Ground, 12, 16, 12, T.DIRT, 2);
  // ограда
  for (let x = 1; x < 25; x++) { set(m.Buildings, x, 1, T.FENCE_H); set(m.Buildings, x, 16, T.FENCE_H); }
  for (let y = 2; y < 16; y++) { set(m.Buildings, 1, y, T.FENCE_V); set(m.Buildings, 24, y, T.FENCE_V); }
  fill(m.Buildings, 12, 16, 2, 1, 0);
  for (const [x, y] of [[3, 3], [22, 3], [3, 14], [22, 14]]) tree(m, x, y);
  set(m.Buildings, 5, 12, T.TABLE); set(m.Buildings, 20, 12, T.TABLE);
  set(m.Buildings, 8, 3, T.BANNER); set(m.Buildings, 17, 3, T.BANNER);
  // мишени и пьедестал
  inter(m, 'target', 'target_1', 6, 5); inter(m, 'target', 'target_2', 12, 4); inter(m, 'target', 'target_3', 19, 5);
  inter(m, 'pedestal', 'exam_pedestal', 13, 9, { trial: 'exam' });
  exit(m, 12, 16, 'academy_hall', 'from_yard', 2, 1);
  spawn(m, 'from_hall', 12, 14);
  npc(m, 'kael', 16, 12); npc(m, 'student_tom', 8, 10); npc(m, 'student_lia', 18, 10);
  finalize(m);
}

/* ================= ГИЛЬДИЯ ================= */
{
  const m = createMap('guild_hall', 24, 18, { music: 'city', ambient: 'dust', safe: 1 });
  fill(m.Ground, 0, 0, 24, 18, T.WOOD);
  scatter(m, m.GroundDecoration, 1, 1, 22, 16, [T.WOOD_V], .1, 41);
  fill(m.Ground, 9, 4, 5, 12, T.CARPET_R);
  fill(m.Buildings, 0, 0, 24, 1, T.WALL_STONE_TOP); fill(m.Buildings, 0, 17, 24, 1, T.WALL_STONE_FACE);
  fill(m.Buildings, 0, 0, 1, 18, T.WALL_STONE_TOP); fill(m.Buildings, 23, 0, 1, 18, T.WALL_STONE_TOP);
  for (let x = 3; x < 22; x += 4) set(m.Buildings, x, 17, T.WINDOW);
  set(m.Buildings, 11, 17, T.DOOR);
  // стойка Родерика
  fill(m.Buildings, 3, 4, 5, 1, T.COUNTER);
  set(m.Buildings, 3, 2, T.BANNER); set(m.Buildings, 7, 2, T.BANNER);
  // доска заданий
  set(m.Buildings, 14, 2, T.BANNER);
  inter(m, 'board', 'quest_board', 14, 3);
  inter(m, 'sign', 'guild_notice', 3, 9, { dialogue: 'board_guild' });
  // зона отдыха
  set(m.Buildings, 16, 8, T.TABLE); set(m.Buildings, 18, 8, T.TABLE);
  set(m.Buildings, 15, 9, T.CHAIR); set(m.Buildings, 19, 9, T.CHAIR);
  set(m.Buildings, 17, 12, T.TABLE); set(m.Buildings, 16, 13, T.CHAIR);
  for (const [x, y] of [[21, 3], [21, 4], [2, 14], [3, 14]]) set(m.Buildings, x, y, T.BARREL);
  set(m.Buildings, 21, 12, T.CRATE); set(m.Buildings, 2, 6, T.POTTED);
  set(m.Buildings, 10, 2, T.TORCH); set(m.Buildings, 13, 2, T.TORCH);
  exit(m, 11, 17, 'lumen_plaza', 'from_guild');
  spawn(m, 'from_plaza', 11, 15);
  npc(m, 'roderick', 5, 3); npc(m, 'kael', 16, 8);
  finalize(m);
}

/* ================= ЛАВКА НЕРИС ================= */
{
  const m = createMap('neris_shop', 14, 12, { music: 'city', ambient: 'dust', safe: 1 });
  fill(m.Ground, 0, 0, 14, 12, T.WOOD);
  fill(m.Ground, 4, 5, 6, 5, T.RUG);
  fill(m.Buildings, 0, 0, 14, 1, T.WALL_WOOD_TOP); fill(m.Buildings, 0, 11, 14, 1, T.WALL_WOOD_FACE);
  fill(m.Buildings, 0, 0, 1, 12, T.WALL_WOOD_TOP); fill(m.Buildings, 13, 0, 1, 12, T.WALL_WOOD_TOP);
  set(m.Buildings, 6, 11, T.DOOR); set(m.Buildings, 3, 11, T.WINDOW); set(m.Buildings, 9, 11, T.WINDOW);
  fill(m.Buildings, 4, 4, 5, 1, T.COUNTER);
  set(m.Buildings, 2, 2, T.CAULDRON);
  set(m.Buildings, 11, 2, T.BOOKSHELF); set(m.Buildings, 11, 3, T.BOOKSHELF);
  set(m.Buildings, 2, 7, T.TABLE); set(m.Buildings, 11, 7, T.POTTED); set(m.Buildings, 11, 9, T.BARREL);
  inter(m, 'cauldron', 'neris_cauldron', 2, 2);
  exit(m, 6, 11, 'lumen_plaza', 'from_neris');
  spawn(m, 'from_plaza', 6, 9);
  npc(m, 'neris', 6, 3);
  finalize(m);
}

/* ================= КУЗНИЦА БОРИНА ================= */
{
  const m = createMap('borin_smith', 14, 12, { music: 'city', ambient: 'dust', safe: 1 });
  fill(m.Ground, 0, 0, 14, 12, T.WOOD);
  fill(m.Ground, 2, 2, 4, 4, T.COBBLE);
  fill(m.Buildings, 0, 0, 14, 1, T.WALL_STONE_TOP); fill(m.Buildings, 0, 11, 14, 1, T.WALL_STONE_FACE);
  fill(m.Buildings, 0, 0, 1, 12, T.WALL_STONE_TOP); fill(m.Buildings, 13, 0, 1, 12, T.WALL_STONE_TOP);
  set(m.Buildings, 6, 11, T.DOOR);
  set(m.Buildings, 3, 3, T.ANVIL); set(m.Buildings, 2, 2, T.CAULDRON); // горн
  fill(m.Buildings, 5, 5, 4, 1, T.COUNTER);
  set(m.Buildings, 11, 2, T.BOOKSHELF); set(m.Buildings, 11, 3, T.BOOKSHELF);
  set(m.Buildings, 2, 8, T.CRATE); set(m.Buildings, 3, 8, T.CRATE); set(m.Buildings, 11, 8, T.BARREL);
  inter(m, 'forge', 'borin_forge', 2, 2);
  exit(m, 6, 11, 'lumen_plaza', 'from_borin');
  spawn(m, 'from_plaza', 6, 9);
  npc(m, 'borin', 6, 4);
  finalize(m);
}

/* ================= ШЕПЧУЩИЙ ЛЕС · ОПУШКА ================= */
{
  const m = createMap('forest_outskirts', 56, 44, { music: 'forest', ambient: 'leaves', safe: 0 });
  const r = makeRng(777);
  fill(m.Ground, 0, 0, 56, 44, T.DGRASS);
  scatter(m, m.GroundDecoration, 0, 0, 56, 44, [T.DGRASS_V, T.TALLGRASS, T.MUSHROOM], .16, 77);
  // глубокая западная чаща
  fill(m.Ground, 2, 18, 15, 20, T.FOREST);
  scatter(m, m.GroundDecoration, 2, 18, 15, 20, [T.TALLGRASS, T.MUSHROOM], .2, 78);
  // тропа
  pathV(m.Ground, 1, 12, 27, T.DIRT, 2);
  pathH(m.Ground, 18, 28, 14, T.DIRT, 2);
  pathV(m.Ground, 14, 26, 19, T.DIRT, 2);
  pathH(m.Ground, 19, 36, 27, T.DIRT, 2);
  pathV(m.Ground, 27, 40, 37, T.DIRT, 2);
  pathH(m.Ground, 37, 46, 34, T.DIRT, 1); // к лагерю
  // ручей + мост
  pathV(m.Ground, 4, 26, 45, T.WATER_A, 2);
  set(m.Ground, 45, 14, T.BRIDGE); set(m.Ground, 46, 14, T.BRIDGE);
  pathH(m.Ground, 40, 47, 14, T.DIRT, 1);
  for (const [x, y] of [[45, 8], [46, 20], [45, 24]]) set(m.GroundDecoration, x, y, T.LILY);
  set(m.GroundDecoration, 44, 6, T.CATTAIL); set(m.GroundDecoration, 47, 18, T.CATTAIL);
  // деревья: плотный лес по краям и рощи
  const treeSpots = [];
  for (let i = 0; i < 90; i++) {
    const x = 2 + Math.floor(r() * 52), y = 3 + Math.floor(r() * 38);
    const onPath = get(m.Ground, x, y) === T.DIRT || get(m.Ground, x, y) === T.WATER_A || get(m.Ground, x, y) === T.BRIDGE;
    const nearSpawn = Math.abs(x - 27) < 3 && y < 5;
    const inCamp = x > 42 && y > 30;
    const inRift = x > 8 && x < 16 && y > 6 && y < 14;
    if (!onPath && !nearSpawn && !inCamp && !inRift && !treeSpots.some(([a, b]) => Math.abs(a - x) < 2 && Math.abs(b - y) < 2)) {
      treeSpots.push([x, y]); tree(m, x, y, true);
    }
  }
  for (const [x, y] of [[22, 8], [32, 10], [24, 20], [33, 22], [16, 24], [40, 28], [29, 36], [12, 16]]) set(m.Buildings, x, y, T.ROCK);
  for (const [x, y] of [[26, 6], [31, 16], [21, 28], [38, 32]]) set(m.Buildings, x, y, T.BUSH);
  // разлом (северо-запад)
  fill(m.Ground, 9, 8, 5, 5, T.FOREST);
  set(m.GroundDecoration, 11, 9, T.RIFT); set(m.GroundDecoration, 12, 10, T.RIFT); set(m.GroundDecoration, 10, 10, T.RIFT);
  inter(m, 'rift', 'rift_anomaly', 11, 9);
  // заброшенный лагерь (восток)
  fill(m.Ground, 43, 31, 9, 8, T.DIRT);
  set(m.Buildings, 45, 32, T.CRATE); set(m.Buildings, 49, 33, T.BARREL);
  set(m.Buildings, 47, 31, T.TORCH); // костёр
  inter(m, 'chest', 'camp_chest', 47, 35, { gold: 25, items: 'library_tome:1,potion_hp_small:1' });
  inter(m, 'note', 'camp_note', 45, 33, { dialogue: 'camp_note_dialogue' });
  // скрытый сундук в западной чаще
  inter(m, 'chest', 'hidden_chest', 8, 32, { gold: 40, items: 'moonpetal:1,ancient_coin:1', hidden: 1 });
  // травы
  for (const [x, y, id] of [[24, 10, 'herb1'], [30, 14, 'herb2'], [16, 20, 'herb3'], [22, 30, 'herb4'], [36, 24, 'herb5'], [12, 26, 'herb6'], [40, 18, 'herb7']]) {
    inter(m, 'herb', id, x, y, { item: 'magic_herb' });
    set(m.GroundDecoration, x, y, T.FLOWERS);
  }
  // вход в катакомбы: каменный гребень
  fill(m.Buildings, 34, 40, 9, 3, T.ROCK);
  fill(m.Buildings, 37, 41, 3, 2, 0);
  set(m.Ground, 38, 41, T.CAVE); set(m.Ground, 38, 42, T.CAVE);
  set(m.Buildings, 37, 40, T.CAVEWALL_FACE); set(m.Buildings, 38, 40, T.CAVEWALL_FACE); set(m.Buildings, 39, 40, T.CAVEWALL_FACE);
  inter(m, 'gate', 'catacomb_gate', 38, 41, { requireFlag: 'catacombs_open', sealedDialogue: 'gate_sealed', openDialogue: 'gate_open' });
  exit(m, 38, 42, 'catacombs_1', 'from_forest', 1, 1, { requireFlag: 'catacombs_open' });
  exit(m, 26, 0, 'lumen_plaza', 'from_forest', 3, 1);
  spawn(m, 'from_plaza', 27, 3); spawn(m, 'from_catacombs', 38, 38);
  // враги
  enemy(m, 'forest_slime', 26, 8, { respawn: 1 }); enemy(m, 'forest_slime', 30, 18, { respawn: 1 });
  enemy(m, 'forest_slime', 22, 24, { respawn: 1 }); enemy(m, 'forest_slime', 32, 28, { respawn: 1 });
  enemy(m, 'forest_slime', 28, 34, { respawn: 1 });
  enemy(m, 'forest_wolf', 34, 12, { respawn: 1 }); enemy(m, 'forest_wolf', 18, 30, { respawn: 1 }); enemy(m, 'forest_wolf', 40, 22, { respawn: 1 });
  enemy(m, 'thorn_spirit', 12, 12, { respawn: 1 }); enemy(m, 'thorn_spirit', 8, 26, { respawn: 1 }); enemy(m, 'thorn_spirit', 12, 32, { respawn: 1 });
  finalize(m);
}

/* ================= КАТАКОМБЫ · УРОВЕНЬ 1 ================= */
function caveRoom(m, x, y, w, h) {
  fill(m.Ground, x, y, w, h, T.CAVE);
  scatter(m, m.GroundDecoration, x, y, w, h, [T.CAVE_V, T.RUBBLE, T.BONES], .12, x * 31 + y);
}
function caveWalls(m) {
  // стены там, где нет пола
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (get(m.Ground, x, y) === 0) {
      const belowFloor = get(m.Ground, x, y + 1) !== 0;
      set(m.Buildings, x, y, belowFloor ? T.CAVEWALL_FACE : T.CAVEWALL_TOP);
    }
  }
}
{
  const m = createMap('catacombs_1', 40, 30, { music: 'dungeon', ambient: 'dust', safe: 0 });
  caveRoom(m, 17, 2, 7, 5); // вход
  caveRoom(m, 6, 8, 9, 7); // левая
  caveRoom(m, 26, 6, 9, 7); // правая
  caveRoom(m, 16, 14, 9, 7); // центр
  caveRoom(m, 14, 24, 13, 5); // южная
  // коридоры
  caveRoom(m, 19, 7, 3, 7); caveRoom(m, 14, 10, 6, 3); caveRoom(m, 24, 9, 3, 3);
  caveRoom(m, 22, 10, 3, 2); // перемычка: центральный коридор -> правый зал
  caveRoom(m, 20, 20, 3, 5); caveRoom(m, 12, 16, 5, 3);
  caveWalls(m);
  set(m.Ground, 20, 2, T.CAVE_EXIT);
  set(m.Ground, 20, 27, T.STAIRS_DOWN);
  // факелы, кристаллы
  for (const [x, y] of [[18, 2], [22, 2], [7, 8], [13, 8], [27, 6], [33, 6], [17, 14], [23, 14], [15, 24], [25, 24]]) set(m.Buildings, x, y, T.TORCH);
  set(m.Buildings, 30, 8, T.CAVE_CRYSTAL); set(m.Buildings, 8, 12, T.CAVE_CRYSTAL);
  inter(m, 'crystal', 'cat1_crystal', 30, 9, { item: 'mana_crystal' });
  // сундуки и ловушки
  inter(m, 'chest', 'cat1_chest1', 8, 10, { gold: 20, items: 'potion_hp_small:2' });
  inter(m, 'chest', 'cat1_chest2', 24, 26, { gold: 30, items: 'mana_crystal:1' });
  inter(m, 'trap', 'trap1', 12, 10); inter(m, 'trap', 'trap2', 13, 10); inter(m, 'trap', 'trap3', 20, 16);
  exit(m, 20, 2, 'forest_outskirts', 'from_catacombs');
  exit(m, 20, 27, 'catacombs_2', 'from_cat1');
  spawn(m, 'from_forest', 20, 4); spawn(m, 'from_cat2', 20, 25);
  enemy(m, 'skeleton_seeker', 9, 11); enemy(m, 'skeleton_seeker', 12, 13);
  enemy(m, 'thorn_spirit', 29, 9); enemy(m, 'thorn_spirit', 32, 11);
  enemy(m, 'skeleton_seeker', 19, 17); enemy(m, 'skeleton_seeker', 22, 18);
  enemy(m, 'forest_slime', 17, 26);
  finalize(m);
}

/* ================= КАТАКОМБЫ · УРОВЕНЬ 2 ================= */
{
  const m = createMap('catacombs_2', 40, 30, { music: 'dungeon', ambient: 'dust', safe: 0 });
  caveRoom(m, 18, 2, 5, 5);
  caveRoom(m, 19, 7, 3, 8); // узкий коридор
  caveRoom(m, 8, 6, 7, 5); // комната записок
  caveRoom(m, 14, 8, 6, 3);
  caveRoom(m, 28, 8, 9, 7); // правая
  caveRoom(m, 22, 10, 7, 3);
  caveRoom(m, 16, 14, 9, 6); // центр
  caveRoom(m, 4, 18, 8, 7); // секретная
  caveRoom(m, 11, 20, 6, 3); // скрытый проход (лозы)
  caveRoom(m, 19, 19, 3, 9);
  caveRoom(m, 24, 17, 8, 3); caveRoom(m, 29, 14, 3, 4);
  caveWalls(m);
  set(m.Ground, 20, 2, T.STAIRS_UP);
  set(m.Ground, 20, 27, T.STAIRS_DOWN);
  for (let x = 11; x <= 16; x++) set(m.GroundDecoration, x, 21, T.VINES); // скрытый проход выглядит как лозы
  for (const [x, y] of [[19, 2], [21, 2], [9, 6], [13, 6], [29, 8], [35, 8], [17, 14], [23, 14], [5, 18], [10, 18], [20, 24]]) set(m.Buildings, x, y, T.TORCH);
  set(m.Buildings, 32, 10, T.CAVE_CRYSTAL); set(m.Buildings, 34, 12, T.CAVE_CRYSTAL); set(m.Buildings, 6, 22, T.CAVE_CRYSTAL);
  inter(m, 'crystal', 'cat2_crystal1', 32, 11, { item: 'mana_crystal' });
  inter(m, 'crystal', 'cat2_crystal2', 34, 13, { item: 'mana_crystal' });
  inter(m, 'note', 'expedition_note', 10, 8, { dialogue: 'expedition_note_dialogue', giveItem: 'expedition_note' });
  inter(m, 'chest', 'cat2_secret', 6, 21, { gold: 60, items: 'star_fragment:1,potion_mp_small:1', hidden: 1 });
  inter(m, 'trap', 'trap4', 16, 15); inter(m, 'trap', 'trap5', 24, 18);
  inter(m, 'ambush', 'cat2_ambush', 20, 11, { spawn: 'skeleton_seeker', count: 2 });
  exit(m, 20, 2, 'catacombs_1', 'from_cat2');
  exit(m, 20, 27, 'boss_room', 'from_cat2');
  spawn(m, 'from_cat1', 20, 4); spawn(m, 'from_boss', 20, 25);
  enemy(m, 'skeleton_seeker', 10, 9); enemy(m, 'thorn_spirit', 31, 11); enemy(m, 'thorn_spirit', 34, 9);
  enemy(m, 'skeleton_seeker', 30, 13); enemy(m, 'skeleton_seeker', 19, 17); enemy(m, 'thorn_spirit', 22, 18);
  enemy(m, 'skeleton_seeker', 26, 18);
  finalize(m);
}

/* ================= КОМНАТА БОССА ================= */
{
  const m = createMap('boss_room', 26, 20, { music: 'boss', ambient: 'dust', safe: 0 });
  fill(m.Ground, 3, 3, 20, 14, T.ROOTFLOOR);
  fill(m.GroundDecoration, 10, 7, 6, 6, T.CIRCLE);
  // стены-корни
  for (let y = 0; y < 20; y++) for (let x = 0; x < 26; x++) {
    if (get(m.Ground, x, y) === 0) set(m.Buildings, x, y, T.ROOTWALL);
  }
  set(m.Ground, 12, 1, T.CAVE); set(m.Ground, 12, 2, T.CAVE);
  set(m.Buildings, 12, 1, 0); set(m.Buildings, 12, 2, 0); // альков выхода свободен от корней
  set(m.Buildings, 12, 0, T.CAVEWALL_FACE);
  for (const [x, y] of [[5, 4], [20, 4], [5, 15], [20, 15]]) set(m.Buildings, x, y, T.TORCH);
  set(m.Buildings, 8, 3, T.VINES); set(m.Buildings, 17, 3, T.VINES);
  inter(m, 'chest', 'boss_chest', 12, 5, { gold: 100, items: 'elixir_atk:1,potion_hp_mid:1', requireFlag: 'root_guardian_dead' });
  exit(m, 12, 1, 'catacombs_2', 'from_boss');
  spawn(m, 'from_cat2', 12, 3);
  enemy(m, 'root_guardian', 12, 9, { boss: 1 });
  finalize(m);
}

console.log('Все карты собраны →', OUT);
