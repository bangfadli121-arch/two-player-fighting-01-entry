// Ember Clash — match flow: title, round intro, fight, round end,
// match end, rematch. Best of 3 rounds, 60-second timer, hit-stop and
// screen shake on every clean hit.
'use strict';

const Game = {
  phase: 'title', // title | intro | fight | roundEnd | matchEnd
  phaseT: 0,
  round: 1,
  timeLeft: EC.ROUND_TIME,
  timeAcc: 0,
  fighters: [],
  projectiles: [],
  hitstop: 0,
  matchWinner: -1,
  roundWinner: -1,
  demo: false,
  bannerText: '',
  bannerSub: '',
  bannerT: 0,

  init() {
    const params = new URLSearchParams(location.search);
    this.demo = params.get('demo') === '1';
    this.fighters = [
      new Fighter(FIGHTERS[0], 0, 360, 1),
      new Fighter(FIGHTERS[1], 1, 920, -1),
    ];
    this.fighters[0].hpGhost = EC.MAX_HP;
    this.fighters[1].hpGhost = EC.MAX_HP;
    if (this.demo) this.fighters[1].cpu = true;
    // Exposed for automated play-testing and screenshots only.
    window.__ember = {
      game: this,
      fighters: this.fighters,
      start: () => this.startMatch(),
      setHp: (i, hp) => { this.fighters[i].hp = hp; this.fighters[i].hpGhost = hp; },
      phase: () => this.phase,
    };
  },

  startMatch() {
    this.fighters[0].roundsWon = 0;
    this.fighters[1].roundsWon = 0;
    this.round = 1;
    this.startRound();
  },

  startRound() {
    this.fighters[0].reset(360, 1);
    this.fighters[1].reset(920, -1);
    this.fighters[0].hpGhost = EC.MAX_HP;
    this.fighters[1].hpGhost = EC.MAX_HP;
    this.projectiles = [];
    this.timeLeft = EC.ROUND_TIME;
    this.timeAcc = 0;
    this.hitstop = 0; // never carry freeze frames from the last round's KO
    this.phase = 'intro';
    this.phaseT = 0;
    this.bannerText = 'ROUND ' + this.round;
    this.bannerSub = this.fighters[0].def.name + ' vs ' + this.fighters[1].def.name;
    this.bannerT = 0;
    AudioSys.round();
  },

  endRound(winnerIndex, reason) {
    this.roundWinner = winnerIndex;
    if (winnerIndex >= 0) this.fighters[winnerIndex].roundsWon++;
    this.phase = 'roundEnd';
    this.phaseT = 0;
    const w = winnerIndex >= 0 ? this.fighters[winnerIndex] : null;
    this.bannerText = winnerIndex < 0 ? 'DRAW' : 'K.O.';
    this.bannerSub = w ? w.def.name + ' takes round ' + this.round + ' (' + reason + ')' : 'Time up — even';
    this.bannerT = 0;
    if (w) { w.state = 'win'; w.stateT = 0; }
    Render.burst(640, 300, '#ffd23e', 40, 9);
  },

  endMatch() {
    this.matchWinner = this.fighters[0].roundsWon > this.fighters[1].roundsWon ? 0 : 1;
    this.phase = 'matchEnd';
    this.phaseT = 0;
    AudioSys.ko();
  },

  // Melee hit check: in range, in front, and the foe is not already KO.
  tryMeleeHit(attacker, foe, move) {
    if (foe.state === 'ko') return false;
    const reach = move.range + 40;
    const dx = (foe.x - attacker.x) * attacker.facing;
    const inFront = dx > -10 && dx < reach;
    const sameLevel = Math.abs(foe.y - attacker.y) < 130;
    if (!inFront || !sameLevel) return false;
    const blocked = foe.blocking && foe.facing === -attacker.facing;
    const hx = attacker.x + attacker.facing * Math.min(dx + 30, reach);
    const hy = EC.GROUND_Y - 110;
    const dmg = foe.takeHit(move, attacker, blocked);
    if (blocked) {
      Render.spark(hx, hy, '#9fd8ff');
      Render.addShake(2);
    } else {
      Render.spark(hx, hy, '#ffd23e');
      Render.addShake(move.shake);
      Render.floater(hx, hy - 40, '-' + dmg, '#ffe66d');
      this.hitstop = move.hitstop;
    }
    return true;
  },

  onProjectileHit(proj, foe, blocked) {
    const hx = proj.x, hy = proj.y;
    if (blocked) {
      Render.spark(hx, hy, '#9fd8ff');
      Render.addShake(2);
    } else {
      Render.spark(hx, hy, proj.color);
      Render.addShake(MOVES.special.shake);
      Render.floater(hx, hy - 40, '-' + MOVES.special.damage, '#ffe66d');
      this.hitstop = MOVES.special.hitstop;
    }
  },

  update() {
    this.phaseT++;
    Render.updateFx();
    const f1 = this.fighters[0], f2 = this.fighters[1];

    // Health-bar ghost drains toward real HP.
    for (const f of this.fighters) {
      if (f.hpGhost > f.hp) f.hpGhost = Math.max(f.hp, f.hpGhost - 0.35);
      else f.hpGhost = f.hp;
    }

    if (this.phase === 'title') {
      if (Input.hit('Enter')) { AudioSys.ensure(); AudioSys.select(); AudioSys.startMusic(); this.startMatch(); }
      return;
    }
    if (this.phase === 'matchEnd') {
      if (Input.hit('Enter')) { AudioSys.select(); this.startMatch(); }
      if (Input.hit('KeyR')) this.startMatch();
      return;
    }
    if (this.phase === 'intro') {
      this.bannerT++;
      if (this.phaseT >= 110) { this.phase = 'fight'; this.phaseT = 0; }
      return;
    }
    if (this.phase === 'roundEnd') {
      this.bannerT++;
      if (this.phaseT >= 150) {
        if (f1.roundsWon >= EC.ROUNDS_TO_WIN || f2.roundsWon >= EC.ROUNDS_TO_WIN) this.endMatch();
        else { this.round++; this.startRound(); }
      }
      return;
    }

    // Fight phase.
    if (Input.hit('KeyM')) AudioSys.toggleMusic();
    if (Input.hit('KeyR')) { this.startMatch(); return; }

    if (this.hitstop > 0) { this.hitstop--; return; }

    // Round timer, one second at a time.
    this.timeAcc++;
    if (this.timeAcc >= 60) {
      this.timeAcc = 0;
      this.timeLeft--;
      if (this.timeLeft <= 0) {
        const winner = f1.hp === f2.hp ? -1 : (f1.hp > f2.hp ? 0 : 1);
        this.endRound(winner, 'time');
        return;
      }
    }

    const c0 = Input.playerState(0, f1.facing);
    const c1 = f2.cpu ? f2.cpuControl(f1, this.projectiles) : Input.playerState(1, f2.facing);
    f1.update(c0, f2, this.projectiles, performance.now());
    f2.update(c1, f1, this.projectiles, performance.now());

    for (const p of this.projectiles) p.update(f1.index === p.owner.index ? f2 : f1);
    this.projectiles = this.projectiles.filter((p) => !p.dead);

    if (f1.hp <= 0 || f2.hp <= 0) {
      const winner = f1.hp <= 0 && f2.hp <= 0 ? -1 : (f1.hp <= 0 ? 1 : 0);
      this.endRound(winner, 'KO');
    }
  },

  draw(ctx, t) {
    ctx.save();
    if (Render.shake > 0) {
      ctx.translate((Math.random() - 0.5) * Render.shake * 2, (Math.random() - 0.5) * Render.shake * 2);
    }
    Render.drawStage(ctx, t);
    for (const p of this.projectiles) Render.drawProjectile(ctx, p);
    // Draw the fighter further back first so they overlap correctly.
    const order = this.fighters[0].y <= this.fighters[1].y
      ? [this.fighters[0], this.fighters[1]] : [this.fighters[1], this.fighters[0]];
    for (const f of order) Render.drawFighter(ctx, f);
    Render.drawFx(ctx);
    ctx.restore();

    if (this.phase === 'title') { Render.drawTitle(ctx, t); return; }
    Render.drawHUD(ctx, this);
    if (this.phase === 'intro' || this.phase === 'roundEnd') {
      Render.drawBanner(ctx, this.bannerText, this.bannerSub, this.bannerT);
    }
    if (this.phase === 'matchEnd') Render.drawMatchEnd(ctx, this);
  },
};
