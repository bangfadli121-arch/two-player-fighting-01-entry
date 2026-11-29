// Ember Clash v4 — deterministic screenshot scenes. Each scene poses the
// real match state (fighters, HP, meter, timer, particles, banner) and the
// renderer draws it exactly as the live game would. Nothing here is a
// mock: the same world + render code runs in play.

import { GROUND_Y, MAX_HP } from './config.js';

function slashBurst(match, x, y, color) {
  for (let i = 0; i < 4; i++) {
    match.particles.push({
      x: x + (match.rng() - 0.5) * 40,
      y: y + (match.rng() - 0.5) * 40,
      vx: (match.rng() - 0.5) * 4,
      vy: (match.rng() - 0.5) * 4 - 1,
      life: 20, maxLife: 28, kind: 'slash', color,
      size: 4,
    });
  }
  for (let i = 0; i < 6; i++) {
    match.particles.push({
      x: x + (match.rng() - 0.5) * 80,
      y: y + (match.rng() - 0.5) * 80,
      vx: (match.rng() - 0.5) * 8,
      vy: (match.rng() - 0.5) * 8 - 2,
      life: 22, maxLife: 28, kind: 'ember', color: '#ffb347',
      size: 3,
    });
  }
}

export function setupShot(match, name) {
  const [kira, noko] = match.fighters;
  match.phase = 'fight';
  match.phaseT = 999;
  match.hitstop = 0;
  match.shake = 0;
  match.projectiles = [];
  match.particles = [];
  match.floaters = [];
  match.banner = { text: '', sub: '', t: 0, kind: 'round' };

  if (name === 'play') {
    // Kira's punch landing: Noko reeling in the hit pose, slash arc and
    // a floating 5 above her, health bars showing the exchange.
    kira.x = 520; kira.state = 'punch'; kira.stateT = 7; kira.move = 'punch';
    kira.hp = 88; kira.meter = 42; kira.facingRight = true;
    noko.x = 648; noko.state = 'hit'; noko.stateT = 5;
    noko.hp = 61; noko.meter = 66; noko.facingRight = false;
    match.timerFrames = 47 * 60;
    slashBurst(match, 606, GROUND_Y - 175, '#ff7a1a');
    match.floaters.push({ x: 600, y: GROUND_Y - 330, text: '5', color: '#ffffff', size: 34, life: 42 });
    match.banner = { text: 'COUNTER!', sub: '', t: 30, kind: 'counter' };
    return 'fight';
  }

  if (name === 'special') {
    // Kira's Foxfire already travelling; Noko holding block, guard ring up.
    kira.x = 430; kira.state = 'special'; kira.stateT = 18; kira.move = 'special';
    kira.hp = 74; kira.meter = 8; kira.facingRight = true;
    noko.x = 880; noko.state = 'block'; noko.stateT = 20; noko.blocking = true;
    noko.hp = 70; noko.meter = 81; noko.facingRight = false;
    match.timerFrames = 33 * 60;
    match.projectiles.push({
      x: 690, y: GROUND_Y - 195, vx: 9, owner: 0,
      kind: 'fire', color: '#ff7a1a', life: 200,
    });
    for (let i = 0; i < 6; i++) {
      match.particles.push({
        x: 690 - i * 22, y: GROUND_Y - 195 + (match.rng() - 0.5) * 26,
        vx: -2, vy: 0, life: 12, maxLife: 12, kind: 'ember', color: '#ff7a1a', size: 3,
      });
    }
    match.particles.push({
      x: 830, y: GROUND_Y - 200, vx: 0, vy: 0,
      life: 20, maxLife: 28, kind: 'guard', color: '#7fe3ff', size: 4,
    });
    return 'fight';
  }

  if (name === 'end') {
    // Match point: Noko down in the KO pose on the right, Kira in
    // victory on the left — both fully visible, banner clear of faces.
    kira.x = 360; kira.state = 'win'; kira.stateT = 40;
    kira.hp = 54; kira.meter = 20; kira.facingRight = true; kira.roundsWon = 2;
    noko.x = 880; noko.state = 'ko'; noko.stateT = 40;
    noko.hp = 0; noko.meter = 30; noko.facingRight = false; noko.roundsWon = 0;
    match.timerFrames = 12 * 60;
    match.phase = 'matchEnd';
    match.winner = 0;
    match.banner = { text: 'KIRA WINS', sub: 'Press Enter for a rematch', t: 9999, kind: 'win' };
    return 'fight';
  }

  // 'start' and anything else: the title screen.
  kira.x = 380; kira.state = 'idle'; kira.stateT = 0;
  noko.x = 900; noko.state = 'idle'; noko.stateT = 0;
  return 'title';
}
