import Phaser from 'phaser';
import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { MagicSystem } from '../systems/MagicSystem.js';
import { normalize, angleTo } from '../utils/MathUtils.js';

const DIR_ANGLE = { down: Math.PI / 2, up: -Math.PI / 2, left: Math.PI, right: 0 };

/** Главный персонаж: движение, анимации, атака, уклонение, магия. */
export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'player', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1);
    this.body.setSize(12, 8).setOffset(2, 16);
    this.setCollideWorldBounds(true);
    this.setDepth(y);
    this.isPlayer = true;
    this.facing = 'down';
    this.iframes = 0; this.dodgeTime = 0; this.dodgeCd = 0; this.attackCd = 0; this.potionCd = 0;
    this.dead = false; this.lastCombat = -99;
    this.dodgeDir = { x: 0, y: 1 };
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(1);
    this.stepTimer = 0;
    this.syncFromState();
  }

  syncFromState() {
    const st = ProgressionSystem.getStats();
    this.maxHp = st.hp; this.maxMp = st.mp;
    this.hp = GameState.player.hp; this.mp = GameState.player.mp;
  }
  get stats() { return ProgressionSystem.getStats(); }

  update(dt, input) {
    if (this.dead) { this.setVelocity(0); return; }
    this.iframes = Math.max(0, this.iframes - dt);
    this.dodgeCd = Math.max(0, this.dodgeCd - dt);
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.potionCd = Math.max(0, this.potionCd - dt);
    this.dodgeTime = Math.max(0, this.dodgeTime - dt);

    const st = this.stats;
    let vx = input.moveX, vy = input.moveY;
    const n = normalize(vx, vy);
    let speed = st.spd;
    if (this.dodgeTime > 0) {
      vx = this.dodgeDir.x; vy = this.dodgeDir.y; speed = st.spd * DB.balance.dodge.mult;
      this.setAlpha(0.6);
    } else {
      vx = n.x; vy = n.y; this.setAlpha(this.iframes > 0 ? (Math.floor(this.iframes * 20) % 2 ? 0.4 : 0.8) : 1);
    }
    this.setVelocity(vx * speed, vy * speed);
    const moving = Math.abs(vx) > 0.1 || Math.abs(vy) > 0.1;
    if (moving && this.dodgeTime <= 0) {
      if (Math.abs(vx) > Math.abs(vy)) this.facing = vx > 0 ? 'right' : 'left';
      else this.facing = vy > 0 ? 'down' : 'up';
    }
    const anim = moving ? `player_walk_${this.facing}` : `player_idle_${this.facing}`;
    if (this.anims.currentAnim?.key !== anim) this.play(anim, true);
    this.setDepth(this.y);
    this.shadow.setPosition(this.x, this.y - 1);
    if (moving && this.dodgeTime <= 0) {
      this.stepTimer += dt;
      if (this.stepTimer > 0.32) { this.stepTimer = 0; EventBus.emit(EV.SOUND, { name: 'step' }); }
    }
    // GameState — единственный источник истины HP/MP (урон, зелья, реген меняют его)
    this.hp = GameState.player.hp; this.mp = GameState.player.mp;
    GameState.player.pos.x = this.x; GameState.player.pos.y = this.y;
    GameState.player.facing = this.facing;
    if (moving) EventBus.emit(EV.PLAYER_MOVED, { x: this.x, y: this.y });
  }

  attack() {
    if (this.dead || this.attackCd > 0) return;
    this.attackCd = DB.balance.melee.cd;
    this.lastCombat = GameState.data.playtime;
    const st = this.stats;
    const dir = DIR_ANGLE[this.facing];
    EventBus.emit(EV.SOUND, { name: 'swing' });
    // выпад корпусом — анимация удара
    this.scene.tweens.add({ targets: this, scaleX: 1.14, scaleY: 0.9, duration: 80, yoyo: true });
    this.scene.playerMelee(dir, st);
  }

  dodge() {
    if (this.dead || this.dodgeCd > 0) return;
    const b = DB.balance.dodge;
    this.dodgeCd = b.cd; this.dodgeTime = b.dur; this.iframes = b.iframes;
    const input = this.scene.inputManager;
    let dx = input.moveX, dy = input.moveY;
    if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) { dx = Math.cos(DIR_ANGLE[this.facing]); dy = Math.sin(DIR_ANGLE[this.facing]); }
    const n = normalize(dx, dy);
    this.dodgeDir = { x: n.x || Math.cos(DIR_ANGLE[this.facing]), y: n.y || Math.sin(DIR_ANGLE[this.facing]) };
    EventBus.emit(EV.SOUND, { name: 'dodge' });
    this.scene.dodgeTrail(this);
  }

  cast(slot) {
    if (this.dead) return;
    const id = GameState.data.spells.slots[slot];
    if (!id) { EventBus.emit(EV.TOAST, { text: 'Слот магии пуст', kind: 'red' }); return; }
    const sp = MagicSystem.cast(id);
    if (sp) this.scene.playerCast(sp, this);
  }

  usePotion() {
    if (this.dead || this.potionCd > 0) return;
    const id = ['potion_hp_small', 'potion_hp_mid', 'potion_mp_small'].find((p) => this.scene.inventoryHas(p));
    if (!id) { EventBus.emit(EV.TOAST, { text: 'Нет зелий', kind: 'red' }); return; }
    this.potionCd = DB.balance.potionCd;
    this.scene.useItem(id);
  }

  onDamaged(amount, opts) {
    this.hp = GameState.player.hp;
    if (!opts?.noFx) {
      this.setTint(0xff6677).setTintMode(Phaser.TintModes.FILL);
      this.scene.time.delayedCall(90, () => { if (this.active) this.clearTint(); });
      this.scene.floatDamage(this.x, this.y - 20, amount, false, false, 'player');
      EventBus.emit(EV.SOUND, { name: 'hurt' });
      EventBus.emit(EV.SHAKE, { intensity: 0.004, duration: 120 });
    }
    if (opts?.knockback) {
      const a = angleTo(opts.sourceX ?? this.x, opts.sourceY ?? this.y, this.x, this.y);
      this.setVelocity(Math.cos(a) * opts.knockback, Math.sin(a) * opts.knockback);
    }
    this.lastCombat = GameState.data.playtime;
  }

  onDeath() {
    this.setTint(0x333344).setTintMode(Phaser.TintModes.FILL);
    this.setVelocity(0);
    this.scene.tweens.add({ targets: this, angle: -80, alpha: 0.45, duration: 550, ease: 'Cubic.easeOut' });
    EventBus.emit(EV.SOUND, { name: 'death' });
    this.scene.playerDied();
  }

  heal(amount) {
    GameState.player.hp = Math.min(this.maxHp, GameState.player.hp + amount);
    this.hp = GameState.player.hp;
    this.scene.floatDamage(this.x, this.y - 20, amount, false, true);
  }

  destroy(fromScene) {
    this.shadow?.destroy();
    super.destroy(fromScene);
  }
}
