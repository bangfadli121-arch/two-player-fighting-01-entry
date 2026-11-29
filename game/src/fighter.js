'use strict';
/* Ember Clash — fighter state machine, physics and combat.
   States: idle / walk / jump / punch / kick / special / block / hit / ko / win.
   Attacks run startup -> active -> recovery; hits land once per swing at
   85% of the move's reach. A hit during the foe's startup is a COUNTER. */

class Fighter {
  constructor(def, side, x) {
    this.def = def;
    this.side = side;
    this.x = x;
    this.y = EMBER.GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = side === 'p1' ? 1 : -1;
    this.onGround = true;
    this.state = 'idle';
    this.stateT = 0;
    this.move = null;
    this.moveHitDone = false;
    this.hp = EMBER.MAX_HP;
    this.meter = 0;
    this.wins = 0;
    this.specialCd = 0;
    this.projectilesNear = false;
    this.walkPhase = 0;
    this.pose = JSON.parse(JSON.stringify(POSES.idle));
    this.flash = 0;
    this.alive = true;
  }

  get moveDef() { return this.move ? MOVES[this.move] : null; }

  get busy() {
    return this.state === 'punch' || this.state === 'kick' ||
           this.state === 'special' || this.state === 'hit';
  }

  startMove(name, world) {
    if (this.state === 'ko' || !this.alive) return;
    if (name === 'special') {
      if (this.meter < EMBER.SPECIAL_COST || this.specialCd > 0) return;
      this.meter -= EMBER.SPECIAL_COST;
      this.specialCd = EMBER.SPECIAL_COOLDOWN;
    }
    this.move = name;
    this.state = name;
    this.stateT = 0;
    this.moveHitDone = false;
    if (name !== 'special') AudioSys.whiff();
  }

