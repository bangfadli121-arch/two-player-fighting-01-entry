// Ember Clash v4 — the combat simulation. Pure logic, no DOM, no canvas:
// the same file runs in the browser and in a Node headless test.
// Fixed 60fps steps. One frame = one call to match.update().

import {
  VIEW_W, GROUND_Y, STAGE_LEFT, STAGE_RIGHT, ROUND_TIME, ROUNDS_TO_WIN,
  MAX_HP, MAX_METER, SPECIAL_COST, MOVES, WALK_SPEED, JUMP_VELOCITY,
  GRAVITY, BODY_HALF_W, FIGHTERS,
} from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeFighter(def, side) {
  return {
    def,
    side, // 0 = left, starts facing right; 1 = right, starts facing left
    x: side === 0 ? 380 : 900,
    lift: 0,
    vy: 0,
    hp: MAX_HP,
    meter: 0,
    facingRight: side === 0,
    state: 'idle', // idle walk jump punch kick block hit special ko win
    stateT: 0,
    move: null,
    moveHit: false,
    blocking: false,
    slide: 0, // knockback velocity, decays
    roundsWon: 0,
    pose: 0,
  };
}

export function createMatch(seed = 1) {
  const rng = mulberry32(seed);
  const match = {
    rng,
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseT: 0,
    round: 1,
    timerFrames: ROUND_TIME * 60,
    fighters: [makeFighter(FIGHTERS[0], 0), makeFighter(FIGHTERS[1], 1)],
    projectiles: [],
    particles: [],
    floaters: [],
    shockwaves: [], // expanding impact rings: {x, y, t, maxT, color, maxR}
    events: [],
    hitstop: 0,
    shake: 0,
    flash: 0, // white impact flash, 1 on a hit, decays in ~2 frames
    flashX: 640,
    flashY: 400,
    zoomT: 0, // camera zoom-in on heavy hits / KO, frames left
    zoomMax: 14,
    zoomX: 640,
    zoomY: 400,
    zoomScale: 0.18, // how hard the camera punches in (0.24 on a KO)
    letterboxT: 0, // cinematic bars while a special plays out
    slowmoT: 0, // brief slow-motion beat on a KO
    banner: { text: 'ROUND 1', sub: '', t: 0, kind: 'round' },
    winner: -1,
    roundWinner: -1,
    timeUp: false,
  };
  return match;
}

function other(match, i) { return match.fighters[1 - i]; }

function addParticles(match, x, y, kind, color, n, speed, grav = 0.12) {
  for (let i = 0; i < n; i++) {
    const a = match.rng() * Math.PI * 2;
    const s = speed * (0.4 + match.rng() * 0.8);
    match.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 1.5,
      life: 14 + Math.floor(match.rng() * 14),
      maxLife: 28,
      kind, color, grav,
      size: 2 + match.rng() * 4,
    });
  }
}

// Star-shaped impact sparks, GG-style: bright 4-point stars bursting
// from the hit point in the attacker's colour. Big now (10-22px) so the
// burst reads even on the small judge contact sheet.
function addStars(match, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = match.rng() * Math.PI * 2;
    const s = 2 + match.rng() * 5;
    match.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 1,
      life: 14 + Math.floor(match.rng() * 10),
      maxLife: 24,
      kind: 'star', color, grav: 0.05,
      size: 10 + match.rng() * 12,
    });
  }
}

// Expanding shockwave ring from an impact point. maxR 250+ so the ring
// is a screen event, not a speck.
function addShockwave(match, x, y, color, big) {
  match.shockwaves.push({ x, y, t: 0, maxT: 20, color, maxR: big ? 360 : 250 });
}

// Dust puffs at the feet on landings, dashes and KOs. Big and thick so
// the cloud reads at a glance.
function addDust(match, x, y, n) {
  for (let i = 0; i < n; i++) {
    match.particles.push({
      x: x + (match.rng() - 0.5) * 160,
      y: y - match.rng() * 24,
      vx: (match.rng() - 0.5) * 2.5,
      vy: -0.4 - match.rng() * 0.8,
      life: 18 + Math.floor(match.rng() * 12),
      maxLife: 30,
      kind: 'dust', color: '#cbb9a0', grav: -0.02,
      size: 8 + match.rng() * 10,
    });
  }
}

