// Ember Clash — draw.js
// One clear job: everything the eye sees.
// The sunset rooftop stage, the articulated fighters (real bodies built from
// joints, not sticks), projectiles, particles, HUD and banners.
// All art is procedural canvas drawing — no image files.

import { VIEW_W, VIEW_H, FLOOR_Y } from "./settings.js";

const TAU = Math.PI * 2;

// Deterministic pseudo-random so the stage looks identical every run.
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry(20261129);
const FAR_BUILDINGS = [];
for (let i = 0; i < 26; i++) {
  FAR_BUILDINGS.push({ x: i * 52 + rng() * 20, w: 34 + rng() * 30, h: 90 + rng() * 150, win: rng() });
}
const NEAR_BUILDINGS = [];
for (let i = 0; i < 18; i++) {
  NEAR_BUILDINGS.push({ x: i * 76 + rng() * 26, w: 48 + rng() * 40, h: 60 + rng() * 110, win: rng() });
}
const EMBERS = [];
for (let i = 0; i < 42; i++) {
  EMBERS.push({ x: rng() * VIEW_W, y: rng() * VIEW_H, s: 1 + rng() * 2.4, v: 0.3 + rng() * 0.9, ph: rng() * TAU });
}

// --- small canvas helpers -------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color, outline) {
  ctx.lineCap = "round";
  ctx.strokeStyle = outline;
  ctx.lineWidth = w + 3.5;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

// Joint from an angle measured from straight down (positive = forward).
function joint(x, y, angle, len) {
  return { x: x + Math.sin(angle) * len, y: y + Math.cos(angle) * len };
}

// --- stage ----------------------------------------------------------------
export function drawStage(ctx, time) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, "#1d1b4b");
  sky.addColorStop(0.42, "#6d28a8");
  sky.addColorStop(0.68, "#e8532f");
  sky.addColorStop(0.86, "#ff9a3d");
  sky.addColorStop(1, "#ffc46b");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y + 2);

  // Sun with glow.
  const sunX = VIEW_W / 2, sunY = 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  glow.addColorStop(0, "rgba(255, 214, 120, 0.95)");
  glow.addColorStop(0.35, "rgba(255, 150, 70, 0.45)");
  glow.addColorStop(1, "rgba(255, 120, 50, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath(); ctx.arc(sunX, sunY, 62, 0, TAU); ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath(); ctx.arc(sunX, sunY, 48, 0, TAU); ctx.fill();

  // Far skyline.
  ctx.fillStyle = "#4a2560";
  for (const b of FAR_BUILDINGS) {
    ctx.fillRect(b.x, 470 - b.h, b.w, b.h + 20);
    ctx.fillStyle = "rgba(255, 190, 90, 0.5)";
    for (let wy = 480 - b.h + 12; wy < 470; wy += 18) {
      for (let wx = b.x + 6; wx < b.x + b.w - 6; wx += 12) {
        if (((wx * 7 + wy * 13) % 29) < 8) ctx.fillRect(wx, wy, 4, 6);
      }
    }
    ctx.fillStyle = "#4a2560";
  }

  // Near skyline.
  ctx.fillStyle = "#2c1540";
  for (const b of NEAR_BUILDINGS) {
    ctx.fillRect(b.x, 540 - b.h, b.w, b.h + 40);
    if (b.win > 0.4) {
      ctx.fillStyle = "rgba(255, 170, 80, 0.55)";
      ctx.fillRect(b.x + 8, 545 - b.h, 6, 8);
      ctx.fillRect(b.x + b.w - 16, 545 - b.h + 22, 6, 8);
      ctx.fillStyle = "#2c1540";
    }
  }

  // Rooftop floor: warm concrete with perspective tile seams.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
  floor.addColorStop(0, "#8a5a3b");
  floor.addColorStop(0.25, "#6e4630");
  floor.addColorStop(1, "#3d2718");
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = FLOOR_Y + 14 + i * i * 6 + i * 12;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(VIEW_W / 2 + i * 90, FLOOR_Y);
    ctx.lineTo(VIEW_W / 2 + i * 260, VIEW_H);
    ctx.stroke();
  }
  // Roof edge highlight so the floor reads against the sky.
  ctx.fillStyle = "rgba(255, 180, 110, 0.55)";
  ctx.fillRect(0, FLOOR_Y - 2, VIEW_W, 3);

  // Torches at both edges with flickering flames.
  drawTorch(ctx, 56, FLOOR_Y, time, 0);
  drawTorch(ctx, VIEW_W - 56, FLOOR_Y, time, 1.7);

  // Drifting embers.
  for (const e of EMBERS) {
    const yy = ((e.y - time * e.v * 0.6) % (VIEW_H + 40) + VIEW_H + 40) % (VIEW_H + 40) - 20;
    const xx = e.x + Math.sin(time * 0.02 + e.ph) * 14;
    const a = 0.35 + 0.35 * Math.sin(time * 0.05 + e.ph);
    ctx.fillStyle = `rgba(255, ${140 + Math.floor(60 * Math.sin(e.ph))}, 40, ${Math.max(0.1, a)})`;
    ctx.beginPath(); ctx.arc(xx, yy, e.s, 0, TAU); ctx.fill();
  }

  // Vignette: dark corners so the fighters pop.
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(10,4,24,0.42)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTorch(ctx, x, baseY, time, phase) {
  ctx.strokeStyle = "#241a12";
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x, baseY); ctx.lineTo(x, baseY - 74); ctx.stroke();
  ctx.fillStyle = "#3a2a18";
  ctx.beginPath(); ctx.arc(x, baseY - 78, 9, 0, TAU); ctx.fill();
  const fl = 1 + 0.22 * Math.sin(time * 0.35 + phase) + 0.12 * Math.sin(time * 0.9 + phase * 2);
  const g = ctx.createRadialGradient(x, baseY - 96, 2, x, baseY - 96, 44);
  g.addColorStop(0, "rgba(255, 220, 120, 0.9)");
  g.addColorStop(0.5, "rgba(255, 130, 40, 0.45)");
  g.addColorStop(1, "rgba(255, 90, 20, 0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, baseY - 96, 44, 0, TAU); ctx.fill();
  ctx.fillStyle = "#ffb347";
  ctx.beginPath();
  ctx.moveTo(x, baseY - 118 * fl);
  ctx.quadraticCurveTo(x + 11, baseY - 96, x, baseY - 82);
  ctx.quadraticCurveTo(x - 11, baseY - 96, x, baseY - 118 * fl);
  ctx.fill();
}

