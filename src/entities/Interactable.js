import Phaser from 'phaser';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { GameState } from '../core/GameState.js';
import { DB } from '../data/DataLoader.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { EconomySystem } from '../systems/EconomySystem.js';
import { DialogueSystem } from '../systems/DialogueSystem.js';
import { props as readProps } from '../world/MapLoader.js';

const PROMPTS = {
  chest: 'Открыть сундук', herb: 'Собрать светолист', crystal: 'Добыть кристалл',
  sign: 'Прочитать', note: 'Прочитать записку', book: 'Прочитать книгу', board: 'Доска заданий',
  cauldron: 'Варить зелья', forge: 'Горн', rift: 'Исследовать разлом', gate: 'Осмотреть вход',
  pedestal: 'Начать экзамен', target: 'Тренировочная мишень'
};
const SPRITES = { chest: 'obj_chest', herb: 'obj_herb', crystal: 'obj_crystal', target: 'obj_target', pedestal: 'obj_pedestal', note: 'obj_note' };

/** Интерактивный объект мира со своим поведением. */
export class Interactable {
  constructor(scene, obj) {
    this.scene = scene;
    this.kind = readProps(obj).kind;
    this.id = readProps(obj).id ?? obj.name;
    this.props = readProps(obj);
    this.x = obj.x + 8; this.y = obj.y + 8;
    this.radius = this.kind === 'trap' || this.kind === 'ambush' ? 14 : 22;
    this.prompt = PROMPTS[this.kind] ?? 'Осмотреть';
    this.sprite = null; this.glow = null; this.cooldown = 0;
    const tex = SPRITES[this.kind];
    if (tex) {
      const opened = this.kind === 'chest' && GameState.world.openedChests.includes(this.id);
      this.sprite = scene.add.image(this.x, this.y + 8, this.kind === 'chest' && opened ? 'obj_chest_open' : tex).setOrigin(0.5, 1).setDepth(this.y);
      if (['herb', 'crystal', 'pedestal', 'rift'].includes(this.kind)) {
        this.glow = scene.add.image(this.x, this.y, 'glow_cool').setDepth(9995).setBlendMode(Phaser.BlendModes.ADD).setScale(0.7).setAlpha(0.5);
        scene.tweens.add({ targets: this.glow, alpha: 0.2, scale: 0.55, duration: 1200, yoyo: true, repeat: -1 });
      }
    }
    if (this.kind === 'rift') {
      this.glow = scene.add.image(this.x, this.y, 'glow_cool').setDepth(9995).setBlendMode(Phaser.BlendModes.ADD).setScale(1.4).setAlpha(0.7);
      scene.tweens.add({ targets: this.glow, alpha: 0.35, scale: 1.1, duration: 900, yoyo: true, repeat: -1 });
    }
    // скрытые объекты невидимы, пока не обнаружены (подходим вплотную)
    if (this.props.hidden) this.sprite?.setAlpha(0.25);
    this.refreshGathered();
  }

  refreshGathered() {
    if (['herb', 'crystal'].includes(this.kind)) {
      const t = GameState.world.collectedNodes[this.id];
      const ready = t === undefined || GameState.data.playtime - t > DB.balance.nodeRespawn;
      this.sprite?.setVisible(ready);
      this.glow?.setVisible(ready);
      this.available = ready;
    } else if (this.kind === 'chest') {
      this.available = !GameState.world.openedChests.includes(this.id);
    } else this.available = true;
  }

  get interactive() {
    return !['trap', 'ambush', 'target'].includes(this.kind);
  }

  canInteract() {
    if (this.kind === 'chest') return this.available;
    if (['herb', 'crystal'].includes(this.kind)) return this.available;
    if (this.kind === 'gate') return true;
    return true;
  }

  interact() {
    const s = this.scene;
    switch (this.kind) {
      case 'chest': this.openChest(); break;
      case 'herb': case 'crystal': this.gather(); break;
      case 'sign': case 'book': DialogueSystem.startDialogue(this.props.dialogue, this.prompt === 'Прочитать книгу' ? 'Книга' : 'Надпись'); break;
      case 'note': this.readNote(); break;
      case 'board': EventBus.emit('ui:open', { panel: 'board' }); break;
      case 'cauldron': EventBus.emit('ui:open', { panel: 'craft' }); break;
      case 'forge': EventBus.emit(EV.TOAST, { text: 'Горн пышет жаром. Борин кует железо.', kind: 'cyan' }); break;
      case 'rift': this.touchRift(); break;
      case 'gate': this.gate(); break;
      case 'pedestal': s.startExam(); break;
      case 'target': EventBus.emit(EV.TOAST, { text: 'Бей мишень магией или мечом!', kind: 'cyan' }); break;
      default: break;
    }
    EventBus.emit(EV.INTERACTABLE_USED, { id: this.id, kind: this.kind });
  }

