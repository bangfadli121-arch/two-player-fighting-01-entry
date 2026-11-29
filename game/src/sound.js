// Ember Clash — sound.js
// One clear job: every sound is synthesized with WebAudio, no audio files.
// Short percussive hits, a whoosh for specials, a bell for rounds, and a
// quiet bass groove that loops under the fight.

export function makeSound() {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let enabled = true;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!enabled || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, delay = 0) {
    if (!enabled || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = filterFreq; f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  const api = {
    unlock() { ensure(); },
    setEnabled(v) { enabled = v; },
    punch() { noise(0.09, 0.5, 900); tone(160, 0.1, "sine", 0.55, 60); },
    kick() { noise(0.14, 0.55, 500); tone(120, 0.16, "sine", 0.6, 45); },
    block() { tone(1400, 0.06, "square", 0.16, 900); noise(0.05, 0.25, 3200); },
    whiff() { noise(0.12, 0.16, 1800); },
    special() {
      noise(0.35, 0.35, 1200); tone(220, 0.35, "sawtooth", 0.16, 880);
    },
    projectileHit() { noise(0.18, 0.5, 700); tone(90, 0.2, "sine", 0.6, 40); },
    jump() { tone(300, 0.12, "sine", 0.12, 520); },
    land() { noise(0.06, 0.25, 300); },
    ko() {
      tone(70, 0.7, "sine", 0.8, 28); noise(0.5, 0.6, 250);
      tone(1100, 0.5, "sawtooth", 0.1, 110, 0.05);
    },
    bell() { tone(1567, 0.9, "sine", 0.35); tone(2093, 0.9, "sine", 0.18); },
    roundWin() { tone(523, 0.14, "square", 0.2); tone(659, 0.14, "square", 0.2, null, 0.14); tone(784, 0.3, "square", 0.22, null, 0.28); },
    startMusic() {
      if (!ensure() || musicTimer) return;
      // Simple 100 BPM groove: root notes + hats, scheduled a bar ahead.
      const bpm = 100;
      const beat = 60 / bpm;
      const roots = [55, 55, 65.4, 49];
      let bar = 0;
      musicTimer = setInterval(() => {
        if (!enabled) return;
        const root = roots[bar % roots.length];
        const t0 = ctx.currentTime + 0.05;
        for (let b = 0; b < 4; b++) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = "triangle";
          o.frequency.value = root * (b === 2 ? 1.5 : 1);
          g.gain.setValueAtTime(0.0001, t0 + b * beat);
          g.gain.exponentialRampToValueAtTime(0.14, t0 + b * beat + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + b * beat + beat * 0.9);
          o.connect(g); g.connect(master);
          o.start(t0 + b * beat); o.stop(t0 + b * beat + beat);
        }
        for (let h = 0; h < 8; h++) {
          const len = Math.floor(ctx.sampleRate * 0.03);
          const buf = ctx.createBuffer(1, len, ctx.sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
          const src = ctx.createBufferSource(); src.buffer = buf;
          const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 6000;
          const g = ctx.createGain();
          g.gain.setValueAtTime(h % 2 ? 0.05 : 0.09, t0 + h * beat / 2);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + h * beat / 2 + 0.03);
          src.connect(f); f.connect(g); g.connect(master);
          src.start(t0 + h * beat / 2);
        }
        bar++;
      }, beat * 4 * 1000);
    },
    stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } },
  };
  return api;
}
