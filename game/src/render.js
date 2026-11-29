// Ember Clash v4 — every pixel on the canvas. Stage photo, trimmed
// sprite poses, GG-style HUD (round portraits, angled health bars,
// centre timer medallion, Tension meters), slash arcs, sparks, floating
// damage numbers and the big slanted banners.
//
// Banners sit high and short: they never cover a fighter's face the way
// a centre-screen block would — the COUNTER callout rides under the
// timer, K.O. spans the upper third only.

import { VIEW_W, VIEW_H, GROUND_Y, MAX_HP, MAX_METER } from './config.js';
import { drawPose, drawPoseLifted } from './sprites.js';
import { poseFor } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Angled (parallelogram) health bar, GG-style: the outer frame is dark
// steel, the ghost bar is pale red and lags behind the live bar.
function healthBar(ctx, x, y, w, h, frac, ghostFrac, flip, color) {
  const slant = 14;
  ctx.save();
  ctx.beginPath();
  if (!flip) {
    ctx.moveTo(x + slant, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - slant, y + h);
    ctx.lineTo(x, y + h);
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x + w - slant, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + slant, y + h);
  }
  ctx.closePath();
  ctx.fillStyle = '#0c0a12';
  ctx.fill();
  ctx.clip();
  const inner = (f) => Math.max(0, Math.min(1, f));
  // Ghost (damage just taken) drains slowly towards the live value.
  ctx.fillStyle = '#e8b7a0';
  const gw = w * inner(ghostFrac);
  if (!flip) ctx.fillRect(x + slant, y + 2, gw, h - 4);
  else ctx.fillRect(x + w - slant - gw, y + 2, gw, h - 4);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#ffe14d');
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, '#ff2e4d');
  ctx.fillStyle = grad;
  const lw = w * inner(frac);
  if (!flip) ctx.fillRect(x + slant, y + 2, lw, h - 4);
  else ctx.fillRect(x + w - slant - lw, y + 2, lw, h - 4);
  // Gloss line.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  if (!flip) ctx.fillRect(x + slant, y + 2, lw, 4);
  else ctx.fillRect(x + w - slant - lw, y + 2, lw, 4);
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function portrait(ctx, img, cx, cy, r, accent) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#1a1426';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.stroke();
}

function tensionBar(ctx, x, y, w, h, frac, flip, ready) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,8,16,0.75)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.clip();
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#0fd6c1');
  grad.addColorStop(0.6, '#4be38a');
  grad.addColorStop(1, ready ? '#ffe14d' : '#2fbf9a');
  ctx.fillStyle = grad;
  const fw = w * Math.max(0, Math.min(1, frac));
  if (!flip) ctx.fillRect(x, y, fw, h);
  else ctx.fillRect(x + w - fw, y, fw, h);
  ctx.restore();
  ctx.strokeStyle = ready ? '#ffe14d' : 'rgba(255,255,255,0.45)';
  ctx.lineWidth = ready ? 2.5 : 1.5;
  roundRect(ctx, x, y, w, h, 6);
  ctx.stroke();
  ctx.fillStyle = ready ? '#0d2b26' : '#cfe8e2';
  ctx.font = 'italic 900 13px Arial, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TENSION', flip ? x + w - 8 : x + 8, y + h / 2 + 0.5);
}

function bigBanner(ctx, text, sub, kind, t) {
  const cx = VIEW_W / 2;
  const pop = kind === 'ko' ? 1 + 0.25 * Math.max(0, Math.sin(Math.min(1, (130 - t) / 12) * Math.PI)) : 1;
  ctx.save();
  ctx.translate(cx, kind === 'ko' ? 250 : 205);
  ctx.rotate(-0.045);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 900 96px Arial, sans-serif';
  const grad = ctx.createLinearGradient(-360, 0, 360, 0);
  if (kind === 'ko') {
    grad.addColorStop(0, '#ff2e4d');
    grad.addColorStop(0.5, '#ffd23e');
    grad.addColorStop(1, '#ff2e4d');
  } else if (kind === 'win') {
    grad.addColorStop(0, '#ffe14d');
    grad.addColorStop(0.5, '#ffffff');
    grad.addColorStop(1, '#ffe14d');
  } else {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#ffd23e');
  }
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#12060a';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.strokeText(text, 0, 0);
  if (sub) {
    ctx.font = '700 22px Arial, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#12060a';
    ctx.strokeText(sub, 0, 66);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 0, 66);
  }
  ctx.restore();
}

