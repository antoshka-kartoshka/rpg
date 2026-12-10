import { Settings } from '../core/Settings.js';
import { EventBus } from '../core/EventBus.js';
import { EV } from '../config/constants.js';

/**
 * Процедурный звук: вся музыка и эффекты синтезируются WebAudio на лету.
 * Ни одного стороннего аудиофайла — лицензионно чисто и работает офлайн.
 */
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

/** Треки: аккорды (midi), темп, инструменты по шагам (16 шагов/такт). */
const TRACKS = {
  menu: { bpm: 84, vol: .5, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], bass: [0, 8], pluck: [0, 2, 4, 6, 8, 10, 12, 14], bell: [4, 12], pad: true, drum: false, root: -12 },
  city: { bpm: 96, vol: .5, chords: [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], bass: [0, 8], pluck: [0, 2, 4, 6, 8, 10, 12, 14], bell: [6, 14], pad: true, drum: false, root: -12 },
  academy: { bpm: 78, vol: .48, chords: [[53, 57, 60, 64], [55, 59, 62, 66], [52, 55, 59, 62], [57, 60, 64, 67]], bass: [0], pluck: [0, 4, 8, 12], bell: [0, 3, 6, 10, 12], pad: true, drum: false, root: -12 },
  forest: { bpm: 68, vol: .46, chords: [[57, 60, 64, 67], [55, 59, 62, 65], [53, 57, 60, 64], [52, 56, 59, 62]], bass: [0], pluck: [0, 6, 10], bell: [8], pad: true, drum: false, root: -12 },
  dungeon: { bpm: 58, vol: .5, chords: [[50, 53, 57, 60], [46, 50, 53, 57], [43, 46, 50, 53], [45, 49, 52, 55]], bass: [0, 8], pluck: [], bell: [4, 14], pad: true, drum: false, root: -24, dark: true },
  boss: { bpm: 132, vol: .55, chords: [[52, 55, 59, 62], [48, 52, 55, 60], [50, 53, 57, 62], [52, 55, 59, 64]], bass: [0, 2, 4, 6, 8, 10, 12, 14], pluck: [0, 3, 6, 8, 11, 14], bell: [], pad: false, drum: true, root: -12, dark: true }
};

