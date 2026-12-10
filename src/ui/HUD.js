import { GameState } from '../core/GameState.js';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';
import { DB } from '../data/DataLoader.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { MagicSystem } from '../systems/MagicSystem.js';
import { QuestSystem } from '../systems/QuestSystem.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { Icons, Portraits } from '../core/AssetManager.js';
import { formatTime } from '../utils/MathUtils.js';
import { currentPhase } from '../systems/DialogueSystem.js';
import { drawMinimap } from '../world/WorldMap.js';
import { buildLook } from './look.js';

const PHASE_ICON = { morning: '🌅', day: '☀', evening: '🌇', night: '🌙' };

/** Основной HUD: полосы, время, золото, трекер, быстрый слот, мини-карта, босс. */
class HUDClass {
  constructor() { this.ready = false; }
  init() {
    if (this.ready) return;
    this.ready = true;
    this.el = {
      hud: document.getElementById('hud'),
      hpFill: document.getElementById('hp-fill'), hpLabel: document.getElementById('hp-label'),
      mpFill: document.getElementById('mp-fill'), mpLabel: document.getElementById('mp-label'),
      xpFill: document.getElementById('xp-fill'), level: document.getElementById('hud-level'),
      gold: document.getElementById('gold-amount'), time: document.getElementById('hud-time'),
      phase: document.getElementById('hud-phase-icon'), portrait: document.getElementById('hud-portrait'),
      buffs: document.getElementById('hud-buffs'),
      tracker: document.getElementById('hud-quest-tracker'), trackerTitle: document.getElementById('tracker-title'), trackerObj: document.getElementById('tracker-objective'),
      hint: document.getElementById('hud-interact-hint'), hintLabel: document.getElementById('interact-label'),
      banner: document.getElementById('hud-zone-banner'), bannerText: document.getElementById('zone-banner-text'),
      bossBar: document.getElementById('boss-bar'), bossName: document.getElementById('boss-name'), bossFill: document.getElementById('boss-fill'),
      potionCount: document.getElementById('potion-count')
    };
    // мини-карта (десктоп)
    const mm = document.createElement('div');
    mm.id = 'minimap-wrap';
    mm.style.cssText = 'position:absolute;left:calc(12px + var(--sal));bottom:calc(12px + var(--sab));width:132px;height:100px;border-radius:9px;overflow:hidden;border:1px solid #3a4478;background:#0a0d20;box-shadow:0 6px 18px rgba(0,0,0,.5);pointer-events:none;';
    mm.innerHTML = '<canvas id="minimap-canvas" width="132" height="100" style="width:100%;height:100%"></canvas>';
    this.el.hud.appendChild(mm);
    this.minimap = document.getElementById('minimap-canvas');
    this.mmWrap = mm;
    this.qslots = {
      spell1: document.getElementById('qslot-spell1'), spell2: document.getElementById('qslot-spell2'), potion: document.getElementById('qslot-potion')
    };
    this.tbtns = { spell1: document.getElementById('tbtn-spell1'), spell2: document.getElementById('tbtn-spell2') };
    EventBus.on(EV.STATS_CHANGED, () => { if (this.ready) this.drawQuickbar(); });
    EventBus.on(EV.SPELL_LEARNED, () => { if (this.ready) this.drawQuickbar(); });
    EventBus.on(EV.DIALOGUE_STARTED, () => this.setHint(null));
  }

