// Ember Clash — boot.js
// One clear job: start the game and run it.
// Canvas setup and scaling, the fixed-timestep loop, title input, and the
// ?shot= / ?demo= hooks the screenshots use to stage real game states.
// Staged shots build their state through the same Fighter/Match code the
// live game uses, then freeze the match so the frame is deterministic.

import { VIEW_W, VIEW_H, FLOOR_Y } from "./settings.js";
import { makeKeyboard, makePad } from "./keys.js";
import { makeSound } from "./sound.js";
import { Match } from "./match.js";
import { drawStage, drawFighter, drawProjectiles, drawParticles, drawDamageNumbers, drawHUD, drawBanner, drawTitle } from "./draw.js";
import { CONTROLS } from "./settings.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const demoMode = params.get("demo") === "1";
const shot = params.get("shot");

const keyboard = makeKeyboard();
const sfx = makeSound();
const match = new Match(sfx);
match.attachPads(makePad(keyboard, CONTROLS.p1), makePad(keyboard, CONTROLS.p2));

// --- screenshot staging: real states, frozen in place ----------------------
function stageShot(kind) {
  match.startMatch(true);
  match.phase = "fight";
  match.phaseT = 0;
  const p1 = match.p1, p2 = match.p2;
  p1.x = 500; p2.x = 800;
  p1.y = FLOOR_Y; p2.y = FLOOR_Y;
  p1.facing = 1; p2.facing = -1;
  if (kind === "play") {
    p1.startMove("punch", sfx);
    p1.stateT = 5; // first active frame: fist fully out
    p2.state = "hit"; p2.stateT = 3; p2._hitstun = 16; p2.flashT = 6;
    p2.x = 640;
    match.burst(660, 420, 12, "#ffd23e", "spark");
    match.burst(660, 420, 5, "#ff7a2a", "ember");
    match.numbers.push({ text: "6", x: 660, y: 380, life: 34, maxLife: 34, color: "#ffe9a8", big: false });
    match.banner = null; // no ROUND banner over the action in this shot
  } else if (kind === "special") {
    p1.meter = 100; // meter must be full BEFORE startMove checks the cost
    p1.startMove("special", sfx);
    p1.stateT = 15; // release pose, palms thrust out
    p2.state = "hit"; p2.stateT = 4; p2._hitstun = 18; p2.flashT = 6;
    p2.x = 760;
    match.spawnProjectile(p1);
    match.projectiles[0].x = 690;
    match.burst(690, 400, 8, "#ff9a2a", "ember");
    match.numbers.push({ text: "COUNTER!", x: 690, y: 330, life: 44, maxLife: 44, color: "#ff5a3c", big: true });
    match.banner = null; // no ROUND banner over the action in this shot
  } else if (kind === "ko") {
    p2.hp = 0; p2.ghostHp = 0;
    p2.state = "ko"; p2.stateT = 20; p2.koFall = 1;
    p2.x = 820;
    p1.state = "win"; p1.stateT = 30;
    p1.x = 470;
    match.showBanner("K.O.!", "KIRA takes round 1", 100000);
    match.burst(820, 560, 14, "#ffd23e", "spark");
    match.particles.push({ kind: "ring", x: 820, y: 560, size: 14, life: 14, maxLife: 14, color: "#ffffff", vx: 0, vy: 0 });
  }
  match.frozen = true;
}

if (shot === "play" || shot === "special" || shot === "ko") {
  stageShot(shot);
} else if (demoMode) {
  match.startMatch(true);
} // otherwise the title screen waits for Enter.

// --- main loop -------------------------------------------------------------
function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener("resize", resize);
resize();

let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(100, now - last);
  last = now;
  acc += dt;

  // Title / rematch input.
  if (keyboard.consumeAnyKey()) sfx.unlock();
  if (keyboard.pressed.has("Enter")) {
    if (match.phase === "title") { match.startMatch(false); sfx.startMusic(); }
    else if (match.phase === "matchEnd") { match.startMatch(false); }
  }

  // Fixed 60Hz logic steps; rendering every frame.
  let steps = 0;
  while (acc >= STEP && steps < 5) {
    acc -= STEP;
    steps++;
    if (!match.frozen) match.update();
    else match.time++;
    keyboard.endFrame();
  }
  if (steps === 5) acc = 0;

  render();
}

function render() {
  const t = match.time;
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (match.shakeX || match.shakeY) ctx.translate(match.shakeX, match.shakeY);
  drawStage(ctx, t);
  drawProjectiles(ctx, match.projectiles);
  drawFighter(ctx, match.p2, t);
  drawFighter(ctx, match.p1, t);
  drawParticles(ctx, match.particles);
  drawDamageNumbers(ctx, match.numbers);
  if (match.phase !== "title") drawHUD(ctx, match);
  if (match.banner) {
    const b = match.banner;
    const k = Math.min(1, b.t / 8);
    const scale = 0.6 + 0.4 * (1 - Math.pow(1 - k, 3));
    drawBanner(ctx, b.text, b.sub, scale, b.text.includes("K.O.") ? "#ff5a3c" : "#ffd23e");
  }
  if (match.phase === "title") drawTitle(ctx, t);
  ctx.restore();
}

requestAnimationFrame(frame);
