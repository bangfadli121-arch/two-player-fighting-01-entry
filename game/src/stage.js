'use strict';
/* Ember Clash — the Sky Cathedral stage.
   A grand gothic arena at sunset: pointed arches, stone columns, hanging
   banners, a glowing stained-glass rose window, torchlight and drifting
   embers. Layers parallax with the fight's midpoint. */

const Stage = {
  embers: [],
  petals: [],

  init() {
    this.embers = [];
    for (let i = 0; i < 42; i++) {
      this.embers.push({
        x: Math.random() * 1280, y: Math.random() * 720,
        s: 1 + Math.random() * 2.6, v: 0.25 + Math.random() * 0.6,
        drift: Math.random() * 0.7, ph: Math.random() * 6.28,
      });
    }
    this.petals = [];
    for (let i = 0; i < 16; i++) {
      this.petals.push({
        x: Math.random() * 1280, y: Math.random() * 500,
        s: 4 + Math.random() * 4, v: 0.35 + Math.random() * 0.5,
        ph: Math.random() * 6.28, rot: Math.random() * 6.28,
      });
    }
  },

  draw(ctx, time, camX) {
    const W = EMBER.W, H = EMBER.H, GY = EMBER.GROUND_Y;
    this.drawSky(ctx, time);
    this.drawFarSpires(ctx, camX * 0.04);
    this.drawCathedral(ctx, camX * 0.10, time);
    this.drawBalcony(ctx, camX * 0.18, time);
    this.drawFloor(ctx, camX * 0.25);
    this.drawEmbers(ctx, time);
  },

  drawSky(ctx, time) {
    const g = ctx.createLinearGradient(0, 0, 0, 620);
    g.addColorStop(0, '#2a1660');
    g.addColorStop(0.42, '#7a2568');
    g.addColorStop(0.68, '#e84a52');
    g.addColorStop(0.88, '#ff8a3d');
    g.addColorStop(1, '#ffc46b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 620);
    /* low sun with halo */
    const sx = 640, sy = 470;
    const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 260);
    glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
    glow.addColorStop(0.25, 'rgba(255, 170, 80, 0.55)');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 260, sy - 260, 520, 520);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(sx, sy, 52, 0, Math.PI * 2); ctx.fill();
    /* god rays */
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 5; i++) {
      const a = -0.5 + i * 0.22;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.tan(a) * 620 - 40, 620);
      ctx.lineTo(sx + Math.tan(a) * 620 + 40, 620);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    /* clouds: soft warm clusters, low alpha */
    const clouds = [[180, 120, 150], [520, 80, 190], [900, 140, 170], [1120, 90, 130], [330, 200, 120]];
    for (const [cx, cy, cw] of clouds) {
      const ox = Math.sin(time * 0.004 + cx) * 8;
      ctx.fillStyle = 'rgba(255, 170, 160, 0.16)';
      ctx.beginPath();
      ctx.ellipse(cx + ox, cy, cw, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 50 + ox, cy + 6, cw * 0.55, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 55 + ox, cy + 7, cw * 0.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  drawFarSpires(ctx, off) {
    ctx.fillStyle = 'rgba(46, 20, 74, 0.75)';
    const spires = [[60, 420, 46], [180, 380, 60], [300, 440, 40], [980, 400, 52], [1100, 360, 64], [1210, 430, 44]];
    for (const [x, top, w] of spires) {
      const sx = x - off;
      ctx.beginPath();
      ctx.moveTo(sx - w / 2, 560);
      ctx.lineTo(sx - w / 2, top + 60);
      ctx.lineTo(sx, top);
      ctx.lineTo(sx + w / 2, top + 60);
      ctx.lineTo(sx + w / 2, 560);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255, 190, 90, 0.5)';
      ctx.fillRect(sx - 2, top + 24, 4, 14);
      ctx.fillStyle = 'rgba(46, 20, 74, 0.75)';
    }
  },

  drawCathedral(ctx, off, time) {
    const GY = EMBER.GROUND_Y;
    /* back wall */
    ctx.fillStyle = '#402a68';
    ctx.fillRect(0, 300, 1280, GY - 300);
    ctx.fillStyle = '#33224f';
    ctx.fillRect(0, 300, 1280, 10);
    /* tall pointed-arch stained-glass window, sunset panes */
    const cx = 640 - off * 0.4, cy = 400;
    const paneColors = ['#ff5a3d', '#ffd23e', '#3ec6e8', '#ff8ad8', '#ff8a3d', '#7fe3f2'];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 78, cy + 118);
    ctx.lineTo(cx - 78, cy - 30);
    ctx.quadraticCurveTo(cx - 78, cy - 128, cx, cy - 128);
    ctx.quadraticCurveTo(cx + 78, cy - 128, cx + 78, cy - 30);
    ctx.lineTo(cx + 78, cy + 118);
    ctx.closePath();
    ctx.clip();
    const wg = ctx.createLinearGradient(0, cy - 128, 0, cy + 118);
    wg.addColorStop(0, '#ffe9a8');
    wg.addColorStop(0.45, '#ff9a3d');
    wg.addColorStop(1, '#c23a6e');
    ctx.fillStyle = wg;
    ctx.fillRect(cx - 78, cy - 128, 156, 246);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = paneColors[(r * 3 + c) % paneColors.length];
        ctx.globalAlpha = 0.55;
        ctx.fillRect(cx - 78 + c * 52, cy - 128 + r * 62, 52, 62);
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(cx, cy - 58, 26, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    /* mullions + tracery */
    ctx.strokeStyle = '#1d1233'; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 78, cy + 118);
    ctx.lineTo(cx - 78, cy - 30);
    ctx.quadraticCurveTo(cx - 78, cy - 128, cx, cy - 128);
    ctx.quadraticCurveTo(cx + 78, cy - 128, cx + 78, cy - 30);
    ctx.lineTo(cx + 78, cy + 118);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + 118); ctx.lineTo(cx - 26, cy - 60);
    ctx.moveTo(cx + 26, cy + 118); ctx.lineTo(cx + 26, cy - 60);
    ctx.moveTo(cx - 78, cy - 6); ctx.lineTo(cx + 78, cy - 6);
    ctx.moveTo(cx - 78, cy + 56); ctx.lineTo(cx + 78, cy + 56);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy - 58, 26, 0, Math.PI * 2); ctx.stroke();
    /* pointed-arch stone frame around the window */
    ctx.strokeStyle = '#5a3f88'; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx - 100, cy + 132);
    ctx.lineTo(cx - 100, cy - 30);
    ctx.quadraticCurveTo(cx - 100, cy - 152, cx, cy - 152);
    ctx.quadraticCurveTo(cx + 100, cy - 152, cx + 100, cy - 30);
    ctx.lineTo(cx + 100, cy + 132);
    ctx.stroke();
    /* pointed arches */
    this.arch(ctx, 150 - off, 330, 150, GY);
    this.arch(ctx, 1130 - off, 330, 150, GY);
    this.arch(ctx, 400 - off, 300, 110, GY);
    this.arch(ctx, 880 - off, 300, 110, GY);
    /* columns */
    this.column(ctx, 320 - off, GY);
    this.column(ctx, 960 - off, GY);
    /* hanging banners */
    this.banner(ctx, 470 - off * 1.2, 330, time, '#b3122e');
    this.banner(ctx, 810 - off * 1.2, 330, time, '#0e7d92');
  },

  arch(ctx, x, top, w, base) {
    ctx.fillStyle = '#241a3d';
    ctx.beginPath();
    ctx.moveTo(x - w, base);
    ctx.lineTo(x - w, top + 90);
    ctx.quadraticCurveTo(x - w, top + 10, x, top);
    ctx.quadraticCurveTo(x + w, top + 10, x + w, top + 90);
    ctx.lineTo(x + w, base);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a2f6e'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - w, base);
    ctx.lineTo(x - w, top + 90);
    ctx.quadraticCurveTo(x - w, top + 10, x, top);
    ctx.quadraticCurveTo(x + w, top + 10, x + w, top + 90);
    ctx.lineTo(x + w, base);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 150, 70, 0.16)';
    ctx.beginPath();
    ctx.moveTo(x - w + 14, base);
    ctx.lineTo(x - w + 14, top + 96);
    ctx.quadraticCurveTo(x - w + 14, top + 26, x, top + 14);
    ctx.quadraticCurveTo(x + w - 14, top + 26, x + w - 14, top + 96);
    ctx.lineTo(x + w - 14, base);
    ctx.closePath(); ctx.fill();
  },

  column(ctx, x, base) {
    ctx.fillStyle = '#3a2a5c';
    ctx.fillRect(x - 26, 320, 52, base - 320);
    ctx.fillStyle = '#4d3a78';
    ctx.fillRect(x - 26, 320, 14, base - 320);
    ctx.fillStyle = '#241a3d';
    ctx.fillRect(x - 34, 306, 68, 20);
    ctx.fillRect(x - 34, base - 14, 68, 14);
    ctx.fillStyle = 'rgba(255, 180, 90, 0.25)';
    ctx.fillRect(x - 26, 340, 4, base - 360);
  },

  banner(ctx, x, top, time, color) {
    const sway = Math.sin(time * 0.02 + x) * 6;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - 26, top);
    ctx.lineTo(x + 26, top);
    ctx.lineTo(x + 22 + sway, top + 150);
    ctx.lineTo(x + sway, top + 168);
    ctx.lineTo(x - 22 + sway, top + 150);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(x + sway * 0.5, top + 62, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + sway * 0.5, top + 62, 8, 0, Math.PI * 2); ctx.fill();
  },

  drawBalcony(ctx, off, time) {
    const GY = EMBER.GROUND_Y;
    ctx.fillStyle = '#2c1e47';
    ctx.fillRect(0, GY - 58, 1280, 58);
    ctx.fillStyle = '#453168';
    ctx.fillRect(0, GY - 58, 1280, 8);
    ctx.fillStyle = '#1d1233';
    for (let x = 20 - (off % 64); x < 1300; x += 64) {
      ctx.fillRect(x, GY - 50, 10, 42);
    }
    /* torches */
    this.torch(ctx, 90 - off, GY - 58, time);
    this.torch(ctx, 1190 - off, GY - 58, time);
  },

  torch(ctx, x, y, time) {
    ctx.strokeStyle = '#1d1233'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46); ctx.stroke();
    ctx.fillStyle = '#3a2418';
    ctx.fillRect(x - 9, y - 56, 18, 12);
    const fl = 12 + Math.sin(time * 0.35 + x) * 4;
    const fg = ctx.createRadialGradient(x, y - 66, 2, x, y - 66, 26);
    fg.addColorStop(0, 'rgba(255, 240, 160, 0.95)');
    fg.addColorStop(0.4, 'rgba(255, 140, 40, 0.8)');
    fg.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(x, y - 66, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(x, y - 88 - fl);
    ctx.quadraticCurveTo(x + 9, y - 70, x, y - 56);
    ctx.quadraticCurveTo(x - 9, y - 70, x, y - 88 - fl);
    ctx.fill();
  },

  drawFloor(ctx, off) {
    const GY = EMBER.GROUND_Y;
    const g = ctx.createLinearGradient(0, GY, 0, 720);
    g.addColorStop(0, '#4a3568');
    g.addColorStop(0.25, '#33244e');
    g.addColorStop(1, '#150c26');
    ctx.fillStyle = g;
    ctx.fillRect(0, GY, 1280, 720 - GY);
    /* perspective tile lines */
    ctx.strokeStyle = 'rgba(20, 10, 38, 0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 10; i++) {
      const y = GY + i * i * 1.35;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(20, 10, 38, 0.45)';
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(640 + i * 46, GY);
      ctx.lineTo(640 + i * 190, 720);
      ctx.stroke();
    }
    /* warm sheen across the floor */
    const sheen = ctx.createLinearGradient(0, GY, 0, 720);
    sheen.addColorStop(0, 'rgba(255, 150, 70, 0.20)');
    sheen.addColorStop(1, 'rgba(255, 150, 70, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, GY, 1280, 720 - GY);
    /* center emblem: flame-and-wave roundel */
    ctx.save();
    ctx.translate(640, 668);
    ctx.strokeStyle = 'rgba(255, 210, 110, 0.5)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, 150, 26, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 110, 18, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255, 120, 40, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(12, 2, 0, 12);
    ctx.quadraticCurveTo(-12, 2, 0, -16);
    ctx.fill();
    ctx.restore();
  },

  drawEmbers(ctx, time) {
    for (const e of this.embers) {
      const y = ((e.y - time * 0.02 * e.v * 60) % 720 + 720) % 720;
      const x = e.x + Math.sin(time * 0.01 + e.ph) * 12 + e.drift * Math.sin(time * 0.005 + e.ph);
      const a = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.02 + e.ph));
      ctx.fillStyle = `rgba(255, ${150 + Math.floor(60 * Math.sin(e.ph))}, 60, ${a})`;
      ctx.beginPath(); ctx.arc(x, y, e.s, 0, Math.PI * 2); ctx.fill();
    }
    for (const p of this.petals) {
      const y = ((p.y + time * 0.02 * p.v * 60) % 560 + 560) % 560;
      const x = p.x + Math.sin(time * 0.008 + p.ph) * 26;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.rot + time * 0.002);
      ctx.fillStyle = 'rgba(255, 214, 222, 0.5)';
      ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  },
};