  drawPortrait() {
    if (!this.ready) return;
    const c = this.el.portrait; const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 48, 48);
    ctx.imageSmoothingEnabled = false;
    const p = Portraits.get('player', buildLook(GameState.player), 'player');
    ctx.drawImage(p, 0, 0, 48, 48);
  }

  show() { this.el.hud.classList.remove('hidden'); this.drawQuickbar(); this.drawPortrait(); this.update(); }
  hide() { this.el.hud.classList.add('hidden'); this.setHint(null); this.setBoss(null); }

  drawQuickbar() {
    if (!this.ready) return;
    const slots = GameState.data.spells.slots;
    for (const key of ['spell1', 'spell2']) {
      const id = slots[key];
      const sp = id ? DB.spells[id] : null;
      const canvas = this.qslots[key].querySelector('canvas');
      const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, 28, 28);
      this.qslots[key].classList.toggle('empty', !sp);
      if (sp) ctx.drawImage(Icons.get(sp.icon), 0, 0, 28, 28);
      const tb = this.tbtns[key]?.querySelector('canvas');
      if (tb) { const tc = tb.getContext('2d'); tc.clearRect(0, 0, 30, 30); if (sp) tc.drawImage(Icons.get(sp.icon), 0, 0, 30, 30); }
    }
    const pc = this.qslots.potion.querySelector('canvas');
    const pctx = pc.getContext('2d'); pctx.clearRect(0, 0, 28, 28);
    pctx.drawImage(Icons.get('potion_red'), 0, 0, 28, 28);
  }

  update() {
    if (!this.ready) return;
    const p = GameState.player;
    const st = ProgressionSystem.getStats();
    this.el.hpFill.style.width = Math.max(0, p.hp / st.hp * 100) + '%';
    this.el.hpLabel.textContent = `${Math.ceil(p.hp)}/${st.hp}`;
    this.el.mpFill.style.width = Math.max(0, p.mp / st.mp * 100) + '%';
    this.el.mpLabel.textContent = `${Math.floor(p.mp)}/${st.mp}`;
    const need = ProgressionSystem.xpNeeded(p.level);
    this.el.xpFill.style.width = Math.min(100, p.xp / need * 100) + '%';
    this.el.level.textContent = p.level;
    this.el.gold.textContent = p.gold;
    this.el.time.textContent = formatTime(GameState.time.minutes);
    this.el.phase.textContent = PHASE_ICON[currentPhase()] ?? '☀';
    const cd = GameState.data.cooldowns;
    let bh = '';
    if (cd.shield?.amount > 0) bh += `<div class="buff-chip" title="Щит ${cd.shield.amount}">🛡<span class="bt">${cd.shield.amount}</span></div>`;
    if (cd.poison) bh += `<div class="buff-chip" title="Яд" style="border-color:#3f8c5a">☠</div>`;
    for (const b of Object.values(cd.buffs ?? {})) bh += `<div class="buff-chip" title="Усиление">${b.atk ? '⚔' : '🛡'}</div>`;
    this.el.buffs.innerHTML = bh;
    const potions = InventorySystem.count('potion_hp_small') + InventorySystem.count('potion_hp_mid') + InventorySystem.count('potion_mp_small');
    this.el.potionCount.textContent = potions;
    for (const key of ['spell1', 'spell2']) {
      const id = GameState.data.spells.slots[key];
      const cdEl = this.qslots[key].querySelector('.qcd');
      if (id) {
        const left = MagicSystem.cooldownLeft(id);
        const pct = Math.min(100, left / DB.spells[id].cooldown * 100);
        cdEl.style.height = pct + '%';
        this.tbtns[key]?.classList.toggle('cooldown', left > 0);
      } else cdEl.style.height = '0%';
    }
    this.updateTracker();
  }

  updateTracker() {
    const t = QuestSystem.tracked();
    if (!t) { this.el.tracker.classList.add('hidden'); return; }
    this.el.tracker.classList.remove('hidden');
    this.el.trackerTitle.textContent = (t.q.category === 'main' ? '✦ ' : '') + t.q.title;
    if (t.ready) {
      this.el.trackerObj.innerHTML = `Вернитесь к <b>${DB.npcs[t.q.turnIn]?.name ?? 'заказчику'}</b>`;
    } else {
      const o = t.objective;
      const cur = t.qs.progress[t.index] ?? 0;
      this.el.trackerObj.innerHTML = `${o.text} — <b>${cur}/${o.required ?? 1}</b>`;
    }
  }

  setHint(label) {
    if (!this.ready) return;
    if (label) { this.el.hintLabel.textContent = label; this.el.hint.classList.remove('hidden'); }
    else this.el.hint.classList.add('hidden');
  }

  zoneBanner(name) {
    if (!this.ready) return;
    this.el.bannerText.textContent = name;
    this.el.banner.classList.add('show');
    clearTimeout(this._bannerT);
    this._bannerT = setTimeout(() => this.el.banner.classList.remove('show'), 2600);
  }

  setBoss(enemy) {
    if (!this.ready) return;
    if (!enemy) { this.el.bossBar.classList.add('hidden'); this.boss = null; return; }
    this.boss = enemy;
    this.el.bossBar.classList.remove('hidden');
    this.el.bossName.textContent = enemy.def.name;
    this.el.bossFill.style.width = '100%';
  }
  updateBoss() {
    if (this.boss && !this.boss.dead) this.el.bossFill.style.width = (this.boss.hp / this.boss.maxHp * 100) + '%';
  }

  updateMinimap(mapData, player, entities) {
    if (!this.minimap) return;
    const coarse = window.matchMedia('(pointer:coarse)').matches;
    this.mmWrap.style.display = coarse ? 'none' : 'block';
    if (coarse) return;
    drawMinimap(this.minimap, mapData, player, entities);
  }
}
export const HUD = new HUDClass();
