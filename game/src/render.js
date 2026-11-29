'use strict';
/* Ember Clash — cel-shaded anime rendering.
   Fighters are drawn from joint poses: thick dark outlines, flat base
   colour plus one hard shadow tone, layered anime hair, detailed
   costumes, expressive faces. HUD, slash effects, particles and banners
   follow the same loud, high-contrast style. */

const OUTLINE = '#160d12';

function drawLimb(ctx, x1, y1, x2, y2, w1, w2, color, dark) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len, py = dx / len;
  ctx.beginPath();
  ctx.moveTo(x1 + px * w1 / 2, y1 + py * w1 / 2);
  ctx.lineTo(x2 + px * w2 / 2, y2 + py * w2 / 2);
  ctx.lineTo(x2 - px * w2 / 2, y2 - py * w2 / 2);
  ctx.lineTo(x1 - px * w1 / 2, y1 - py * w1 / 2);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  /* cel shadow on the far side of the limb */
  ctx.strokeStyle = dark;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(3, w2 * 0.42);
  ctx.beginPath();
  ctx.moveTo(x1 + px * w1 * 0.16, y1 + py * w1 * 0.16);
  ctx.lineTo(x2 + px * w2 * 0.16, y2 + py * w2 * 0.16);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawBoot(ctx, x, y, f, def, dark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(f, 1);
  ctx.beginPath();
  ctx.moveTo(-14, -10);
  ctx.quadraticCurveTo(5, -14, 24, -5);
  ctx.quadraticCurveTo(31, 0, 24, 5);
  ctx.lineTo(-16, 5);
  ctx.quadraticCurveTo(-21, -2, -14, -10);
  ctx.closePath();
  ctx.fillStyle = def.boots; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = OUTLINE; ctx.stroke();
  ctx.fillStyle = def.bootsDark;
  ctx.fillRect(-16, 1, 40, 3);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(2, -8, 6, 6);
  ctx.restore();
}

function drawGlove(ctx, x, y, def) {
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fillStyle = def.id === 'kira' ? '#7a1a0c' : '#0a5a6b';
  ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = OUTLINE; ctx.stroke();
  ctx.fillStyle = def.trim;
  ctx.fillRect(x - 8, y - 4, 6, 7);
}

/* ---- skeleton from a blended pose ---- */
function skeleton(f) {
  const p = f.pose;
  const dir = f.facing;
  const legU = 62, legL = 62, torsoL = 108;
  let hipY = -124 + p.crouch * 0.9;
  const hip = { x: 0, y: hipY };
  const leg = (hipA, kneeA) => {
    const kx = hip.x + Math.sin(hipA) * legU * dir;
    const ky = hip.y + Math.cos(hipA) * legU;
    const fx = kx + Math.sin(hipA - kneeA) * legL * dir;
    const fy = ky + Math.cos(hipA - kneeA) * legL;
    return { knee: { x: kx, y: ky }, foot: { x: fx, y: fy } };
  };
  const legF = leg(p.legF.hip, p.legF.knee);
  const legB = leg(p.legB.hip, p.legB.knee);
  if (f.onGround) {
    const low = Math.max(legF.foot.y, legB.foot.y);
    const dy = 0 - low;
    hip.y += dy;
    legF.knee.y += dy; legF.foot.y += dy;
    legB.knee.y += dy; legB.foot.y += dy;
  }
  const lean = p.lean;
  const shoulder = {
    x: hip.x + Math.sin(lean) * torsoL * dir,
    y: hip.y - Math.cos(lean) * torsoL,
  };
  const arm = (sh, el, front) => {
    const sx = shoulder.x + (front ? 10 : -10) * dir;
    const sy = shoulder.y + 4;
    const ex = sx + Math.sin(sh) * 48 * dir;
    const ey = sy + Math.cos(sh) * 48;
    const hx = ex + Math.sin(sh - el) * 44 * dir;
    const hy = ey + Math.cos(sh - el) * 44;
    return { shoulder: { x: sx, y: sy }, elbow: { x: ex, y: ey }, hand: { x: hx, y: hy } };
  };
  const armF = arm(p.armF.sh, p.armF.el, true);
  const armB = arm(p.armB.sh, p.armB.el, false);
  const headA = lean + p.head;
  const head = {
    x: shoulder.x + Math.sin(headA) * 36 * dir,
    y: shoulder.y - Math.cos(headA) * 36,
    r: 27,
  };
  return { hip, shoulder, legF, legB, armF, armB, head, lean };
}

