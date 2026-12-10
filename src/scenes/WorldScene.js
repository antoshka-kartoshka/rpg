import Phaser from 'phaser';
import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV, TILE } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { SceneManager } from '../core/SceneManager.js';
import { loadMap, spawnPoint, props } from '../world/MapLoader.js';
import { Player } from '../entities/Player.js';
import { NPC } from '../entities/NPC.js';
import { Enemy } from '../entities/Enemy.js';
import { Boss } from '../entities/Boss.js';
import { Interactable } from '../entities/Interactable.js';
import { Projectile } from '../entities/Projectile.js';
import { InputManager } from '../controls/InputManager.js';
import { setTouchControlsVisible } from '../controls/TouchControls.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { MagicSystem } from '../systems/MagicSystem.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { EconomySystem } from '../systems/EconomySystem.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { WorldTimeSystem } from '../systems/WorldTimeSystem.js';
import { NPCScheduleSystem } from '../systems/NPCScheduleSystem.js';
import { ExplorationSystem } from '../systems/ExplorationSystem.js';
import { DialogueSystem, currentPhase } from '../systems/DialogueSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { HUD } from '../ui/HUD.js';
import { UIManager } from '../ui/UIManager.js';
import { DialogUI } from '../ui/DialogUI.js';
import { AudioManager } from '../audio/AudioManager.js';
import { Settings } from '../core/Settings.js';
import { DIGIT_CHARS } from '../art/effects.js';
import { dist, angleTo, inArc, clamp } from '../utils/MathUtils.js';
import { T } from '../art/tileIndex.js';

const DIR_ANGLE = { down: Math.PI / 2, up: -Math.PI / 2, left: Math.PI, right: 0 };
const LIGHT = {
  morning: { color: '#ffd9a0', opacity: 0.10 },
  day: { color: '#ffffff', opacity: 0 },
  evening: { color: '#ff9a50', opacity: 0.24 },
  night: { color: '#2a3a8c', opacity: 0.52 }
};

/** Игровой мир: карта, сущности, бой, переходы, освещение, время. */
export class WorldScene extends Phaser.Scene {
  constructor(key = 'WorldScene') { super(key); }
  init(data) { this.pendingMap = data?.map ?? 'lumen_plaza'; this.pendingSpawn = data?.spawn ?? 'start'; }

  create() {
    this.isPaused = false;
    this.mapId = this.pendingMap;
    GameState.player.pos.map = this.mapId;
    this.loc = DB.locations[this.mapId];
    this.mapData = loadMap(this, this.mapId);
    this.projectiles = []; this.loot = []; this.telegraphs = [];
    this.npcs = []; this.enemies = []; this.interactables = [];
    this.exam = null; this.transitionCd = 0; this.gateMsgCd = 0;
    this.uiAcc = 0; this.mmAcc = 0; this.autosaveAcc = 0;
    this.nearest = null; this.nightMode = false;

    this.physics.world.setBounds(0, 0, this.mapData.width, this.mapData.height);
    const sp = this.pendingSpawn === '__saved'
      ? { x: GameState.player.pos.x, y: GameState.player.pos.y }
      : spawnPoint(this.mapData, this.pendingSpawn);
    this.player = new Player(this, sp.x, sp.y);
    if (this.mapData.layers.collision) this.physics.add.collider(this.player, this.mapData.layers.collision);

    this.spawnNPCs();
    this.spawnEnemies();
    this.spawnInteractables();

    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.mapData.width, this.mapData.height);
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.setZoom(this.computeZoom());
    cam.fadeIn(280, 5, 7, 15);

    this.buildLighting();
    this.buildAmbient();

    this.inputManager = new InputManager(this);
    this.bindActions();
    setTouchControlsVisible(true);

    HUD.init(); HUD.show();
    HUD.zoneBanner(this.loc?.name ?? this.mapId);
    HUD.setBoss(this.enemies.find((e) => e.isBoss) ?? null);
    AudioManager.playMusic(this.loc?.music ?? 'city');
    EventBus.emit(EV.LOCATION_ENTERED, { mapId: this.mapId });
    SceneManager.register(this);
    WorldTimeSystem.sync();
    DialogUI.init();

