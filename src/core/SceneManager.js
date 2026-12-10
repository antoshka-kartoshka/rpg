import { sceneKeyFor } from '../world/ZoneManager.js';
import { GameState } from './GameState.js';
import { EventBus } from './EventBus.js';
import { EV } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';

/** Координатор сцен: переходы между картами, пауза. */
class SceneManagerClass {
  constructor() { this.world = null; this.game = null; this.transitioning = false; }
  attach(game) { this.game = game; }
  register(scene) { this.world = scene; }

  transition(mapId, spawn = 'start') {
    if (this.transitioning || !this.world) return;
    this.transitioning = true;
    const veil = document.getElementById('fade-veil');
    veil?.classList.add('on');
    const key = sceneKeyFor(mapId);
    const from = this.world;
    from.cameras.main.fadeOut(240, 5, 7, 15);
    from.time.delayedCall(250, () => {
      GameState.player.pos.map = mapId;
      EventBus.emit(EV.LOCATION_ENTERED, { mapId });
      from.scene.start(key, { map: mapId, spawn });
      this.transitioning = false;
      setTimeout(() => veil?.classList.remove('on'), 120);
    });
  }

  pause() {
    if (!this.world || this.world.isPaused) return;
    this.world.isPaused = true;
    this.world.scene.pause();
    this.world.scene.launch('PauseScene');
    EventBus.emit(EV.UI_OPENED, { panel: 'pause' });
  }
  resume() {
    if (!this.world) return;
    this.world.isPaused = false;
    this.world.inputManager?.reset();
    this.world.scene.resume();
    this.world.scene.stop('PauseScene');
    EventBus.emit(EV.UI_CLOSED, { panel: 'pause' });
  }
}
export const SceneManager = new SceneManagerClass();
