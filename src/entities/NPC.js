import Phaser from 'phaser';
import { DB } from '../data/DataLoader.js';
import { DialogueSystem } from '../systems/DialogueSystem.js';
import { NPCScheduleSystem } from '../systems/NPCScheduleSystem.js';
import { angleTo, dist } from '../utils/MathUtils.js';

/** NPC: расписание, патрулирование, диалог, метка имени. */
export class NPC extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, npcId) {
    const data = DB.npcs[npcId];
    super(scene, x, y, 'npc_' + data.look, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.npcId = npcId; this.def = data;
    this.setOrigin(0.5, 1);
    this.body.setSize(12, 8).setOffset(2, 16);
    this.body.setAllowGravity(false);
    this.setImmovable(true);
    this.setDepth(y);
    this.facing = 'down';
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(1);
    this.label = scene.add.text(x, y - 28, data.name, { fontFamily: 'Pixelify Sans', fontSize: '7px', color: '#ffd98a', stroke: '#0a0d20', strokeThickness: 2 }).setOrigin(0.5).setDepth(9500);
    this.patrolIndex = 0; this.patrolWait = 0;
    this.play('npc_' + data.look + '_idle_down', true);
    if (data.patrol) this.patrolPoints = data.patrol.points.map(([tx, ty]) => ({ x: tx * 16 + 8, y: ty * 16 + 8 }));
  }

  update(dt) {
    this.setDepth(this.y);
    this.shadow.setPosition(this.x, this.y - 1);
    this.label.setPosition(this.x, this.y - 28);
    if (this.patrolPoints && this.patrolPoints.length) {
      const speed = this.def.patrol.speed ?? 30;
      const t = this.patrolPoints[this.patrolIndex];
      const d = dist(this.x, this.y, t.x, t.y);
      if (d < 5) {
        this.setVelocity(0, 0);
        this.patrolWait += dt;
        this.play('npc_' + this.def.look + '_idle_' + this.facing, true);
        if (this.patrolWait > 1.5) { this.patrolWait = 0; this.patrolIndex = (this.patrolIndex + 1) % this.patrolPoints.length; }
      } else {
        const a = angleTo(this.x, this.y, t.x, t.y);
        this.setVelocity(Math.cos(a) * speed, Math.sin(a) * speed);
        this.facing = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? (Math.cos(a) > 0 ? 'right' : 'left') : (Math.sin(a) > 0 ? 'down' : 'up');
        this.play('npc_' + this.def.look + '_walk_' + this.facing, true);
      }
    }
  }

  interact() { DialogueSystem.startForNpc(this.npcId); }

  /** Перемещение по расписанию при смене фазы (в пределах текущей карты). */
  moveToSchedule(phase) {
    const loc = NPCScheduleSystem.resolve(this.npcId, phase);
    if (loc.map !== this.scene.mapId) return false;
    this.scene.tweens.add({
      targets: this, alpha: 0, duration: 250,
      onComplete: () => {
        this.setPosition(loc.x, loc.y); this.body.reset(loc.x, loc.y);
        if (this.patrolPoints) { this.patrolIndex = 0; }
        this.scene.tweens.add({ targets: this, alpha: 1, duration: 250 });
      }
    });
    return true;
  }

  destroy(fromScene) {
    this.shadow?.destroy(); this.label?.destroy();
    super.destroy(fromScene);
  }
}