// --- fighters -------------------------------------------------------------
// A fighter is drawn from its pose: hip, shoulder and head positions come
// from forward kinematics over the joint angles, so every state (idle,
// walk, punch wind-up, kick, block, hit, KO) is a real body in motion.

export function drawFighter(ctx, f, time) {
  const c = f.colors;
  const s = f.scale;
  const H = f.height;
  const pose = f.pose(time);
  const dir = f.facing;

  // Ground shadow.
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(f.x, FLOOR_Y + 8, 52 * s * pose.squashX, 9 * s, 0, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(dir * pose.squashX, pose.squashY);

  // KO: rotate the whole body onto its back around the feet.
  if (pose.fall > 0.01) {
    ctx.rotate(-pose.fall * 1.45);
    ctx.translate(0, -6 * pose.fall);
  }

  const legLen = 0.46 * H;
  const torsoLen = 0.33 * H;
  const headR = 0.105 * H;
  const hipY = -legLen + pose.crouch * 16 * s + pose.bob;
  const lean = pose.lean;
  const shoulder = { x: Math.sin(lean) * torsoLen, y: hipY - Math.cos(lean) * torsoLen };
  const neck = { x: shoulder.x + Math.sin(lean + pose.headTilt) * headR * 0.5, y: shoulder.y - Math.cos(lean + pose.headTilt) * headR * 0.5 };
  const head = { x: neck.x + Math.sin(lean + pose.headTilt) * headR, y: neck.y - Math.cos(lean + pose.headTilt) * headR };

  // Tail (Kira) / scarf (Noko) behind the body.
  if (f.def.id === "kira") drawTail(ctx, -6 * s, hipY + 6 * s, time, s);
  else drawScarf(ctx, shoulder.x, shoulder.y, time, s, c);

  // Back leg, then torso, then front leg, then arms, then head.
  drawLeg(ctx, 0, hipY, pose.legB, -1, s, H, c, true);
  // Torso: a solid tapered jacket (wide shoulders, narrow waist), belt sash, chest mark.
  limb(ctx, 0, hipY, shoulder.x, shoulder.y, 46 * s, c.top, "#1c0f14");
  ctx.strokeStyle = c.topLight;
  ctx.lineWidth = 7 * s;
  ctx.beginPath(); ctx.moveTo(-12 * s, hipY - 10 * s); ctx.lineTo(shoulder.x - 8 * s, shoulder.y + 6 * s); ctx.stroke();
  ctx.strokeStyle = c.sash;
  ctx.lineWidth = 9 * s;
  ctx.beginPath(); ctx.moveTo(-20 * s, hipY - 4 * s); ctx.lineTo(20 * s, hipY - 8 * s); ctx.stroke();
  drawLeg(ctx, 0, hipY, pose.legF, 1, s, H, c, false);

  // Back arm, then front arm (front arm is the striking one).
  drawArm(ctx, shoulder.x, shoulder.y, pose.armB, s, H, c, true);
  drawArm(ctx, shoulder.x, shoulder.y, pose.armF, s, H, c, false);

  drawHead(ctx, head.x, head.y, headR, lean + pose.headTilt, f, time, s);

  // Special aura: gathered energy glows around the fists.
  if (pose.aura > 0.05) {
    const g = ctx.createRadialGradient(shoulder.x + 26 * s, shoulder.y + 6 * s, 2, shoulder.x + 26 * s, shoulder.y + 6 * s, 60 * s);
    g.addColorStop(0, f.def.specialColor);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = 0.55 * pose.aura;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(shoulder.x + 26 * s, shoulder.y + 6 * s, 60 * s, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Impact is already shown by sparks and damage numbers; no bubble here.
  ctx.restore();

  // Guard spark when a block eats a hit.
  if (f.guardSparkT > 0) {
    const gx = f.x + dir * 46 * s;
    const gy = f.y - H * 0.62;
    ctx.strokeStyle = "#7fd8ff";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(gx, gy, 26 + (8 - f.guardSparkT) * 3, 0, TAU); ctx.stroke();
    ctx.fillStyle = "#cfeeff";
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + time * 0.2;
      ctx.beginPath();
      ctx.arc(gx + Math.cos(a) * 26, gy + Math.sin(a) * 26, 3, 0, TAU);
      ctx.fill();
    }
  }
}

function drawLeg(ctx, hipX, hipY, leg, front, s, H, c, isBack) {
  const thigh = 0.26 * H;
  const shin = 0.24 * H;
  const knee = joint(hipX, hipY, leg.hip, thigh);
  const foot = joint(knee.x, knee.y, leg.hip - leg.knee, shin);
  const col = isBack ? c.pantsShade : c.pants;
  limb(ctx, hipX, hipY, knee.x, knee.y, 18 * s, col, "#160d12");
  limb(ctx, knee.x, knee.y, foot.x, foot.y, 15 * s, col, "#160d12");
  // Boot.
  ctx.fillStyle = isBack ? "#4a1c10" : c.boots;
  ctx.strokeStyle = "#160d12";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(foot.x + 7 * s, foot.y - 2 * s, 16 * s, 8 * s, 0, 0, TAU);
  ctx.fill(); ctx.stroke();
}

function drawArm(ctx, shX, shY, arm, s, H, c, isBack) {
  const upper = 0.16 * H;
  const fore = 0.15 * H;
  const elbow = joint(shX, shY, arm.shoulder, upper);
  const hand = joint(elbow.x, elbow.y, arm.shoulder - arm.elbow, fore);
  const col = isBack ? c.topShade : c.top;
  limb(ctx, shX, shY, elbow.x, elbow.y, 15 * s, col, "#160d12");
  limb(ctx, elbow.x, elbow.y, hand.x, hand.y, 13 * s, isBack ? c.skinShade : c.skin, "#160d12");
  // Fist.
  ctx.fillStyle = isBack ? c.skinShade : c.skin;
  ctx.strokeStyle = "#160d12";
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(hand.x, hand.y, 12 * s, 0, TAU); ctx.fill(); ctx.stroke();
}

function drawHead(ctx, x, y, r, tilt, f, time, s) {
  const c = f.colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * 0.6);
  // Face.
  ctx.fillStyle = c.skin;
  ctx.strokeStyle = "#160d12";
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
  // Eye: white, pupil, determined brow.
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.ellipse(6 * s, -2 * s, 5.5 * s, 6.5 * s, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#14100e";
  ctx.beginPath(); ctx.arc(8 * s, -2 * s, 2.8 * s, 0, TAU); ctx.fill();
  ctx.strokeStyle = "#14100e";
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath(); ctx.moveTo(0, -10 * s); ctx.lineTo(12 * s, -8 * s); ctx.stroke();
  // Mouth: gritted line.
  ctx.beginPath(); ctx.moveTo(2 * s, 8 * s); ctx.lineTo(12 * s, 7 * s); ctx.stroke();

  if (f.def.id === "kira") {
    // Fox ears.
    ctx.fillStyle = c.hair;
    ctx.strokeStyle = "#160d12";
    ctx.lineWidth = 2.5;
    for (const ex of [-8, 8]) {
      ctx.beginPath();
      ctx.moveTo(ex - 7 * s, -r * 0.55);
      ctx.lineTo(ex + (ex < 0 ? -2 : 2) * s, -r * 1.75);
      ctx.lineTo(ex + 8 * s, -r * 0.6);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd9c2";
      ctx.beginPath();
      ctx.moveTo(ex - 3 * s, -r * 0.65);
      ctx.lineTo(ex + (ex < 0 ? -1 : 1) * s, -r * 1.3);
      ctx.lineTo(ex + 4 * s, -r * 0.65);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = c.hair;
    }
    // Hair tuft + headband with flowing tails.
    ctx.fillStyle = c.hair;
    ctx.beginPath(); ctx.arc(-2 * s, -r * 0.55, r * 0.75, Math.PI * 0.9, Math.PI * 2.05); ctx.fill();
    ctx.fillStyle = c.accent;
    ctx.fillRect(-r * 0.95, -r * 0.42, r * 1.9, 5 * s);
    const wave = Math.sin(time * 0.12) * 4 * s;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(-r * 0.9, -r * 0.3); ctx.quadraticCurveTo(-r * 1.7, -r * 0.1 + wave, -r * 2.1, r * 0.35 + wave); ctx.stroke();
  } else {
    // Heron crest: three thick swept-back feathers, clearly visible.
    ctx.strokeStyle = c.hair;
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      ctx.lineWidth = (11 - i * 2) * s;
      ctx.beginPath();
      ctx.moveTo(-4 * s, -r * 0.55 - i * 4 * s);
      ctx.quadraticCurveTo(-r * 1.3, -r * (1.25 + i * 0.3), -r * 2.1, -r * (1.0 + i * 0.32));
      ctx.stroke();
    }
    // Pale hair sweep + eye stripe.
    ctx.fillStyle = "#bcd9ea";
    ctx.beginPath(); ctx.arc(-3 * s, -r * 0.5, r * 0.5, Math.PI * 0.95, Math.PI * 1.9); ctx.fill();
    ctx.fillStyle = c.hair;
    ctx.fillRect(-r * 0.7, -r * 0.28, r * 1.5, 4 * s);
  }
  ctx.restore();
}

function drawTail(ctx, x, y, time, s) {
  const wag = Math.sin(time * 0.07) * 0.25;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.7 + wag);
  ctx.strokeStyle = "#160d12";
  ctx.lineWidth = 21 * s;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-30 * s, -10 * s, -50 * s, -30 * s); ctx.stroke();
  ctx.strokeStyle = "#ff7a2a";
  ctx.lineWidth = 16 * s;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-30 * s, -10 * s, -50 * s, -30 * s); ctx.stroke();
  ctx.fillStyle = "#ffe9c4";
  ctx.beginPath(); ctx.arc(-50 * s, -30 * s, 11 * s, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawScarf(ctx, x, y, time, s, c) {
  const wave = Math.sin(time * 0.09) * 6 * s;
  const wave2 = Math.sin(time * 0.13 + 1.3) * 8 * s;
  ctx.strokeStyle = c.sash;
  ctx.lineCap = "round";
  ctx.lineWidth = 9 * s;
  ctx.beginPath();
  ctx.moveTo(x - 4 * s, y + 4 * s);
  ctx.quadraticCurveTo(x - 34 * s, y + 2 * s + wave, x - 62 * s, y + 14 * s + wave2);
  ctx.stroke();
  ctx.lineWidth = 5 * s;
  ctx.beginPath();
  ctx.moveTo(x - 4 * s, y + 10 * s);
  ctx.quadraticCurveTo(x - 30 * s, y + 16 * s + wave2, x - 52 * s, y + 30 * s + wave);
  ctx.stroke();
}

// --- projectiles, particles, numbers --------------------------------------
export function drawProjectiles(ctx, list) {
  for (const p of list) {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 2.4);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.35, p.color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 2.4, 0, TAU); ctx.fill();
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 0.8, 0, TAU); ctx.fill();
    ctx.strokeStyle = p.glow;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x - p.dir * p.radius * 2.6, p.y); ctx.lineTo(p.x - p.dir * p.radius * 0.6, p.y); ctx.stroke();
  }
}

