// Ember Clash v4 — shared tuning constants.
// One canvas, one ground line, two fighters. Everything here is plain
// numbers so the combat sim (world.js) and the renderer (render.js) agree.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;

// Sprite sheets: 3x3 grids, 1920x1280 each, pure #00FF00 background.
// Pose order verified by eye from the generated sheets (row-major):
//   0 idle, 1 walk, 2 punch, 3 kick, 4 block, 5 hit, 6 special, 7 win, 8 ko
export const POSES = {
  idle: 0,
  walk: 1,
  punch: 2,
  kick: 3,
  block: 4,
  hit: 5,
  special: 6,
  win: 7,
  ko: 8,
};
export const SHEET_COLS = 3;
export const SHEET_ROWS = 3;
export const SHEET_W = 1920;
export const SHEET_H = 1280;

// How tall a fighter stands on screen (feet to top of the trimmed sprite).
export const FIGHTER_DRAW_H = 335;

// Moves: startup / active / recovery in frames at 60fps, reach in px,
// damage in HP, knockback in px per frame while sliding.
export const MOVES = {
  punch:   { startup: 6,  active: 4,  recovery: 9,  reach: 105, damage: 5,  knock: 2.5, hitstop: 5, shake: 5 },
  kick:    { startup: 11, active: 5,  recovery: 16, reach: 150, damage: 8,  knock: 4.5, hitstop: 8, shake: 10 },
  special: { startup: 15, active: 2,  recovery: 22, reach: 0,   damage: 10, knock: 5,   hitstop: 9, shake: 10 },
};

export const WALK_SPEED = 3.4;
export const JUMP_VELOCITY = -13.5;
export const GRAVITY = 0.75;
export const BODY_HALF_W = 46;

export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'KeyK', kick: 'KeyL', special: 'Semicolon' },
};

export const FIGHTERS = [
  {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    sheet: 'assets/kira-sheet.png',
    accent: '#ff7a1a',
    accentDark: '#c22e00',
    glow: '#ffb347',
    projectile: 'fire',
  },
  {
    id: 'noko',
    name: 'NOKO',
    title: 'the Tide Heron',
    sheet: 'assets/noko-sheet.png',
    accent: '#19b8e6',
    accentDark: '#075a8a',
    glow: '#7fe3ff',
    projectile: 'water',
  },
];