function drawFighter(ctx, f, time) {
  const def = f.def;
  const dir = f.facing;
  /* ground shadow (world space, unscaled) */
  ctx.fillStyle = 'rgba(10, 4, 20, 0.45)';
  ctx.beginPath();
  ctx.ellipse(f.x, EMBER.GROUND_Y + 12, 102, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  /* fighters render 1.45x: big on screen, GGST-like presence */
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(EMBER.SCALE, EMBER.SCALE);

  if (f.state === 'ko') { drawKoBody(ctx, f, time); ctx.restore(); return; }

  const s = skeleton(f);
  const p = f.pose;
  const sway = Math.sin(time * 0.05 + f.x * 0.01) * 3;

  /* tail / scarf behind the body */
  if (def.id === 'kira') drawTail(ctx, s.hip.x, s.hip.y + 6, dir, time, def);
  else drawScarf(ctx, s.shoulder.x, s.shoulder.y + 6, dir, time, def);

  /* back leg + back arm (darker) */
  drawLimb(ctx, s.hip.x, s.hip.y, s.legB.knee.x, s.legB.knee.y, 31, 24, def.pantsDark, '#0a0714');
  drawLimb(ctx, s.legB.knee.x, s.legB.knee.y, s.legB.foot.x, s.legB.foot.y, 24, 18, def.pantsDark, '#0a0714');
  drawBoot(ctx, s.legB.foot.x, s.legB.foot.y, dir, def, true);
  drawLimb(ctx, s.armB.shoulder.x, s.armB.shoulder.y, s.armB.elbow.x, s.armB.elbow.y, 27, 21, def.topDark, '#3d0d06');
  drawLimb(ctx, s.armB.elbow.x, s.armB.elbow.y, s.armB.hand.x, s.armB.hand.y, 21, 16, def.skinShadow, '#8a5a34');
  drawGlove(ctx, s.armB.hand.x, s.armB.hand.y, def);

  drawTorso(ctx, s, f, def, dir);

  /* front leg + front arm */
  drawLimb(ctx, s.hip.x, s.hip.y, s.legF.knee.x, s.legF.knee.y, 33, 26, def.pants, def.pantsDark);
  drawLimb(ctx, s.legF.knee.x, s.legF.knee.y, s.legF.foot.x, s.legF.foot.y, 26, 19, def.pants, def.pantsDark);
  drawBoot(ctx, s.legF.foot.x, s.legF.foot.y, dir, def, false);
  drawLimb(ctx, s.armF.shoulder.x, s.armF.shoulder.y, s.armF.elbow.x, s.armF.elbow.y, 29, 23, def.top, def.topDark);
  drawLimb(ctx, s.armF.elbow.x, s.armF.elbow.y, s.armF.hand.x, s.armF.hand.y, 23, 17, def.skin, def.skinShadow);
  drawGlove(ctx, s.armF.hand.x, s.armF.hand.y, def);

  drawHead(ctx, s.head, f, def, dir, time, sway);

  if (f.flash > 0) {
    ctx.globalAlpha = f.flash / 10;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(s.head.x, s.head.y - 40, 95, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawTorso(ctx, s, f, def, dir) {
  const hip = s.hip, sh = s.shoulder;
  const wHip = 25, wSh = 38, wWaist = 21;
  const dx = sh.x - hip.x, dy = sh.y - hip.y;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len, py = dx / len;
  const wx = (hip.x + sh.x) / 2, wy = (hip.y + sh.y) / 2;
  /* curved silhouette: wide shoulders, pinched waist, hips */
  ctx.beginPath();
  ctx.moveTo(hip.x + px * wHip, hip.y + py * wHip);
  ctx.quadraticCurveTo(wx + px * wWaist, wy + py * wWaist, sh.x + px * wSh, sh.y + py * wSh);
  ctx.lineTo(sh.x - px * wSh, sh.y - py * wSh);
  ctx.quadraticCurveTo(wx - px * wWaist, wy - py * wWaist, hip.x - px * wHip, hip.y - py * wHip);
  ctx.closePath();
  ctx.fillStyle = def.top; ctx.fill();
  ctx.lineWidth = 4.5; ctx.strokeStyle = OUTLINE; ctx.stroke();
  /* cel shadow: thin hard band along the far side, waist to shoulder */
  ctx.beginPath();
  ctx.moveTo(wx - px * wWaist, wy - py * wWaist);
  ctx.lineTo(sh.x - px * wSh, sh.y - py * wSh);
  ctx.lineTo(sh.x - px * wSh * 0.68, sh.y - py * wSh * 0.68);
  ctx.lineTo(wx - px * wWaist * 0.68, wy - py * wWaist * 0.68);
  ctx.closePath();
  ctx.fillStyle = def.topDark; ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1;
  /* neck: skin quad from the shoulders toward the head */
  const upx = dx / len, upy = dy / len;
  ctx.beginPath();
  ctx.moveTo(sh.x + px * 11, sh.y + py * 11);
  ctx.lineTo(sh.x + upx * 22 + px * 11, sh.y + upy * 22 + py * 11);
  ctx.lineTo(sh.x + upx * 22 - px * 11, sh.y + upy * 22 - py * 11);
  ctx.lineTo(sh.x - px * 11, sh.y - py * 11);
  ctx.closePath();
  ctx.fillStyle = def.skin; ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = OUTLINE; ctx.stroke();
  /* V-neck opening: skin triangle at the collar, breaks the flat jacket */
  ctx.beginPath();
  ctx.moveTo(sh.x + px * 15, sh.y + py * 15);
  ctx.lineTo(sh.x - px * 15, sh.y - py * 15);
  ctx.lineTo(sh.x - upx * 32, sh.y - upy * 32);
  ctx.closePath();
  ctx.fillStyle = def.skin; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = OUTLINE; ctx.stroke();
  /* jacket lapels: diagonal trim from collar to waist */
  ctx.strokeStyle = def.trim; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sh.x + px * 20, sh.y + py * 20);
  ctx.lineTo(wx + px * 6, wy + py * 6);
  ctx.moveTo(sh.x - px * 20, sh.y - py * 20);
  ctx.lineTo(wx - px * 6, wy - py * 6);
  ctx.stroke();
  /* buttons down the front */
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < 2; i++) {
    const bx = lerp(sh.x, wx, 0.35 + i * 0.3);
    const by = lerp(sh.y, wy, 0.35 + i * 0.3);
    ctx.beginPath(); ctx.arc(bx, by, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = OUTLINE; ctx.stroke();
  }
  /* belt + buckle at the waist */
  ctx.save();
  ctx.translate(wx, wy); ctx.rotate(Math.atan2(dy, dx) + Math.PI / 2);
  ctx.fillStyle = '#241a2e'; ctx.fillRect(-wWaist - 2, -7, (wWaist + 2) * 2, 13);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-8, -6, 16, 11);
  ctx.fillStyle = '#241a2e'; ctx.fillRect(-4, -2, 8, 4);
  ctx.restore();
  /* chest trim + emblem */
  ctx.strokeStyle = def.trim; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sh.x - px * wSh * 0.55, sh.y - py * wSh * 0.55);
  ctx.lineTo(wx + px * wWaist * 0.1, wy + py * wWaist * 0.1);
  ctx.stroke();
  ctx.fillStyle = def.trim;
  const ex = (sh.x + wx) / 2 + px * 8, ey = (sh.y + wy) / 2;
  if (def.id === 'kira') {
    ctx.beginPath();
    ctx.moveTo(ex, ey - 9);
    ctx.quadraticCurveTo(ex + 8, ey + 2, ex, ey + 9);
    ctx.quadraticCurveTo(ex - 8, ey + 2, ex, ey - 9);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(ex - 9, ey - 3);
    ctx.quadraticCurveTo(ex, ey - 10, ex + 9, ey - 3);
    ctx.quadraticCurveTo(ex, ey + 8, ex - 9, ey - 3);
    ctx.fill();
  }
  /* fur collar for Kira, scarf knot for Noko */
  if (def.id === 'kira') {
    ctx.fillStyle = '#ffe9c4';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(sh.x + i * 13 * dir - px * 4, sh.y + 8 + Math.abs(i) * 3, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = OUTLINE; ctx.stroke();
    }
  } else {
    ctx.fillStyle = def.accentLight;
    ctx.beginPath();
    ctx.arc(sh.x - px * 10, sh.y + 10, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = OUTLINE; ctx.stroke();
  }
}

function drawTail(ctx, x, y, dir, time, def) {
  const w = Math.sin(time * 0.06) * 6;
  /* bushy tail: fat teardrop curving down and back, cream tip */
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.quadraticCurveTo(x - dir * 42, y - 48 + w, x - dir * 90, y - 46 + w);
  ctx.quadraticCurveTo(x - dir * 108, y - 30 + w, x - dir * 88, y - 4 + w);
  ctx.quadraticCurveTo(x - dir * 52, y + 18 + w, x, y + 12);
  ctx.closePath();
  ctx.fillStyle = def.hair; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = OUTLINE; ctx.stroke();
  ctx.fillStyle = '#ffe9c4';
  ctx.beginPath();
  ctx.ellipse(x - dir * 84, y - 28 + w, 22, 15, -0.35 * dir, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = OUTLINE; ctx.stroke();
}

function drawScarf(ctx, x, y, dir, time, def) {
  const segs = 5;
  let px0 = x - dir * 6, py0 = y;
  ctx.lineWidth = 16; ctx.strokeStyle = OUTLINE; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px0, py0);
  const pts = [{ x: px0, y: py0 }];
  for (let i = 1; i <= segs; i++) {
    const nx = px0 - dir * 22;
    const ny = py0 + 10 + Math.sin(time * 0.09 + i * 1.2) * 7;
    pts.push({ x: nx, y: ny }); px0 = nx; py0 = ny;
  }
  for (let i = 0; i < pts.length - 1; i++) {
    ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[i + 1].x, pts[i + 1].y); ctx.stroke();
  }
  ctx.lineWidth = 10; ctx.strokeStyle = def.accentLight; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}

function drawHead(ctx, head, f, def, dir, time, sway) {
  const r = head.r;
  const hx = head.x, hy = head.y;
  /* hair back layer */
  ctx.fillStyle = def.hairDark;
  ctx.beginPath();
  ctx.moveTo(hx - r * 0.9 * dir, hy - r * 0.4);
  const spikes = def.id === 'kira'
    ? [[-1.15, -0.9], [-0.7, -1.5], [-0.1, -1.15], [0.45, -1.45], [0.95, -0.9]]
    : [[-1.2, -0.7], [-0.85, -1.35], [-0.3, -1.05], [0.3, -1.5], [0.85, -1.0]];
  for (const [sx, sy] of spikes) {
    ctx.lineTo(hx + sx * r * dir + sway * 0.3, hy + sy * r);
    ctx.lineTo(hx + (sx + 0.28) * r * dir, hy - r * 0.55);
  }
  ctx.lineTo(hx + r * 0.9 * dir, hy - r * 0.2);
  ctx.lineTo(hx + r * 0.7 * dir, hy + r * 0.6);
  ctx.lineTo(hx - r * 0.7 * dir, hy + r * 0.6);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = OUTLINE; ctx.stroke();
  /* face */
  ctx.beginPath();
  ctx.moveTo(hx - r * 0.85, hy - r * 0.25);
  ctx.quadraticCurveTo(hx - r * 0.95, hy - r * 0.95, hx, hy - r * 0.95);
  ctx.quadraticCurveTo(hx + r * 0.95, hy - r * 0.95, hx + r * 0.85 * dir, hy - r * 0.1);
  ctx.quadraticCurveTo(hx + r * 0.55 * dir, hy + r * 0.75, hx + r * 0.1 * dir, hy + r * 0.95);
  ctx.quadraticCurveTo(hx - r * 0.45, hy + r * 0.85, hx - r * 0.85, hy - r * 0.25);
  ctx.closePath();
  ctx.fillStyle = def.skin; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = OUTLINE; ctx.stroke();
  /* cel shade on the far cheek */
  ctx.fillStyle = def.skinShadow; ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.ellipse(hx - dir * r * 0.45, hy + r * 0.3, r * 0.3, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.globalAlpha = 1;
  /* eye */
  const ex = hx + dir * r * 0.34, ey = hy - r * 0.08;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(ex, ey, 8.5, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = OUTLINE; ctx.stroke();
  ctx.fillStyle = def.eye;
  ctx.beginPath(); ctx.arc(ex + dir * 2, ey + 1, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#160d12';
  ctx.beginPath(); ctx.arc(ex + dir * 2, ey + 1, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ex + dir * 4, ey - 3, 2, 0, Math.PI * 2); ctx.fill();
  /* upper lash + brow */
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ex - 8, ey - 9);
  ctx.quadraticCurveTo(ex + 2, ey - 14, ex + 9, ey - 7);
  ctx.stroke();
  const attacking = f.state === 'punch' || f.state === 'kick' || f.state === 'special';
  ctx.beginPath();
  ctx.moveTo(ex - 9, ey - 20);
  ctx.lineTo(ex + 9, ey - (attacking ? 24 : 19));
  ctx.stroke();
  /* far eye hint */
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(hx - dir * r * 0.42, hy - r * 0.12);
  ctx.lineTo(hx - dir * r * 0.28, hy - r * 0.08);
  ctx.stroke();
  /* nose + mouth */
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(hx + dir * r * 0.72, hy + r * 0.12);
  ctx.lineTo(hx + dir * r * 0.6, hy + r * 0.26);
  ctx.stroke();
  if (attacking || f.state === 'win') {
    ctx.fillStyle = '#5e1a12';
    ctx.beginPath(); ctx.ellipse(hx + dir * r * 0.3, hy + r * 0.48, 6, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = OUTLINE; ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(hx + dir * r * 0.08, hy + r * 0.5);
    ctx.quadraticCurveTo(hx + dir * r * 0.32, hy + r * 0.58, hx + dir * r * 0.52, hy + r * 0.46);
    ctx.stroke();
  }
  /* blush */
  ctx.fillStyle = 'rgba(255, 110, 130, 0.4)';
  ctx.beginPath(); ctx.ellipse(hx + dir * r * 0.5, hy + r * 0.28, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
  /* hair front layer */
  ctx.fillStyle = def.hair;
  ctx.beginPath();
  ctx.moveTo(hx - r * 0.95, hy - r * 0.3);
  ctx.quadraticCurveTo(hx - r * 0.9, hy - r * 1.15, hx - r * 0.2, hy - r * 1.05);
  ctx.lineTo(hx + r * 0.1, hy - r * 0.55);
  ctx.lineTo(hx + r * 0.45, hy - r * 1.0);
  ctx.lineTo(hx + r * 0.6, hy - r * 0.5);
  ctx.lineTo(hx + r * 0.95, hy - r * 0.75);
  ctx.lineTo(hx + r * 0.95, hy - r * 0.15);
  ctx.lineTo(hx + r * 0.6, hy - r * 0.35);
  ctx.lineTo(hx + r * 0.2, hy - r * 0.5);
  ctx.lineTo(hx - r * 0.3, hy - r * 0.42);
  ctx.lineTo(hx - r * 0.6, hy - r * 0.2);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = OUTLINE; ctx.stroke();
  /* hair highlight strands */
  ctx.strokeStyle = def.hairLight; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - r * 0.5, hy - r * 0.95); ctx.lineTo(hx - r * 0.1, hy - r * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hx + r * 0.1, hy - r * 0.95); ctx.lineTo(hx + r * 0.45, hy - r * 0.55); ctx.stroke();
  /* fox ears / heron crest */
  if (def.id === 'kira') {
    for (const sgn of [-1, 1]) {
      const bx = hx + sgn * r * 0.45, by = hy - r * 0.85;
      ctx.fillStyle = def.hair;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by + 6);
      ctx.lineTo(bx + (sgn * 4), by - 26);
      ctx.lineTo(bx + 11, by + 4);
      ctx.closePath(); ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = OUTLINE; ctx.stroke();
      ctx.fillStyle = '#ff9db0';
      ctx.beginPath();
      ctx.moveTo(bx - 4, by + 2);
      ctx.lineTo(bx + sgn * 4, by - 14);
      ctx.lineTo(bx + 6, by + 2);
      ctx.closePath(); ctx.fill();
    }
    /* headband with flowing tails */
    ctx.strokeStyle = '#7a1a0c'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(hx - r * 0.9, hy - r * 0.55); ctx.lineTo(hx + r * 0.9, hy - r * 0.5); ctx.stroke();
    ctx.strokeStyle = '#c22e05'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hx - dir * r * 0.85, hy - r * 0.5);
    ctx.quadraticCurveTo(hx - dir * r * 1.6, hy - r * 0.2 + sway, hx - dir * r * 2.1, hy + r * 0.3 + sway);
    ctx.stroke();
  } else {
    /* tall crest feathers */
    for (let i = 0; i < 3; i++) {
      const bx = hx - r * 0.3 + i * r * 0.3;
      const hgt = 34 - i * 4;
      ctx.fillStyle = i === 1 ? def.accentLight : def.hair;
      ctx.beginPath();
      ctx.moveTo(bx - 6, hy - r * 0.9);
      ctx.quadraticCurveTo(bx - 4 + sway * 0.4, hy - r * 0.9 - hgt, bx + 2, hy - r * 0.9 - hgt - 6);
      ctx.quadraticCurveTo(bx + 8, hy - r * 0.9 - hgt * 0.5, bx + 6, hy - r * 0.9);
      ctx.closePath(); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = OUTLINE; ctx.stroke();
    }
  }
}

function drawKoBody(ctx, f, time) {
  const def = f.def;
  const dir = f.facing;
  /* lying flat in local space: feet origin, body along the ground */
  ctx.save();
  ctx.translate(0, -26);
  ctx.scale(dir, 1);
  ctx.fillStyle = def.top;
  ctx.beginPath();
  ctx.ellipse(0, 0, 66, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4.5; ctx.strokeStyle = OUTLINE; ctx.stroke();
  ctx.fillStyle = def.topDark; ctx.globalAlpha = 0.7;
  ctx.beginPath(); ctx.ellipse(-8, 7, 50, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = def.pants;
  ctx.beginPath(); ctx.ellipse(-92, 4, 44, 15, 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = OUTLINE; ctx.stroke();
  drawBoot(ctx, -138, 10, -1, def, false);
  ctx.fillStyle = def.skin;
  ctx.beginPath(); ctx.arc(96, -6, 25, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = OUTLINE; ctx.stroke();
  /* dizzy X eyes */
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(88, -14); ctx.lineTo(98, -4); ctx.moveTo(98, -14); ctx.lineTo(88, -4);
  ctx.stroke();
  /* hair */
  ctx.fillStyle = def.hair;
  ctx.beginPath();
  ctx.moveTo(76, -22);
  ctx.lineTo(84, -44); ctx.lineTo(94, -26); ctx.lineTo(104, -46); ctx.lineTo(112, -24);
  ctx.lineTo(122, -14); ctx.lineTo(76, -10);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = OUTLINE; ctx.stroke();
  ctx.restore();
  /* circling stars, local space around the head */
  for (let i = 0; i < 3; i++) {
    const a = time * 0.06 + (i / 3) * Math.PI * 2;
    const sx = dir * 96 + Math.cos(a) * 30;
    const sy = -90 + Math.sin(a) * 12;
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const aa = -Math.PI / 2 + (k / 5) * Math.PI * 2;
      const r1 = k % 2 === 0 ? 9 : 4;
      const px2 = sx + Math.cos(aa) * r1, py2 = sy + Math.sin(aa) * r1;
      if (k === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
    }
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = OUTLINE; ctx.stroke();
  }
}

/* ---- HUD: GGST-style portraits, health, timer, Tension ---- */
function drawPortrait(ctx, def, x, y, flip) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(104, 0); ctx.lineTo(92, 96); ctx.lineTo(-12, 96);
  ctx.closePath();
  ctx.fillStyle = '#160d24'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = def.accent; ctx.stroke();
  /* white slanted edge for style (drawn before clipping) */
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-12, 96); ctx.lineTo(0, 0); ctx.stroke();
  /* clip to the frame again (fresh path — a stroke above replaced it) */
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(104, 0); ctx.lineTo(92, 96); ctx.lineTo(-12, 96);
  ctx.closePath();
  ctx.clip();
  /* bust: shoulders, neck, head */
  ctx.fillStyle = def.top;
  ctx.beginPath();
  ctx.moveTo(8, 96); ctx.lineTo(30, 58); ctx.lineTo(74, 58); ctx.lineTo(96, 96);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = def.trim;
  ctx.fillRect(44, 58, 16, 6);
  ctx.fillStyle = def.skin;
  ctx.fillRect(44, 46, 16, 16);
  ctx.beginPath(); ctx.arc(52, 36, 23, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = OUTLINE; ctx.stroke();
  /* hair: tall spiky cap with highlight */
  ctx.fillStyle = def.hair;
  ctx.beginPath();
  ctx.moveTo(28, 38);
  ctx.quadraticCurveTo(26, 6, 52, 6);
  ctx.quadraticCurveTo(78, 6, 76, 38);
  ctx.lineTo(68, 26); ctx.lineTo(60, 36); ctx.lineTo(52, 24);
  ctx.lineTo(44, 36); ctx.lineTo(36, 26);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = OUTLINE; ctx.stroke();
  ctx.strokeStyle = def.hairLight; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(40, 14); ctx.lineTo(48, 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(58, 12); ctx.lineTo(64, 22); ctx.stroke();
  /* fox ears / crest */
  if (def.id === 'kira') {
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.moveTo(36, 12); ctx.lineTo(40, -8); ctx.lineTo(48, 10); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(58, 10); ctx.lineTo(64, -8); ctx.lineTo(70, 12); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = OUTLINE; ctx.stroke();
  } else {
    ctx.fillStyle = def.accentLight;
    ctx.beginPath();
    ctx.moveTo(46, 8); ctx.lineTo(52, -12); ctx.lineTo(58, 8); ctx.closePath(); ctx.fill();
  }
  /* eyes: two, with lashes and brows */
  for (const ex of [42, 62]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(ex, 36, 5, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.eye;
    ctx.beginPath(); ctx.arc(ex + 1, 37, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#160d12';
    ctx.beginPath(); ctx.arc(ex + 1, 37, 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(36, 27); ctx.lineTo(48, 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(56, 26); ctx.lineTo(68, 27); ctx.stroke();
  /* mouth + blush */
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(48, 50); ctx.quadraticCurveTo(52, 53, 56, 50); ctx.stroke();
  ctx.fillStyle = 'rgba(255, 110, 130, 0.45)';
  ctx.beginPath(); ctx.ellipse(40, 45, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(64, 45, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function healthBar(ctx, x, y, w, frac, ghostFrac, color, flip) {
  ctx.save();
  if (flip) { ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.translate(-x, -y); }
  ctx.fillStyle = 'rgba(8, 3, 16, 0.85)';
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 10, y + 22); ctx.lineTo(x, y + 22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff2e4d';
  const gw = w * clamp(ghostFrac, 0, 1);
  ctx.fillRect(x + 4, y + 4, gw - 8, 14);
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, '#ffe14d');
  g.addColorStop(0.55, color);
  g.addColorStop(1, '#ff2e4d');
  ctx.fillStyle = g;
  ctx.fillRect(x + 4, y + 4, Math.max(0, w * clamp(frac, 0, 1)) - 8, 14);
  ctx.strokeStyle = '#f4ead8'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 10, y + 22); ctx.lineTo(x, y + 22);
  ctx.closePath(); ctx.stroke();
  ctx.restore();
}

function drawHUD(ctx, game) {
  const p1 = game.p1, p2 = game.p2;
  drawPortrait(ctx, p1.def, 24, 18, false);
  drawPortrait(ctx, p2.def, 1152, 18, true);
  healthBar(ctx, 140, 26, 430, p1.hp / 100, p1.dispHp / 100, '#ff7a1e', false);
  healthBar(ctx, 710, 26, 430, p2.hp / 100, p2.dispHp / 100, '#2fd8ef', true);
  /* names */
  ctx.font = 'italic 900 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9b0';
  ctx.fillText('KIRA', 140, 78);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#b8f6ff';
  ctx.fillText('NOKO', 1035, 78);
  ctx.textAlign = 'center';
  /* timer */
  ctx.fillStyle = '#160d24';
  ctx.beginPath(); ctx.arc(640, 44, 34, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffd166'; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), 640, 55);
  /* round pips */
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = p1.wins > i ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(160 + i * 24, 88, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#160d24'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = p2.wins > i ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1024 - i * 24, 88, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#160d24'; ctx.lineWidth = 2; ctx.stroke();
  }
  /* Tension meters */
  tensionBar(ctx, 40, 668, 300, p1.meter / 100, p1.def.meter, 'FOXFIRE — H', false);
  tensionBar(ctx, 940, 668, 300, p2.meter / 100, p2.def.meter, 'TIDE SURGE — ;', true);
}

function tensionBar(ctx, x, y, w, frac, color, label, flip) {
  ctx.font = '900 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillStyle = frac >= 0.5 ? color : '#cbb8e8';
  ctx.fillText(label, flip ? x + w : x, y - 6);
  ctx.fillStyle = 'rgba(8, 3, 16, 0.85)';
  ctx.fillRect(x, y, w, 16);
  ctx.strokeStyle = '#f4ead8'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 16);
  const fw = w * clamp(frac, 0, 1);
  if (fw > 0) {
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, color);
    g.addColorStop(1, color);
    ctx.fillStyle = g;
    ctx.fillRect(x + 2, y + 2, Math.max(0, fw - 4), 12);
    if (frac >= 0.5) {
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(GameTime.now * 0.25);
      ctx.shadowColor = color; ctx.shadowBlur = 14;
      ctx.fillRect(x + 2, y + 2, Math.max(0, fw - 4), 12);
      ctx.restore();
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 1; i < 4; i++) ctx.fillRect(x + (w / 4) * i, y + 2, 2, 12);
}

/* ---- projectiles, particles, slash arcs, banners ---- */
function drawProjectiles(ctx, list) {
  for (const pr of list) {
    if (pr.kind === 'kira') {
      const g = ctx.createRadialGradient(pr.x, pr.y, 4, pr.x, pr.y, 42);
      g.addColorStop(0, '#fff3c4');
      g.addColorStop(0.45, '#ff8a2a');
      g.addColorStop(1, 'rgba(255, 60, 10, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#160d12'; ctx.lineWidth = 5; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(pr.x + 18 * pr.dir, pr.y - 12);
      ctx.quadraticCurveTo(pr.x + 34 * pr.dir, pr.y, pr.x + 18 * pr.dir, pr.y + 12);
      ctx.quadraticCurveTo(pr.x + 4 * pr.dir, pr.y, pr.x + 18 * pr.dir, pr.y - 12);
      ctx.fill();
      ctx.fillStyle = '#ff5a1e';
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(pr.x - 3 * pr.dir, pr.y - 3, 6, 0, Math.PI * 2); ctx.fill();
    } else {
      const g = ctx.createRadialGradient(pr.x, pr.y, 4, pr.x, pr.y, 44);
      g.addColorStop(0, '#eafcff');
      g.addColorStop(0.45, '#19c3d6');
      g.addColorStop(1, 'rgba(10, 90, 140, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 44, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0d2b3d'; ctx.lineWidth = 5; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#b8f6ff'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(pr.x - 26 + i * 14, pr.y - 14 + i * 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawParticles(ctx, list) {
  for (const pt of list) {
    ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
    if (pt.kind === 'spark') {
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    } else if (pt.kind === 'dust') {
      ctx.fillStyle = 'rgba(200, 180, 220, 0.5)';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    } else if (pt.kind === 'line') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - pt.vx * 3, pt.y - pt.vy * 3);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawSlashes(ctx, list) {
  for (const s of list) {
    const t = 1 - s.life / s.max;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.globalAlpha = 1 - t;
    const g = ctx.createLinearGradient(-90, 0, 90, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(1, s.color);
    ctx.strokeStyle = g;
    ctx.lineWidth = 22 * (1 - t * 0.6);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 150, -0.9 - t * 0.5, 0.9 - t * 0.2);
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.strokeStyle = s.color;
    ctx.beginPath();
    ctx.arc(0, 0, 128, -0.7 - t * 0.5, 0.7 - t * 0.2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawDamageNumbers(ctx, list) {
  ctx.textAlign = 'center';
  for (const d of list) {
    const t = 1 - d.life / d.max;
    ctx.globalAlpha = 1 - t * t;
    ctx.font = `900 ${d.big ? 40 : 30}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.lineWidth = 6; ctx.strokeStyle = '#160d12';
    ctx.strokeText(String(d.text), d.x, d.y - t * 46);
    ctx.fillStyle = d.big ? '#ffd23e' : '#ffffff';
    ctx.fillText(String(d.text), d.x, d.y - t * 46);
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, b, time) {
  if (!b) return;
  const t = b.t / b.dur;
  const scale = t < 0.15 ? easeOut(t / 0.15) : t > 0.8 ? 1 + (t - 0.8) * 0.4 : 1;
  const alpha = t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.rotate(-0.03);
  ctx.textAlign = 'center';
  ctx.font = 'italic 900 110px "Trebuchet MS", Verdana, sans-serif';
  const g = ctx.createLinearGradient(0, -70, 0, 30);
  if (b.color === 'ko') { g.addColorStop(0, '#ffe14d'); g.addColorStop(0.5, '#ff5a1e'); g.addColorStop(1, '#c22e05'); }
  else if (b.color === 'counter') { g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#ffb347'); g.addColorStop(1, '#ff2e4d'); }
  else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ffd166'); }
  ctx.lineWidth = 14; ctx.strokeStyle = '#160d12';
  ctx.strokeText(b.text, 0, 0);
  ctx.fillStyle = g;
  ctx.fillText(b.text, 0, 0);
  if (b.sub) {
    ctx.font = '900 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.lineWidth = 7; ctx.strokeStyle = '#160d12';
    ctx.strokeText(b.sub, 0, 52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(b.sub, 0, 52);
  }
  ctx.restore();
}
