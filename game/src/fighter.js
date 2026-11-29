// Ember Clash — one fighter: physics, moves, blocking, damage, meter.
// States: idle, walk, jump, attack, block, hit, ko, win.
'use strict';

class Fighter {
  constructor(def, index, x, facing) {
    this.def = def;
    this.index = index;
    this.x = x;
    this.y = EC.GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.hp = EC.MAX_HP;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateT = 0; // frames in current state
    this.animT = 0; // global animation clock
    this.attack = null; // active attack record
    this.attackHasHit = false;
    this.blocking = false;
    this.onGround = true;
    this.specialCooldownUntil = 0;
    this.cpu = false; // demo-mode AI drives this fighter
    this.cpuThink = 0;
  }

  reset(x, facing) {
    this.x = x; this.y = EC.GROUND_Y; this.vx = 0; this.vy = 0;
    this.facing = facing; this.hp = EC.MAX_HP; this.meter = 0;
    this.state = 'idle'; this.stateT = 0; this.attack = null;
    this.attackHasHit = false; this.blocking = false; this.onGround = true;
    this.specialCooldownUntil = 0;
  }

  get width() { return 64; }
  get height() { return this.state === 'ko' ? 46 : 168; }

  get busy() { return this.state === 'attack' || this.state === 'hit' || this.state === 'ko'; }

  startAttack(kind) {
    const move = MOVES[kind];
    if (!move) return false;
    if (kind === 'special') {
      if (this.meter < move.meterCost) return false;
      if (performance.now() < this.specialCooldownUntil) return false;
      this.meter -= move.meterCost;
      this.specialCooldownUntil = performance.now() + move.cooldownMs;
    }
    this.attack = { kind, move, t: 0, fired: false };
    this.attackHasHit = false;
    this.state = 'attack';
    this.stateT = 0;
    if (kind === 'special') AudioSys.special(); else AudioSys.whiff();
    return true;
  }

  takeHit(move, attacker, blocked) {
    if (this.state === 'ko') return 0;
    let dmg = move.damage;
    if (blocked) {
      dmg = 1; // chip damage through a block
      this.meter = Math.min(EC.MAX_METER, this.meter + 4);
      AudioSys.block();
    } else {
      this.meter = Math.min(EC.MAX_METER, this.meter + move.meterGain);
      attacker.meter = Math.min(EC.MAX_METER, attacker.meter + move.meterGain);
      this.state = 'hit';
      this.stateT = 0;
      this.vx = attacker.facing * move.knockback;
      if (move.damage >= 10) AudioSys.kick(); else AudioSys.punch();
    }
    this.hp = Math.max(0, this.hp - dmg);
    if (this.hp <= 0 && this.state !== 'ko') { this.state = 'ko'; this.stateT = 0; AudioSys.ko(); }
    return dmg;
  }

  update(ctrl, foe, projectiles, now) {
    this.animT++;
    this.stateT++;
    if (this.state === 'ko') { this.vx *= 0.9; this.x += this.vx; this.clampArena(); return; }

    // Face the opponent while free.
    if (!this.busy) this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === 'hit') {
      this.x += this.vx;
      this.vx *= 0.82;
      if (this.stateT >= 12) { this.state = 'idle'; this.stateT = 0; }
      this.clampArena();
      this.applyGravity();
      return;
    }

    if (this.state === 'attack') {
      const a = this.attack;
      a.t++;
      const m = a.move;
      // Special fires its projectile at the end of startup.
      if (a.kind === 'special' && !a.fired && a.t >= m.startup) {
        a.fired = true;
        projectiles.push(new Projectile(this));
      }
      // Melee hit lands once during the active window.
      if (a.kind !== 'special' && !this.attackHasHit && a.t >= m.startup && a.t < m.startup + m.active) {
        this.attackHasHit = Game.tryMeleeHit(this, foe, m);
      }
      if (a.t >= m.startup + m.active + m.recovery) {
        this.attack = null;
        this.state = 'idle';
        this.stateT = 0;
      }
      this.applyGravity();
      this.clampArena();
      return;
    }