function drawSlash(ctx, x, y, color, angle, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createLinearGradient(-size, 0, size, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.5, '#ffffff');
  grad.addColorStop(0.85, color);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-size, -size * 0.14);
  ctx.quadraticCurveTo(0, -size * 0.5, size, -size * 0.06);
  ctx.quadraticCurveTo(0, -size * 0.1, -size, size * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawProjectile(ctx, p, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const r = 34 + Math.sin(time / 90) * 4;
  const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, p.color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Swirl ring.
  ctx.strokeStyle = p.kind === 'fire' ? '#ffb347' : '#7fe3ff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.72, time / 160, time / 160 + Math.PI * 1.4);
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(sprites, stageImg) {
  const [kiraSprites, nokoSprites] = sprites;
  const ghost = [1, 1]; // ghost health fractions, drain towards live

  function drawStage(ctx) {
    ctx.drawImage(stageImg, 0, 0, VIEW_W, VIEW_H);
    // Warm sunset wash + vignette so the fighters read against the photo.
    const wash = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    wash.addColorStop(0, 'rgba(255,120,40,0.05)');
    wash.addColorStop(1, 'rgba(20,8,40,0.28)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const vg = ctx.createRadialGradient(
      VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42,
      VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95,
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  function drawFighter(ctx, match, i, time) {
    const f = match.fighters[i];
    const sprite = i === 0 ? kiraSprites : nokoSprites;
    // Soft contact shadow.
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 8, 95 - Math.min(50, f.lift * 0.35), 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const pose = poseFor(f);
    // Idle bob: a slow 2px breathing so the still poses feel alive.
    const bob = (f.state === 'idle' || f.state === 'block') ? Math.sin(time / 300 + i * 2) * 2.5 : 0;
    const alpha = f.state === 'hit' && Math.floor(time / 70) % 2 === 0 ? 0.75 : 1;
    // The KO pose lies flat and is very wide: draw it smaller so the
    // winner stays visible beside the fallen fighter.
    const scale = f.state === 'ko' ? 0.68 : 1;
    if (f.lift > 0) drawPoseLifted(ctx, sprite, pose, f.x, GROUND_Y + bob, f.lift, f.facingRight, scale, alpha);
    else drawPose(ctx, sprite, pose, f.x, GROUND_Y + bob, f.facingRight, scale, alpha);
  }

  function drawHud(ctx, match) {
    const [a, b] = match.fighters;
    // Ghost bars drain toward the live value.
    ghost[0] += (a.hp / MAX_HP - ghost[0]) * 0.03;
    ghost[1] += (b.hp / MAX_HP - ghost[1]) * 0.03;

    portrait(ctx, kiraSprites.portrait, 62, 58, 44, a.def.accent);
    portrait(ctx, nokoSprites.portrait, VIEW_W - 62, 58, 44, b.def.accent);

    ctx.textBaseline = 'alphabetic';
    ctx.font = 'italic 900 26px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#12060a';
    ctx.strokeText('KIRA', 116, 52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('KIRA', 116, 52);
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillStyle = '#ffd9b0';
    ctx.fillText('the Ember Fox', 117, 72);
    ctx.textAlign = 'right';
    ctx.font = 'italic 900 26px Arial, sans-serif';
    ctx.strokeText('NOKO', VIEW_W - 116, 52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('NOKO', VIEW_W - 116, 52);
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillStyle = '#bdefff';
    ctx.fillText('the Tide Heron', VIEW_W - 117, 72);

    healthBar(ctx, 116, 84, 400, 22, a.hp / MAX_HP, ghost[0], false, '#ff5a2a');
    healthBar(ctx, VIEW_W - 516, 84, 400, 22, b.hp / MAX_HP, ghost[1], true, '#19b8e6');

    // Round-win pips under each bar.
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(126 + i * 26, 122, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < a.roundsWon ? '#ffd23e' : 'rgba(0,0,0,0.55)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#12060a';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(VIEW_W - 126 - i * 26, 122, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < b.roundsWon ? '#ffd23e' : 'rgba(0,0,0,0.55)';
      ctx.fill();
      ctx.stroke();
    }

    // Timer medallion.
    ctx.save();
    ctx.translate(VIEW_W / 2, 66);
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fillStyle = '#12060a';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffd23e';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.ceil(match.timerFrames / 60)), 0, 2);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '700 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROUND ' + match.round, VIEW_W / 2, 122);

    // Tension meters along the bottom, GG-style.
    tensionBar(ctx, 40, VIEW_H - 44, 330, 20, a.meter / MAX_METER, false, a.meter >= 50);
    tensionBar(ctx, VIEW_W - 370, VIEW_H - 44, 330, 20, b.meter / MAX_METER, true, b.meter >= 50);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '700 12px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(a.meter >= 50 ? 'SPECIAL READY — press H' : 'meter builds as you fight', 40, VIEW_H - 52);
    ctx.textAlign = 'right';
    ctx.fillText(b.meter >= 50 ? 'SPECIAL READY — press ;' : '', VIEW_W - 40, VIEW_H - 52);
  }

  function drawEffects(ctx, match, time) {
    for (const p of match.projectiles) drawProjectile(ctx, p, time);
    for (const pt of match.particles) {
      const lifeFrac = pt.life / pt.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, lifeFrac * 1.4));
      if (pt.kind === 'slash') {
        drawSlash(ctx, pt.x, pt.y, pt.color, -0.6 + (1 - lifeFrac) * 1.2, 44 + lifeFrac * 18);
      } else if (pt.kind === 'guard') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 14 + (1 - lifeFrac) * 26, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * lifeFrac + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    for (const fl of match.floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life / 18));
      ctx.font = 'italic 900 ' + fl.size + 'px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#12060a';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }
  }

  function drawBanner(ctx, match) {
    const bn = match.banner;
    if (!bn || bn.t <= 0) return;
    if (bn.kind === 'counter') {
      ctx.save();
      ctx.translate(VIEW_W / 2, 172);
      ctx.rotate(-0.05);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 900 54px Arial, sans-serif';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#12060a';
      ctx.strokeText(bn.text, 0, 0);
      const grad = ctx.createLinearGradient(-160, 0, 160, 0);
      grad.addColorStop(0, '#ffd23e');
      grad.addColorStop(1, '#ff5a2a');
      ctx.fillStyle = grad;
      ctx.fillText(bn.text, 0, 0);
      ctx.restore();
      return;
    }
    bigBanner(ctx, bn.text, bn.sub, bn.kind, bn.t);
  }

  function drawTitle(ctx, time) {
    ctx.fillStyle = 'rgba(10,4,20,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.save();
    ctx.translate(VIEW_W / 2, 168);
    ctx.rotate(-0.03);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 900 118px Arial, sans-serif';
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#16030a';
    ctx.strokeText('EMBER CLASH', 0, 0);
    const grad = ctx.createLinearGradient(-380, 0, 380, 0);
    grad.addColorStop(0, '#ff7a1a');
    grad.addColorStop(0.5, '#ffd23e');
    grad.addColorStop(1, '#19b8e6');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', 0, 0);
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.font = '700 24px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Kira, the Ember Fox  —  versus  —  Noko, the Tide Heron', VIEW_W / 2, 258);
    ctx.font = '700 17px Arial, sans-serif';
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText('Best of 3 rounds  ·  60 seconds a round  ·  first to 2 round wins', VIEW_W / 2, 292);
    const blink = 0.78 + 0.22 * Math.sin(time / 260);
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.font = 'italic 900 30px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#12060a';
    ctx.strokeText('PRESS ENTER TO FIGHT', VIEW_W / 2, 348);
    ctx.fillText('PRESS ENTER TO FIGHT', VIEW_W / 2, 348);
    ctx.restore();
    ctx.font = '700 16px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H special (50 meter)', VIEW_W / 2, 640);
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; special (50 meter)', VIEW_W / 2, 666);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillText('M mute  ·  add ?demo=1 to the URL to watch the CPU play both sides', VIEW_W / 2, 694);
  }

  function render(ctx, match, mode, time) {
    ctx.save();
    if (match.shake > 0.4) {
      ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
    }
    drawStage(ctx);
    if (mode === 'title') {
      drawFighter(ctx, match, 0, time);
      drawFighter(ctx, match, 1, time);
      drawTitle(ctx, time);
    } else {
      drawFighter(ctx, match, 0, time);
      drawFighter(ctx, match, 1, time);
      drawEffects(ctx, match, time);
      drawHud(ctx, match);
      drawBanner(ctx, match);
    }
    ctx.restore();
  }

  return { render, drawTitle };
}
