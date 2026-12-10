import { TILESET_NAME } from '../art/tileIndex.js';
import { TILE } from '../config/constants.js';

/** Загрузка Tiled-карт и построение слоёв Phaser. */
export function loadMap(scene, mapId) {
  const map = scene.make.tilemap({ key: 'map_' + mapId });
  const tileset = map.addTilesetImage(TILESET_NAME, TILESET_NAME);
  const layers = {};
  const mk = (name, depth, visible = true) => {
    const l = map.createLayer(name, tileset, 0, 0);
    if (!l) return null;
    l.setDepth(depth); l.setVisible(visible);
    return l;
  };
  layers.ground = mk('Ground', 0);
  layers.decor = mk('GroundDecoration', 1);
  layers.buildings = mk('Buildings', 3);
  layers.collision = mk('Collision', 2, false);
  layers.above = mk('AbovePlayer', 9000);
  if (layers.collision) layers.collision.setCollision(1);
  const objectLayer = (name) => map.getObjectLayer(name)?.objects ?? [];
  return {
    map, layers, tileset,
    width: map.widthInPixels, height: map.heightInPixels,
    w: map.width, h: map.height,
    interactables: objectLayer('InteractableObjects'),
    npcs: objectLayer('NPCSpawn'),
    enemies: objectLayer('EnemySpawn'),
    triggers: objectLayer('ZoneTriggers'),
    spawns: objectLayer('Spawns'),
    props: map.properties ?? {}
  };
}

export function spawnPoint(mapData, name) {
  const s = mapData.spawns.find((o) => o.name === name) ?? mapData.spawns[0];
  if (!s) return { x: mapData.width / 2, y: mapData.height / 2 };
  return { x: s.x + TILE / 2, y: s.y + TILE / 2 };
}

/** Свойства Tiled-объекта → plain object. */
export function props(obj) {
  const out = {};
  for (const p of obj.properties ?? []) out[p.name] = p.value;
  return out;
}
