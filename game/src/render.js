// Ember Clash — everything drawn: sunset rooftop stage, procedural
// fighters with readable idle/walk/attack/hit/ko poses, hit sparks,
// particles, screen shake and the HUD.
'use strict';

const Render = {
  shake: 0,
  particles: [],
  sparks: [],
  floaters: [], // damage numbers

  addShake(n) { this.shake = Math.max(this.shake, n); },

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (speed || 6) * (0.4 + Math.random() * 0.8);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, life: 22 + Math.random() * 14, max: 36, color, size: 2 + Math.random() * 4 });
    }
  },

  spark(x, y, color) {
    this.sparks.push({ x, y, life: 7, max: 7, color });
    this.burst(x, y, color, 10, 7);
    this.burst(x, y, '#ffffff', 5, 4);
  },

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 40, max: 40 });
  },

  updateFx() {
    this.shake *= 0.85;
    if (this.shake < 0.3) this.shake = 0;
    for (const p of this.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life--; }
    this.particles = this.particles.filter((p) => p.life > 0 && p.y < EC.GROUND_Y + 4);
    for (const s of this.sparks) s.life--;
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const f of this.floaters) { f.y -= 1.2; f.life--; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  },

  // ---- stage ----
  drawStage(ctx, t) {
    // Sky gradient: deep dusk purple down to ember orange.
    const sky = ctx.createLinearGradient(0, 0, 0, EC.GROUND_Y);
    sky.addColorStop(0, '#241536');
    sky.addColorStop(0.45, '#6b2d5c');
    sky.addColorStop(0.75, '#c65a2e');
    sky.addColorStop(1, '#f08a2e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, EC.VIEW_W, EC.GROUND_Y + 2);

    // Sun with slow pulse.
    const sunX = 640, sunY = 330, sunR = 86 + Math.sin(t / 40) * 3;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, sunR * 2.4);
    glow.addColorStop(0, 'rgba(255, 214, 120, 0.85)');
    glow.addColorStop(0.5, 'rgba(255, 150, 60, 0.35)');
    glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();

    // Far skyline (slow parallax) and near rooftops (faster).
    this.drawSkyline(ctx, 0.25, 0, '#3a2148', 150);
    this.drawSkyline(ctx, 0.5, 300, '#2c1838', 110);
    // Drifting ember motes in the air.
    ctx.fillStyle = 'rgba(255, 190, 90, 0.5)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 137 + t * 0.12) % EC.VIEW_W;
      const y = 120 + ((i * 89) % 380) + Math.sin(t / 30 + i) * 8;
      ctx.fillRect(x, y, 3, 3);
    }

    // Rooftop floor.
    const floor = ctx.createLinearGradient(0, EC.GROUND_Y, 0, EC.VIEW_H);
    floor.addColorStop(0, '#4a2c3d');
    floor.addColorStop(0.12, '#3a2230');
    floor.addColorStop(1, '#241423');
    ctx.fillStyle = floor;
    ctx.fillRect(0, EC.GROUND_Y, EC.VIEW_W, EC.VIEW_H - EC.GROUND_Y);
    ctx.fillStyle = '#5d3a4c';
    ctx.fillRect(0, EC.GROUND_Y, EC.VIEW_W, 6);
    // Floor tiles.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let x = 0; x < EC.VIEW_W; x += 80) { ctx.beginPath(); ctx.moveTo(x, EC.GROUND_Y + 6); ctx.lineTo(x - 30, EC.VIEW_H); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, 668); ctx.lineTo(EC.VIEW_W, 668); ctx.stroke();

    // Torches at both ends, flames flickering.
    this.drawTorch(ctx, 46, t);
    this.drawTorch(ctx, EC.VIEW_W - 46, t);
  },

  drawSkyline(ctx, parallax, seed, color, baseH) {
    ctx.fillStyle = color;
    let x = -((seed * 7) % 120);
    let i = 0;
    while (x < EC.VIEW_W) {
      const w = 60 + ((i * 53 + seed) % 70);
      const h = baseH + ((i * 37 + seed * 3) % 90);
      ctx.fillRect(x, EC.GROUND_Y - h, w, h);
      // Lit windows.
      ctx.fillStyle = 'rgba(255, 205, 110, 0.55)';
      for (let wy = EC.GROUND_Y - h + 14; wy < EC.GROUND_Y - 16; wy += 26) {
        for (let wx = x + 10; wx < x + w - 10; wx += 22) {
          if (((wx * 7 + wy * 13) % 5) < 2) ctx.fillRect(wx, wy, 7, 10);
        }
      }
      ctx.fillStyle = color;
      x += w + 14;
      i++;
    }
  },

  drawTorch(ctx, x, t) {
    ctx.fillStyle = '#2a1a12';
    ctx.fillRect(x - 5, EC.GROUND_Y - 52, 10, 52);
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(x - 9, EC.GROUND_Y - 58, 18, 8);
    const fl = 16 + Math.sin(t / 5 + x) * 4;
    const fg = ctx.createRadialGradient(x, EC.GROUND_Y - 72, 2, x, EC.GROUND_Y - 72, fl + 14);
    fg.addColorStop(0, '#fff3b0');
    fg.addColorStop(0.5, '#ff9a2e');
    fg.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(x, EC.GROUND_Y - 72, fl + 12, 0, Math.PI * 2); ctx.fill();
  },

  // ---- fighters ----
  drawFighter(ctx, f) {
    const d = f.def;
    const dir = f.facing;
    const bob = f.state === 'idle' ? Math.sin(f.animT / 18) * 3 : 0;
    const walkSwing = f.state === 'walk' ? Math.sin(f.animT / 6) * 14 : 0;
    const lean = f.state === 'hit' ? -dir * 14 : f.state === 'attack' ? dir * 6 : 0;
    const crouch = f.blocking ? 14 : 0;
    const baseY = EC.GROUND_Y + bob * 0.2;
    const hipY = baseY - 92 + crouch;
    const shoulderY = baseY - 138 + crouch;
    const headY = baseY - 158 + crouch;

    ctx.save();
    ctx.translate(f.x + lean, 0);
    // Fighters read bigger on screen than their hitbox: scale the drawing
    // around the ground point under the fighter (hitbox stays in game coords).
    ctx.translate(0, EC.GROUND_Y);
    ctx.scale(1.18, 1.18);
    ctx.translate(0, -EC.GROUND_Y);

    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, EC.GROUND_Y + 8, 52, 9, 0, 0, Math.PI * 2); ctx.fill();

    if (f.state === 'ko') {
      // Lying flat, stars circling.
      ctx.save();
      ctx.translate(0, EC.GROUND_Y - 18);
      ctx.rotate(dir * 0.06);
      this.drawBody(ctx, d, 0, 0, dir, 'ko');
      ctx.restore();
      ctx.fillStyle = '#ffe66d';
      for (let i = 0; i < 3; i++) {
        const a = f.animT / 12 + (i * Math.PI * 2) / 3;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 26, -46 + Math.sin(a) * 8, 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Legs.
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    const legSpread = f.state === 'walk' ? walkSwing : 8;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(-14 + legSpread * 0.5, baseY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(16 - legSpread * 0.5, baseY); ctx.stroke();
    // Feet.
    ctx.fillStyle = d.dark;
    ctx.fillRect(-22 + legSpread * 0.5, baseY - 6, 20, 8);
    ctx.fillRect(10 - legSpread * 0.5, baseY - 6, 20, 8);

    // Torso.
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.moveTo(-20, hipY);
    ctx.lineTo(-24, shoulderY + 16);
    ctx.quadraticCurveTo(0, shoulderY - 6, 24, shoulderY + 16);
    ctx.lineTo(20, hipY);
    ctx.quadraticCurveTo(0, hipY + 10, -20, hipY);
    ctx.fill();
    // Belt + chest mark.
    ctx.fillStyle = d.accent;
    ctx.fillRect(-20, hipY - 10, 40, 7);
    ctx.fillStyle = d.light;
    ctx.beginPath(); ctx.arc(0, shoulderY + 30, 7, 0, Math.PI * 2); ctx.fill();

    // Arms — pose depends on state.
    this.drawArms(ctx, f, shoulderY, dir);

    // Head with distinct silhouette per fighter.
    this.drawHead(ctx, f, headY, dir);

    // Meter-glow aura when special is ready.
    if (f.meter >= 50 && f.state !== 'ko') {
      ctx.strokeStyle = d.specialColor;
      ctx.globalAlpha = 0.35 + Math.sin(f.animT / 8) * 0.15;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, baseY - 92, 96, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  },

  drawArms(ctx, f, shoulderY, dir) {
    const d = f.def;
    ctx.strokeStyle = d.skin;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    const a = f.attack;
    const reach = a ? a.move.range : 0;
    if (f.state === 'attack' && a) {
      const ext = a.t < a.move.startup ? 0.25 : a.t < a.move.startup + a.move.active ? 1 : 0.5;
      if (a.kind === 'punch') {
        // Straight punch toward the foe.
        ctx.beginPath(); ctx.moveTo(dir * 14, shoulderY + 8); ctx.lineTo(dir * (20 + 58 * ext), shoulderY + 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-dir * 14, shoulderY + 8); ctx.lineTo(-dir * 22, shoulderY + 34); ctx.stroke();
        ctx.fillStyle = d.accent;
        ctx.beginPath(); ctx.arc(dir * (24 + 58 * ext), shoulderY + 8, 9, 0, Math.PI * 2); ctx.fill();
      } else if (a.kind === 'kick') {
        // High kick: leg extends instead of the arm.
        ctx.strokeStyle = d.dark;
        ctx.lineWidth = 13;
        ctx.beginPath(); ctx.moveTo(0, shoulderY + 56); ctx.lineTo(dir * (30 + 78 * ext), shoulderY + 6); ctx.stroke();
        ctx.strokeStyle = d.skin;
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(dir * 14, shoulderY + 8); ctx.lineTo(dir * 30, shoulderY + 30); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-dir * 14, shoulderY + 8); ctx.lineTo(-dir * 26, shoulderY + 26); ctx.stroke();
      } else {
        // Special: both hands thrust forward, palms together.
        ctx.beginPath(); ctx.moveTo(dir * 14, shoulderY + 6); ctx.lineTo(dir * (26 + 34 * ext), shoulderY + 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(dir * 14, shoulderY + 16); ctx.lineTo(dir * (26 + 34 * ext), shoulderY + 14); ctx.stroke();
        ctx.fillStyle = d.specialColor;
        ctx.beginPath(); ctx.arc(dir * (30 + 34 * ext), shoulderY + 8, 10 + 6 * ext, 0, Math.PI * 2); ctx.fill();
      }
    } else if (f.blocking) {
      // Guard up, forearms crossed in front.
      ctx.beginPath(); ctx.moveTo(dir * 12, shoulderY + 6); ctx.lineTo(dir * 26, shoulderY - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dir * 12, shoulderY + 18); ctx.lineTo(dir * 28, shoulderY + 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(dir * 28, shoulderY + 2, 16, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    } else if (f.state === 'hit') {
      // Arms flail back.
      ctx.beginPath(); ctx.moveTo(dir * 12, shoulderY + 8); ctx.lineTo(-dir * 26, shoulderY - 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-dir * 12, shoulderY + 8); ctx.lineTo(-dir * 30, shoulderY + 22); ctx.stroke();
    } else {
      // Guard stance, fists up, slight bob.
      const sw = Math.sin(f.animT / 18) * 3;
      ctx.beginPath(); ctx.moveTo(dir * 14, shoulderY + 8); ctx.lineTo(dir * 24, shoulderY - 12 + sw); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-dir * 14, shoulderY + 8); ctx.lineTo(-dir * 20, shoulderY - 4 - sw); ctx.stroke();
    }
  },

  drawHead(ctx, f, headY, dir) {
    const d = f.def;
    // Neck.
    ctx.fillStyle = d.skin;
    ctx.fillRect(-6, headY, 12, 12);
    // Face.
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(0, headY - 8, 21, 0, Math.PI * 2); ctx.fill();
    // Eyes: determined, looking at the foe.
    ctx.fillStyle = '#1c1210';
    ctx.beginPath(); ctx.arc(dir * 8, headY - 10, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(dir * 8 - 12, headY - 10, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1c1210';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(dir * 2, headY - 16); ctx.lineTo(dir * 14, headY - 14); ctx.stroke();
    // Mouth.
    ctx.beginPath(); ctx.moveTo(dir * 2, headY + 4); ctx.lineTo(dir * 12, headY + 4); ctx.stroke();

    if (f.def.id === 'kira') {
      // Fox ears + spiky ember hair + tail tuft behind.
      ctx.fillStyle = d.hair;
      ctx.beginPath(); ctx.moveTo(-16, headY - 20); ctx.lineTo(-24, headY - 48); ctx.lineTo(-6, headY - 28); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(6, headY - 28); ctx.lineTo(16, headY - 48); ctx.lineTo(20, headY - 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = d.light;
      ctx.beginPath(); ctx.moveTo(-18, headY - 24); ctx.lineTo(-22, headY - 40); ctx.lineTo(-10, headY - 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = d.hair;
      ctx.beginPath(); ctx.arc(0, headY - 16, 21, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
      // Headband.
      ctx.fillStyle = d.accent;
      ctx.fillRect(-21, headY - 22, 42, 5);
    } else {
      // Heron crest + long beak + swept blue hair.
      ctx.fillStyle = d.hair;
      ctx.beginPath(); ctx.arc(0, headY - 18, 20, Math.PI, 0); ctx.fill();
      ctx.fillRect(-20, headY - 26, 40, 8);
      // Crest feathers sweeping back.
      ctx.strokeStyle = d.accent;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-dir * 8, headY - 30); ctx.quadraticCurveTo(-dir * 34, headY - 52, -dir * 52, headY - 44); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-dir * 4, headY - 32); ctx.quadraticCurveTo(-dir * 26, headY - 56, -dir * 44, headY - 52); ctx.stroke();
      // Beak.
      ctx.fillStyle = d.accent;
      ctx.beginPath(); ctx.moveTo(dir * 16, headY - 6); ctx.lineTo(dir * 34, headY - 1); ctx.lineTo(dir * 16, headY + 2); ctx.closePath(); ctx.fill();
    }
  },

  drawBody(ctx, d, x, y, dir, pose) {
    // Flat lying pose used for KO.
    ctx.fillStyle = d.body;
    ctx.beginPath(); ctx.ellipse(0, 0, 78, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(dir * 84, -4, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.dark;
    ctx.fillRect(-70, -14, 26, 10);
    ctx.fillRect(40, -16, 26, 10);
  },

  drawProjectile(ctx, p) {
    for (let i = 0; i < p.trail.length; i++) {
      const tr = p.trail[i];
      ctx.globalAlpha = (i / p.trail.length) * 0.5;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(tr.x, tr.y, p.r * (i / p.trail.length), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r + 10);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, p.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 10, 0, Math.PI * 2); ctx.fill();
  },

  // ---- HUD ----
  drawHUD(ctx, game) {
    const f1 = game.fighters[0], f2 = game.fighters[1];
    this.healthBar(ctx, 60, 34, 500, 30, f1, false);
    this.healthBar(ctx, 720, 34, 500, 30, f2, true);
    // Names.
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4;
    ctx.fillText(f1.def.name, 62, 96);
    ctx.fillText('· ' + f1.def.title, 62 + ctx.measureText(f1.def.name).width + 8, 96);
    ctx.textAlign = 'right';
    ctx.fillText(f2.def.name + ' · ' + f2.def.title, 1218, 96);
    ctx.shadowBlur = 0;
    // Round pips.
    this.roundPips(ctx, 62, 108, f1.roundsWon);
    this.roundPips(ctx, 1218, 108, f2.roundsWon, true);
    // Timer.
    ctx.fillStyle = '#1c1210';
    ctx.beginPath(); ctx.arc(640, 52, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(640, 52, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = game.timeLeft <= 10 ? '#ff5a3c' : '#ffffff';
    ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timeLeft))), 640, 64);
    // Meter bars.
    this.meterBar(ctx, 62, 668, f1);
    this.meterBar(ctx, 1218, 668, f2, true);
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'left';
    ctx.fillText(f1.def.specialName + (f1.meter >= 50 ? ' — READY (H)' : ''), 62, 660);
    ctx.textAlign = 'right';
    ctx.fillText((f2.meter >= 50 ? 'READY (;) — ' : '') + f2.def.specialName, 1218, 660);
  },

  healthBar(ctx, x, y, w, h, f, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
    // Damage ghost (recently lost health, drains slowly) — drawn by game.
    const ghostW = w * (f.hpGhost / EC.MAX_HP);
    const hpW = w * (f.hp / EC.MAX_HP);
    ctx.fillStyle = '#3a0d0d';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ffcf3f';
    if (flip) ctx.fillRect(x + w - ghostW, y, ghostW, h);
    else ctx.fillRect(x, y, ghostW, h);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#8dff5e');
    grad.addColorStop(1, '#37b624');
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w - hpW, y, hpW, h);
    else ctx.fillRect(x, y, hpW, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  },

  roundPips(ctx, x, y, won, right) {
    for (let i = 0; i < EC.ROUNDS_TO_WIN; i++) {
      ctx.fillStyle = i < won ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      const cx = right ? x - i * 26 : x + i * 26;
      ctx.arc(cx, y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1c1210'; ctx.lineWidth = 2; ctx.stroke();
    }
  },

  meterBar(ctx, x, y, f, right) {
    const w = 260, h = 12;
    const bx = right ? x - w : x;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(bx - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#20203a';
    ctx.fillRect(bx, y, w, h);
    const mw = w * (f.meter / EC.MAX_METER);
    const mg = ctx.createLinearGradient(bx, y, bx + w, y);
    mg.addColorStop(0, f.def.specialColor);
    mg.addColorStop(1, '#ffd23e');
    ctx.fillStyle = mg;
    if (right) ctx.fillRect(bx + w - mw, y, mw, h);
    else ctx.fillRect(bx, y, mw, h);
  },

  // ---- screens ----
  drawTitle(ctx, t) {
    ctx.fillStyle = 'rgba(20, 8, 28, 0.55)';
    ctx.fillRect(0, 0, EC.VIEW_W, EC.VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
    ctx.shadowColor = '#ff5a1a'; ctx.shadowBlur = 30;
    ctx.fillText('EMBER CLASH', 640, 210);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.fillText('KIRA, the Ember Fox  vs  NOKO, the Tide Heron', 640, 262);
    ctx.font = '22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Best of 3 rounds · 60 seconds a round · first to 2 round wins takes the match', 640, 300);
    // Controls table.
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(260, 336, 760, 180);
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2; ctx.strokeRect(260, 336, 760, 180);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PLAYER 1 — KIRA', 290, 372);
    ctx.fillText('PLAYER 2 — NOKO', 680, 372);
    ctx.font = '19px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#e8e8e8';
    ctx.fillText('A / D — move    W — jump', 290, 406);
    ctx.fillText('S — block', 290, 434);
    ctx.fillText('F — punch    G — kick    H — Foxfire Bolt', 290, 462);
    ctx.fillText('← / → — move    ↑ — jump', 680, 406);
    ctx.fillText('↓ — block', 680, 434);
    ctx.fillText('K — punch    L — kick', 680, 462);
    ctx.fillText('; — Tide Surge', 680, 490);
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd23e';
    const pulse = 0.8 + Math.sin(t / 14) * 0.2;
    ctx.globalAlpha = pulse;
    ctx.fillText('Press ENTER to fight', 640, 556);
    ctx.globalAlpha = 1;
    ctx.font = '17px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#c9c9c9';
    ctx.fillText('M — music on/off · R — restart match · ?demo=1 plays Player 2 as CPU', 640, 592);
  },

  drawBanner(ctx, text, sub, t) {
    ctx.textAlign = 'center';
    const scale = 1 + Math.max(0, 0.25 - t / 240);
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(scale, scale);
    ctx.font = 'bold 110px "Trebuchet MS", sans-serif';
    ctx.shadowColor = '#ff3c00'; ctx.shadowBlur = 34;
    ctx.fillStyle = '#ffe66d';
    ctx.fillText(text, 0, 0);
    ctx.restore();
    ctx.shadowBlur = 0;
    if (sub) {
      ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(sub, 640, 360);
    }
  },

  drawMatchEnd(ctx, game) {
    ctx.fillStyle = 'rgba(12, 6, 20, 0.72)';
    ctx.fillRect(0, 0, EC.VIEW_W, EC.VIEW_H);
    const winner = game.fighters[game.matchWinner];
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
    ctx.shadowColor = winner.def.specialColor; ctx.shadowBlur = 28;
    ctx.fillText(winner.def.name + ' WINS!', 640, 280);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.fillText(winner.def.title + ' takes the match ' + game.fighters[0].roundsWon + ' – ' + game.fighters[1].roundsWon, 640, 330);
    ctx.font = '22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Press ENTER for a rematch', 640, 420);
  },

  drawFx(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const s of this.sparks) {
      const a = s.life / s.max;
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const r1 = 8 + (1 - a) * 26;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(ang) * r1 * 0.4, s.y + Math.sin(ang) * r1 * 0.4);
        ctx.lineTo(s.x + Math.cos(ang) * r1, s.y + Math.sin(ang) * r1);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  },
};
