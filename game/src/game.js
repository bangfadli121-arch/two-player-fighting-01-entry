'use strict';
/* Ember Clash — match flow: title, round intros, timer, KO, best of 3.
   Owns projectiles, particles, slash arcs, damage numbers and banners.
   ?demo=1 plays CPU vs CPU; ?shot=title|play|special|ko stages a fixed
   scene (with ?seed=) for screenshots. */

const Game = {
  p1: null,
  p2: null,
  phase: 'title',
  phaseT: 0,
  round: 1,
  timer: EMBER.ROUND_TIME,
  timerTick: 0,
  projectiles: [],
  particles: [],
  slashes: [],
  dmgNums: [],
  banner: null,
  counterT: 0,
  hitstop: 0,
  shake: 0,
  tick: 0,
  demo: false,
  shot: null,
  seed: 1,
  camX: 0,
  winner: null,

  init() {
    const q = new URLSearchParams(window.location.search);
    this.demo = q.get('demo') === '1';
    this.shot = q.get('shot');
    this.seed = parseInt(q.get('seed') || '1', 10) || 1;
    Stage.init();
    this.newFighters();
    if (this.shot) { this.stageShot(); this.staged = true; }
    else if (this.demo) this.beginMatch();
  },

  newFighters() {
    this.p1 = new Fighter(FIGHTERS.kira, 'p1', 430);
    this.p2 = new Fighter(FIGHTERS.noko, 'p2', 850);
    this.p1.dispHp = EMBER.MAX_HP;
    this.p2.dispHp = EMBER.MAX_HP;
  },

  beginMatch() {
    this.phase = 'intro';
    this.phaseT = 0;
    this.round = 1;
    this.timer = EMBER.ROUND_TIME;
    this.timerTick = 0;
    this.winner = null;
    this.projectiles = [];
    this.particles = [];
    this.slashes = [];
    this.dmgNums = [];
    this.banner = null;
    this.newFighters();
    this.setBanner('ROUND 1', '', 70, 'plain');
    AudioSys.round();
  },

  setBanner(text, sub, dur, color) {
    this.banner = { text, sub, t: 0, dur, color };
  },

  showCounter() {
    this.counterT = 55;
    this.setBanner('COUNTER!', '', 40, 'counter');
  },

  spawnProjectile(f) {
    const dir = f.facing;
    this.projectiles.push({
      x: f.x + dir * 60,
      y: f.y - 295,
      vx: dir * 8.5,
      dir,
      owner: f.side,
      kind: f.def.id,
      dmg: MOVES.special.dmg,
      life: 200,
    });
  },

  spawnHitBurst(x, y, def, big) {
    this.slashes.push({
      x, y,
      angle: (Math.random() - 0.5) * 1.2 + (def.id === 'kira' ? -0.5 : 0.5),
      color: def.accent,
      life: 14, max: 14,
    });
    const n = big ? 16 : 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random();
      const sp = 2 + Math.random() * (big ? 7 : 4.5);
      this.particles.push({
        kind: 'spark', x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        size: 2 + Math.random() * 3.5,
        color: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? def.accentLight : def.accent),
        life: 18 + Math.random() * 10, max: 28,
      });
      this.particles.push({
        kind: 'line', x, y,
        vx: Math.cos(a) * sp * 1.6, vy: Math.sin(a) * sp * 1.6,
        size: 1, color: '#ffffff',
        life: 8, max: 8,
      });
    }
  },

  spawnBlockSpark(x, y) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this.particles.push({
        kind: 'spark', x, y,
        vx: Math.cos(a) * 3, vy: Math.sin(a) * 3,
        size: 2.5, color: '#7fe3f2',
        life: 12, max: 12,
      });
    }
  },

  spawnDamageNumber(x, y, dmg, big) {
    this.dmgNums.push({ x, y, text: dmg, life: 34, max: 34, big: !!big });
  },

  spawnDust(x, y) {
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 40, y: y - 4,
        vx: (Math.random() - 0.5) * 1.6, vy: -0.4 - Math.random() * 0.6,
        size: 4 + Math.random() * 5, color: '',
        life: 20, max: 20,
      });
    }
  },

  update() {
    this.tick++;
    GameTime.now = this.tick;
    /* staged screenshot mode: a frozen diorama — no inputs, no timer,
       no projectile motion, no round transitions; poses and banners stay */
    if (this.staged) {
      this.idleDrift();
      return;
    }
    if (this.hitstop > 0) { this.hitstop--; return; }
    if (this.banner) {
      this.banner.t++;
      if (this.banner.t >= this.banner.dur) this.banner = null;
    }
    if (this.counterT > 0) this.counterT--;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 1);

    if (this.phase === 'title') {
      if (takeEnter()) {
        AudioSys.init(); AudioSys.resume(); AudioSys.startMusic(); AudioSys.ui();
        this.beginMatch();
      }
      /* title-screen fighters stand at the edges, clear of the logo */
      this.p1.x += (250 - this.p1.x) * 0.1;
      this.p2.x += (1030 - this.p2.x) * 0.1;
      this.idleDrift();
      this.updateFx();
      return;
    }

    if (this.phase === 'intro') {
      this.phaseT++;
      this.idleDrift();
      if (this.phaseT === 55) this.setBanner('FIGHT!', '', 36, 'plain');
      if (this.phaseT >= 92) { this.phase = 'fight'; this.phaseT = 0; }
      this.updateFx();
      return;
    }

    if (this.phase === 'fight') {
      this.timerTick++;
      if (this.timerTick >= 60) { this.timerTick = 0; this.timer--; }
      if (this.timer <= 0) { this.endRound(null); return; }

      const in1 = this.demo ? cpuInput(this.p1, this.p2, this.tick)
                            : readPlayerInput(KEYS.p1);
      const in2 = this.demo ? cpuInput(this.p2, this.p1, this.tick)
                            : readPlayerInput(KEYS.p2);
      this.p1.projectilesNear = this.projectiles.some(
        (pr) => pr.owner === 'p2' && Math.abs(pr.x - this.p1.x) < 320);
      this.p2.projectilesNear = this.projectiles.some(
        (pr) => pr.owner === 'p1' && Math.abs(pr.x - this.p2.x) < 320);
      this.p1.update(in1, this.p2, this);
      this.p2.update(in2, this.p1, this);
      this.separateBodies();
      this.updateProjectiles();
      this.updateFx();

      if (!this.p1.alive || !this.p2.alive) {
        this.endRound(this.p1.alive ? this.p1 : this.p2);
      }
      return;
    }

    if (this.phase === 'roundEnd' || this.phase === 'matchEnd') {
      this.phaseT++;
      this.updateFx();
      this.idleDrift();
      if (takeEnter() || (this.demo && this.phaseT > 200)) {
        if (this.phase === 'matchEnd') { this.beginMatch(); }
        else this.nextRound();
      }
      return;
    }
  },

  idleDrift() {
    /* title/demo background fighters breathe in place */
    if (this.p1 && this.p1.alive && this.p1.state === 'idle') this.p1.blendPose();
    if (this.p2 && this.p2.alive && this.p2.state === 'idle') this.p2.blendPose();
  },

  separateBodies() {
    const a = this.p1, b = this.p2;
    if (!a.alive || !b.alive) return;
    if (Math.abs(a.y - b.y) > 120) return;
    const gap = b.x - a.x;
    if (Math.abs(gap) < 62) {
      const push = (62 - Math.abs(gap)) / 2 * (gap >= 0 ? 1 : -1);
      a.x = clamp(a.x - push, 64, EMBER.W - 64);
      b.x = clamp(b.x + push, 64, EMBER.W - 64);
    }
  },

  updateProjectiles() {
    for (const pr of this.projectiles) {
      pr.x += pr.vx;
      pr.life--;
      const foe = pr.owner === 'p1' ? this.p2 : this.p1;
      if (foe.alive && Math.abs(pr.x - foe.x) < 46 && Math.abs(pr.y - (foe.y - 290)) < 130) {
        const dir = pr.dir;
        const foeStartup = foe.moveDef && foe.stateT < foe.moveDef.startup;
        foe.takeHit(pr.dmg, 10, dir, !!foeStartup, this);
        pr.life = 0;
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0 && pr.x > -60 && pr.x < EMBER.W + 60);
  },

  updateFx() {
    for (const pt of this.particles) {
      pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.12; pt.life--;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const s of this.slashes) s.life--;
    this.slashes = this.slashes.filter((s) => s.life > 0);
    for (const d of this.dmgNums) d.life--;
    this.dmgNums = this.dmgNums.filter((d) => d.life > 0);
    /* ghost health bars drain toward real HP */
    for (const f of [this.p1, this.p2]) {
      if (f.dispHp === undefined) f.dispHp = f.hp;
      if (f.dispHp > f.hp) f.dispHp = Math.max(f.hp, f.dispHp - 0.35);
      else f.dispHp = f.hp;
    }
    const mid = (this.p1.x + this.p2.x) / 2;
    this.camX += ((mid - 640) - this.camX) * 0.08;
  },

  endRound(winner) {
    if (this.phase !== 'fight') return;
    if (winner) {
      winner.wins++;
      winner.state = 'win';
      winner.stateT = 0;
      this.setBanner('K.O.!', `${winner.def.name} takes round ${this.round}`, 110, 'ko');
    } else {
      const w = this.p1.hp === this.p2.hp ? null : (this.p1.hp > this.p2.hp ? this.p1 : this.p2);
      if (w) {
        w.wins++;
        w.state = 'win'; w.stateT = 0;
        const loser = w === this.p1 ? this.p2 : this.p1;
        loser.state = 'ko'; loser.stateT = 0; loser.alive = false;
        this.setBanner('TIME UP', `${w.def.name} takes round ${this.round}`, 110, 'ko');
      } else {
        this.setBanner('DRAW', `round ${this.round} tied`, 110, 'plain');
      }
    }
    this.phase = (this.p1.wins >= 2 || this.p2.wins >= 2) ? 'matchEnd' : 'roundEnd';
    this.phaseT = 0;
    this.winner = winner;
    if (this.phase === 'matchEnd') {
      const champ = this.p1.wins >= 2 ? this.p1 : this.p2;
      setTimeout(() => {}, 0);
      this.setBanner(`${champ.def.name} WINS!`, 'best of 3 — press ENTER for a rematch', 9999, 'ko');
    }
  },

  nextRound() {
    this.round++;
    this.timer = EMBER.ROUND_TIME;
    this.timerTick = 0;
    this.projectiles = [];
    this.particles = [];
    this.slashes = [];
    this.dmgNums = [];
    this.newFightersKeepWins();
    this.phase = 'intro';
    this.phaseT = 0;
    this.setBanner(`ROUND ${this.round}`, '', 70, 'plain');
    AudioSys.round();
  },

  newFightersKeepWins() {
    const w1 = this.p1.wins, w2 = this.p2.wins;
    this.newFighters();
    this.p1.wins = w1;
    this.p2.wins = w2;
  },

  /* ---- staged scenes for screenshots: deterministic poses ---- */
  stageShot() {
    this.phase = 'fight';
    this.timer = 60;
    const s = this.shot;
    if (s === 'title') {
      this.phase = 'title';
      this.p1.x = 250; this.p2.x = 1030;
      return;
    }
    this.p1.x = 540; this.p2.x = 730;
    if (s === 'play') {
      this.p1.state = 'punch'; this.p1.stateT = 7; this.p1.move = 'punch';
      this.p2.state = 'hit'; this.p2.stateT = 3;
      this.p2.hp = 78; this.p2.dispHp = 86;
      this.p1.meter = 34; this.p2.meter = 12;
      this.spawnHitBurst(690, 300, FIGHTERS.kira, false);
      this.spawnDamageNumber(690, 250, 6, false);
      this.settlePoses();
    } else if (s === 'special') {
      this.p1.x = 500; this.p2.x = 780;
      this.p1.state = 'special'; this.p1.stateT = 15; this.p1.move = 'special';
      this.p1.meter = 50;
      this.spawnProjectile(this.p1);
      this.projectiles[0].x = 640;
      this.p2.state = 'block'; this.p2.stateT = 5;
      this.setBanner('COUNTER!', '', 9999, 'counter');
      this.banner.t = 3000;
      this.settlePoses();
    } else if (s === 'ko') {
      this.p2.state = 'ko'; this.p2.stateT = 30; this.p2.alive = false; this.p2.hp = 0;
      this.p2.dispHp = 0;
      this.p1.state = 'win'; this.p1.stateT = 20;
      this.p1.wins = 1;
      this.setBanner('K.O.!', 'KIRA takes round 1', 9999, 'ko');
      this.banner.t = 3000;
      this.settlePoses();
    }
    /* staged effects must survive the screenshot's virtual time: freeze them */
    for (const s of this.slashes) { s.life = s.max = 400; }
    for (const d of this.dmgNums) { d.life = d.max = 400; }
    for (const pt of this.particles) { pt.life = pt.max = 400; }
  },

  /* run the pose blender to convergence so a staged shot shows the full pose */
  settlePoses() {
    for (let i = 0; i < 14; i++) {
      this.p1.blendPose();
      this.p2.blendPose();
    }
  },

  render(ctx) {
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    Stage.draw(ctx, this.tick, this.camX);
    drawProjectiles(ctx, this.projectiles);
    const order = [this.p1, this.p2].sort((a, b) => a.y - b.y);
    for (const f of order) drawFighter(ctx, f, this.tick);
    drawParticles(ctx, this.particles);
    drawSlashes(ctx, this.slashes);
    drawDamageNumbers(ctx, this.dmgNums);
    ctx.restore();
    drawHUD(ctx, this);
    if (this.phase === 'title') this.drawTitle(ctx);
    drawBanner(ctx, this.banner, this.tick);
  },

  drawTitle(ctx) {
    ctx.fillStyle = 'rgba(10, 4, 24, 0.42)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    const g = ctx.createLinearGradient(0, 130, 0, 260);
    g.addColorStop(0, '#ffe14d');
    g.addColorStop(0.5, '#ff7a1e');
    g.addColorStop(1, '#ff2e4d');
    ctx.font = 'italic 900 124px "Trebuchet MS", Verdana, sans-serif';
    ctx.lineWidth = 16; ctx.strokeStyle = '#160d12';
    ctx.strokeText('EMBER CLASH', 640, 205);
    ctx.fillStyle = g;
    ctx.fillText('EMBER CLASH', 640, 205);
    ctx.font = '900 34px "Trebuchet MS", Verdana, sans-serif';
    ctx.lineWidth = 7; ctx.strokeStyle = '#160d12';
    ctx.strokeText('KIRA the Ember Fox  vs  NOKO the Tide Heron', 640, 268);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('KIRA the Ember Fox  vs  NOKO the Tide Heron', 640, 268);
    const blink = 0.55 + 0.45 * Math.sin(this.tick * 0.08);
    ctx.globalAlpha = blink;
    ctx.font = '900 28px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('Press ENTER to fight  ·  Best of 3  ·  60 seconds a round', 640, 322);
    ctx.globalAlpha = 1;
    ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#cbb8e8';
    ctx.fillText('Two players, one keyboard — an original game, all art and sound made in code', 640, 356);
  },
};
