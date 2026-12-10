import { AI_STATE } from '../config/constants.js';
import { dist, angleTo } from '../utils/MathUtils.js';

/** Машина состояний противников: IDLE/PATROL/ALERT/CHASE/ATTACK/HURT/RETREAT/DEAD. */
export function updateAI(e, dt, player) {
  if (e.dead || !player || player.dead) { e.setVelocity?.(0); return; }
  e.stateTime += dt;
  e.attackCd = Math.max(0, e.attackCd - dt);
  const ai = e.def.ai;
  const d = dist(e.x, e.y, player.x, player.y);
  const knock = e.knockback ?? { x: 0, y: 0 };
  const applyKnock = () => {
    if (Math.abs(knock.x) > 1 || Math.abs(knock.y) > 1) {
      e.setVelocity(knock.x, knock.y);
      knock.x *= 0.82; knock.y *= 0.82;
      return true;
    }
    return false;
  };

  switch (e.state) {
    case AI_STATE.IDLE:
      if (applyKnock()) break;
      e.setVelocity(0, 0);
      if (d < ai.aggro) e.setState(AI_STATE.ALERT);
      else if (e.stateTime > 2.5 && ai.patrol) { e.pickPatrol(); e.setState(AI_STATE.PATROL); }
      break;
    case AI_STATE.PATROL: {
      if (applyKnock()) break;
      if (d < ai.aggro) { e.setState(AI_STATE.ALERT); break; }
      const t = e.patrolTarget;
      const pd = dist(e.x, e.y, t.x, t.y);
      if (pd < 6 || e.stateTime > 4) { e.setState(AI_STATE.IDLE); break; }
      const a = angleTo(e.x, e.y, t.x, t.y);
      e.setVelocity(Math.cos(a) * e.speed * 0.5, Math.sin(a) * e.speed * 0.5);
      e.faceVelocity();
      break;
    }
    case AI_STATE.ALERT:
      e.setVelocity(0, 0);
      e.faceToward(player);
      if (e.stateTime > 0.3) e.setState(AI_STATE.CHASE);
      break;
    case AI_STATE.CHASE: {
      if (applyKnock()) break;
      if (d > ai.aggro * 1.7) { e.setState(AI_STATE.IDLE); e.returnHome(); break; }
      const retreatAt = ai.retreatAt;
      if (retreatAt && e.hp / e.maxHp < retreatAt && e.stateTime > 1) { e.setState(AI_STATE.RETREAT); break; }
      if (ai.kind === 'ranged') {
        if (d < ai.keepDistance) {
          const a = angleTo(player.x, player.y, e.x, e.y);
          e.setVelocity(Math.cos(a) * e.speed, Math.sin(a) * e.speed);
        } else if (d <= ai.attackRange && e.attackCd <= 0) { e.setState(AI_STATE.ATTACK); break; }
        else if (d > ai.attackRange) { const a = angleTo(e.x, e.y, player.x, player.y); e.setVelocity(Math.cos(a) * e.speed, Math.sin(a) * e.speed); }
        else e.setVelocity(0, 0);
      } else {
        if (d <= ai.attackRange && e.attackCd <= 0) { e.setState(AI_STATE.ATTACK); break; }
        const a = angleTo(e.x, e.y, player.x, player.y);
        e.setVelocity(Math.cos(a) * e.speed, Math.sin(a) * e.speed);
      }
      e.faceToward(player);
      break;
    }
    case AI_STATE.ATTACK:
      e.setVelocity(0, 0);
      e.faceToward(player);
      if (e.stateTime >= ai.windup) {
        e.executeAttack(player);
        e.attackCd = ai.cooldown;
        e.setState(AI_STATE.CHASE);
      }
      break;
    case AI_STATE.HURT:
      if (applyKnock()) break;
      e.setVelocity(0, 0);
      if (e.stateTime > 0.18) e.setState(AI_STATE.CHASE);
      break;
    case AI_STATE.RETREAT: {
      const a = angleTo(player.x, player.y, e.x, e.y);
      e.setVelocity(Math.cos(a) * e.speed * 1.1, Math.sin(a) * e.speed * 1.1);
      e.faceToward(player);
      if (e.stateTime > 1.1) e.setState(AI_STATE.CHASE);
      break;
    }
    default: break;
  }
  e.setDepth(e.y);
}