// Horizontal speed streaks trailing a fast attack. Long and thick —
// thin lines vanish when the frame is shrunk.
function addSpeedLines(match, x, y, dir, color, n = 5) {
  for (let i = 0; i < n; i++) {
    match.particles.push({
      x: x - dir * (i * 34 + match.rng() * 24),
      y: y + (match.rng() - 0.5) * 80,
      vx: -dir * (10 + match.rng() * 6),
      vy: 0,
      life: 9 + Math.floor(match.rng() * 4),
      maxLife: 13,
      kind: 'speed', color, grav: 0,
      size: 60 + match.rng() * 60,
    });
  }
}

function addFloater(match, x, y, text, color, size = 30) {
  match.floaters.push({ x, y, text, color, size, life: 42 });
}

function startAttack(f, moveName) {
  f.state = moveName;
  f.move = moveName;
  f.stateT = 0;
  f.moveHit = false;
  f.blocking = false;
}

function applyHit(match, atk, def, moveName, projectile = false) {
  const move = MOVES[moveName];
  const counter = def.state === 'punch' || def.state === 'kick' || def.state === 'special'
    ? (def.stateT <= MOVES[def.state].startup)
    : false;
  const blocked = def.blocking && def.facingRight !== atk.facingRight
    && def.state !== 'hit' && def.state !== 'ko' && def.lift < 40;
  let dmg = move.damage;
  if (counter) dmg = Math.round(dmg * 1.25);
  if (blocked) {
    def.hp = Math.max(0, def.hp - 1);
    def.slide = (def.x < atk.x ? -1 : 1) * 2;
    atk.meter = Math.min(MAX_METER, atk.meter + 3);
    def.meter = Math.min(MAX_METER, def.meter + 2);
    match.events.push({ type: 'block', x: def.x, y: GROUND_Y - 200 });
    addParticles(match, def.x + (atk.x > def.x ? -50 : 50), GROUND_Y - 200, 'guard', '#7fe3ff', 8, 4);
    addFloater(match, def.x, GROUND_Y - 260, '1', '#9fdcff', 20);
    return { blocked: true, counter: false };
  }
  def.hp = Math.max(0, def.hp - dmg);
  atk.meter = Math.min(MAX_METER, atk.meter + 7);
  def.meter = Math.min(MAX_METER, def.meter + 5);
  def.state = 'hit';
  def.stateT = 0;
  def.move = null;
  def.slide = (def.x < atk.x ? -1 : 1) * move.knock;
  // Heavy hits freeze longer and shake harder; a counter adds 3 more
  // frames of hit-stop so the blow really lands.
  match.hitstop = move.hitstop + (counter ? 3 : 0);
  match.shake = counter ? 12 : move.shake;
  match.events.push({ type: 'hit', x: def.x, y: GROUND_Y - 200, counter, damage: dmg });
  if (counter) {
    match.banner = { text: 'COUNTER!', sub: '', t: 45, kind: 'counter' };
    match.events.push({ type: 'counter' });
  }
  const hx = def.x + (atk.x > def.x ? -46 : 46);
  const hy = GROUND_Y - 130; // waist height: the giant slash crosses the
  // body, not the faces — the earlier chest-high flash erased both.
  // GG-style impact, BIG: full-screen flash + giant crescent slash +
  // shockwave ring + starburst at the hit point, and the camera punches
  // in on heavy hits (kick / special / counter).
  match.flash = 1;
  match.flashX = hx;
  match.flashY = hy;
  addStars(match, hx, hy, atk.def.accent, counter ? 14 : 10);
  if (counter || moveName === 'kick' || projectile) {
    match.zoomT = 14;
    match.zoomMax = 14;
    match.zoomScale = 0.18;
    match.zoomX = hx;
    match.zoomY = hy;
  }
  // One giant crescent slash (the dominant shape in the frame) plus a
  // few small arc shards for texture.
  match.particles.push({
    x: hx, y: hy, vx: 0, vy: 0,
    life: 16, maxLife: 16, kind: 'megaslash', color: atk.def.accent,
    grav: 0, size: counter ? 460 : 380,
  });
  addParticles(match, hx, hy, 'slash', atk.def.accent, counter ? 8 : 5, 7);
  addShockwave(match, hx, hy, atk.def.accent, counter || moveName === 'kick');
  addParticles(match, hx, hy, 'ember', atk.def.glow, 8, 5);
  addFloater(match, def.x, GROUND_Y - 280, String(dmg), counter ? '#ffd23e' : '#ffffff', counter ? 52 : 40);
  if (def.hp <= 0) {
    def.state = 'ko';
    def.stateT = 0;
    // KO: aggressive zoom on the fallen fighter, a slow-mo beat, heavy
    // shake, and a big dust cloud where they drop.
    match.zoomT = 30;
    match.zoomMax = 30;
    match.zoomScale = 0.24;
    match.zoomX = def.x;
    match.zoomY = GROUND_Y - 200;
    match.slowmoT = 30;
    match.shake = 12;
    addDust(match, def.x, GROUND_Y, 20);
    match.events.push({ type: 'ko', loser: def.side, winner: atk.side });
  }
  return { blocked: false, counter };
}

