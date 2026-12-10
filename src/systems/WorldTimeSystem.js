import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { currentPhase } from './DialogueSystem.js';

/** Внутриигровое время: идёт только во время игры, управляет фазами суток. */
class WorldTimeSystemClass {
  constructor() { this.lastPhase = currentPhase(); this.lastMinute = -1; }
  tick(dt) {
    GameState.data.playtime += dt;
    const t = GameState.time;
    t.minutes += dt * DB.balance.gameMinutesPerSecond;
    if (t.minutes >= 1440) { t.minutes -= 1440; t.day++; }
    const minute = Math.floor(t.minutes);
    if (minute !== this.lastMinute) {
      this.lastMinute = minute;
      EventBus.emit(EV.TIME_TICK, { day: t.day, minutes: t.minutes });
    }
    const phase = currentPhase();
    if (phase !== this.lastPhase) {
      this.lastPhase = phase;
      EventBus.emit(EV.TIME_PHASE, { phase });
    }
  }
  get phase() { return currentPhase(); }
  sync() { this.lastPhase = currentPhase(); this.lastMinute = Math.floor(GameState.time.minutes); }
}
export const WorldTimeSystem = new WorldTimeSystemClass();