class AudioManagerClass {
  constructor() {
    this.ctx = null; this.started = false;
    this.currentTrack = null; this.trackName = null;
    this.timer = null; this.nextStep = 0; this.stepTime = 0; this.bar = 0;
    this.lastStep = {};
    EventBus.on(EV.SOUND, ({ name }) => this.sfx(name));
    window.addEventListener('settings-changed', (e) => {
      if (['music', 'sfx', 'muted'].includes(e.detail.key)) this.applyVolumes();
    });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend(); else if (this.started) this.ctx.resume();
    });
  }

  /** Вызывается при первом жесте пользователя (политика автовоспроизведения). */
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain(); this.musicBus.connect(this.master);
    this.sfxBus = this.ctx.createGain(); this.sfxBus.connect(this.master);
    this.started = true;
    this.applyVolumes();
    if (this.pendingTrack) { this.playMusic(this.pendingTrack); this.pendingTrack = null; }
  }

  applyVolumes() {
    if (!this.ctx) return;
    const m = Settings.get('muted') ? 0 : 1;
    this.master.gain.setTargetAtTime(m, this.ctx.currentTime, .05);
    this.musicBus.gain.setTargetAtTime(Settings.get('music'), this.ctx.currentTime, .05);
    this.sfxBus.gain.setTargetAtTime(Settings.get('sfx'), this.ctx.currentTime, .05);
  }

  toggleMute() {
    Settings.set('muted', !Settings.get('muted'));
    this.applyVolumes();
    return Settings.get('muted');
  }

  /** Плавная смена музыки локации. */
  playMusic(name) {
    if (!TRACKS[name]) name = 'city';
    if (this.trackName === name) return;
    if (!this.ctx) { this.pendingTrack = name; return; }
    const old = this.currentTrack;
    if (old) {
      old.gain.gain.setTargetAtTime(0, this.ctx.currentTime, .4);
      const stop = old;
      setTimeout(() => { stop.dead = true; try { stop.gain.disconnect(); } catch { /* ok */ } }, 1600);
    }
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.musicBus);
    gain.gain.setTargetAtTime(TRACKS[name].vol, this.ctx.currentTime, .8);
    this.currentTrack = { name, def: TRACKS[name], gain, dead: false };
    this.trackName = name;
    this.bar = 0; this.nextStep = 0;
    this.stepTime = this.ctx.currentTime + .1;
    if (!this.timer) this.timer = setInterval(() => this.schedule(), 40);
  }

  schedule() {
    const tr = this.currentTrack;
    if (!tr || tr.dead || !this.ctx || this.ctx.state !== 'running') return;
    const stepDur = 60 / tr.def.bpm / 4;
    while (this.stepTime < this.ctx.currentTime + .18) {
      this.playStep(tr, this.nextStep, this.stepTime, stepDur);
      this.nextStep = (this.nextStep + 1) % 16;
      if (this.nextStep === 0) this.bar++;
      this.stepTime += stepDur;
    }
  }

  playStep(tr, step, t, dur) {
    const d = tr.def;
    const chord = d.chords[this.bar % d.chords.length];
    const root = chord[0] + d.root;
    if (d.bass.includes(step)) this.tone(tr.gain, { f: midi(root), type: d.dark ? 'sawtooth' : 'sine', dur: dur * 3.5, vol: .16, attack: .01, filter: d.dark ? 500 : 900 });
    if (d.pad && step === 0) {
      for (const n of chord) this.tone(tr.gain, { f: midi(n - 12), type: 'triangle', dur: dur * 16, vol: .035, attack: dur * 4, release: dur * 6, filter: 1200 });
    }
    if (d.pluck.includes(step)) {
      const idx = (this.bar * 5 + step / 2) % chord.length;
      const n = chord[Math.floor(idx)] + (step % 8 === 6 ? 12 : 0);
      this.tone(tr.gain, { f: midi(n), type: 'triangle', dur: dur * 2.2, vol: .07, attack: .004, filter: 2400 });
    }
    if (d.bell.includes(step)) {
      const scale = [0, 2, 4, 7, 9, 12];
      const n = chord[0] + 12 + scale[(this.bar * 3 + step) % scale.length];
      this.tone(tr.gain, { f: midi(n), type: 'sine', dur: dur * 6, vol: .06, attack: .005, filter: 4000 });
      this.tone(tr.gain, { f: midi(n) * 2.01, type: 'sine', dur: dur * 3, vol: .02, attack: .005 });
    }
    if (d.drum) {
      if (step % 4 === 0) this.noise(tr.gain, { dur: .09, vol: .18, filter: 150, type: 'lowpass' }, t);
      if (step % 4 === 2) this.noise(tr.gain, { dur: .05, vol: .07, filter: 6000, type: 'highpass' }, t);
      if (step === 12 && this.bar % 2 === 1) this.noise(tr.gain, { dur: .12, vol: .12, filter: 1800, type: 'bandpass' }, t);
    }
  }

  tone(bus, { f, type = 'sine', dur = .2, vol = .1, attack = .005, release = .08, filter = 0, slide = 0 }, when) {
    if (!this.ctx) return;
    const t = when ?? this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setTargetAtTime(0, t + Math.max(attack, dur - release), release / 3);
    let node = o;
    if (filter) { const fl = this.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filter; o.connect(fl); node = fl; }
    node.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + release + .1);
  }

  noise(bus, { dur = .1, vol = .1, filter = 2000, type = 'bandpass', slide = 0 }, when) {
    if (!this.ctx) return;
    const t = when ?? this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const fl = this.ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(filter, t);
    if (slide) fl.frequency.exponentialRampToValueAtTime(Math.max(40, filter + slide), t + dur);
    fl.Q.value = 1.2;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(fl); fl.connect(g); g.connect(bus);
    src.start(t);
  }

  /** Короткие игровые эффекты. */
  sfx(name) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const b = this.sfxBus, T = (o) => this.tone(b, o), N = (o) => this.noise(b, o);
    switch (name) {
      case 'ui': T({ f: 660, type: 'triangle', dur: .06, vol: .08 }); break;
      case 'ui_open': T({ f: 440, type: 'triangle', dur: .08, vol: .08 }); T({ f: 660, type: 'triangle', dur: .1, vol: .07 }, this.ctx.currentTime + .05); break;
      case 'ui_close': T({ f: 660, type: 'triangle', dur: .06, vol: .07 }); T({ f: 440, type: 'triangle', dur: .08, vol: .06 }, this.ctx.currentTime + .04); break;
      case 'swing': N({ dur: .12, vol: .12, filter: 2400, slide: -1600 }); break;
      case 'hit': N({ dur: .08, vol: .16, filter: 900 }); T({ f: 180, type: 'square', dur: .07, vol: .08, slide: -60 }); break;
      case 'crit': N({ dur: .12, vol: .2, filter: 1400 }); T({ f: 880, type: 'square', dur: .1, vol: .07, slide: -300 }); break;
      case 'hurt': T({ f: 300, type: 'square', dur: .16, vol: .12, slide: -140 }); N({ dur: .1, vol: .1, filter: 700 }); break;
      case 'fire': N({ dur: .25, vol: .14, filter: 1600, slide: 900 }); T({ f: 520, type: 'sawtooth', dur: .2, vol: .05, slide: -260, filter: 1200 }); break;
      case 'water': T({ f: 520, type: 'sine', dur: .18, vol: .1, slide: 220 }); T({ f: 780, type: 'sine', dur: .14, vol: .06, slide: 300 }, this.ctx.currentTime + .06); break;
      case 'wind': N({ dur: .3, vol: .14, filter: 3000, slide: 1800, type: 'bandpass' }); break;
      case 'earth': N({ dur: .2, vol: .16, filter: 300, type: 'lowpass' }); T({ f: 110, type: 'sine', dur: .25, vol: .12, slide: -40 }); break;
      case 'heal': T({ f: 660, type: 'sine', dur: .3, vol: .08 }); T({ f: 880, type: 'sine', dur: .35, vol: .07 }, this.ctx.currentTime + .1); T({ f: 1320, type: 'sine', dur: .4, vol: .05 }, this.ctx.currentTime + .2); break;
      case 'pickup': T({ f: 780, type: 'triangle', dur: .07, vol: .09 }); T({ f: 1170, type: 'triangle', dur: .1, vol: .08 }, this.ctx.currentTime + .06); break;
      case 'coin': T({ f: 1320, type: 'square', dur: .05, vol: .05 }); T({ f: 1760, type: 'square', dur: .09, vol: .04 }, this.ctx.currentTime + .04); break;
      case 'chest': T({ f: 392, type: 'triangle', dur: .12, vol: .09 }); T({ f: 494, type: 'triangle', dur: .12, vol: .09 }, this.ctx.currentTime + .09); T({ f: 587, type: 'triangle', dur: .2, vol: .09 }, this.ctx.currentTime + .18); break;
      case 'gather': N({ dur: .12, vol: .08, filter: 4000, type: 'highpass' }); T({ f: 980, type: 'triangle', dur: .08, vol: .06 }, this.ctx.currentTime + .08); break;
      case 'levelup': [523, 659, 784, 1047].forEach((f, i) => T({ f, type: 'triangle', dur: .22, vol: .1 }, this.ctx.currentTime + i * .09)); break;
      case 'quest': T({ f: 587, type: 'triangle', dur: .14, vol: .09 }); T({ f: 880, type: 'triangle', dur: .22, vol: .09 }, this.ctx.currentTime + .11); break;
      case 'quest_done': [587, 740, 880, 1175].forEach((f, i) => T({ f, type: 'triangle', dur: .2, vol: .09 }, this.ctx.currentTime + i * .1)); break;
      case 'dodge': N({ dur: .14, vol: .1, filter: 2000, slide: 2400, type: 'bandpass' }); break;
      case 'step': N({ dur: .04, vol: .025, filter: 500 + Math.random() * 300, type: 'lowpass' }); break;
      case 'death': T({ f: 220, type: 'sawtooth', dur: .5, vol: .1, slide: -160, filter: 800 }); N({ dur: .4, vol: .08, filter: 400 }); break;
      case 'enemy_die': N({ dur: .18, vol: .12, filter: 1000, slide: -700 }); T({ f: 340, type: 'square', dur: .15, vol: .06, slide: -180 }); break;
      case 'boss_roar': T({ f: 90, type: 'sawtooth', dur: .7, vol: .16, slide: -30, filter: 500 }); N({ dur: .6, vol: .12, filter: 300, slide: -150 }); break;
      case 'trap': T({ f: 1200, type: 'square', dur: .04, vol: .07 }); N({ dur: .08, vol: .1, filter: 2500 }, this.ctx.currentTime + .04); break;
      case 'potion': T({ f: 440, type: 'sine', dur: .12, vol: .08, slide: 200 }); T({ f: 660, type: 'sine', dur: .16, vol: .07, slide: 240 }, this.ctx.currentTime + .1); break;
      case 'learn': [659, 831, 988, 1319].forEach((f, i) => T({ f, type: 'sine', dur: .3, vol: .08 }, this.ctx.currentTime + i * .12)); break;
      case 'error': T({ f: 220, type: 'square', dur: .12, vol: .07 }); T({ f: 180, type: 'square', dur: .14, vol: .07 }, this.ctx.currentTime + .09); break;
      case 'save': T({ f: 880, type: 'sine', dur: .1, vol: .05 }); T({ f: 1100, type: 'sine', dur: .12, vol: .04 }, this.ctx.currentTime + .07); break;
      case 'telegraph': T({ f: 160, type: 'sawtooth', dur: .3, vol: .08, slide: 60, filter: 600 }); break;
      case 'slam': N({ dur: .3, vol: .22, filter: 220, type: 'lowpass' }); T({ f: 70, type: 'sine', dur: .35, vol: .18, slide: -30 }); break;
      default: break;
    }
  }
}
export const AudioManager = new AudioManagerClass();