    // Free state: walk / jump / block / start attacks.
    this.blocking = !!ctrl.block && this.onGround;
    if (this.blocking) {
      this.state = 'block';
      this.vx = 0;
    } else if (ctrl.jump && this.onGround) {
      this.vy = EC.JUMP_VEL;
      this.onGround = false;
      this.state = 'jump';
      AudioSys.jump();
    } else if (ctrl.left || ctrl.right) {
      const dir = ctrl.left ? -1 : 1;
      // Walking backwards while facing the foe still counts as moving.
      this.vx = dir * EC.WALK_SPEED;
      this.state = this.onGround ? 'walk' : 'jump';
    } else {
      this.vx = 0;
      this.state = this.onGround ? 'idle' : 'jump';
    }

    if (!this.busy) {
      if (ctrl.punch) this.startAttack('punch');
      else if (ctrl.kick) this.startAttack('kick');
      else if (ctrl.special) this.startAttack('special');
    }

    this.x += this.vx;
    this.applyGravity();
    this.clampArena();
    // Keep fighters from walking through each other.
    const push = (this.width / 2 + foe.width / 2 + 6);
    const dx = foe.x - this.x;
    if (Math.abs(dx) < push && Math.abs(this.y - foe.y) < 120) {
      const shove = (push - Math.abs(dx)) / 2 * (dx >= 0 ? -1 : 1);
      this.x += shove;
      this.clampArena();
    }
  }

  applyGravity() {
    this.vy += EC.GRAVITY;
    this.y += this.vy;
    if (this.y >= EC.GROUND_Y) { this.y = EC.GROUND_Y; this.vy = 0; this.onGround = true; }
    else this.onGround = false;
  }

  clampArena() {
    this.x = Math.max(EC.ARENA_LEFT, Math.min(EC.ARENA_RIGHT, this.x));
  }

  // Demo-mode brain: walk in, strike in range, block sometimes, fire
  // a special when the meter is full. Only used with ?demo=1.
  cpuControl(foe, projectiles) {
    const ctrl = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
    if (this.busy || this.state === 'ko') return ctrl;
    this.cpuThink--;
    const dist = Math.abs(foe.x - this.x);
    const toward = foe.x > this.x ? 'right' : 'left';
    if (this.cpuThink <= 0) {
      this.cpuThink = 8 + Math.floor(Math.random() * 14);
      this.cpuPlan = Math.random();
    }
    const plan = this.cpuPlan || 0;
    if (foe.state === 'attack' && dist < 200 && plan < 0.35) { ctrl.block = true; return ctrl; }
    if (dist > 120) { ctrl[toward] = true; if (plan > 0.9) ctrl.jump = true; }
    else if (dist > 80) { if (plan < 0.5) ctrl.kick = true; else ctrl[toward] = true; }
    else { if (plan < 0.55) ctrl.punch = true; else if (plan < 0.8) ctrl.kick = true; }
    if (this.meter >= 50 && dist > 200 && plan > 0.6) ctrl.special = true;
    return ctrl;
  }
}

// A fireball / water wave travelling across the arena.
class Projectile {
  constructor(owner) {
    this.owner = owner;
    this.x = owner.x + owner.facing * 55;
    this.y = EC.GROUND_Y - 105;
    this.vx = owner.facing * 9;
    this.color = owner.def.specialColor;
    this.dead = false;
    this.r = 16;
    this.trail = [];
  }

  update(foe) {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 8) this.trail.shift();
    this.x += this.vx;
    if (this.x < 30 || this.x > EC.VIEW_W - 30) { this.dead = true; return; }
    const dx = Math.abs(foe.x - this.x);
    const dy = Math.abs((EC.GROUND_Y - 100) - this.y);
    if (dx < 55 && dy < 130 && foe.state !== 'ko') {
      const blocked = foe.blocking && ((foe.facing === 1 && this.vx < 0) || (foe.facing === -1 && this.vx > 0));
      foe.takeHit(MOVES.special, this.owner, blocked);
      Game.onProjectileHit(this, foe, blocked);
      this.dead = true;
    }
  }
}
