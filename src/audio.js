// Adaptive Web Audio Sound Engine: Crossfading ACE Music + Pitch-Varied Sony Woosh SFX

const MUSIC_PATHS = {
  meadow:  './assets/audio/music_meadow.mp3',
  village: './assets/audio/music_village.mp3',
  dungeon: './assets/audio/music_dungeon.mp3',
  combat:  './assets/audio/music_combat.mp3',
};

const SFX_PATHS = {
  sword_swing:  './assets/audio/sfx_sword_swing.mp3',
  heavy_swing:  './assets/audio/sfx_heavy_swing.mp3',
  bow_shoot:    './assets/audio/sfx_bow_shoot.mp3',
  magic_cast:   './assets/audio/sfx_magic_cast.mp3',
  hit_flesh:    './assets/audio/sfx_hit_flesh.mp3',
  hit_crit:     './assets/audio/sfx_hit_crit.mp3',
  shield_block: './assets/audio/sfx_shield_block.mp3',
  dash:         './assets/audio/sfx_dash.mp3',
  footstep:     './assets/audio/sfx_footstep.mp3',
  chest_open:   './assets/audio/sfx_chest_open.mp3',
  coin_pickup:  './assets/audio/sfx_coin_pickup.mp3',
  potion_drink: './assets/audio/sfx_potion_drink.mp3',
  forge_anvil:  './assets/audio/sfx_forge_anvil.mp3',
  level_up:     './assets/audio/sfx_level_up.mp3',
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.musicVolume = 0.42;
    this.sfxVolume = 0.68;

    this.sfxBuffers = new Map();
    this.sfxLoading = new Set();
    this.musicTracks = new Map(); // id -> { el, gain, source, ready }
    this.currentMusic = null;
    this.targetMusic = 'meadow';
    this.unlocked = false;
    this._lastPlayed = new Map();
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.musicGain.gain.value = this.musicVolume;
      this.sfxGain.gain.value = this.sfxVolume;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this._preloadAllSfx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    if (this.targetMusic && this.currentMusic !== this.targetMusic) {
      this.setMusic(this.targetMusic);
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.05);
    }
  }

  setMusicVolume(v) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.08);
    }
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.05);
    }
  }

  async _preloadAllSfx() {
    for (const [id, url] of Object.entries(SFX_PATHS)) {
      this._loadSfx(id, url);
    }
  }

  async _loadSfx(id, url) {
    if (this.sfxBuffers.has(id) || this.sfxLoading.has(id) || !this.ctx) return;
    this.sfxLoading.add(id);
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const arr = await res.arrayBuffer();
      const buf = await this.ctx.decodeAudioData(arr);
      this.sfxBuffers.set(id, buf);
    } catch {
      // Fallback synth will cover seamlessly if offline/missing
    } finally {
      this.sfxLoading.delete(id);
    }
  }

  _ensureMusicTrack(id) {
    if (this.musicTracks.has(id)) return this.musicTracks.get(id);
    const url = MUSIC_PATHS[id];
    if (!url || !this.ctx) return null;
    const el = new Audio(url);
    el.loop = true;
    el.preload = 'auto';
    el.crossOrigin = 'anonymous';
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    const source = this.ctx.createMediaElementSource(el);
    source.connect(gain);
    gain.connect(this.musicGain);
    const entry = { id, el, gain, source, playing: false };
    this.musicTracks.set(id, entry);
    return entry;
  }

  setMusic(id) {
    if (!MUSIC_PATHS[id]) id = 'meadow';
    this.targetMusic = id;
    if (!this.unlocked || !this.ctx) return;
    if (this.currentMusic === id) return;

    const now = this.ctx.currentTime;
    const fadeSec = 1.6;

    // Fade out old track
    if (this.currentMusic && this.musicTracks.has(this.currentMusic)) {
      const old = this.musicTracks.get(this.currentMusic);
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(old.gain.gain.value, now);
      old.gain.gain.linearRampToValueAtTime(0, now + fadeSec);
      const oldId = this.currentMusic;
      setTimeout(() => {
        if (this.currentMusic !== oldId && old.playing) {
          old.el.pause();
          old.playing = false;
        }
      }, fadeSec * 1000 + 150);
    }

    // Fade in new track
    const next = this._ensureMusicTrack(id);
    if (!next) return;
    this.currentMusic = id;
    next.gain.gain.cancelScheduledValues(now);
    next.gain.gain.setValueAtTime(next.gain.gain.value, now);
    next.gain.gain.linearRampToValueAtTime(1.0, now + fadeSec);
    if (!next.playing) {
      next.el.play().then(() => {
        next.playing = true;
      }).catch(() => {});
    }
  }

  playSfx(id, opts = {}) {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const nowMs = performance.now();
    const minGap = opts.minGap ?? (id === 'footstep' ? 210 : 45);
    const last = this._lastPlayed.get(id) || 0;
    if (nowMs - last < minGap) return;
    this._lastPlayed.set(id, nowMs);

    const vol = opts.volume ?? 1.0;
    const pitchVar = opts.pitchVar ?? 0.08;
    const rate = (opts.rate ?? 1.0) * (1 + (Math.random() * 2 - 1) * pitchVar);

    const buf = this.sfxBuffers.get(id);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = Math.max(0.5, Math.min(2.0, rate));
      const g = this.ctx.createGain();
      g.gain.value = vol;
      src.connect(g);
      g.connect(this.sfxGain);
      src.start(0);
      return;
    }

    // Clean Web Audio fallback for UI clicks or before buffers finish decoding
    this._playSynthFallback(id, vol);
  }

  playUiClick(high = false) {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(high ? 660 : 440, now);
    osc.frequency.exponentialRampToValueAtTime(high ? 880 : 280, now + 0.055);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  _playSynthFallback(id, vol) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    let f0 = 260, f1 = 120, dur = 0.12, type = 'triangle';
    if (id === 'coin_pickup') { f0 = 980; f1 = 1480; dur = 0.14; type = 'sine'; }
    else if (id === 'level_up') { f0 = 520; f1 = 1040; dur = 0.35; type = 'sine'; }
    else if (id === 'magic_cast') { f0 = 420; f1 = 920; dur = 0.22; type = 'sine'; }
    else if (id === 'hit_flesh' || id === 'hit_crit') { f0 = 180; f1 = 55; dur = 0.11; type = 'sawtooth'; }
    else if (id === 'footstep') { f0 = 110; f1 = 60; dur = 0.05; vol *= 0.25; }
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + dur);
    g.gain.setValueAtTime(0.22 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }
}
