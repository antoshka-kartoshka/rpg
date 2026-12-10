import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { DialogueSystem } from '../systems/DialogueSystem.js';
import { Portraits } from '../core/AssetManager.js';
import { NPC_LOOKS } from '../art/characters.js';
import { Settings } from '../core/Settings.js';
import { AudioManager } from '../audio/AudioManager.js';

/** Диалоговое окно: портрет, имя, печатающийся текст, варианты ответа. */
class DialogUIClass {
  constructor() { this.ready = false; this.typing = false; this.fullText = ''; this.shown = 0; }
  init() {
    if (this.ready) return;
    this.ready = true;
    this.layer = document.getElementById('dialog-layer');
    this.panel = document.getElementById('dialog-panel');
    this.portraitWrap = document.getElementById('dialog-portrait-wrap');
    this.portrait = document.getElementById('dialog-portrait');
    this.nameEl = document.getElementById('dialog-name');
    this.textEl = document.getElementById('dialog-text');
    this.choicesEl = document.getElementById('dialog-choices');
    this.nextEl = document.getElementById('dialog-next');
    EventBus.on(EV.DIALOGUE_STARTED, (p) => this.render(p));
    EventBus.on(EV.DIALOGUE_ENDED, () => this.hide());
    this.panel.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.dlg-choice')) return;
      this.advance();
    });
    window.addEventListener('keydown', (e) => {
      if (!DialogueSystem.active) return;
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); this.advance(); }
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= DialogueSystem.choices.length) this.choose(n - 1);
    });
  }

  render() {
    if (!DialogueSystem.active) { this.hide(); return; }
    this.layer.classList.remove('hidden');
    const npc = DialogueSystem.npcId ? DB.npcs[DialogueSystem.npcId] : null;
    if (npc) {
      this.portraitWrap.style.display = 'block';
      const ctx = this.portrait.getContext('2d');
      ctx.clearRect(0, 0, 64, 64);
      ctx.drawImage(Portraits.get(npc.look, NPC_LOOKS[npc.look], npc.look), 0, 0, 64, 64);
    } else if (DialogueSystem.portraitKey) {
      this.portraitWrap.style.display = 'block';
    } else {
      this.portraitWrap.style.display = 'none';
    }
    this.nameEl.innerHTML = `${DialogueSystem.speaker}${DialogueSystem.roleRu ? `<span class="role">${DialogueSystem.roleRu}</span>` : ''}`;
    this.startTyping(DialogueSystem.currentText);
    this.renderChoices();
  }

  startTyping(text) {
    this.fullText = text ?? '';
    this.shown = 0; this.typing = true;
    this.textEl.textContent = '';
    this.nextEl.style.visibility = 'hidden';
    clearInterval(this._timer);
    const cps = Settings.get('textSpeed');
    this._timer = setInterval(() => {
      this.shown += Math.max(1, Math.round(cps / 30));
      if (this.shown >= this.fullText.length) { this.shown = this.fullText.length; this.finishTyping(); }
      this.textEl.textContent = this.fullText.slice(0, this.shown);
    }, 33);
  }
  finishTyping() {
    clearInterval(this._timer);
    this.typing = false;
    this.textEl.textContent = this.fullText;
    this.nextEl.style.visibility = DialogueSystem.choices.length ? 'hidden' : 'visible';
  }

  renderChoices() {
    this.choicesEl.innerHTML = '';
    DialogueSystem.choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'dlg-choice' + (c.quest ? ' quest' : '');
      b.textContent = `${i + 1}. ${c.text}`;
      b.onclick = (e) => { e.stopPropagation(); this.choose(i); };
      this.choicesEl.appendChild(b);
    });
  }

  advance() {
    if (!DialogueSystem.active) return;
    if (this.typing) { this.finishTyping(); this.renderChoices(); return; }
    if (DialogueSystem.choices.length) return;
    DialogueSystem.advance();
  }
  choose(i) {
    if (this.typing) this.finishTyping();
    DialogueSystem.choose(i);
  }
  hide() {
    clearInterval(this._timer);
    this.layer.classList.add('hidden');
    this.typing = false;
  }
}
export const DialogUI = new DialogUIClass();
