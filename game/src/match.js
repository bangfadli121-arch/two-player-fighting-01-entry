// Ember Clash — match.js
// One clear job: the fight itself.
// Round flow (title → intro → fight → round end → match end), hit detection,
// hit-stop, screen shake, projectiles, particles, damage numbers and the
// demo AI that plays both sides for attract mode and screenshots.

import { VIEW_W, VIEW_H, FLOOR_Y, MOVES, PROJECTILE, MAX_HP, MAX_METER, ROUND_TIME, ROUNDS_TO_WIN, clamp } from "./settings.js";
import { Fighter } from "./fighter.js";
import { FIGHTERS } from "./settings.js";
import { makeVirtualPad } from "./keys.js";

export class Match {
  constructor(sfx) {
    this.sfx = sfx;
    this.p1 = new Fighter(FIGHTERS.kira, 380, 1);
    this.p2 = new Fighter(FIGHTERS.noko, VIEW_W - 380, -1);
    this.phase = "title"; // title | intro | fight | roundEnd | matchEnd
    this.phaseT = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.timerTick = 0;
    this.projectiles = [];
    this.particles = [];
    this.numbers = [];
    this.hitStop = 0;
    this.shake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.banner = null;
    this.bannerT = 0;
    this.winner = null;
    this.demo = false;
    this.pad1 = null;
    this.pad2 = null;
    this.vpad1 = makeVirtualPad();
    this.vpad2 = makeVirtualPad();
    this.time = 0;
  }

  attachPads(pad1, pad2) { this.pad1 = pad1; this.pad2 = pad2; }

  startMatch(demo = false) {
    this.demo = demo;
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.hp = MAX_HP; this.p2.hp = MAX_HP;
    this.p1.ghostHp = MAX_HP; this.p2.ghostHp = MAX_HP;
    this.p1.meter = 0; this.p2.meter = 0;
    this.p1.x = 380; this.p2.x = VIEW_W - 380;
    this.p1.y = FLOOR_Y; this.p2.y = FLOOR_Y;
    this.p1.facing = 1; this.p2.facing = -1;
    this.p1.state = "idle"; this.p2.state = "idle";
    this.p1.stateT = 0; this.p2.stateT = 0;
    this.p1.koFall = 0; this.p2.koFall = 0;
    this.p1.move = null; this.p2.move = null;
    this.projectiles = [];
    this.timer = ROUND_TIME;
    this.timerTick = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.phase = "intro";
    this.phaseT = 0;
    this.showBanner(`ROUND ${this.round}`, null, 70);
    this.sfx.bell();
  }

  showBanner(text, sub, ticks) {
    this.banner = { text, sub, ticks, t: 0 };
  }

  update() {
    this.time++;
    this.phaseT++;
    if (this.banner) {
      this.banner.t++;
      if (this.banner.t >= this.banner.ticks) this.banner = null;
    }
    // Ghost health trails toward real health.
    for (const f of [this.p1, this.p2]) {
      if (f.ghostHp === undefined) f.ghostHp = f.hp;
      if (f.ghostHp > f.hp) f.ghostHp = Math.max(f.hp, f.ghostHp - 0.35);
      else f.ghostHp = f.hp;
    }
    this.updateParticles();
    this.updateNumbers();
    if (this.shake > 0) {
      this.shake--;
      this.shakeX = (Math.random() - 0.5) * this.shake * 1.6;
      this.shakeY = (Math.random() - 0.5) * this.shake * 1.2;
    } else { this.shakeX = 0; this.shakeY = 0; }

    if (this.phase === "title" || this.phase === "matchEnd") {
      // Attract mode: the two fighters idle on the stage.
      this.p1.update(this.vpad1, this.p2, this.sfx);
      this.p2.update(this.vpad2, this.p1, this.sfx);
      return;
    }
    if (this.phase === "intro") {
      this.p1.update(this.vpad1, this.p2, this.sfx);
      this.p2.update(this.vpad2, this.p1, this.sfx);
      if (this.phaseT === 55) this.showBanner("FIGHT!", null, 40);
      if (this.phaseT >= 95) { this.phase = "fight"; this.phaseT = 0; }
      return;
    }
    if (this.phase === "roundEnd") {
      this.p1.update(this.vpad1, this.p2, this.sfx);
      this.p2.update(this.vpad2, this.p1, this.sfx);
      if (this.phaseT >= 130) {
        if (this.winner) { this.phase = "matchEnd"; this.phaseT = 0; }
        else { this.round++; this.startRound(); }
      }
      return;
    }

    // phase === "fight"
    if (this.hitStop > 0) { this.hitStop--; return; }

    const pad1 = this.demo ? this.vpad1 : this.pad1;
    const pad2 = this.demo ? this.vpad2 : this.pad2;
    if (this.demo) {
      this.p1.ai = true; this.p2.ai = true;
      this.p1.aiThink(this.p2, this.vpad1);
      this.p2.aiThink(this.p1, this.vpad2);
    }
    this.p1.update(pad1, this.p2, this.sfx);
    this.p2.update(pad2, this.p1, this.sfx);
    if (this.demo) { this.vpad1.endFrame(); this.vpad2.endFrame(); }

    this.separateBodies();
    this.resolveAttacks(this.p1, this.p2);
    this.resolveAttacks(this.p2, this.p1);
    this.updateProjectiles();

    // Round timer.
    this.timerTick++;
    if (this.timerTick >= 60) {
      this.timerTick = 0;
      this.timer--;
      if (this.timer <= 0) this.endRound(null);
    }

    // KO check.
    if (this.p1.hp <= 0 || this.p2.hp <= 0) {
      const koWinner = this.p1.hp <= 0 ? this.p2 : this.p1;
      const loser = this.p1.hp <= 0 ? this.p1 : this.p2;
      this.endRound(koWinner, loser);
    }
  }

