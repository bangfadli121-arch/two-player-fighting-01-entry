// Ember Clash — bootstrap: fixed-timestep loop, canvas scaling, start.
'use strict';

const Main = {
  canvas: null,
  ctx: null,
  frame: 0,
  acc: 0,
  last: 0,

  init() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    Input.init();
    Game.init();
    this.fit();
    window.addEventListener('resize', () => this.fit());
    // Clicking the canvas also unlocks audio (needed for music + SFX).
    this.canvas.addEventListener('pointerdown', () => { AudioSys.ensure(); AudioSys.startMusic(); });
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  },

  fit() {
    const scale = Math.min(window.innerWidth / EC.VIEW_W, window.innerHeight / EC.VIEW_H);
    this.canvas.style.width = Math.floor(EC.VIEW_W * scale) + 'px';
    this.canvas.style.height = Math.floor(EC.VIEW_H * scale) + 'px';
  },

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(100, now - this.last);
    this.last = now;
    this.acc += dt;
    // Fixed 60fps steps keep fighting timing identical everywhere.
    while (this.acc >= 1000 / 60) {
      this.acc -= 1000 / 60;
      this.frame++;
      Game.update();
    }
    Game.draw(this.ctx, this.frame);
  },
};

window.addEventListener('DOMContentLoaded', () => Main.init());
