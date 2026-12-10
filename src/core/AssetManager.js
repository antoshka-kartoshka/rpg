import { buildTileset } from '../art/tiles.js';
import { buildCharSheet, buildSkeletonSheet, NPC_LOOKS, CHAR_W, CHAR_H } from '../art/characters.js';
import { buildSlime, buildWolf, buildSpirit, buildBoss } from '../art/enemies.js';
import { buildProjectiles, buildHit, buildSlash, buildShield, buildLevelRing, buildSparkle, buildTelegraph, buildDigits, buildCoin, buildDrop } from '../art/effects.js';
import { buildPortrait } from '../art/portraits.js';
import { buildChest, buildHerb, buildTarget, buildPedestal, buildNote, buildCrystalNode } from '../art/objects.js';
import { buildIcon } from '../art/icons.js';
import { PAL as P } from '../art/palette.js';
import { makeCanvas, px, ellipse } from '../art/draw.js';
import { TILESET_NAME } from '../art/tileIndex.js';

/**
 * Все игровые ассеты оригинальные и генерируются процедурно при загрузке.
 * Замена спрайтов на файлы возможна без изменения логики: ключи текстур стабильны.
 */
export const Portraits = {
  cache: new Map(),
  get(key, look, theme) {
    if (!this.cache.has(key)) this.cache.set(key, buildPortrait(look, theme));
    return this.cache.get(key);
  }
};
export const Icons = {
  cache: new Map(),
  get(type) {
    if (!this.cache.has(type)) this.cache.set(type, buildIcon(type));
    return this.cache.get(type);
  }
};

function addSheet(scene, key, canvas, fw, fh) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, canvas);
  const cols = Math.floor(canvas.width / fw), rows = Math.floor(canvas.height / fh);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    tex.add(r * cols + c, 0, c * fw, r * fh, fw, fh);
  }
  return tex;
}

function charAnims(scene, key) {
  const mk = (name, start, end, rate, repeat = -1) => {
    const ak = `${key}_${name}`;
    if (scene.anims.exists(ak)) return;
    scene.anims.create({ key: ak, frames: scene.anims.generateFrameNumbers(key, { start, end }), frameRate: rate, repeat });
  };
  mk('idle_down', 0, 0, 1); mk('idle_left', 4, 4, 1); mk('idle_right', 8, 8, 1); mk('idle_up', 12, 12, 1);
  mk('walk_down', 0, 3, 8); mk('walk_left', 4, 7, 8); mk('walk_right', 8, 11, 8); mk('walk_up', 12, 15, 8);
}