  separateBodies() {
    const a = this.p1, b = this.p2;
    const minDist = 52;
    const d = b.x - a.x;
    if (Math.abs(d) < minDist && a.y === FLOOR_Y && b.y === FLOOR_Y) {
      const push = (minDist - Math.abs(d)) / 2;
      const s = d >= 0 ? 1 : -1;
      a.x = clamp(a.x - push * s, 64, VIEW_W - 64);
      b.x = clamp(b.x + push * s, 64, VIEW_W - 64);
    }
  }

  // Attack hitbox vs the foe's body. Counter = hitting a foe mid-startup.
  resolveAttacks(att, foe) {
    if (!att.attacking || att.hasHit || !foe.alive) return;
    const win = att.attackWindow();
    if (!win) return;
    if (att.stateT < win.start || att.stateT >= win.end) return;
    if (att.move === "special") {
      if (att.stateT === win.start) this.spawnProjectile(att);
      return;
    }
    const m = win.move;
    const reach = m.reach * att.scale;
    // Hit point at the fist/foot tip (85% of reach), so the hitbox range
    // matches the range gate below — no whiffs inside the gate.
    const hx = att.x + att.facing * reach * 0.85;
    const hy = att.y - att.height * 0.55;
    const foeTop = foe.y - foe.height;
    const foeBottom = foe.y;
    const foeFront = foe.x + foe.facing * 30;
    const foeBack = foe.x - foe.facing * 30;
    const hitX = att.facing === 1 ? (hx >= Math.min(foeFront, foeBack) - 26 && hx <= Math.max(foeFront, foeBack) + 26)
      : (hx <= Math.max(foeFront, foeBack) + 26 && hx >= Math.min(foeFront, foeBack) - 26);
    const inRange = Math.abs(att.x - foe.x) <= reach + 40;
    if (!inRange || !hitX || hy < foeTop - 20 || hy > foeBottom + 10) {
      if (att.stateT === win.start) this.sfx.whiff();
      return;
    }
    att.hasHit = true;
    const counter = foe.attacking && foe.stateT < MOVES[foe.move].startup;
    const blocked = foe.state === "block" && foe.facing === -att.facing;
    this.applyHit(att, foe, m, blocked, counter, hx, hy);
  }

