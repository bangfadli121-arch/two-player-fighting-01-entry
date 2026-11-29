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

function tensionBar(ctx, x, y, w, h, frac, flip, ready, time) {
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
  // A full meter throbs gold so the player sees the special is ready.
  if (ready) {
    const pulse = 0.5 + 0.5 * Math.sin(time / 130);
    ctx.fillStyle = 'rgba(255,225,77,' + (0.12 + 0.22 * pulse).toFixed(3) + ')';
    if (!flip) ctx.fillRect(x, y, fw, h);
    else ctx.fillRect(x + w - fw, y, fw, h);
  }
  ctx.restore();
  // Blinking gold frame while the special is ready.
  const pulse = ready ? 0.5 + 0.5 * Math.sin(time / 130) : 0;
  ctx.strokeStyle = ready ? 'rgba(255,225,77,' + (0.55 + 0.45 * pulse).toFixed(3) + ')' : 'rgba(255,255,255,0.45)';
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
  const pop = kind === 'ko' ? 1 + 0.25 * Math.max(0, Math.sin(Math.min(1, (130 - t) / 12) * Math.PI))
    : kind === 'fight' ? 1 + 0.3 * Math.max(0, Math.sin(Math.min(1, (40 - t) / 8) * Math.PI))
    : 1;
  const fontSize = kind === 'fight' ? 120 : kind === 'round' ? 100 : 96;
  ctx.save();
  ctx.translate(cx, kind === 'ko' ? 250 : 205);
  ctx.rotate(-0.045);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 900 ' + fontSize + 'px Arial, sans-serif';
  const grad = ctx.createLinearGradient(-360, 0, 360, 0);
  if (kind === 'ko') {
    grad.addColorStop(0, '#ff2e4d');
    grad.addColorStop(0.5, '#ffd23e');
    grad.addColorStop(1, '#ff2e4d');
  } else if (kind === 'fight') {
    grad.addColorStop(0, '#ff2e4d');
    grad.addColorStop(0.5, '#ffd23e');
    grad.addColorStop(1, '#ff7a1a');
  } else if (kind === 'win') {
    grad.addColorStop(0, '#ffe14d');
    grad.addColorStop(0.5, '#ffffff');
    grad.addColorStop(1, '#ffe14d');
  } else if (kind === 'round') {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#ffd23e');
    grad.addColorStop(1, '#ffffff');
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
  // White-hot core line down the middle of the arc.
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-size * 0.85, -size * 0.16);
  ctx.quadraticCurveTo(0, -size * 0.42, size * 0.85, -size * 0.08);
  ctx.stroke();
  ctx.restore();
}