  openChest() {
    if (!this.available) { EventBus.emit(EV.TOAST, { text: 'Сундук пуст', kind: 'cyan' }); return; }
    GameState.world.openedChests.push(this.id);
    this.available = false;
    this.sprite?.setTexture('obj_chest_open');
    if (this.props.gold) EconomySystem.addGold(this.props.gold);
    for (const part of (this.props.items ?? '').split(',')) {
      if (!part) continue;
      const [id, qty] = part.split(':');
      InventorySystem.add(id, parseInt(qty ?? '1', 10));
      EventBus.emit(EV.TOAST, { text: `+ ${DB.items[id]?.name ?? id}`, kind: 'gold', icon: '✦' });
    }
    if (this.props.gold) EventBus.emit(EV.TOAST, { text: `+ ${this.props.gold} золота`, kind: 'gold', icon: '🪙' });
    EventBus.emit(EV.SOUND, { name: 'chest' });
    this.scene.sparkle(this.x, this.y - 8);
    if (this.props.hidden) GameState.addJournal('Найден тайник!');
  }

  gather() {
    if (!this.available) { EventBus.emit(EV.TOAST, { text: 'Ещё не выросло', kind: 'cyan' }); return; }
    const item = this.props.item ?? 'magic_herb';
    InventorySystem.add(item, 1);
    GameState.world.collectedNodes[this.id] = GameState.data.playtime;
    GameState.data.world.gatheredCounts[item] = (GameState.data.world.gatheredCounts[item] ?? 0) + 1;
    GameState.data.stats.gathered++;
    this.available = false;
    this.sprite?.setVisible(false); this.glow?.setVisible(false);
    EventBus.emit(EV.SOUND, { name: 'gather' });
    EventBus.emit(EV.TOAST, { text: `+ ${DB.items[item]?.name}`, kind: 'green', icon: '🌿' });
    this.scene.sparkle(this.x, this.y - 8);
  }

  readNote() {
    if (this.props.giveItem && !GameState.hasFlag('note_' + this.id)) {
      InventorySystem.add(this.props.giveItem, 1);
      GameState.setFlag('note_' + this.id);
      EventBus.emit(EV.TOAST, { text: `Получено: ${DB.items[this.props.giveItem]?.name}`, kind: 'gold', icon: '📜' });
    }
    DialogueSystem.startDialogue(this.props.dialogue, 'Записка');
  }

  touchRift() {
    if (!GameState.hasFlag('rift_shard_taken')) {
      GameState.setFlag('rift_shard_taken');
      InventorySystem.add('rift_shard', 1);
      EventBus.emit(EV.TOAST, { text: 'Осколок разлома тёплый… он тянется к вам.', kind: 'cyan', icon: '🔮' });
      GameState.addJournal('Я коснулся разлома. Осколок отделился сам — будто узнал меня.');
      EventBus.emit(EV.SOUND, { name: 'learn' });
      this.scene.sparkle(this.x, this.y - 8);
    } else {
      EventBus.emit(EV.TOAST, { text: 'Разлом тихо гудит. Больше ничего.', kind: 'cyan' });
    }
  }

  gate() {
    const open = GameState.hasFlag(this.props.requireFlag);
    DialogueSystem.startDialogue(open ? this.props.openDialogue : this.props.sealedDialogue, 'Вход в катакомбы');
  }

  /** Попадание по мишени (от атаки игрока). */
  hit() {
    if (this.kind !== 'target' || this.cooldown > 0) return;
    this.cooldown = 1.1;
    EventBus.emit(EV.INTERACTABLE_USED, { id: this.id, kind: 'training_target' });
    this.scene.tweens.add({ targets: this.sprite, angle: { from: -8, to: 0 }, duration: 200 });
    EventBus.emit(EV.SOUND, { name: 'hit' });
    this.scene.sparkle(this.x, this.y - 16);
    this.scene.onTargetHit(this);
  }

  update(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (['herb', 'crystal'].includes(this.kind) && !this.available) {
      const t = GameState.world.collectedNodes[this.id];
      if (t !== undefined && GameState.data.playtime - t > DB.balance.nodeRespawn) this.refreshGathered();
    }
    if (this.sprite) this.sprite.setDepth(this.y);
  }

  destroy() { this.sprite?.destroy(); this.glow?.destroy(); }
}
