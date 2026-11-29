'use strict';
/* Ember Clash — synthesized sound effects and a looping groove.
   Everything is generated with WebAudio; no audio files are loaded. */

const AudioSys = {
  ctx: null,
  master: null,
  musicGain: null,
  muted: false,
  musicTimer: null,
  step: 0,

  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
    } catch (e) { this.ctx = null; }
  },

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  },

  noise(dur, vol, low) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = low || 900;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.4, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t0);
  },

  punch() { this.noise(0.09, 0.55, 700); this.tone(160, 0.10, 'sine', 0.5, 55); },
  kick() { this.noise(0.13, 0.6, 500); this.tone(120, 0.14, 'sine', 0.55, 42); },
  block() { this.tone(880, 0.06, 'square', 0.14); this.noise(0.05, 0.2, 2400); },
  whiff() { this.noise(0.08, 0.18, 1600); },
  special() { this.tone(220, 0.35, 'sawtooth', 0.22, 880); this.noise(0.3, 0.25, 1200); },
  hit() { this.noise(0.07, 0.4, 1100); },
  ko() { this.tone(70, 0.5, 'sine', 0.7, 30); this.noise(0.45, 0.6, 350); },
  round() { this.tone(523, 0.12, 'square', 0.2); this.tone(784, 0.22, 'square', 0.2); },
  ui() { this.tone(660, 0.07, 'square', 0.16); },

  /* Driving 132 BPM groove: punchy bass line, hats and a snare on 2 & 4. */
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const bass = [55, 0, 55, 0, 65.4, 0, 55, 0, 49, 0, 49, 0, 58.3, 0, 73.4, 0];
    const stepDur = 60 / 132 / 2;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const i = this.step % 16;
      const b = bass[i];
      if (b) this.musicTone(b, stepDur * 0.9, 'sawtooth', 0.5);
      if (this.step % 4 === 2) this.musicNoise(0.05, 0.10, 5000);
      if (this.step % 8 === 4) this.musicNoise(0.12, 0.16, 1800);
      this.step++;
    }, stepDur * 1000);
  },

  musicTone(freq, dur, type, vol) {
    const t0 = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const f = this.ctx.createBiquadFilter();
    o.type = type; o.frequency.value = freq;
    f.type = 'lowpass'; f.frequency.value = 300;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(f); f.connect(g); g.connect(this.musicGain);
    o.start(t0); o.stop(t0 + dur + 0.02);
  },

  musicNoise(dur, vol, freq) {
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(this.musicGain);
    src.start(t0);
  },
};
