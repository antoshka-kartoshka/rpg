import Phaser from 'phaser';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { GameState } from '../core/GameState.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { Enemy } from './Enemy.js';
import { dist, angleTo, inArc } from '../utils/MathUtils.js';

/** Корневой страж: фазы, читаемые телеграфы, несколько атак. */
export class Boss extends Enemy {
  constructor(scene, x, y, enemyId, spawnProps) {
    super(scene, x, y, enemyId, spawnProps);
    this.phaseIndex = 0; this.attackTimer = 2; this.summoned = false;
    this.setScale(1); this.body.setSize(34, 22).setOffset(7, 26);
    this.bar.setVisible(false);
    EventBus.emit(EV.SOUND, { name: 'boss_roar' });
    EventBus.emit(EV.SHAKE, { intensity: 0.006, duration: 400 });
  }

  get phase() {
    const ratio = this.hp / this.maxHp;
    const phases = this.def.phases;
    let idx = 0;
    for (let i = 0; i < phases.length; i++) if (ratio <= phases[i].at) idx = i;
    return { ...phases[idx], index: idx };
  }

  updateBoss(dt, player) {
    if (!player || player.dead) { this.setVelocity(0, 0); return; }
    const ph = this.phase;
    if (ph.index !== this.phaseIndex) {
      this.phaseIndex = ph.index;
      this.summoned = false;
      this.setTint(0xff8888).setTintMode(Phaser.TintModes.FILL);
      this.scene.time.delayedCall(200, () => this.clearTint());
      EventBus.emit(EV.SOUND, { name: 'boss_roar' });
      EventBus.emit(EV.SHAKE, { intensity: 0.008, duration: 350 });
      EventBus.emit(EV.TOAST, { text: 'Страж в ярости! Корни прорастают сквозь камень.', kind: 'red' });
    }
    const d = dist(this.x, this.y, player.x, player.y);
    if (d > 40) {
      const a = angleTo(this.x, this.y, player.x, player.y);
      this.setVelocity(Math.cos(a) * ph.speed, Math.sin(a) * ph.speed);
    } else this.setVelocity(0, 0);
    this.attackTimer -= dt;
    if (this.attackTimer <= 0 && d < this.def.ai.aggro) {
      const attacks = ph.attacks;
      const name = attacks[Math.floor(Math.random() * attacks.length)];
      this.doAttack(name, player, ph);
      this.attackTimer = ph.cooldown;
    }
    this.setDepth(this.y);
  }

  doAttack(name, player, ph) {
    const atk = this.def.attacks[name];
    this.play('boss_attack', true);
    this.scene.time.delayedCall(500, () => { if (!this.dead) this.play('boss_idle', true); });
    switch (atk.kind) {
      case 'aoe':
        this.scene.spawnTelegraph(player.x, player.y, atk.radius, atk.telegraph, () => this.slam(player.x, player.y, atk));
        EventBus.emit(EV.SOUND, { name: 'telegraph' });
        break;
      case 'aoe3': {
        const spots = [[player.x, player.y], [player.x + 50, player.y - 30], [player.x - 50, player.y + 30]];
        spots.forEach(([x, y], i) => this.scene.spawnTelegraph(x, y, atk.radius, atk.telegraph + i * 0.15, () => this.slam(x, y, atk)));
        EventBus.emit(EV.SOUND, { name: 'telegraph' });
        break;
      }
      case 'radial':
        this.scene.spawnTelegraph(this.x, this.y, 30, atk.telegraph, () => {
          EventBus.emit(EV.SOUND, { name: 'fire' });
          for (let i = 0; i < atk.count; i++) {
            const a = (i / atk.count) * Math.PI * 2 + Math.random() * 0.3;
            this.scene.spawnBossSeed(this.x, this.y - 20, a, atk);
          }
        });
        break;
      case 'melee': {
        const dir = angleTo(this.x, this.y, player.x, player.y);
        this.scene.spawnTelegraph(this.x + Math.cos(dir) * 24, this.y + Math.sin(dir) * 24, atk.range * 0.7, atk.telegraph, () => {
          EventBus.emit(EV.SOUND, { name: 'slam' });
          if (inArc(this.x, this.y, player.x, player.y, dir, atk.range + 8, atk.arc)) {
            const dmg = CombatSystem.computeDamage({ base: atk.damage + this.def.atk * 0.5, crit: 5 });
            CombatSystem.hit(player, dmg.amount, { source: this.enemyId, knockback: atk.knockback, sourceX: this.x, sourceY: this.y });
          }
          EventBus.emit(EV.SHAKE, { intensity: 0.005, duration: 150 });
        });
        break;
      }
      case 'summon':
        if (!this.summoned) {
          this.summoned = true;
          this.scene.spawnTelegraph(this.x, this.y, 40, atk.telegraph, () => {
            EventBus.emit(EV.SOUND, { name: 'boss_roar' });
            for (let i = 0; i < atk.count; i++) this.scene.spawnMinion(atk.spawn, this.x + (i ? 50 : -50), this.y + 20);
          });
        }
        break;
    }
  }

  slam(x, y, atk) {
    EventBus.emit(EV.SOUND, { name: 'slam' });
    EventBus.emit(EV.SHAKE, { intensity: 0.007, duration: 200 });
    this.scene.slamFx(x, y, atk.radius);
    const p = this.scene.player;
    if (p && !p.dead && dist(x, y, p.x, p.y) < atk.radius) {
      const dmg = CombatSystem.computeDamage({ base: atk.damage + this.def.atk * 0.4, crit: 5 });
      CombatSystem.hit(p, dmg.amount, { source: this.enemyId, knockback: 80, sourceX: x, sourceY: y });
    }
  }

  onDeath(opts) {
    this.bar.clear(); this.aggroLabel.setVisible(false);
    this.setVelocity(0, 0); this.body.enable = false;
    EventBus.emit(EV.SOUND, { name: 'boss_roar' });
    EventBus.emit(EV.SHAKE, { intensity: 0.012, duration: 700 });
    EventBus.emit(EV.BOSS_DEFEATED, { bossId: this.enemyId, x: this.x, y: this.y });
    GameState.setFlag(this.enemyId + '_dead');
    if (!GameState.world.defeatedBosses.includes(this.enemyId)) GameState.world.defeatedBosses.push(this.enemyId);
    GameState.data.stats.kills++;
    this.scene.onBossDefeated(this);
    super.onDeath(opts);
  }
}