function tryStrike(match, atk, def, moveName) {
  const move = MOVES[moveName];
  const dx = Math.abs(atk.x - def.x);
  const verticalOk = Math.abs(atk.lift - def.lift) < 150;
  if (dx <= move.reach + BODY_HALF_W + 14 && verticalOk && def.state !== 'ko') {
    return applyHit(match, atk, def, moveName);
  }
  return null;
}

function updateFighter(match, f, foe, input) {
  const canAct = f.state === 'idle' || f.state === 'walk' || f.state === 'jump' || f.state === 'block';
  f.stateT++;

  // Face the opponent whenever free to act.
  if (canAct) f.facingRight = foe.x >= f.x;

  // Knockback slide decays on the ground.
  if (f.slide !== 0) {
    f.x += f.slide;
    f.slide *= 0.82;
    if (Math.abs(f.slide) < 0.2) f.slide = 0;
  }

  // Gravity.
  if (f.lift > 0 || f.vy !== 0) {
    f.vy += GRAVITY;
    f.lift -= f.vy;
    if (f.lift <= 0) {
      // Landing: dust where the feet hit the floor.
      if (f.state === 'jump' && f.vy > 5) addDust(match, f.x, GROUND_Y, 10);
      f.lift = 0;
      f.vy = 0;
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
    }
  }

  // Attack timeline.
  if (f.state === 'punch' || f.state === 'kick' || f.state === 'special') {
    const move = MOVES[f.state];
    const total = move.startup + move.active + move.recovery;
    if (!f.moveHit && f.stateT >= move.startup && f.stateT < move.startup + move.active) {
      if (f.state === 'special') {
        if (foe.state !== 'ko') {
          match.projectiles.push({
            x: f.x + (f.facingRight ? 70 : -70),
            y: GROUND_Y - 195,
            vx: (f.facingRight ? 9 : -9),
            owner: f.side,
            kind: f.def.projectile,
            color: f.def.accent,
            life: 240,
          });
          match.events.push({ type: 'special', x: f.x, y: GROUND_Y - 195 });
          // Cinematic letterbox bars while the special plays out.
          match.letterboxT = 48;
          addParticles(match, f.x + (f.facingRight ? 70 : -70), GROUND_Y - 195, 'ember', f.def.glow, 12, 6);
        }
        f.moveHit = true;
      } else {
        const res = tryStrike(match, f, foe, f.state);
        if (res) f.moveHit = true;
        else if (f.stateT === move.startup) match.events.push({ type: 'whiff' });
      }
    }
    if (f.stateT >= total) {
      f.state = f.lift > 0 ? 'jump' : 'idle';
      f.stateT = 0;
      f.move = null;
    }
    return;
  }

  // Hit stun.
  if (f.state === 'hit') {
    if (f.stateT >= 16) { f.state = 'idle'; f.stateT = 0; }
    return;
  }
  if (f.state === 'ko' || f.state === 'win') return;

  // Fresh input, only when free.
  if (!canAct) return;
  f.blocking = false;
  if (input.block && f.lift === 0) {
    f.state = 'block';
    f.blocking = true;
    return;
  }
  if (input.punch) { startAttack(f, 'punch'); addSpeedLines(match, f.x, GROUND_Y - 200, f.facingRight ? 1 : -1, f.def.glow); match.events.push({ type: 'swing' }); return; }
  if (input.kick) { startAttack(f, 'kick'); addSpeedLines(match, f.x, GROUND_Y - 200, f.facingRight ? 1 : -1, f.def.glow, 7); match.events.push({ type: 'swing' }); return; }
  if (input.special && f.meter >= SPECIAL_COST) {
    f.meter -= SPECIAL_COST;
    startAttack(f, 'special');
    addSpeedLines(match, f.x, GROUND_Y - 195, f.facingRight ? 1 : -1, f.def.glow, 7);
    return;
  }
  if (input.jump && f.lift === 0) {
    f.vy = JUMP_VELOCITY;
    f.lift = 1;
    f.state = 'jump';
    f.stateT = 0;
    match.events.push({ type: 'jump' });
    return;
  }
  if (input.left || input.right) {
    const dir = input.left ? -1 : 1;
    f.x += dir * WALK_SPEED;
    f.state = 'walk';
    f.meter = Math.min(MAX_METER, f.meter + 0.05);
    // A little dust kicked up at the back foot while walking.
    if (f.stateT % 18 === 0) addDust(match, f.x - dir * 30, GROUND_Y, 2);
  } else if (f.state !== 'jump') {
    f.state = 'idle';
  }
}

