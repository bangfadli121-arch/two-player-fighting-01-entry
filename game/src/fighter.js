// Ember Clash — fighter.js
// One clear job: a fighter's body, brain and animation.
// State machine (idle, walk, jump, attack, block, hit, ko, win), physics,
// hit data, a simple AI for demo mode, and the pose the renderer draws.
// The pose is joint angles + squash, eased per phase, so nothing snaps.

import { FLOOR_Y, GRAVITY, WALK_SPEED, JUMP_VELOCITY, MOVES, MAX_HP, MAX_METER, clamp, lerp, easeOutCubic, easeInCubic, easeOutBack, smoothstep } from "./settings.js";

const TAU = Math.PI * 2;

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.name = def.name;
    this.colors = def.colors;
    this.height = def.height;
    this.scale = def.height / 180;
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.hp = MAX_HP;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = "idle";
    this.stateT = 0;
    this.move = null;
    this.hasHit = false;
    this.onGround = true;
    this.walkPhase = Math.random() * TAU;
    this.squashT = 0;
    this.flashT = 0;
    this.guardSparkT = 0;
    this.ai = false;
    this.aiTimer = 0;
    this.aiHold = 0;
    this.koFall = 0; // 0 standing .. 1 flat on the floor
    this.winBounce = 0;
    this.wasAirborne = false;
  }

  get busy() {
    return this.state === "punch" || this.state === "kick" || this.state === "special"
      || this.state === "hit" || this.state === "ko";
  }
  get attacking() {
    return this.state === "punch" || this.state === "kick" || this.state === "special";
  }
  get alive() { return this.hp > 0 && this.state !== "ko"; }

  // The active window of the current attack, in state ticks.
  attackWindow() {
    if (!this.move) return null;
    const m = MOVES[this.move];
    return { start: m.startup, end: m.startup + m.active, move: m };
  }

  startMove(name, sfx) {
    const m = MOVES[name];
    if (name === "special" && this.meter < m.cost) return false;
    if (name === "special") this.meter -= m.cost;
    this.state = name;
    this.move = name;
    this.stateT = 0;
    this.hasHit = false;
    this.vx = 0;
    if (name === "special") sfx.special();
    return true;
  }

  takeHit(move, blocked, sfx) {
    if (!this.alive) return;
    if (blocked) {
      this.hp = Math.max(0, this.hp - 1);
      this.meter = Math.min(MAX_METER, this.meter + 4);
      this.guardSparkT = 8;
      this.vx = this.facing * -3.5;
      sfx.block();
      return;
    }
    this.hp = Math.max(0, this.hp - move.damage);
    this.meter = Math.min(MAX_METER, this.meter + move.damage * 0.8);
    this.flashT = 7;
    this.vx = this.facing * -move.push * 0.55;
    if (this.hp <= 0) {
      this.state = "ko";
      this.stateT = 0;
      this.move = null;
      sfx.ko();
    } else {
      this.state = "hit";
      this.stateT = 0;
      this.move = null;
      sfx.punch();
    }
  }

  update(pad, foe, sfx) {
    this.stateT++;
    if (this.flashT > 0) this.flashT--;
    if (this.guardSparkT > 0) this.guardSparkT--;
    if (this.squashT > 0) this.squashT--;

    // Face the foe whenever free.
    if (!this.busy && this.alive) {
      this.facing = foe.x >= this.x ? 1 : -1;
    }

    switch (this.state) {
      case "idle":
      case "walk": {
        let dir = 0;
        if (pad.left()) dir -= 1;
        if (pad.right()) dir += 1;
        if (dir !== 0) {
          this.state = "walk";
          this.x += dir * WALK_SPEED;
          this.walkPhase += 0.16;
        } else if (this.state === "walk") {
          this.state = "idle";
        }
        if (pad.block() && this.onGround) { this.state = "block"; this.stateT = 0; break; }
        if (pad.jump() && this.onGround) {
          this.vy = JUMP_VELOCITY;
          this.onGround = false;
          this.state = "jump";
          this.stateT = 0;
          this.wasAirborne = true;
          sfx.jump();
          break;
        }
        if (pad.punch()) { this.startMove("punch", sfx); break; }
        if (pad.kick()) { this.startMove("kick", sfx); break; }
        if (pad.special()) { this.startMove("special", sfx); break; }
        break;
      }
      case "jump": {
        let dir = 0;
        if (pad.left()) dir -= 1;
        if (pad.right()) dir += 1;
        this.x += dir * WALK_SPEED * 0.8;
        if (pad.punch()) { this.startMove("punch", sfx); break; }
        if (pad.kick()) { this.startMove("kick", sfx); break; }
        break;
      }
      case "block": {
        if (!pad.block() || !this.onGround) { this.state = "idle"; this.stateT = 0; }
        break;
      }
      case "punch":
      case "kick":
      case "special": {
        const m = MOVES[this.move];
        if (this.stateT >= m.startup + m.active + m.recover) {
          this.state = "idle"; this.stateT = 0; this.move = null;
        }
        break;
      }
      case "hit": {
        const stun = this._hitstun || 12;
        if (this.stateT >= stun) { this.state = "idle"; this.stateT = 0; }
        break;
      }
      case "ko": {
        this.koFall = Math.min(1, this.koFall + 0.09);
        break;
      }
      case "win": {
        this.winBounce = (this.winBounce + 0.06) % TAU;
        break;
      }
      default: break;
    }

    // Physics: gravity, floor, arena walls.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.vy = 0;
        this.onGround = true;
        this.squashT = 7;
        if (this.wasAirborne) { this.wasAirborne = false; sfx.land(); }
        if (this.state === "jump") { this.state = "idle"; this.stateT = 0; }
      }
    }
    this.x += this.vx;
    this.vx *= 0.82;
    if (Math.abs(this.vx) < 0.05) this.vx = 0;
    this.x = clamp(this.x, 64, 1280 - 64);
  }

  // --- AI brain (demo mode + attract mode). Drives a virtual pad. ---
  aiThink(foe, vpad) {
    this.aiTimer--;
    const dist = Math.abs(foe.x - this.x);
    const toward = foe.x > this.x ? "right" : "left";
    const away = foe.x > this.x ? "left" : "right";
    if (this.aiTimer <= 0) {
      this.aiTimer = 10 + Math.floor(Math.random() * 14);
      this.aiHold = Math.random();
      vpad.state.left = false; vpad.state.right = false; vpad.state.block = false;
      if (!this.alive) return;
      if (foe.attacking && foe.stateT < 8 && Math.random() < 0.45) {
        vpad.state.block = true; // read the incoming attack
        return;
      }
      if (this.meter >= 50 && dist > 260 && Math.random() < 0.5) {
        vpad.state.special = true;
        return;
      }
      if (dist > 120) {
        vpad.state[toward] = true; // close the gap
        if (Math.random() < 0.08) vpad.state.jump = true;
      } else if (dist > 70) {
        vpad.state[toward] = true;
        if (Math.random() < 0.35) vpad.state.punch = true;
        else if (Math.random() < 0.2) vpad.state.kick = true;
      } else {
        if (Math.random() < 0.4) vpad.state.punch = true;
        else if (Math.random() < 0.3) vpad.state.kick = true;
        else if (Math.random() < 0.15) vpad.state[away] = true; // reset spacing
        else vpad.state.block = true;
      }
    }
  }

  // --- Pose: joint angles the renderer draws. All angles in radians. ---
  // Convention: 0 = limb hanging straight down, positive = swinging forward
  // (toward the facing direction). torsoLean positive = leaning forward.
  pose(time) {
    const s = this.scale;
    const H = this.height;
    const p = {
      bob: 0, lean: 0.06, crouch: 0, headTilt: 0,
      armF: { shoulder: 0.5, elbow: 1.5, extend: 0 },
      armB: { shoulder: -0.3, elbow: 1.7, extend: 0 },
      legF: { hip: 0.12, knee: 0.25 },
      legB: { hip: -0.14, knee: 0.3 },
      fall: this.koFall, squashX: 1, squashY: 1, guard: 0, aura: 0,
    };
    const breathe = Math.sin(time * 0.09) * 0.03;
    p.bob = breathe * 14 * s;

    if (this.squashT > 0) {
      const k = this.squashT / 7;
      p.squashX = 1 + 0.18 * k;
      p.squashY = 1 - 0.16 * k;
    }

    switch (this.state) {
      case "idle": {
        p.lean = 0.06 + breathe;
        p.armF = { shoulder: 0.55, elbow: 1.55, extend: 0 };
        p.armB = { shoulder: -0.25, elbow: 1.75, extend: 0 };
        p.legF = { hip: 0.1, knee: 0.22 };
        p.legB = { hip: -0.12, knee: 0.28 };
        break;
      }
      case "walk": {
        const w = Math.sin(this.walkPhase);
        const w2 = Math.sin(this.walkPhase + Math.PI);
        p.lean = 0.12;
        p.legF = { hip: 0.5 * w, knee: Math.max(0.08, 0.55 * Math.max(0, -w)) + 0.15 };
        p.legB = { hip: 0.5 * w2, knee: Math.max(0.08, 0.55 * Math.max(0, -w2)) + 0.15 };
        p.armF = { shoulder: 0.5 - 0.3 * w, elbow: 1.5, extend: 0 };
        p.armB = { shoulder: -0.25 + 0.3 * w, elbow: 1.7, extend: 0 };
        p.bob = Math.abs(Math.sin(this.walkPhase)) * -4 * s;
        break;
      }
      case "jump": {
        p.lean = 0.12;
        p.legF = { hip: 0.85, knee: 1.5 };
        p.legB = { hip: -0.35, knee: 1.9 };
        p.armF = { shoulder: 1.9, elbow: 0.7, extend: 0 };
        p.armB = { shoulder: -1.2, elbow: 0.9, extend: 0 };
        break;
      }
      case "block": {
        p.lean = -0.04; p.crouch = 0.16; p.guard = 1;
        p.armF = { shoulder: 1.15, elbow: 1.95, extend: 0 };
        p.armB = { shoulder: 0.85, elbow: 2.1, extend: 0 };
        p.legF = { hip: 0.35, knee: 0.6 };
        p.legB = { hip: -0.3, knee: 0.7 };
        break;
      }
      case "punch":
      case "kick":
      case "special": {
        const m = MOVES[this.move];
        const t = this.stateT;
        if (this.move === "punch") {
          if (t < m.startup) {
            // Anticipation: pull the fist back, coil the torso.
            const k = easeInCubic(t / m.startup);
            p.lean = 0.06 - 0.22 * k;
            p.armF = { shoulder: 0.5 - 0.9 * k, elbow: 2.2, extend: 0 };
            p.armB = { shoulder: -0.3, elbow: 1.7, extend: 0 };
          } else if (t < m.startup + m.active) {
            // Strike: snap the arm straight out with overshoot.
            const k = easeOutBack((t - m.startup + 1) / m.active);
            p.lean = 0.3;
            p.armF = { shoulder: 1.45, elbow: 0.08, extend: clamp(k, 0, 1) };
            p.armB = { shoulder: -0.9, elbow: 1.9, extend: 0 };
            p.legF = { hip: 0.45, knee: 0.35 };
            p.legB = { hip: -0.45, knee: 0.4 };
          } else {
            // Recovery: arm drifts back, torso settles.
            const k = easeOutCubic((t - m.startup - m.active) / m.recover);
            p.lean = lerp(0.3, 0.06, k);
            p.armF = { shoulder: lerp(1.45, 0.5, k), elbow: lerp(0.08, 1.55, k), extend: 0 };
            p.armB = { shoulder: lerp(-0.9, -0.3, k), elbow: 1.9, extend: 0 };
          }
        } else if (this.move === "kick") {
          if (t < m.startup) {
            const k = easeInCubic(t / m.startup);
            p.lean = 0.06 - 0.3 * k;
            p.crouch = 0.12 * k;
            p.legF = { hip: 0.1 - 0.5 * k, knee: 0.25 + 1.3 * k }; // chamber the knee
            p.armF = { shoulder: 0.5 + 0.5 * k, elbow: 1.4, extend: 0 };
            p.armB = { shoulder: -0.3 - 0.8 * k, elbow: 1.6, extend: 0 };
          } else if (t < m.startup + m.active) {
            const k = easeOutCubic((t - m.startup + 1) / m.active);
            p.lean = -0.22; // lean back as the leg snaps out
            p.legF = { hip: lerp(-0.4, 1.35, k), knee: lerp(1.55, 0.12, k) };
            p.legB = { hip: -0.5, knee: 0.25 };
            p.armF = { shoulder: 1.6, elbow: 0.5, extend: 0 };
            p.armB = { shoulder: -1.4, elbow: 0.6, extend: 0 };
          } else {
            const k = easeOutCubic((t - m.startup - m.active) / m.recover);
            p.lean = lerp(-0.22, 0.06, k);
            p.legF = { hip: lerp(1.35, 0.1, k), knee: lerp(0.12, 0.25, k) };
            p.armF = { shoulder: lerp(1.6, 0.5, k), elbow: lerp(0.5, 1.55, k), extend: 0 };
            p.armB = { shoulder: lerp(-1.4, -0.3, k), elbow: lerp(0.6, 1.7, k), extend: 0 };
          }
        } else {
          // special: both palms thrust forward, energy gathers, then release
          if (t < m.startup) {
            const k = easeInCubic(t / m.startup);
            p.lean = 0.06 - 0.25 * k;
            p.aura = k;
            p.armF = { shoulder: 0.4 - 0.9 * k, elbow: 2.3, extend: 0 };
            p.armB = { shoulder: -0.3 - 0.9 * k, elbow: 2.3, extend: 0 };
          } else {
            const k = easeOutCubic(Math.min(1, (t - m.startup) / 6));
            p.lean = lerp(-0.2, 0.44, k);
            p.aura = 1 - k * 0.6;
            p.armF = { shoulder: 1.55, elbow: 0.1, extend: k };
            p.armB = { shoulder: 1.45, elbow: 0.12, extend: k };
          }
        }
        break;
      }
      case "hit": {
        const k = clamp(this.stateT / 6, 0, 1);
        const rec = clamp((this.stateT - 6) / 8, 0, 1);
        p.lean = lerp(0.06, -0.5, easeOutCubic(k)) * (1 - rec) + 0.06 * rec;
        p.headTilt = -0.45 * (1 - rec);
        p.armF = { shoulder: 1.3 * (1 - rec) + 0.5 * rec, elbow: 0.9, extend: 0 };
        p.armB = { shoulder: -1.1 * (1 - rec) - 0.3 * rec, elbow: 0.8, extend: 0 };
        p.legF = { hip: 0.35, knee: 0.5 };
        p.legB = { hip: -0.4, knee: 0.6 };
        break;
      }
      case "ko": {
        // Lying flat: renderer rotates the whole body onto the floor.
        p.fall = this.koFall;
        p.lean = 0;
        p.armF = { shoulder: 1.2, elbow: 0.4, extend: 0 };
        p.armB = { shoulder: -0.8, elbow: 0.5, extend: 0 };
        p.legF = { hip: 0.25, knee: 0.35 };
        p.legB = { hip: -0.15, knee: 0.5 };
        break;
      }
      case "win": {
        const b = Math.sin(this.winBounce);
        p.bob = -Math.abs(b) * 10 * s;
        p.lean = 0.02;
        p.armF = { shoulder: 2.6, elbow: 0.25, extend: 0 }; // fist in the air
        p.armB = { shoulder: -0.4, elbow: 1.6, extend: 0 };
        p.legF = { hip: 0.12, knee: 0.25 };
        p.legB = { hip: -0.14, knee: 0.3 };
        break;
      }
      default: break;
    }
    return p;
  }
}