/** Генерация всех текстур. onProgress(0..1, label). */
export async function generateAssets(scene, onProgress = () => {}) {
  const steps = [];
  const step = (label, fn) => steps.push([label, fn]);

  step('Тайлы Эйларии', () => {
    const canvas = buildTileset();
    if (scene.textures.exists(TILESET_NAME)) scene.textures.remove(TILESET_NAME);
    scene.textures.addCanvas(TILESET_NAME, canvas);
  });
  step('Персонажи', () => {
    for (const [key, look] of Object.entries(NPC_LOOKS)) {
      addSheet(scene, `npc_${key}`, buildCharSheet(look), CHAR_W, CHAR_H);
      charAnims(scene, `npc_${key}`);
      Portraits.get(key, look, key);
    }
  });
  step('Чудовища', () => {
    addSheet(scene, 'slime', buildSlime(), 16, 16);
    scene.anims.create({ key: 'slime_idle', frames: scene.anims.generateFrameNumbers('slime', { start: 0, end: 3 }), frameRate: 5, repeat: -1 });
    addSheet(scene, 'wolf', buildWolf(), 24, 16);
    scene.anims.create({ key: 'wolf_run', frames: scene.anims.generateFrameNumbers('wolf', { start: 0, end: 3 }), frameRate: 10, repeat: -1 });
    addSheet(scene, 'spirit', buildSpirit(), 16, 20);
    scene.anims.create({ key: 'spirit_float', frames: scene.anims.generateFrameNumbers('spirit', { start: 0, end: 1 }), frameRate: 3, repeat: -1 });
    addSheet(scene, 'skeleton', buildSkeletonSheet(), CHAR_W, CHAR_H);
    charAnims(scene, 'skeleton');
    addSheet(scene, 'boss', buildBoss(), 48, 48);
    scene.anims.create({ key: 'boss_idle', frames: scene.anims.generateFrameNumbers('boss', { start: 0, end: 1 }), frameRate: 2, repeat: -1 });
    scene.anims.create({ key: 'boss_attack', frames: scene.anims.generateFrameNumbers('boss', { start: 2, end: 3 }), frameRate: 6, repeat: 0 });
  });
  step('Магия и эффекты', () => {
    addSheet(scene, 'proj', buildProjectiles(), 12, 12);
    addSheet(scene, 'hit', buildHit(), 16, 16);
    scene.anims.create({ key: 'hit_fx', frames: scene.anims.generateFrameNumbers('hit', { start: 0, end: 3 }), frameRate: 16, repeat: 0 });
    addSheet(scene, 'slash', buildSlash(), 24, 24);
    scene.anims.create({ key: 'slash_fx', frames: scene.anims.generateFrameNumbers('slash', { start: 0, end: 2 }), frameRate: 18, repeat: 0 });
    addSheet(scene, 'shield', buildShield(), 28, 28);
    addSheet(scene, 'levelring', buildLevelRing(), 32, 32);
    scene.anims.create({ key: 'levelring_fx', frames: scene.anims.generateFrameNumbers('levelring', { start: 0, end: 3 }), frameRate: 10, repeat: 0 });
    addSheet(scene, 'sparkle', buildSparkle(), 12, 12);
    scene.anims.create({ key: 'sparkle_fx', frames: scene.anims.generateFrameNumbers('sparkle', { start: 0, end: 3 }), frameRate: 12, repeat: 0 });
    addSheet(scene, 'telegraph', buildTelegraph(), 48, 48);
    addSheet(scene, 'digits', buildDigits(), 8, 8);
    addSheet(scene, 'coin', buildCoin(), 8, 8);
    scene.anims.create({ key: 'coin_spin', frames: scene.anims.generateFrameNumbers('coin', { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
    addSheet(scene, 'drop', buildDrop(), 10, 10);
  });
  step('Свет и тени', () => {
    const sh = makeCanvas(16, 6);
    ellipse(sh.ctx, 8, 3, 7, 2, 'rgba(8,8,18,.35)');
    scene.textures.addCanvas('shadow', sh.canvas);
    const glow = makeCanvas(64, 64);
    const g = glow.ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,214,138,.55)'); g.addColorStop(.5, 'rgba(255,170,80,.18)'); g.addColorStop(1, 'rgba(255,170,80,0)');
    glow.ctx.fillStyle = g; glow.ctx.fillRect(0, 0, 64, 64);
    scene.textures.addCanvas('glow', glow.canvas);
    const glowC = makeCanvas(64, 64);
    const gc = glowC.ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    gc.addColorStop(0, 'rgba(140,220,255,.5)'); gc.addColorStop(.5, 'rgba(120,140,255,.16)'); gc.addColorStop(1, 'rgba(120,140,255,0)');
    glowC.ctx.fillStyle = gc; glowC.ctx.fillRect(0, 0, 64, 64);
    scene.textures.addCanvas('glow_cool', glowC.canvas);
    const leaf = makeCanvas(4, 4); px(leaf.ctx, 0, 1, 3, 2, P.leafHi); px(leaf.ctx, 1, 0, 2, 1, P.leaf);
    scene.textures.addCanvas('leaf', leaf.canvas);
    const fly = makeCanvas(3, 3); px(fly.ctx, 1, 0, 1, 3, P.lightHi); px(fly.ctx, 0, 1, 3, 1, P.lightHi);
    scene.textures.addCanvas('firefly', fly.canvas);
    const dust = makeCanvas(2, 2); px(dust.ctx, 0, 0, 2, 2, 'rgba(220,220,255,.5)');
    scene.textures.addCanvas('dust', dust.canvas);
  });
  step('Объекты мира', () => {
    scene.textures.addCanvas('obj_chest', buildChest(false));
    scene.textures.addCanvas('obj_chest_open', buildChest(true));
    scene.textures.addCanvas('obj_herb', buildHerb());
    scene.textures.addCanvas('obj_target', buildTarget());
    scene.textures.addCanvas('obj_pedestal', buildPedestal());
    scene.textures.addCanvas('obj_note', buildNote());
    scene.textures.addCanvas('obj_crystal', buildCrystalNode());
  });
  step('Интерфейс', () => {
    // иконки прогреваются лениво через Icons.get
  });

  for (let i = 0; i < steps.length; i++) {
    const [label, fn] = steps[i];
    onProgress(i / steps.length, label);
    fn();
    await new Promise((r) => setTimeout(r, 10)); // даём кадру отрисоваться
  }
  onProgress(1, 'Готово');
}

/** Лист игрока создаётся под выбранную внешность. */
export function buildPlayerTexture(scene, look) {
  addSheet(scene, 'player', buildCharSheet(look), CHAR_W, CHAR_H);
  charAnims(scene, 'player');
  Portraits.cache.set('player', buildPortrait(look, 'player'));
}
