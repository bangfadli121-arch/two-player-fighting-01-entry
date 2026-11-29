// Ember Clash v4 — all sound is synthesized with WebAudio: no audio
// files, no network. SFX are short oscillator/noise bursts; the music is
// a tiny step sequencer (driving bass + hats + a lead stab) that starts
// on the first user gesture, as browsers require.

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let noiseBuffer = null;
  let musicTimer = null;
  let step = 0;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      ctx = null;
    }
    return !!ctx;
  }

  function tone(freq, dur, type, vol, slideTo, when = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, type = 'bandpass', when = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  const sfx = {
    punch() { noise(0.09, 0.5, 900); tone(180, 0.09, 'sine', 0.5, 70); },
    kick() { noise(0.14, 0.6, 500); tone(120, 0.16, 'sine', 0.65, 45); },
    block() { tone(1250, 0.08, 'square', 0.16, 900); noise(0.05, 0.25, 3500, 'highpass'); },
    whiff() { noise(0.1, 0.18, 1800); },
    special() {
      noise(0.45, 0.4, 700);
      tone(300, 0.4, 'sawtooth', 0.14, 1200);
      tone(150, 0.4, 'sine', 0.3, 600);
    },
    hit() { noise(0.12, 0.55, 1200); tone(220, 0.12, 'triangle', 0.4, 90); },
    ko() {
      tone(70, 0.7, 'sine', 0.9, 28);
      noise(0.6, 0.7, 300, 'lowpass');
      tone(1400, 0.3, 'square', 0.1, 200);
    },
    bell() { tone(880, 0.5, 'sine', 0.3); tone(1320, 0.7, 'sine', 0.2, undefined, 0.02); },
    round() { tone(660, 0.18, 'square', 0.2); tone(990, 0.35, 'square', 0.2, undefined, 0.16); },
    jump() { tone(280, 0.14, 'sine', 0.18, 560); },
    select() { tone(520, 0.07, 'square', 0.2); tone(780, 0.1, 'square', 0.2, undefined, 0.07); },
  };

  // 16-step loop, 132 BPM: Am — F — C — G roots under a hat pattern.
  const BASS = [110, 0, 110, 0, 87.3, 0, 87.3, 0, 130.8, 0, 130.8, 0, 98, 0, 123.5, 0];
  const LEAD = [440, 0, 523.25, 0, 0, 659.25, 0, 0, 523.25, 0, 440, 0, 392, 0, 493.88, 0];

  function scheduleStep() {
    if (!ctx || muted) return;
    const i = step % 16;
    if (BASS[i]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = BASS[i];
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 420;
      g.gain.setValueAtTime(0.5, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(f); f.connect(g); g.connect(musicGain);
      osc.start(); osc.stop(ctx.currentTime + 0.24);
    }
    if (LEAD[i]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = LEAD[i];
      g.gain.setValueAtTime(0.16, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.connect(g); g.connect(musicGain);
      osc.start(); osc.stop(ctx.currentTime + 0.2);
    }
    if (i % 2 === 0) noise(0.03, 0.12, 8000, 'highpass');
    step++;
  }

  return {
    unlock() { ensure(); },
    play(name) { if (!ensure() || muted) return; const fn = sfx[name]; if (fn) fn(); },
    startMusic() {
      if (!ensure() || musicTimer) return;
      musicTimer = setInterval(scheduleStep, 113);
    },
    stopMusic() {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
  };
}