    this._shake = EventBus.on(EV.SHAKE, ({ intensity, duration }) => cam.shake(duration, intensity));
    this._phase = EventBus.on(EV.TIME_PHASE, () => this.onPhaseChange());
    this._boss = EventBus.on(EV.BOSS_DEFEATED, () => this.onBossDefeated());
    this._level = EventBus.on(EV.LEVEL_UP, () => {
      const ring = this.add.sprite(this.player.x, this.player.y - 12, 'levelring', 0).setDepth(9500).setScale(1.6).play('levelring_fx');
      ring.once('animationcomplete', () => ring.destroy());
      EventBus.emit(EV.SOUND, { name: 'levelup' });
      this.player.syncFromState();
    });
    this._heal = EventBus.on(EV.PLAYER_HEALED, ({ amount }) => {
      if (this.player && !this.player.dead) this.floatDamage(this.player.x, this.player.y - 26, amount, false, true);
    });
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => this.cleanup());
  }

  computeZoom() {
    const w = this.scale.width, h = this.scale.height;
    return clamp(Math.round(Math.min(w / 340, h / 210)), 2, 4);
  }
  onResize() {
    this.cameras.main.setZoom(this.computeZoom());
    this.buildLighting();
  }

  cleanup() {
    this._shake?.(); this._phase?.(); this._boss?.(); this._level?.(); this._heal?.();
    this.scale.off('resize', this.onResize, this);
    this.inputManager?.destroy();
    for (const p of this.projectiles) p.destroy();
    setTouchControlsVisible(false);
    HUD.setHint(null); HUD.setBoss(null);
  }

  /* ---------- спавн ---------- */
  spawnNPCs() {
    const phase = currentPhase();
    for (const npc of NPCScheduleSystem.npcsInMap(this.mapId, phase)) {
      const loc = NPCScheduleSystem.resolve(npc.id, phase);
      const n = new NPC(this, loc.x, loc.y, npc.id);
      if (this.mapData.layers.collision) this.physics.add.collider(n, this.mapData.layers.collision);
      this.npcs.push(n);
    }
  }
  spawnEnemies() {
    const now = GameState.data.playtime;
    for (const obj of this.mapData.enemies) {
      const p = props(obj);
      const id = p.enemyId;
      if (DB.bosses[id] && GameState.world.defeatedBosses.includes(id)) continue;
      const spawnId = `${id}_${Math.round(obj.x)}_${Math.round(obj.y)}`;
      if (p.respawn) {
        const killedAt = GameState.data.world.enemyKills?.[spawnId];
        const delay = DB.balance.enemyRespawn[this.loc?.type === 'forest' ? 'forest' : 'dungeon'] ?? 90;
        if (killedAt !== undefined && now - killedAt < delay) continue;
      }
      if (this.enemies.length >= DB.balance.maxActiveEnemies) break;
      const x = obj.x + 8, y = obj.y + 16;
      const e = DB.bosses[id] ? new Boss(this, x, y, id, { ...p, spawnId }) : new Enemy(this, x, y, id, { ...p, spawnId });
      if (this.mapData.layers.collision) this.physics.add.collider(e, this.mapData.layers.collision);
      this.enemies.push(e);
    }
  }
  spawnInteractables() {
    for (const obj of this.mapData.interactables) {
      const p = props(obj);
      if (p.requireFlag && !GameState.hasFlag(p.requireFlag)) continue;
      this.interactables.push(new Interactable(this, obj));
    }
  }

  bindActions() {
    const im = this.inputManager;
    const active = () => !this.isPaused && !DialogueSystem.active && !UIManager.overlayOpen;
    im.on('attack', () => { if (active()) this.player.attack(); });
    im.on('dodge', () => { if (active()) this.player.dodge(); });
    im.on('spell1', () => { if (active()) this.player.cast('spell1'); });
    im.on('spell2', () => { if (active()) this.player.cast('spell2'); });
    im.on('potion', () => { if (active()) this.player.usePotion(); });
    im.on('interact', () => {
      if (DialogueSystem.active) { DialogUI.advance(); return; }
      if (active()) this.doInteract();
    });
    im.on('menu', () => { if (!UIManager.overlayOpen) UIManager.openMenu('character'); else UIManager.close(); });
    im.on('map', () => { if (!UIManager.overlayOpen) UIManager.openMenu('map'); else UIManager.close(); });
    im.on('pause', () => {
      if (DialogueSystem.active) { DialogueSystem.end(); return; }
      if (UIManager.overlayOpen) { UIManager.close(); return; }
      SceneManager.pause();
    });
    document.getElementById('btn-menu').onclick = () => UIManager.overlayOpen ? UIManager.close() : UIManager.openMenu('character');
    document.getElementById('btn-map').onclick = () => UIManager.overlayOpen ? UIManager.close() : UIManager.openMenu('map');
    const syncMute = () => {
      const muted = Settings.get('muted');
      document.getElementById('mute-waves').classList.toggle('hidden', muted);
      document.getElementById('mute-cross').classList.toggle('hidden', !muted);
    };
    syncMute();
    document.getElementById('btn-mute').onclick = () => { AudioManager.toggleMute(); syncMute(); };
    document.getElementById('qslot-spell1').onclick = () => { if (active()) this.player.cast('spell1'); };
    document.getElementById('qslot-spell2').onclick = () => { if (active()) this.player.cast('spell2'); };
    document.getElementById('qslot-potion').onclick = () => { if (active()) this.player.usePotion(); };
  }

  doInteract() {
    if (!this.nearest) return;
    this.nearest.ref.interact();
  }

  /* ---------- бой игрока ---------- */
  playerMelee(dir, st) {
    const px = this.player.x + Math.cos(dir) * 14, py = this.player.y - 10 + Math.sin(dir) * 14;
    const slash = this.add.sprite(px, py, 'slash', 0).setDepth(9400).setRotation(dir).play('slash_fx');
    slash.once('animationcomplete', () => slash.destroy());
    const { range, arc } = DB.balance.melee;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (inArc(this.player.x, this.player.y - 8, e.x, e.y - 8, dir, range + e.body.width / 2, arc / 2)) {
        const dmg = CombatSystem.computeDamage({ base: 6, atk: st.atk, scale: 1.0, def: e.def.def, weak: e.def.weak, resist: e.def.resist, crit: st.crit, kind: 'physical' });
        CombatSystem.hit(e, dmg.amount, { crit: dmg.crit, knockback: 60, sourceX: this.player.x, sourceY: this.player.y, element: 'none' });
      }
    }
    for (const it of this.interactables) {
      if (it.kind === 'target' && inArc(this.player.x, this.player.y - 8, it.x, it.y - 8, dir, range + 10, arc / 2)) it.hit();
    }
  }

  playerCast(sp, player) {
    const st = ProgressionSystem.getStats();
    if (sp.type === 'heal' || sp.type === 'shield') {
      MagicSystem.resolveInstant(sp);
      player.syncFromState();
      if (sp.type === 'heal') this.healFx(player.x, player.y - 12);
      else this.shieldFx(player);
      return;
    }
    if (sp.type === 'cone') {
      const dir = this.aimAngle(sp.range);
      this.windFx(player.x, player.y - 10, dir);
      EventBus.emit(EV.SOUND, { name: 'wind' });
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (inArc(player.x, player.y - 8, e.x, e.y - 8, dir, sp.range + e.body.width / 2, sp.arc)) {
          const dmg = CombatSystem.computeDamage({ base: sp.damage, atk: st.matk, scale: sp.scale, def: e.def.mdef, weak: e.def.weak, resist: e.def.resist, crit: st.crit, kind: 'magic', element: sp.element });
          CombatSystem.hit(e, dmg.amount, { crit: dmg.crit, knockback: sp.knockback, sourceX: player.x, sourceY: player.y, element: sp.element });
        }
      }
      for (const it of this.interactables) if (it.kind === 'target' && inArc(player.x, player.y - 8, it.x, it.y - 8, dir, sp.range + 10, sp.arc)) it.hit();
      return;
    }
    const angle = this.aimAngle(sp.range);
    const p = this.getProjectile();
    p.fire({
      x: player.x, y: player.y - 12, angle, speed: sp.projectileSpeed, range: sp.range,
      damage: sp.damage, scaleStat: st.matk, scale: sp.scale, element: sp.element, proj: sp.element,
      owner: 'player', splash: sp.splash, slow: sp.slow, knockback: 30, crit: st.crit
    });
    EventBus.emit(EV.SOUND, { name: sp.element === 'fire' ? 'fire' : sp.element === 'water' ? 'water' : 'wind' });
  }

  /** Прицел: ближайшая цель в радиусе заклинания, иначе — направление взгляда. */
  aimAngle(range) {
    const p = this.player;
    const face = DIR_ANGLE[p.facing];
    let best = null, bestD = range;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < bestD) { bestD = d; best = e; }
    }
    for (const it of this.interactables) {
      if (it.kind !== 'target') continue;
      const d = dist(p.x, p.y, it.x, it.y);
      if (d < bestD) { bestD = d; best = it; }
    }
    if (best) {
      const a = angleTo(p.x, p.y - 10, best.x, best.y - 8);
      if (Math.abs(Phaser.Math.Angle.Wrap(a - face)) < 1.9) return a;
    }
    return face;
  }

  getProjectile() {
    let p = this.projectiles.find((x) => !x.active);
    if (!p) { p = new Projectile(this); this.projectiles.push(p); }
    return p;
  }

  spawnEnemyProjectile(enemy, player) {
    const a = angleTo(enemy.x, enemy.y - 10, player.x, player.y - 8);
    const p = this.getProjectile();
    const atk = enemy.def.attack;
    p.fire({
      x: enemy.x, y: enemy.y - 10, angle: a, speed: enemy.def.ai.projectileSpeed ?? 110,
      range: atk.range + 40, damage: enemy.def.atk, scaleStat: 0, scale: 1, element: 'dark',
      proj: atk.proj ?? 'thorn', owner: 'enemy', poison: atk.poison, crit: 2
    });
    EventBus.emit(EV.SOUND, { name: 'wind' });
  }
  spawnBossSeed(x, y, angle, atk) {
    const p = this.getProjectile();
    p.fire({ x, y, angle, speed: atk.projSpeed, range: 260, damage: atk.damage, scaleStat: 0, scale: 1, element: 'earth', proj: 'seed', owner: 'enemy', crit: 3 });
  }
  spawnMinion(enemyId, x, y) {
    const e = new Enemy(this, x, y, enemyId, { spawnId: 'minion_' + Math.random() });
    if (this.mapData.layers.collision) this.physics.add.collider(e, this.mapData.layers.collision);
    this.enemies.push(e);
    this.sparkle(x, y - 8);
  }

  updateProjectiles(dt) {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.update(dt);
      const c = p.cfg;
      if (c.owner === 'player') {
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (dist(p.x, p.y, e.x, e.y - 8) < 12 + e.body.width / 2) {
            const st = ProgressionSystem.getStats();
            const dmg = CombatSystem.computeDamage({ base: c.damage, atk: c.scaleStat, scale: c.scale, def: e.def.mdef, weak: e.def.weak, resist: e.def.resist, crit: st.crit, kind: 'magic', element: c.element });
            CombatSystem.hit(e, dmg.amount, { crit: dmg.crit, knockback: c.knockback, sourceX: p.x, sourceY: p.y, element: c.element, slow: c.slow });
            this.hitFx(p.x, p.y, c.element);
            if (c.splash) {
              for (const o of this.enemies) {
                if (o === e || o.dead) continue;
                if (dist(p.x, p.y, o.x, o.y - 8) < c.splash) {
                  const sd = CombatSystem.computeDamage({ base: c.damage * 0.5, atk: c.scaleStat, scale: c.scale, def: o.data.mdef, weak: o.data.weak, resist: o.data.resist, kind: 'magic', element: c.element });
                  CombatSystem.hit(o, sd.amount, { element: c.element, sourceX: p.x, sourceY: p.y });
                }
              }
            }
            p.kill(); break;
          }
        }
        if (p.active) for (const it of this.interactables) {
          if (it.kind === 'target' && dist(p.x, p.y, it.x, it.y - 10) < 14) { it.hit(); this.hitFx(p.x, p.y, c.element); p.kill(); break; }
        }
      } else {
        const pl = this.player;
        if (!pl.dead && dist(p.x, p.y, pl.x, pl.y - 8) < 13) {
          const dmg = CombatSystem.computeDamage({ base: c.damage, crit: c.crit, kind: 'magic' });
          CombatSystem.hit(pl, dmg.amount, { source: 'enemy', sourceX: p.x, sourceY: p.y });
          if (c.poison && Math.random() < 0.5) CombatSystem.addPoison(c.poison.dps, c.poison.dur);
          this.hitFx(p.x, p.y, 'dark');
          p.kill();
        }
      }
      if (p.active && this.tileSolidAt(p.x, p.y)) { this.hitFx(p.x, p.y, c.element); p.kill(); }
      if (!p.active) p.sprite.setVisible(false);
    }
  }

  tileSolidAt(x, y) {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    const col = this.mapData.layers.collision?.layer.data;
    if (!col || ty < 0 || ty >= col.length || tx < 0 || tx >= col[0].length) return true;
    return col[ty][tx].index === 1;
  }

  /* ---------- эффекты ---------- */
  hitFx(x, y, element) {
    const s = this.add.sprite(x, y, 'hit', 0).setDepth(9450).play('hit_fx');
    if (element === 'fire') s.setTint(0xffaa66);
    else if (element === 'water') s.setTint(0x88ddff);
    else if (element === 'dark') s.setTint(0xcc99ff);
    s.once('animationcomplete', () => s.destroy());
  }
  healFx(x, y) {
    const s = this.add.sprite(x, y, 'sparkle', 0).setDepth(9450).setTint(0x88ff99).setScale(2).play('sparkle_fx');
    s.once('animationcomplete', () => s.destroy());
  }
  shieldFx(player) {
    const s = this.add.image(player.x, player.y - 12, 'shield').setDepth(9440).setAlpha(0.8);
    this.tweens.add({ targets: s, alpha: 0.3, scale: 1.15, duration: 600, yoyo: true, repeat: 5, onComplete: () => s.destroy() });
  }
  windFx(x, y, dir) {
    for (let i = 0; i < 5; i++) {
      const s = this.add.image(x, y, 'proj', 2).setDepth(9440).setRotation(dir).setAlpha(0.8);
      const a = dir + (i - 2) * 0.2;
      this.tweens.add({ targets: s, x: x + Math.cos(a) * 60, y: y + Math.sin(a) * 60, alpha: 0, duration: 300, delay: i * 30, onComplete: () => s.destroy() });
    }
  }
  sparkle(x, y) {
    const s = this.add.sprite(x, y, 'sparkle', 0).setDepth(9450).play('sparkle_fx');
    s.once('animationcomplete', () => s.destroy());
  }
  dodgeTrail(player) {
    for (let i = 0; i < 3; i++) {
      const g = this.add.image(player.x, player.y, 'player', player.frame.name).setOrigin(0.5, 1).setDepth(player.y - 1).setAlpha(0.3).setTint(0x8b5cf6);
      this.tweens.add({ targets: g, alpha: 0, duration: 250, delay: i * 50, onComplete: () => g.destroy() });
    }
  }
  enemyAttackFx(enemy, dir) {
    const s = this.add.sprite(enemy.x + Math.cos(dir) * 12, enemy.y - 10 + Math.sin(dir) * 12, 'slash', 0).setDepth(9400).setRotation(dir).setTint(0xff8888).play('slash_fx');
    s.once('animationcomplete', () => s.destroy());
  }
  spawnTelegraph(x, y, radius, delay, cb) {
    const s = this.add.image(x, y, 'telegraph').setDepth(9300).setScale(radius / 24).setAlpha(0.85);
    this.tweens.add({ targets: s, alpha: 0.4, scale: radius / 24 * 0.9, duration: 250, yoyo: true, repeat: Math.ceil(delay / 0.5) });
    this.telegraphs.push({ sprite: s, time: delay, cb });
  }
  updateTelegraphs(dt) {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const t = this.telegraphs[i];
      t.time -= dt;
      if (t.time <= 0) { t.cb(); t.sprite.destroy(); this.telegraphs.splice(i, 1); }
    }
  }
  slamFx(x, y, r) {
    const ring = this.add.circle(x, y, r, 0xff8c42, 0.3).setDepth(9350);
    this.tweens.add({ targets: ring, alpha: 0, scale: 1.3, duration: 300, onComplete: () => ring.destroy() });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const d = this.add.image(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, 'proj', 4).setDepth(9360);
      this.tweens.add({ targets: d, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, alpha: 0, duration: 300, onComplete: () => d.destroy() });
    }
  }

  floatDamage(x, y, amount, crit, heal, element) {
    if (!heal && !Settings.get('showDamage')) return;
    const str = (heal ? '+' : '') + Math.round(amount) + (crit ? '!' : '');
    const container = this.add.container(x, y).setDepth(9600);
    let ox = -str.length * 4;
    for (const ch of str) {
      const idx = DIGIT_CHARS.indexOf(ch);
      if (idx < 0) continue;
      const d = this.add.image(ox, 0, 'digits', idx).setOrigin(0, 0.5);
      if (heal) d.setTint(0x7fe08c);
      else if (element === 'player') d.setTint(0xff5d73);
      else if (crit) d.setTint(0xffd166).setScale(1.3);
      else if (element === 'fire') d.setTint(0xffaa66);
      else if (element === 'water') d.setTint(0x88ddff);
      else if (element === 'dark') d.setTint(0xcc99ff);
      else d.setTint(0xffffff);
      container.add(d); ox += 8;
    }
    this.tweens.add({ targets: container, y: y - 24, alpha: 0, duration: 700, ease: 'Cubic.easeOut', onComplete: () => container.destroy() });
  }

  /* ---------- лут ---------- */
  spawnLoot(x, y, loot) {
    if (loot.gold > 0) {
      const n = Math.min(5, Math.ceil(loot.gold / 4));
      for (let i = 0; i < n; i++) this.addLoot(x, y, { gold: Math.ceil(loot.gold / n) }, 'coin');
    }
    for (const it of loot.items) this.addLoot(x, y, { itemId: it.itemId, qty: it.qty }, 'drop');
  }
  addLoot(x, y, payload, tex) {
    const s = this.add.sprite(x + (Math.random() * 16 - 8), y + (Math.random() * 10 - 5), tex, 0).setDepth(9200);
    if (tex === 'coin') s.play('coin_spin');
    else s.setTint(0xb79bff);
    this.tweens.add({ targets: s, y: s.y - 6, duration: 300, yoyo: true, repeat: 1 });
    this.loot.push({ sprite: s, payload, vx: (Math.random() * 2 - 1) * 30, vy: -40, life: 0 });
  }
  updateLoot(dt) {
    const p = this.player;
    for (let i = this.loot.length - 1; i >= 0; i--) {
      const l = this.loot[i];
      l.life += dt;
      const d = dist(l.sprite.x, l.sprite.y, p.x, p.y - 6);
      if (l.life > 0.4 && d < DB.balance.dropMagnet) {
        const a = angleTo(l.sprite.x, l.sprite.y, p.x, p.y - 6);
        l.sprite.x += Math.cos(a) * 160 * dt; l.sprite.y += Math.sin(a) * 160 * dt;
      } else {
        l.vy += 120 * dt; l.sprite.x += l.vx * dt; l.sprite.y += l.vy * dt;
        if (l.vy > 0 && l.life > 0.5) { l.vy = 0; l.vx = 0; }
      }
      if (d < DB.balance.pickupRange && l.life > 0.3) {
        if (l.payload.gold) { EconomySystem.addGold(l.payload.gold); EventBus.emit(EV.SOUND, { name: 'coin' }); }
        else { InventorySystem.add(l.payload.itemId, l.payload.qty); EventBus.emit(EV.SOUND, { name: 'pickup' }); EventBus.emit(EV.TOAST, { text: `+ ${DB.items[l.payload.itemId]?.name}`, kind: 'gold', icon: '✦' }); }
        l.sprite.destroy(); this.loot.splice(i, 1);
      } else if (l.life > 30) { l.sprite.destroy(); this.loot.splice(i, 1); }
    }
  }

  /* ---------- предметы / смерть ---------- */
  inventoryHas(id) { return InventorySystem.has(id); }
  useItem(id) { InventorySystem.use(id); this.player.syncFromState(); }
  playerDied() {
    GameState.data.stats.deaths++;
    const loss = Math.floor(GameState.player.gold * DB.balance.deathGoldLossPct);
    if (loss > 0) EconomySystem.addGold(-loss);
    this.time.delayedCall(600, () => UIManager.showDeath());
  }
  respawnPlayer() {
    const st = ProgressionSystem.getStats();
    GameState.player.hp = Math.round(st.hp * DB.balance.respawnHpPct);
    GameState.player.mp = Math.round(st.mp * DB.balance.respawnHpPct);
    delete GameState.data.cooldowns.poison;
    const target = this.loc?.safe ? this.mapId : 'lumen_plaza';
    SceneManager.transition(target, 'start');
  }
  onBossDefeated() {
    HUD.setBoss(null);
    AudioManager.playMusic(this.loc?.music === 'boss' ? 'dungeon' : this.loc?.music);
    EventBus.emit(EV.TOAST, { text: 'Корневой страж повержен! Разлом затихает…', kind: 'gold', icon: '🏆' });
    this.spawnInteractablesRefresh();
    SaveSystem.requestAutosave();
  }
  spawnInteractablesRefresh() {
    for (const obj of this.mapData.interactables) {
      const p = props(obj);
      if (p.requireFlag && GameState.hasFlag(p.requireFlag) && !this.interactables.some((i) => i.id === p.id)) {
        this.interactables.push(new Interactable(this, obj));
      }
    }
  }

  /* ---------- экзамен ---------- */
  startExam() {
    if (this.exam) { EventBus.emit(EV.TOAST, { text: 'Экзамен уже идёт!', kind: 'cyan' }); return; }
    if (!MagicSystem.has('fire_bolt')) { EventBus.emit(EV.TOAST, { text: 'Сначала выучите боевое заклинание', kind: 'red' }); return; }
    this.exam = { hits: 0, time: DB.balance.examTime };
    EventBus.emit(EV.TOAST, { text: `Экзамен: ${DB.balance.examHits} попаданий за ${DB.balance.examTime}с!`, kind: 'cyan', icon: '🎯' });
    EventBus.emit(EV.SOUND, { name: 'quest' });
  }
  onTargetHit() {
    if (!this.exam) return;
    this.exam.hits++;
    if (this.exam.hits >= DB.balance.examHits) {
      GameState.setFlag('exam_passed');
      EventBus.emit(EV.TOAST, { text: 'Экзамен сдан! Доложите ректору.', kind: 'gold', icon: '🎓' });
      EventBus.emit(EV.SOUND, { name: 'quest_done' });
      this.exam = null;
    }
  }
  updateExam(dt) {
    if (!this.exam) return;
    this.exam.time -= dt;
    if (this.exam.time <= 0) {
      EventBus.emit(EV.TOAST, { text: 'Время вышло. Попробуйте снова.', kind: 'red' });
      this.exam = null;
    }
  }

  /* ---------- переходы / близость ---------- */
  checkTriggers() {
    this.transitionCd = Math.max(0, this.transitionCd - 1 / 60);
    this.gateMsgCd = Math.max(0, this.gateMsgCd - 1 / 60);
    if (this.transitionCd > 0 || SceneManager.transitioning) return;
    const p = this.player;
    for (const t of this.mapData.triggers) {
      const pr = props(t);
      if (p.x > t.x && p.x < t.x + t.width && p.y > t.y && p.y < t.y + t.height) {
        if (pr.requireFlag && !GameState.hasFlag(pr.requireFlag)) {
          if (this.gateMsgCd <= 0) {
            EventBus.emit(EV.TOAST, { text: 'Вход запечатан. Профессор Вейн знает больше.', kind: 'cyan' });
            this.gateMsgCd = 3;
          }
          return;
        }
        this.transitionCd = 1;
        SceneManager.transition(pr.to, pr.spawn);
        return;
      }
    }
  }

  checkProximity(dt) {
    const p = this.player;
    let best = null, bestD = 26;
    for (const n of this.npcs) {
      const d = dist(p.x, p.y, n.x, n.y);
      if (d < bestD) { bestD = d; best = { type: 'npc', ref: n, label: `Говорить: ${n.def.name}` }; }
    }
    for (const it of this.interactables) {
      const d = dist(p.x, p.y, it.x, it.y);
      if (it.interactive && d < it.radius && d < bestD) {
        bestD = d; best = { type: 'obj', ref: it, label: it.canInteract() ? it.prompt : it.prompt + ' (пусто)' };
      }
      if (it.kind === 'trap' && d < it.radius && it.cooldown <= 0) {
        it.cooldown = 1.5;
        const dmg = CombatSystem.computeDamage({ base: DB.balance.trapDamage, crit: 0 });
        CombatSystem.hit(p, dmg.amount, { source: 'trap' });
        EventBus.emit(EV.SOUND, { name: 'trap' });
        this.hitFx(it.x, it.y, 'none');
      }
      if (it.kind === 'ambush' && d < it.radius + 6 && !GameState.world.triggeredEvents.includes(it.id)) {
        GameState.world.triggeredEvents.push(it.id);
        EventBus.emit(EV.TOAST, { text: 'Засада! Кости поднимаются из тьмы…', kind: 'red', icon: '💀' });
        EventBus.emit(EV.SOUND, { name: 'boss_roar' });
        for (let i = 0; i < (it.props.count ?? 2); i++) this.spawnMinion(it.props.spawn, it.x + (i ? 30 : -30), it.y + 20);
      }
    }
    this.nearest = best;
    HUD.setHint(best ? best.label : null);
    document.getElementById('tbtn-interact')?.classList.toggle('hint-glow', !!best);
  }

  /* ---------- освещение / атмосфера ---------- */
  buildLighting() {
    this.lightOverlay = document.getElementById('light-overlay');
    this.applyPhaseLight();
    this.lampGlows?.forEach((g) => g.destroy());
    this.lampGlows = [];
    const scan = (layer) => {
      if (!layer) return;
      const data = layer.layer.data;
      for (let y = 0; y < data.length; y++) for (let x = 0; x < data[y].length; x++) {
        const idx = data[y][x].index;
        if (idx === T.LAMP || idx === T.TORCH || idx === T.CAULDRON) {
          const warm = idx !== T.CAULDRON;
          const g = this.add.image(x * TILE + 8, y * TILE + (idx === T.LAMP ? 4 : 8), warm ? 'glow' : 'glow_cool')
            .setDepth(9995).setBlendMode(Phaser.BlendModes.ADD).setScale(idx === T.LAMP ? 1.6 : 1.1).setAlpha(0.5);
          this.tweens.add({ targets: g, alpha: 0.3, scale: g.scale * 0.9, duration: 1400 + Math.random() * 600, yoyo: true, repeat: -1 });
          this.lampGlows.push(g);
        }
      }
    };
    scan(this.mapData.layers.buildings);
    scan(this.mapData.layers.ground);
    this.playerGlow?.destroy();
    this.playerGlow = this.add.image(this.player.x, this.player.y - 10, 'glow').setDepth(9994).setBlendMode(Phaser.BlendModes.ADD).setScale(1.4).setAlpha(this.nightMode ? 0.5 : 0);
  }
  applyPhaseLight() {
    const phase = currentPhase();
    const indoor = this.loc?.type === 'interior';
    const cfg = indoor ? { color: '#ffd9a0', opacity: 0.06 } : LIGHT[phase];
    if (this.lightOverlay) {
      this.lightOverlay.style.background = cfg.color;
      this.lightOverlay.style.opacity = cfg.opacity;
    }
    const night = phase === 'night' || this.loc?.type === 'dungeon' || this.loc?.type === 'boss';
    if (this.playerGlow) this.playerGlow.setAlpha(night ? 0.5 : 0);
    this.nightMode = night;
  }
  onPhaseChange() {
    this.applyPhaseLight();
    const phase = currentPhase();
    for (const n of this.npcs) n.moveToSchedule(phase);
    const should = NPCScheduleSystem.npcsInMap(this.mapId, phase).map((n) => n.id);
    for (const n of [...this.npcs]) {
      if (!should.includes(n.npcId)) {
        this.tweens.add({ targets: n, alpha: 0, duration: 300, onComplete: () => { const i = this.npcs.indexOf(n); if (i >= 0) this.npcs.splice(i, 1); n.destroy(); } });
      }
    }
    for (const id of should) if (!this.npcs.some((n) => n.npcId === id)) {
      const loc = NPCScheduleSystem.resolve(id, phase);
      const n = new NPC(this, loc.x, loc.y, id);
      n.setAlpha(0); this.tweens.add({ targets: n, alpha: 1, duration: 300 });
      if (this.mapData.layers.collision) this.physics.add.collider(n, this.mapData.layers.collision);
      this.npcs.push(n);
    }
    this.buildAmbient();
  }
  buildAmbient() {
    this.ambient?.destroy();
    this.fireflies?.destroy(); this.fireflies = null;
    const ambient = this.loc?.ambient;
    const W = this.mapData.width, H = this.mapData.height;
    if (ambient === 'leaves') {
      this.ambient = this.add.particles(0, 0, 'leaf', {
        x: { min: 0, max: W }, y: -10, lifespan: 9000, speedY: { min: 12, max: 26 }, speedX: { min: -14, max: 6 },
        rotate: { min: 0, max: 360 }, alpha: { start: 0.8, end: 0 }, scale: { start: 1, end: 0.6 }, frequency: 500, quantity: 1
      }).setDepth(9100);
    } else if (ambient === 'dust') {
      this.ambient = this.add.particles(0, 0, 'dust', {
        x: { min: 0, max: W }, y: { min: 0, max: H }, lifespan: 7000, speedY: { min: -6, max: -2 }, speedX: { min: -5, max: 5 },
        alpha: { start: 0.35, end: 0 }, scale: { start: 1, end: 0 }, frequency: 400, blendMode: 'ADD'
      }).setDepth(9100);
    }
    if (this.loc?.type === 'forest' && currentPhase() === 'night') {
      this.fireflies = this.add.particles(0, 0, 'firefly', {
        x: { min: 0, max: W }, y: { min: 0, max: H }, lifespan: 5000, speedY: { min: -8, max: 8 }, speedX: { min: -8, max: 8 },
        alpha: { start: 0.9, end: 0 }, scale: { start: 1, end: 0.3 }, frequency: 300, blendMode: 'ADD'
      }).setDepth(9150);
    }
  }

  /* ---------- главный цикл ---------- */
  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.1);
    const active = !this.isPaused && !DialogueSystem.active && !UIManager.overlayOpen;
    this.inputManager.update();
    if (active) {
      WorldTimeSystem.tick(dt);
      CombatSystem.tick(dt);
      this.player.update(dt, this.inputManager);
      for (const e of this.enemies) e.update(dt, this.player);
      this.enemies = this.enemies.filter((e) => e.active);
      for (const n of this.npcs) n.update(dt);
      for (const it of this.interactables) it.update(dt);
      this.updateProjectiles(dt);
      this.updateLoot(dt);
      this.updateTelegraphs(dt);
      this.checkTriggers();
      this.checkProximity(dt);
      this.updateExam(dt);
      if (this.playerGlow) this.playerGlow.setPosition(this.player.x, this.player.y - 10);
      const tx = Math.floor(this.player.x / TILE), ty = Math.floor(this.player.y / TILE);
      ExplorationSystem.markVisited(this.mapId, tx, ty, this.mapData.w);
      this.autosaveAcc += dt;
      if (this.autosaveAcc > DB.balance.autosaveInterval && this.loc?.safe && !CombatSystem.inCombat()) {
        this.autosaveAcc = 0; SaveSystem.requestAutosave();
      }
    } else {
      this.player.setVelocity(0, 0);
      for (const e of this.enemies) e.setVelocity(0, 0);
      for (const n of this.npcs) n.setVelocity(0, 0);
    }
    this.uiAcc += dt;
    if (this.uiAcc > 0.1) { this.uiAcc = 0; HUD.update(); HUD.updateBoss(); }
    this.mmAcc += dt;
    if (this.mmAcc > 0.3) { this.mmAcc = 0; HUD.updateMinimap(this.mapData, this.player, { enemies: this.enemies, npcs: this.npcs }); }
  }
}
