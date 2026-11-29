'use strict';
/* Ember Clash — boot: fixed-timestep loop at 60Hz, canvas setup. */

const Main = {
  canvas: null,
  ctx: null,
  last: 0,
  acc: 0,

  boot() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    installKeyboard();
    Game.init();
    this.last = performance.now();
    const step = (now) => {
      const dt = Math.min(100, now - this.last);
      this.last = now;
      this.acc += dt;
      const tickMs = 1000 / 60;
      let guard = 0;
      while (this.acc >= tickMs && guard < 4) {
        Game.update();
        clearPressed();
        this.acc -= tickMs;
        guard++;
      }
      if (guard >= 4) this.acc = 0;
      Game.render(this.ctx);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
};

window.addEventListener('DOMContentLoaded', () => Main.boot());