function drawStar(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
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

  function drawStage(ctx, time) {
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
    // Floating embers drift up through the cathedral, GG-style. Positions
    // are a pure function of time, so screenshots stay deterministic.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const seed = i * 137.5;
      const speed = 0.22 + (i % 3) * 0.12;
      const x = (seed * 7.3 + time * 0.02 * (1 + (i % 2))) % VIEW_W;
      const y = VIEW_H - ((time * speed + seed * 3.1) % (VIEW_H + 40)) + 20;
      const tw = 0.5 + 0.5 * Math.sin(time / 300 + i);
      const r = 1.5 + (i % 3);
      ctx.globalAlpha = 0.22 + 0.45 * tw;
      ctx.fillStyle = i % 3 === 0 ? '#ffd23e' : '#ff7a1a';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFighter(ctx, match, i, time) {
    const f = match.fighters[i];
    const sprite = i === 0 ? kiraSprites : nokoSprites;
    // A warm pool of light on the floor under the fighter: dark boots
    // (Kira's are near-black) read against the floor instead of sinking
    // into it, and the feet get a visible base to stand on.
    ctx.save();
    ctx.translate(f.x, GROUND_Y + 4);
    ctx.scale(1, 0.14);
    const pool = ctx.createRadialGradient(0, 0, 4, 0, 0, 150);
    pool.addColorStop(0, 'rgba(255,190,100,0.28)');
    pool.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Thin contact shadow hugging the feet (was a wide dark ellipse that
    // swallowed the boots). It shrinks as the fighter rises.
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 3, 78 - Math.min(40, f.lift * 0.3), 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const pose = poseFor(f);
    // Idle bob: a slow 1px breathing so the still poses feel alive. Kept
    // tiny on purpose — a bigger bob lifts the feet off the floor line
    // and reads as floating or sinking.
    const bob = (f.state === 'idle' || f.state === 'block') ? Math.sin(time / 300 + i * 2) * 1.2 : 0;
    const alpha = f.state === 'hit' && Math.floor(time / 70) % 2 === 0 ? 0.75 : 1;
    // Every pose draws at the fighter's uniform scale now, so the KO pose
    // needs no special shrink: a lying body is short and wide at the same
    // scale as standing, which is correct.
    if (f.lift > 0) drawPoseLifted(ctx, sprite, pose, f.x, GROUND_Y + bob, f.lift, f.facingRight, 1, alpha);
    else drawPose(ctx, sprite, pose, f.x, GROUND_Y + bob, f.facingRight, 1, alpha);
  }

  function drawHud(ctx, match, time) {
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
    tensionBar(ctx, 40, VIEW_H - 44, 330, 20, a.meter / MAX_METER, false, a.meter >= 50, time);
    tensionBar(ctx, VIEW_W - 370, VIEW_H - 44, 330, 20, b.meter / MAX_METER, true, b.meter >= 50, time);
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
        // Big dramatic arc across the chest, never the face.
        drawSlash(ctx, pt.x, pt.y, pt.color, -0.6 + (1 - lifeFrac) * 1.2, 60 + lifeFrac * 20);
      } else if (pt.kind === 'star') {
        drawStar(ctx, pt.x, pt.y, pt.size * (0.5 + lifeFrac * 0.5), pt.color);
      } else if (pt.kind === 'dust') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.6 - lifeFrac * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === 'speed') {
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createLinearGradient(pt.x, 0, pt.x + pt.size * (pt.vx > 0 ? -1 : 1), 0);
        grad.addColorStop(0, 'rgba(255,255,255,0.9)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x + pt.size * (pt.vx > 0 ? -1 : 1), pt.y);
        ctx.stroke();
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

  // White impact flash: a hot radial burst at the hit point plus a faint
  // full-screen blink for 1-2 frames, GG-style.
  function drawFlash(ctx, match) {
    if (!match.flash || match.flash <= 0) return;
    const a = match.flash;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(match.flashX, match.flashY, 4, match.flashX, match.flashY, 120);
    grad.addColorStop(0, 'rgba(255,255,255,' + (0.55 * a).toFixed(3) + ')');
    grad.addColorStop(0.5, 'rgba(255,255,255,' + (0.20 * a).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(match.flashX, match.flashY, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,' + (0.09 * a).toFixed(3) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }

  function drawBanner(ctx, match) {
    const bn = match.banner;
    if (!bn || bn.t <= 0) return;
    if (bn.kind === 'counter') {
      // Bigger, red-to-gold, and shaking while it is fresh.
      const shx = bn.t > 12 ? (Math.random() - 0.5) * 8 : 0;
      const shy = bn.t > 12 ? (Math.random() - 0.5) * 5 : 0;
      ctx.save();
      ctx.translate(VIEW_W / 2 + shx, 168 + shy);
      ctx.rotate(-0.05);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 900 84px Arial, sans-serif';
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#12060a';
      ctx.strokeText(bn.text, 0, 0);
      const grad = ctx.createLinearGradient(-220, 0, 220, 0);
      grad.addColorStop(0, '#ff2e4d');
      grad.addColorStop(0.55, '#ffd23e');
      grad.addColorStop(1, '#ff7a1a');
      ctx.fillStyle = grad;
      ctx.fillText(bn.text, 0, 0);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.strokeText(bn.text, 0, 0);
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
    // Camera: zoom-in on heavy hits + shake apply to the WORLD only (the
    // HUD and banners stay put on screen, GG-style). Zooming in never
    // reveals empty edges, so no stage overscan is needed.
    if (match.zoomT > 0) {
      const k = match.zoomT / match.zoomMax;
      const zs = 1 + 0.13 * k;
      ctx.translate(match.zoomX, match.zoomY);
      ctx.scale(zs, zs);
      ctx.translate(-match.zoomX, -match.zoomY);
    }
    if (match.shake > 0.4) {
      ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
    }
    drawStage(ctx, time);
    drawFighter(ctx, match, 0, time);
    drawFighter(ctx, match, 1, time);
    if (mode === 'title') {
      drawTitle(ctx, time);
    } else {
      drawEffects(ctx, match, time);
      drawFlash(ctx, match);
    }
    ctx.restore();
    if (mode !== 'title') {
      drawHud(ctx, match, time);
      drawBanner(ctx, match);
    }
  }

  return { render, drawTitle };
}