  applyHit(att, foe, move, blocked, counter, hx, hy) {
    const dmg = counter ? Math.round(move.damage * 1.25) : move.damage;
    const dealt = { ...move, damage: dmg };
    foe._hitstun = blocked ? move.blockstun : move.hitstun;
    foe.takeHit(dealt, blocked, this.sfx);
    att.meter = Math.min(MAX_METER, att.meter + move.meterGain);
    if (blocked) {
      this.hitStop = 2;
      this.shake = 2;
      this.burst(hx, hy, 6, "#7fd8ff", "spark");
    } else {
      this.hitStop = move.stop;
      this.shake = move.shake;
      this.burst(hx, hy, counter ? 16 : 11, "#ffd23e", "spark");
      this.burst(hx, hy, 5, att.def.specialColor, "ember");
      this.particles.push({ kind: "ring", x: hx, y: hy, size: 14, life: 14, maxLife: 14, color: "#ffffff", vx: 0, vy: 0 });
      this.numbers.push({ text: String(dmg), x: hx, y: hy - 34, life: 34, maxLife: 34, color: "#ffe9a8", big: counter });
      if (counter) {
        this.numbers.push({ text: "COUNTER!", x: hx, y: hy - 72, life: 44, maxLife: 44, color: "#ff5a3c", big: true });
      }
    }
  }

  spawnProjectile(att) {
    const p = {
      x: att.x + att.facing * 60,
      y: att.y - att.height * 0.58,
      dir: att.facing,
      speed: PROJECTILE.speed,
      radius: PROJECTILE.radius,
      color: att.def.specialColor,
      glow: att.def.specialGlow,
      owner: att,
    };
    this.projectiles.push(p);
    this.burst(p.x, p.y, 8, att.def.specialColor, "ember");
  }

  updateProjectiles() {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.dir * p.speed;
      const foe = p.owner === this.p1 ? this.p2 : this.p1;
      const hitX = Math.abs(p.x - foe.x) < 44;
      const hitY = p.y > foe.y - foe.height - 10 && p.y < foe.y + 10;
      if (foe.alive && hitX && hitY) {
        const blocked = foe.state === "block" && foe.facing === -p.dir;
        const m = { ...PROJECTILE };
        foe._hitstun = blocked ? m.blockstun : m.hitstun;
        foe.takeHit(m, blocked, this.sfx);
        this.hitStop = blocked ? 2 : PROJECTILE.hitstun > 0 ? 6 : 0;
        this.shake = blocked ? 2 : 5;
        this.burst(p.x, p.y, 12, p.color, "spark");
        this.numbers.push({ text: String(m.damage), x: p.x, y: p.y - 30, life: 34, maxLife: 34, color: "#ffffff", big: false });
        this.projectiles.splice(i, 1);
        continue;
      }
      if (p.x < -40 || p.x > VIEW_W + 40) this.projectiles.splice(i, 1);
    }
  }

  endRound(koWinner, loser) {
    if (this.phase !== "fight") return;
    this.phase = "roundEnd";
    this.phaseT = 0;
    if (koWinner) {
      koWinner.roundsWon++;
      koWinner.state = "win";
      koWinner.stateT = 0;
      this.showBanner("K.O.!", `${koWinner.name} takes round ${this.round}`, 110);
      this.shake = 10;
      this.sfx.roundWin();
      if (koWinner.roundsWon >= ROUNDS_TO_WIN) {
        this.winner = koWinner;
        this.showBanner(`${koWinner.name} WINS!`, `${koWinner.def.title} — ${koWinner.roundsWon} : ${loser.roundsWon}`, 130);
      }
    } else {
      // Time up: the healthier fighter takes the round.
      const w = this.p1.hp === this.p2.hp ? null : (this.p1.hp > this.p2.hp ? this.p1 : this.p2);
      if (w) {
        w.roundsWon++;
        w.state = "win"; w.stateT = 0;
        this.showBanner("TIME UP", `${w.name} takes round ${this.round}`, 110);
        if (w.roundsWon >= ROUNDS_TO_WIN) {
          this.winner = w;
          this.showBanner(`${w.name} WINS!`, `${w.def.title} — ${w.roundsWon} : ${(w === this.p1 ? this.p2 : this.p1).roundsWon}`, 130);
        }
      } else {
        this.showBanner("DRAW", `Round ${this.round} — no winner`, 110);
      }
    }
  }

  burst(x, y, n, color, kind) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 5;
      this.particles.push({
        kind, x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        size: 2 + Math.random() * 3, life: 14 + Math.random() * 10,
        maxLife: 24, color,
      });
    }
  }

  updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx; p.y += p.vy;
      p.vy += 0.12;
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  updateNumbers() {
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i];
      n.y -= 1.1;
      n.life--;
      if (n.life <= 0) this.numbers.splice(i, 1);
    }
  }
}