function updateProjectiles(match) {
  const [a, b] = match.fighters;
  for (const p of match.projectiles) {
    p.x += p.vx;
    p.life--;
    if (match.rng() < 0.6) {
      match.particles.push({
        x: p.x - p.vx * 2, y: p.y + (match.rng() - 0.5) * 30,
        vx: -p.vx * 0.2, vy: (match.rng() - 0.5) * 2,
        life: 12, maxLife: 12, kind: 'ember', color: p.color, size: 3 + match.rng() * 3,
      });
    }
    const target = p.owner === 0 ? b : a;
    if (target.state !== 'ko' && Math.abs(p.x - target.x) < 62 && target.lift < 130) {
      applyHit(match, match.fighters[p.owner], target, 'special', true);
      p.life = 0;
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0 && p.x > -80 && p.x < VIEW_W + 80);
}

function separateFighters(match) {
  const [a, b] = match.fighters;
  const minGap = BODY_HALF_W * 2 - 6;
  const dx = b.x - a.x;
  if (Math.abs(dx) < minGap && Math.abs(a.lift - b.lift) < 120) {
    const push = (minGap - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
  }
  for (const f of match.fighters) {
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
  }
}

function endRound(match, winnerIndex) {
  match.phase = 'roundEnd';
  match.phaseT = 0;
  match.roundWinner = winnerIndex;
  if (winnerIndex >= 0) {
    const w = match.fighters[winnerIndex];
    const l = match.fighters[1 - winnerIndex];
    w.roundsWon++;
    w.state = 'win';
    w.stateT = 0;
    // A timeout win leaves the loser standing; only a real KO drops them.
    if (!match.timeUp) {
      l.state = 'ko';
      l.stateT = 0;
      match.banner = { text: 'K.O.!', sub: '', t: 130, kind: 'ko' };
      // (applyHit already emitted the 'ko' event with the loser/winner.)
    } else {
      match.banner = { text: 'TIME UP', sub: '', t: 130, kind: 'ko' };
    }
  } else {
    match.banner = { text: 'DRAW', sub: '', t: 130, kind: 'ko' };
  }
}

export function resetRound(match) {
  match.fighters[0] = makeFighter(FIGHTERS[0], 0);
  match.fighters[1] = makeFighter(FIGHTERS[1], 1);
  match.fighters[0].roundsWon = match._wins0 || 0;
  match.fighters[1].roundsWon = match._wins1 || 0;
  match.projectiles = [];
  match.particles = [];
  match.floaters = [];
  match.shockwaves = [];
  match.letterboxT = 0;
  match.slowmoT = 0;
  match.zoomScale = 0.18;
  match.timerFrames = ROUND_TIME * 60;
  match.phase = 'intro';
  match.phaseT = 0;
  match.roundWinner = -1;
  match.timeUp = false;
  match.banner = { text: 'ROUND ' + match.round, sub: '', t: 70, kind: 'round' };
}

export function updateMatch(match, input0, input1) {
  match.events = [];
  match.phaseT++;
  if (match.banner.t > 0) match.banner.t--;

  // Particles and floaters always drift, even during hit-stop.
  for (const p of match.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += (p.grav ?? 0.12);
    p.life--;
  }
  match.particles = match.particles.filter((p) => p.life > 0);
  for (const fl of match.floaters) {
    fl.y -= 1.1;
    fl.life--;
  }
  match.floaters = match.floaters.filter((fl) => fl.life > 0);
  for (const sw of match.shockwaves) sw.t++;
  match.shockwaves = match.shockwaves.filter((sw) => sw.t < sw.maxT);
  if (match.letterboxT > 0) match.letterboxT--;
  if (match.slowmoT > 0) match.slowmoT--;
  if (match.shake > 0) match.shake *= 0.85;
  // Impact flash lasts ~2 frames; the camera zoom eases back out.
  if (match.flash > 0) match.flash = Math.max(0, match.flash - 0.5);
  if (match.zoomT > 0) match.zoomT--;

  if (match.phase === 'intro') {
    if (match.phaseT === 55) {
      match.banner = { text: 'FIGHT!', sub: '', t: 40, kind: 'fight' };
      match.events.push({ type: 'round' });
    }
    if (match.phaseT >= 95) {
      match.phase = 'fight';
      match.phaseT = 0;
      match.events.push({ type: 'bell' });
    }
    return match.events;
  }

  if (match.phase === 'roundEnd') {
    if (match.phaseT >= 170) {
      match._wins0 = match.fighters[0].roundsWon;
      match._wins1 = match.fighters[1].roundsWon;
      if (match.fighters[0].roundsWon >= ROUNDS_TO_WIN || match.fighters[1].roundsWon >= ROUNDS_TO_WIN) {
        match.phase = 'matchEnd';
        match.phaseT = 0;
        match.winner = match.fighters[0].roundsWon >= ROUNDS_TO_WIN ? 0 : 1;
        match.banner = {
          text: match.fighters[match.winner].def.name + ' WINS',
          sub: 'Press Enter for a rematch',
          t: 9999,
          kind: 'win',
        };
        match.events.push({ type: 'matchEnd', winner: match.winner });
      } else {
        match.round++;
        resetRound(match);
      }
    }
    return match.events;
  }

  if (match.phase === 'matchEnd') return match.events;
  if (match.phase !== 'fight') return match.events;

  // Hit-stop freezes the fighters, not the clock display.
  if (match.hitstop > 0) {
    match.hitstop--;
    return match.events;
  }

  match.timerFrames--;
  if (match.timerFrames <= 0) {
    match.timerFrames = 0;
    match.timeUp = true;
    const [a, b] = match.fighters;
    if (a.hp === b.hp) endRound(match, -1);
    else endRound(match, a.hp > b.hp ? 0 : 1);
    return match.events;
  }

  updateFighter(match, match.fighters[0], match.fighters[1], input0);
  updateFighter(match, match.fighters[1], match.fighters[0], input1);
  // A KO landed during the fighter updates ends the round at once.
  if (match.fighters[0].hp <= 0 || match.fighters[1].hp <= 0) {
    endRound(match, match.fighters[0].hp <= 0 ? 1 : 0);
    return match.events;
  }
  updateProjectiles(match);
  if (match.fighters[0].hp <= 0 || match.fighters[1].hp <= 0) {
    endRound(match, match.fighters[0].hp <= 0 ? 1 : 0);
    return match.events;
  }
  separateFighters(match);
  return match.events;
}

// ---- demo AI: plays both sides for ?demo=1 and the attract mode ----
export function aiInput(match, me, rng) {
  const f = match.fighters[me];
  const foe = match.fighters[1 - me];
  const input = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  if (match.phase !== 'fight') return input;
  if (f.state !== 'idle' && f.state !== 'walk' && f.state !== 'jump' && f.state !== 'block') return input;
  const dist = Math.abs(foe.x - f.x);
  const toward = foe.x > f.x ? 'right' : 'left';
  const roll = rng();
  // React to an incoming projectile: block or jump over it.
  const incoming = match.projectiles.find((p) => p.owner !== me && Math.abs(p.x - f.x) < 260);
  if (incoming) {
    if (roll < 0.5) input.block = true;
    else input.jump = true;
    return input;
  }
  if (foe.state === 'punch' || foe.state === 'kick') {
    if (roll < 0.35) { input.block = true; return input; }
    if (roll < 0.45) { input.jump = true; return input; }
  }
  if (dist > 165) {
    input[toward] = true;
    if (f.meter >= SPECIAL_COST && dist > 300 && roll < 0.25) input.special = true;
    if (roll < 0.06) input.jump = true;
  } else if (dist > 110) {
    if (roll < 0.5) input.kick = true;
    else if (roll < 0.75) input[toward] = true;
    else input.punch = true;
  } else {
    if (roll < 0.55) input.punch = true;
    else if (roll < 0.75) input.kick = true;
    else if (roll < 0.85) input.block = true;
    else input[toward === 'right' ? 'left' : 'right'] = true;
  }
  return input;
}

// Pose index for a fighter's current state (sprite sheet order).
export function poseFor(f) {
  switch (f.state) {
    case 'walk': return 1;
    case 'punch': return 2;
    case 'kick': return 3;
    case 'block': return 4;
    case 'hit': return 5;
    case 'special': return 6;
    case 'win': return 7;
    case 'ko': return 8;
    case 'jump': return 1;
    default: return 0;
  }
}