  takeHit(dmg, kb, dir, isCounter, world) {
    if (this.state === 'ko' || !this.alive) return;
    const blocking = this.state === 'block' && this.facing === -dir;
    if (blocking) {
      this.hp = Math.max(1, this.hp - 1);
      world.spawnBlockSpark(this.x + dir * 46, this.y - 280);
      AudioSys.block();
      this.meter = clamp(this.meter + 4, 0, EMBER.MAX_METER);
      return;
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.meter = clamp(this.meter + dmg * 0.6, 0, EMBER.MAX_METER);
    this.state = 'hit';
    this.stateT = 0;
    this.move = null;
    this.vx = kb * dir;
    this.flash = 6;
    world.hitstop = Math.max(world.hitstop, isCounter ? 9 : 7);
    world.shake = Math.max(world.shake, isCounter ? 9 : 6);
    world.spawnHitBurst(this.x - dir * 30, this.y - 290, this.def, isCounter);
    world.spawnDamageNumber(this.x - dir * 30, this.y - 350, dmg, isCounter);
    if (isCounter) world.showCounter();
    AudioSys.hit();
    if (this.hp <= 0) this.knockOut(world);
  }

  knockOut(world) {
    this.hp = 0;
    this.alive = false;
    this.state = 'ko';
    this.stateT = 0;
    this.move = null;
    this.vx = 0;
    world.shake = 14;
    AudioSys.ko();
  }

  update(input, foe, world) {
    if (this.specialCd > 0) this.specialCd--;
    if (this.flash > 0) this.flash--;
    this.stateT++;

    if (this.state === 'ko' || this.state === 'win') {
      this.vx = 0;
      this.blendPose();
      return;
    }

    const md = this.moveDef;
    if (md) {
      const total = md.startup + md.active + md.recover;
      if (this.state === 'special' && this.stateT === md.startup) {
        world.spawnProjectile(this);
        AudioSys.special();
      }
      if (!this.moveHitDone && this.state !== 'special' &&
          this.stateT >= md.startup && this.stateT < md.startup + md.active) {
        this.tryStrike(foe, md, world);
      }
      if (this.stateT >= total) {
        this.state = 'idle';
        this.stateT = 0;
        this.move = null;
      }
      this.vx = 0;
    } else if (this.state === 'hit') {
      if (this.stateT > 14) { this.state = 'idle'; this.stateT = 0; }
    } else {
      if (!this.onGround) this.state = 'jump';
      else if (input.block) this.state = 'block';
      else if (input.left || input.right) this.state = 'walk';
      else this.state = 'idle';

      if (this.state === 'walk') {
        const dir = input.left ? -1 : 1;
        this.vx = dir * EMBER.WALK_SPEED;
        this.walkPhase += 0.22;
      } else {
        this.vx = 0;
      }
      if (this.onGround && input.jump && this.state !== 'block') {
        this.vy = EMBER.JUMP_V;
        this.onGround = false;
        this.state = 'jump';
        this.stateT = 0;
      }
      if (this.onGround && !this.busy) {
        if (input.punch) this.startMove('punch', world);
        else if (input.kick) this.startMove('kick', world);
        else if (input.special) this.startMove('special', world);
      }
    }

    if (this.onGround && (this.state === 'idle' || this.state === 'walk' || this.state === 'block')) {
      this.facing = foe.x >= this.x ? 1 : -1;
    }

    if (!this.onGround) {
      this.vy += EMBER.GRAVITY;
      this.y += this.vy;
      if (this.y >= EMBER.GROUND_Y) {
        this.y = EMBER.GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.state = 'idle';
        this.stateT = 0;
        world.spawnDust(this.x, this.y);
      }
    }

    this.x += this.vx;
    this.x = clamp(this.x, 64, EMBER.W - 64);
    this.blendPose();
  }

  tryStrike(foe, md, world) {
    if (!foe.alive || foe.state === 'ko') return;
    const dir = this.facing;
    const gap = (foe.x - this.x) * dir;
    const vertical = Math.abs(foe.y - this.y);
    if (gap > 30 && gap < md.reach + 60 && vertical < 130) {
      this.moveHitDone = true;
      const foeStartup = foe.moveDef && foe.stateT < foe.moveDef.startup;
      const isCounter = !!foeStartup;
      const dmg = isCounter ? Math.round(md.dmg * 1.25) : md.dmg;
      this.meter = clamp(this.meter + md.meter, 0, EMBER.MAX_METER);
      foe.takeHit(dmg, md.kb, dir, isCounter, world);
      if (this.state === 'punch') AudioSys.punch();
      else AudioSys.kick();
    }
  }

  /* --- pose blending: smooth joint angles, never snapping --- */
  poseTarget(time) {
    const st = this.state;
    if (st === 'walk') {
      const p = (Math.sin(this.walkPhase) + 1) / 2;
      return mixPose(POSES.walk, POSES.walk2, p);
    }
    if (st === 'punch' || st === 'kick' || st === 'special') {
      const md = this.moveDef;
      const t = md ? this.stateT / (md.startup + md.active + md.recover) : 0;
      const windEnd = md ? md.startup / (md.startup + md.active + md.recover) : 0.4;
      const actEnd = md ? (md.startup + md.active) / (md.startup + md.active + md.recover) : 0.55;
      const wind = POSES[st + 'Wind'];
      const hit = POSES[st + 'Hit'];
      if (t < windEnd) return mixPose(POSES.idle, wind, easeOut(t / Math.max(0.01, windEnd)));
      if (t < actEnd) return mixPose(wind, hit, easeOut((t - windEnd) / Math.max(0.01, actEnd - windEnd)));
      return mixPose(hit, POSES.idle, easeInOut((t - actEnd) / Math.max(0.01, 1 - actEnd)));
    }
    if (st === 'idle') {
      const p = JSON.parse(JSON.stringify(POSES.idle));
      p.crouch += Math.sin(time * 0.09) * 2.2;
      p.lean += Math.sin(time * 0.09) * 0.012;
      return p;
    }
    if (POSES[st]) return POSES[st];
    return POSES.idle;
  }

  blendPose() {
    const target = this.poseTarget(GameTime.now);
    blendPoseInto(this.pose, target, 0.38);
  }
}

function mixPose(a, b, t) {
  const out = {};
  for (const k in a) {
    if (typeof a[k] === 'number') out[k] = lerp(a[k], b[k], t);
    else {
      out[k] = {};
      for (const j in a[k]) out[k][j] = lerp(a[k][j], b[k][j], t);
    }
  }
  return out;
}

function blendPoseInto(cur, target, k) {
  for (const key in target) {
    if (typeof target[key] === 'number') cur[key] = lerp(cur[key], target[key], k);
    else {
      for (const j in target[key]) cur[key][j] = lerp(cur[key][j], target[key][j], k);
    }
  }
}

/* Global frame clock the renderers read for idle sway and effects. */
const GameTime = { now: 0 };
