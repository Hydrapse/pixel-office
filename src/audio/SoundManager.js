/**
 * SoundManager — Web Audio API singleton for lo-fi BGM + 8-bit SFX.
 * Lazy AudioContext init (browser autoplay policy).
 */
const STORAGE_KEY = 'pixelOffice_sound';

// C-Am-F-G chord frequencies (sine oscillators)
const CHORDS = [
  [261.63, 329.63, 392.00],  // C
  [220.00, 261.63, 329.63],  // Am
  [174.61, 220.00, 261.63],  // F
  [196.00, 246.94, 293.66],  // G
];
const CHORD_DURATION = 2; // seconds per chord
const CYCLE_DURATION = CHORDS.length * CHORD_DURATION; // 8s total

class SoundManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.bgmInterval = null;
    this.isPlaying = false;
    this.volume = 0.3;
    this.isMuted = false;
    this._loadSettings();
  }

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = 0.15; // BGM much quieter than SFX
    this.bgmGain.connect(this.masterGain);
  }

  _ensureCtx() {
    this.init();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  startBGM() {
    this._ensureCtx();
    if (this.isPlaying) return;
    this.isPlaying = true;

    const playChordCycle = () => {
      const now = this.ctx.currentTime;
      CHORDS.forEach((freqs, ci) => {
        const startTime = now + ci * CHORD_DURATION;
        freqs.forEach(freq => {
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = freq;

          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 800;

          const envGain = this.ctx.createGain();
          envGain.gain.setValueAtTime(0, startTime);
          envGain.gain.linearRampToValueAtTime(0.3, startTime + 0.1);
          envGain.gain.linearRampToValueAtTime(0.15, startTime + CHORD_DURATION - 0.1);
          envGain.gain.linearRampToValueAtTime(0, startTime + CHORD_DURATION);

          osc.connect(filter);
          filter.connect(envGain);
          envGain.connect(this.bgmGain);

          osc.start(startTime);
          osc.stop(startTime + CHORD_DURATION);
        });
      });
    };

    playChordCycle();
    this.bgmInterval = setInterval(playChordCycle, CYCLE_DURATION * 1000);
  }

  stopBGM() {
    this.isPlaying = false;
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }

  playSFX(type) {
    this._ensureCtx();
    const now = this.ctx.currentTime;

    const sfxGain = this.ctx.createGain();
    sfxGain.connect(this.masterGain);

    switch (type) {
      case 'click': {
        const osc = this.ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.linearRampToValueAtTime(600, now + 0.05);
        sfxGain.gain.setValueAtTime(0.3, now);
        sfxGain.gain.linearRampToValueAtTime(0, now + 0.05);
        osc.connect(sfxGain);
        osc.start(now);
        osc.stop(now + 0.05);
        break;
      }
      case 'bubble-pop': {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1200, now);
        osc.frequency.linearRampToValueAtTime(400, now + 0.1);
        sfxGain.gain.setValueAtTime(0.3, now);
        sfxGain.gain.linearRampToValueAtTime(0, now + 0.1);
        osc.connect(sfxGain);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      }
      case 'coffee-pour': {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(100, now + 0.3);
        sfxGain.gain.setValueAtTime(0.2, now);
        sfxGain.gain.linearRampToValueAtTime(0, now + 0.3);
        osc.connect(sfxGain);
        osc.start(now);
        osc.stop(now + 0.3);
        break;
      }
      case 'task-complete': {
        const notes = [523, 659, 784, 1047];
        notes.forEach((freq, i) => {
          const osc = this.ctx.createOscillator();
          osc.type = 'square';
          const t = now + i * 0.05;
          osc.frequency.setValueAtTime(freq, t);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.25, t);
          g.gain.linearRampToValueAtTime(0, t + 0.05);
          osc.connect(g);
          g.connect(this.masterGain);
          osc.start(t);
          osc.stop(t + 0.05);
        });
        break;
      }
      case 'achievement': {
        const notes = [784, 1047, 1318];
        notes.forEach((freq, i) => {
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          const t = now + i * 0.133;
          osc.frequency.setValueAtTime(freq, t);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.1 + i * 0.1, t);
          g.gain.linearRampToValueAtTime(0, t + 0.133);
          osc.connect(g);
          g.connect(this.masterGain);
          osc.start(t);
          osc.stop(t + 0.133);
        });
        break;
      }
    }
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain) {
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
    }
    this._saveSettings();
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
    }
    this._saveSettings();
  }

  _loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (saved.volume !== undefined) this.volume = saved.volume;
      if (saved.muted !== undefined) this.isMuted = saved.muted;
    } catch {}
  }

  _saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        volume: this.volume, muted: this.isMuted,
      }));
    } catch {}
  }
}

export const soundManager = new SoundManager();
