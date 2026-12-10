import Phaser from 'phaser';
import { EventBus } from '../core/EventBus.js';
import { EV, AI_STATE } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { GameState } from '../core/GameState.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { LootSystem } from '../systems/LootSystem.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { updateAI } from '../systems/EnemyAISystem.js';
import { dist, angleTo, inArc } from '../utils/MathUtils.js';

/** Противник с ИИ, полосой здоровья, добычей и опытом. */
export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, enemyId, spawnProps = {}) {
    const data = DB.enemies[enemyId] ?? DB.bosses[enemyId];
    super(scene, x, y, data.sprite, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.def = data; this.enemyId = enemyId; this.spawnProps = spawnProps;
    this.spawnId = spawnProps.spawnId ?? `${enemyId}_${Math.round(x)}_${Math.round(y)}`;
    this.setOrigin(0.5, 1);
    const b = data.body ?? { w: 12, h: 8 };
    this.body.setSize(b.w, b.h).setOffset((this.width - b.w) / 2, this.height - b.h);
    this.setCollideWorldBounds(true);
    this.maxHp = data.hp; this.hp = data.hp; this.speed = data.speed;
    this.state = AI_STATE.IDLE; this.stateTime = 0; this.attackCd = 0;
    this.dead = false; this.knockback = { x: 0, y: 0 };
    this.home = { x, y }; this.patrolTarget = { x, y };
    this.facing = 'down'; this.isBoss = !!data.phases;
    this.slow = 0; this.slowTime = 0;
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(1).setScale(this.isBoss ? 2 : 1);
    this.bar = scene.add.graphics().setDepth(9500);
    this.aggroLabel = scene.add.text(x, y - this.height - 6, data.name, { fontFamily: 'Pixelify Sans', fontSize: '7px', color: '#ffb3c1' }).setOrigin(0.5).setDepth(9500).setVisible(false);
    this.playIdle();
    this.setDepth(y);
  }

  playIdle() {
    const s = this.def.sprite;
    if (s === 'slime') this.play('slime_idle', true);
    else if (s === 'wolf') this.play('wolf_run', true);
    else if (s === 'spirit') this.play('spirit_float', true);
    else if (s === 'skeleton') this.play('skeleton_idle_down', true);
    else if (s === 'boss') this.play('boss_idle', true);
  }

  setState(s) { this.state = s; this.stateTime = 0; if (s === AI_STATE.ALERT) this.aggroLabel.setVisible(true); }
  pickPatrol() {
    const r = this.def.ai.patrol ?? 40;
    this.patrolTarget = { x: this.home.x + (Math.random() * 2 - 1) * r, y: this.home.y + (Math.random() * 2 - 1) * r };
  }
  returnHome() { this.patrolTarget = { ...this.home }; }
  faceToward(p) {
    const dx = p.x - this.x, dy = p.y - this.y;
    if (Math.abs(dx) > Math.abs(dy)) this.facing = dx > 0 ? 'right' : 'left';
    else this.facing = dy > 0 ? 'down' : 'up';
    this.updateSprite();
  }
  faceVelocity() {
    const vx = this.body.velocity.x, vy = this.body.velocity.y;
    if (Math.abs(vx) > Math.abs(vy)) this.facing = vx > 0 ? 'right' : 'left';
    else if (Math.abs(vy) > 1) this.facing = vy > 0 ? 'down' : 'up';
    this.updateSprite();
  }
  updateSprite() {
    const s = this.def.sprite;
    if (s === 'wolf') { this.setFlipX(this.facing === 'left'); this.anims.timeScale = 1; }
    else if (s === 'skeleton') {
      const moving = this.body.velocity.length() > 5;
      this.play(moving ? `skeleton_walk_${this.facing}` : `skeleton_idle_${this.facing}`, true);
    }
  }

  update(dt, player) {
    if (this.dead) return;
    this.slowTime = Math.max(0, this.slowTime - dt);
    const speedMult = this.slowTime > 0 ? (1 - this.slow / 100) : 1;
    this.speed = this.def.speed * speedMult;
    if (this.isBoss) this.updateBoss(dt, player);
    else updateAI(this, dt, player);
    this.shadow.setPosition(this.x, this.y - 1);
    this.aggroLabel.setPosition(this.x, this.y - this.height - 6);
    this.drawBar();
    if (this.state === AI_STATE.IDLE || this.state === AI_STATE.PATROL) this.aggroLabel.setVisible(false);
  }

  drawBar() {
    const g = this.bar; g.clear();
    if (this.hp >= this.maxHp || this.dead) return;
    const w = this.isBoss ? 0 : 20, h = 3;
    if (this.isBoss) return;
    const x = this.x - w / 2, y = this.y - this.height - 4;
    g.fillStyle(0x0a0d20, 1).fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle(0x8e1128, 1).fillRect(x, y, w, h);
    g.fillStyle(0xff5d73, 1).fillRect(x, y, w * (this.hp / this.maxHp), h);
  }

  executeAttack(player) {
    const ai = this.def.ai, atk = this.def.attack;
    EventBus.emit(EV.SOUND, { name: 'swing' });
    if (ai.kind === 'ranged') {
      this.scene.spawnEnemyProjectile(this, player);
      return;
    }
    if (ai.kind === 'lunge' || ai.kind === 'dash') {
      const a = angleTo(this.x, this.y, player.x, player.y);
      const sp = ai.lungeSpeed ?? ai.dashSpeed ?? 120;
      this.knockback = { x: Math.cos(a) * sp, y: Math.sin(a) * sp };
    }
    const dir = angleTo(this.x, this.y, player.x, player.y);
    if (inArc(this.x, this.y, player.x, player.y, dir, atk.range + 6, atk.arc ?? 1.4)) {
      const dmg = CombatSystem.computeDamage({ base: this.def.atk, def: 0, crit: 3, kind: 'physical' });
      CombatSystem.hit(player, dmg.amount, { source: this.enemyId, knockback: atk.knockback, sourceX: this.x, sourceY: this.y });
      if (atk.poison && Math.random() < (ai.poison ?? 0)) CombatSystem.addPoison(atk.poison.dps, atk.poison.dur);
      this.scene.enemyAttackFx(this, dir);
    }
  }

  onDamaged(amount, opts) {
    this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(70, () => { if (!this.dead) this.clearTint(); });
    this.scene.floatDamage(this.x, this.y - this.height - 8, amount, opts?.crit, false, opts?.element);
    if (opts?.knockback && !this.isBoss) {
      const a = angleTo(opts.sourceX ?? this.x, opts.sourceY ?? this.y, this.x, this.y);
      const resist = this.def.ai.knockbackResist ?? 0;
      this.knockback = { x: Math.cos(a) * opts.knockback * (1 - resist), y: Math.sin(a) * opts.knockback * (1 - resist) };
    }
    if (opts?.slow) { this.slow = opts.slow.pct; this.slowTime = opts.slow.dur; }
    if (!this.isBoss && this.state !== AI_STATE.DEAD) this.setState(AI_STATE.HURT);
    EventBus.emit(EV.SOUND, { name: opts?.crit ? 'crit' : 'hit' });
  }

  onDeath(opts) {
    this.setState(AI_STATE.DEAD);
    this.bar.clear(); this.aggroLabel.setVisible(false);
    this.setVelocity(0, 0); this.body.enable = false;
    EventBus.emit(EV.SOUND, { name: 'enemy_die' });
    EventBus.emit(EV.ENEMY_DEFEATED, { enemyId: this.enemyId, spawnId: this.spawnId, x: this.x, y: this.y });
    GameState.data.stats.kills++;
    GameState.data.world.killCounts[this.enemyId] = (GameState.data.world.killCounts[this.enemyId] ?? 0) + 1;
    if (this.spawnProps.respawn) {
      GameState.data.world.enemyKills ??= {};
      GameState.data.world.enemyKills[this.spawnId] = GameState.data.playtime;
    }
    ProgressionSystem.addXp(this.def.xp);
    const luck = ProgressionSystem.getStats().luck;
    const loot = LootSystem.roll(this.enemyId, luck);
    this.scene.spawnLoot(this.x, this.y, loot);
    this.scene.tweens.add({ targets: this, alpha: 0, scale: 0.6, angle: 20, duration: 350, onComplete: () => this.destroy() });
    this.scene.tweens.add({ targets: this.shadow, alpha: 0, duration: 300 });
  }

  destroy(fromScene) {
    this.bar?.destroy(); this.aggroLabel?.destroy(); this.shadow?.destroy();
    super.destroy(fromScene);
  }
}
