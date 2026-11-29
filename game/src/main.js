// Ember Clash v4 — boot, game loop and wiring. Fixed 60fps steps,
// keyboard for two players on one keyboard, demo AI for ?demo=1,
// deterministic ?shot= scenes for screenshots.

import { VIEW_W, VIEW_H, KEYS, FIGHTERS } from './config.js';
import { loadFighterSprites, loadStage } from './sprites.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createMatch, updateMatch, aiInput } from './world.js';
import { createRenderer } from './render.js';
import { setupShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const SHOT = params.get('shot');
const DEMO = params.get('demo') === '1';
const SEED = Number(params.get('seed') || 7);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const audio = createAudio();
const input = createInput();
let match = createMatch(SEED);
let mode = 'title'; // title | fight
let sprites = null;
let renderer = null;
let lastTime = 0;
let accumulator = 0;

function readKeys(map) {
  return {
    left: input.down(map.left),
    right: input.down(map.right),
    jump: input.pressed(map.jump),
    block: input.down(map.block),
    punch: input.pressed(map.punch),
    kick: input.pressed(map.kick),
    special: input.pressed(map.special),
  };
}

function playEvent(ev) {
  switch (ev.type) {
    case 'hit': audio.play('hit'); break;
    case 'block': audio.play('block'); break;
    case 'ko': audio.play('ko'); break;
    case 'special': audio.play('special'); break;
    case 'jump': audio.play('jump'); break;
    case 'whiff': audio.play('whiff'); break;
    case 'bell': audio.play('bell'); break;
    case 'round': audio.play('round'); break;
    case 'counter': break; // the hit sound already landed with it
    case 'swing': break;
    case 'matchEnd': break;
    default: break;
  }
}

function step() {
  let in0 = readKeys(KEYS.p1);
  let in1 = readKeys(KEYS.p2);
  if (DEMO) {
    in0 = aiInput(match, 0, match.rng);
    in1 = aiInput(match, 1, match.rng);
  }
  const events = updateMatch(match, in0, in1);
  for (const ev of events) playEvent(ev);
  input.endFrame();
}

function frame(time) {
  requestAnimationFrame(frame);
  if (!lastTime) lastTime = time;
  let dt = time - lastTime;
  lastTime = time;
  if (dt > 250) dt = 250;
  accumulator += dt;
  let steps = 0;
  while (accumulator >= 1000 / 60 && steps < 5) {
    if (mode === 'fight') step();
    accumulator -= 1000 / 60;
    steps++;
  }
  if (mode === 'title' && input.pressed('Enter')) {
    audio.unlock();
    audio.play('select');
    audio.startMusic();
    mode = 'fight';
    match = createMatch(SEED);
    input.endFrame();
  }
  if (mode === 'fight' && match.phase === 'matchEnd' && input.pressed('Enter')) {
    audio.play('select');
    match = createMatch(SEED + 1);
    input.endFrame();
  }
  if (input.pressed('KeyM')) {
    const muted = audio.toggleMute();
    document.getElementById('mute-note').textContent = muted ? 'muted (M to unmute)' : 'M mute';
  }
  input.endFrame();
  renderer.render(ctx, match, mode, time);
}

async function boot() {
  try {
    const [kira, noko] = await Promise.all([
      loadFighterSprites(FIGHTERS[0]),
      loadFighterSprites(FIGHTERS[1]),
    ]);
    const stage = await loadStage('assets/stage.png');
    sprites = [kira, noko];
    renderer = createRenderer(sprites, stage);
    document.getElementById('loading').style.display = 'none';

    if (SHOT) {
      // Screenshot mode: the canvas alone fills the viewport, no page
      // chrome, so the shot is exactly the 1280x720 game frame.
      document.querySelector('h1').style.display = 'none';
      for (const el of document.querySelectorAll('.help, #mute-note')) el.style.display = 'none';
      canvas.style.width = '1280px';
      canvas.style.display = 'block';
      document.body.style.margin = '0';
      document.body.style.overflow = 'hidden';
      mode = setupShot(match, SHOT);
      renderer.render(ctx, match, mode, 1200);
      document.title = 'ember-shot-ready';
      window.__ember = { match, mode, shot: SHOT };
      return;
    }

    if (DEMO) {
      mode = 'fight';
      audio.startMusic();
    }
    window.__ember = { get match() { return match; }, get mode() { return mode; } };
    requestAnimationFrame(frame);
  } catch (err) {
    document.getElementById('loading').textContent = 'Could not load the game art: ' + err.message;
    console.error(err);
  }
}

canvas.addEventListener('click', () => {
  audio.unlock();
  if (mode === 'title') {
    audio.play('select');
    audio.startMusic();
    mode = 'fight';
    match = createMatch(SEED);
  }
});

boot();
