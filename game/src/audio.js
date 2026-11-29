// Ember Clash — all sound is synthesized with WebAudio. No audio files.
'use strict';

const AudioSys = {
  ctx: null,
  musicOn: true,
  musicTimer: null,
  musicStep: 0,

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  tone(freq, dur, type, vol, slideTo) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
    gain.gain.setValueAtTime(vol || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  },

  noise(dur, vol, lowpass) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
  },

  punch() { this.noise(0.09, 0.35, 900); this.tone(160, 0.1, 'sine', 0.35, 60); },
  kick() { this.noise(0.14, 0.4, 600); this.tone(110, 0.16, 'sine', 0.4, 45); },
  block() { this.tone(520, 0.06, 'square', 0.12, 380); this.noise(0.05, 0.15, 3000); },
  whiff() { this.noise(0.07, 0.12, 2000); },
  special() { this.tone(220, 0.35, 'sawtooth', 0.18, 880); this.noise(0.3, 0.2, 2500); },
  jump() { this.tone(300, 0.12, 'sine', 0.12, 520); },
  ko() { this.tone(440, 0.7, 'sawtooth', 0.25, 55); this.noise(0.5, 0.3, 500); },
  round() { this.tone(523, 0.12, 'triangle', 0.25); setTimeout(() => this.tone(659, 0.12, 'triangle', 0.25), 120); setTimeout(() => this.tone(784, 0.25, 'triangle', 0.3), 240); },
  select() { this.tone(660, 0.08, 'triangle', 0.2, 990); },

  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (!this.musicOn && this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
    if (this.musicOn) this.startMusic();
    return this.musicOn;
  },

  // Simple sunset-groove loop: minor bass line + sparse lead plucks.
  startMusic() {
    if (this.musicTimer || !this.musicOn) return;
    const bass = [110, 0, 130.8, 0, 98, 0, 146.8, 0, 110, 0, 130.8, 0, 164.8, 146.8, 130.8, 0];
    const lead = [440, 0, 523.25, 0, 0, 659.25, 0, 523.25, 440, 0, 392, 0, 523.25, 0, 587.33, 0];
    this.musicTimer = setInterval(() => {
      if (!this.musicOn || document.hidden) return;
      const b = bass[this.musicStep % bass.length];
      const l = lead[this.musicStep % lead.length];
      if (b) this.tone(b, 0.22, 'triangle', 0.10);
      if (l) this.tone(l, 0.18, 'square', 0.035);
      this.musicStep++;
    }, 170);
  },
};