export function drawParticles(ctx, list) {
  for (const p of list) {
    const k = p.life / p.maxLife;
    ctx.globalAlpha = Math.max(0, k);
    if (p.kind === "spark") {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
      ctx.stroke();
    } else if (p.kind === "ember" || p.kind === "dust") {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * k + 0.6, 0, TAU); ctx.fill();
    } else if (p.kind === "ring") {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3 * k + 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - k), 0, TAU); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawDamageNumbers(ctx, list) {
  ctx.textAlign = "center";
  for (const n of list) {
    const k = n.life / n.maxLife;
    ctx.globalAlpha = Math.min(1, k * 2);
    ctx.font = `900 ${n.big ? 44 : 28}px Arial, sans-serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(20,8,4,0.9)";
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;
}

// --- HUD ------------------------------------------------------------------
export function drawHUD(ctx, m) {
  const barW = 470, barH = 26, y = 26;
  // Player 1 bar (drains from the right) and player 2 bar.
  drawHealthBar(ctx, 52, y, barW, barH, m.p1.hp / 100, m.p1.ghostHp / 100, false, "#ffb347", m.p1);
  drawHealthBar(ctx, VIEW_W - 52 - barW, y, barW, barH, m.p2.hp / 100, m.p2.ghostHp / 100, true, "#57c8ff", m.p2);

  // Names + round pips.
  ctx.textAlign = "left";
  ctx.font = "900 26px Arial, sans-serif";
  ctx.lineWidth = 5; ctx.strokeStyle = "rgba(20,8,4,0.9)";
  ctx.strokeText("KIRA", 56, y + barH + 28);
  ctx.fillStyle = "#ffd9a0"; ctx.fillText("KIRA", 56, y + barH + 28);
  ctx.textAlign = "right";
  ctx.strokeText("NOKO", VIEW_W - 56, y + barH + 28);
  ctx.fillStyle = "#bfe9ff"; ctx.fillText("NOKO", VIEW_W - 56, y + barH + 28);
  drawPips(ctx, 56, y + barH + 42, m.p1.roundsWon, "#ffd23e");
  drawPips(ctx, VIEW_W - 56, y + barH + 42, m.p2.roundsWon, "#37d0c4");

  // Timer in the middle.
  ctx.fillStyle = "#241433";
  ctx.strokeStyle = "#ffb347";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(VIEW_W / 2, y + 22, 30, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 30px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(String(Math.max(0, Math.ceil(m.timer))), VIEW_W / 2, y + 33);

  // Special meters, bottom corners.
  drawMeter(ctx, 52, VIEW_H - 58, 300, 16, m.p1.meter / 100, "#ff7a2a", "FOXFIRE — H");
  drawMeter(ctx, VIEW_W - 52 - 300, VIEW_H - 58, 300, 16, m.p2.meter / 100, "#35c8ff", "TIDE SURGE — ;");

  // Controls hint during the intro.
  if (m.phase === "title" || m.phase === "intro") {
    ctx.font = "600 17px Arial, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.textAlign = "center";
    ctx.fillText("P1: A/D gerak · W lompat · S block · F pukul · G tendang · H spesial", VIEW_W / 2, VIEW_H - 92);
    ctx.fillText("P2: ←/→ gerak · ↑ lompat · ↓ block · K pukul · L tendang · ; spesial", VIEW_W / 2, VIEW_H - 66);
  }
}

function drawHealthBar(ctx, x, y, w, h, hp, ghost, flip, color, f) {
  ctx.fillStyle = "rgba(10,4,20,0.72)";
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 6); ctx.fill();
  // Ghost (recent damage) trails behind the real bar.
  ctx.fillStyle = "#ffffff";
  const gx = flip ? x + w * (1 - ghost) : x;
  ctx.fillRect(gx, y, w * ghost, h);
  ctx.fillStyle = color;
  const fx = flip ? x + w * (1 - hp) : x;
  ctx.fillRect(fx, y, w * hp, h);
  // Segment ticks.
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  for (let i = 1; i < 10; i++) ctx.fillRect(x + (w / 10) * i, y, 2, h);
  if (f.flashT > 0) {
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 3;
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 6); ctx.stroke();
  }
}

function drawPips(ctx, x, y, won, color) {
  for (let i = 0; i < 2; i++) {
    ctx.beginPath(); ctx.arc(x + i * 22, y, 7, 0, TAU);
    ctx.fillStyle = i < won ? color : "rgba(255,255,255,0.22)";
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 2; ctx.stroke();
  }
}

function drawMeter(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = "rgba(10,4,20,0.72)";
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 5); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) { rr(ctx, x, y, Math.max(8, w * frac), h, 4); ctx.fill(); }
  if (frac >= 0.5) {
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
    rr(ctx, x - 3, y - 3, w + 6, h + 6, 5); ctx.stroke();
  }
  ctx.font = "700 13px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillText(label, x, y - 6);
}

// --- banners ---------------------------------------------------------------
export function drawBanner(ctx, text, sub, scale, color) {
  if (!text) return;
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = "center";
  ctx.font = "900 92px Arial, sans-serif";
  ctx.lineWidth = 12;
  ctx.strokeStyle = "rgba(20,6,2,0.85)";
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = "700 26px Arial, sans-serif";
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 48);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(sub, 0, 48);
  }
  ctx.restore();
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = "rgba(12,4,28,0.45)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = "center";
  const bob = Math.sin(time * 0.05) * 6;
  ctx.font = "900 96px Arial, sans-serif";
  ctx.lineWidth = 14;
  ctx.strokeStyle = "rgba(20,6,2,0.9)";
  ctx.strokeText("EMBER CLASH", VIEW_W / 2, 240 + bob);
  const grad = ctx.createLinearGradient(0, 160, 0, 250);
  grad.addColorStop(0, "#ffd23e");
  grad.addColorStop(0.5, "#ff7a2a");
  grad.addColorStop(1, "#e8532f");
  ctx.fillStyle = grad;
  ctx.fillText("EMBER CLASH", VIEW_W / 2, 240 + bob);
  ctx.font = "700 30px Arial, sans-serif";
  ctx.lineWidth = 6;
  ctx.strokeText("KIRA the Ember Fox  vs  NOKO the Tide Heron", VIEW_W / 2, 292 + bob);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("KIRA the Ember Fox  vs  NOKO the Tide Heron", VIEW_W / 2, 292 + bob);
  ctx.font = "700 26px Arial, sans-serif";
  ctx.fillStyle = Math.sin(time * 0.12) > 0 ? "#ffffff" : "#ffd23e";
  ctx.fillText("Tekan ENTER untuk bertarung  ·  Best of 3  ·  60 detik per ronde", VIEW_W / 2, 380);
  ctx.font = "600 18px Arial, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillText("Dua pemain, satu keyboard — game orisinal, semua gambar dan suara dibuat di dalam kode", VIEW_W / 2, 430);
}
