// Ember Clash — settings.js
// One clear job: every tunable number, fighter definition and move table.
// Nothing here draws or updates; it only describes the game.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 612;
export const GRAVITY = 0.9;
export const WALK_SPEED = 3.4;
export const JUMP_VELOCITY = -15.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const HIT_STOP_PUNCH = 4;
export const HIT_STOP_KICK = 6;
export const HIT_STOP_SPECIAL = 8;

// Move table. Frames are 60fps logic ticks.
// startup: wind-up before the hitbox appears (anticipation).
// active:  hitbox is live. recover: vulnerable cooldown after.
// reach:   horizontal range from the fighter's chest, in pixels.
export const MOVES = {
  punch: {
    startup: 5, active: 3, recover: 9,
    reach: 92, damage: 6, push: 7, hitstun: 11, blockstun: 7,
    meterGain: 7, shake: 3, stop: HIT_STOP_PUNCH, sound: "punch",
  },
  kick: {
    startup: 10, active: 4, recover: 15,
    reach: 132, damage: 11, push: 13, hitstun: 15, blockstun: 10,
    meterGain: 10, shake: 5, stop: HIT_STOP_KICK, sound: "kick",
  },
  special: {
    startup: 13, active: 2, recover: 20,
    reach: 0, damage: 0, push: 0, hitstun: 0, blockstun: 0,
    meterGain: 0, shake: 4, stop: 3, sound: "special", cost: SPECIAL_COST,
  },
};

export const PROJECTILE = {
  speed: 9.5, radius: 20, damage: 13, push: 14, hitstun: 17, blockstun: 11,
};

// Fighter definitions. Silhouettes differ on purpose: Kira is compact and
// low with a tail and ears; Noko is tall and lean with a crest and scarf.
export const FIGHTERS = {
  kira: {
    id: "kira",
    name: "KIRA",
    title: "the Ember Fox",
    colors: {
      skin: "#f2c184", skinShade: "#d99a55",
      top: "#e8532f", topShade: "#b23418", topLight: "#ff8a4d",
      pants: "#3a2b4d", pantsShade: "#241a33",
      boots: "#7a2d16", hair: "#ff7a2a", hairShade: "#d94f0e",
      accent: "#ffd23e", sash: "#ffd23e",
    },
    height: 178, weight: 1.0, walkBob: 1.0,
    specialName: "Foxfire Bolt", specialColor: "#ff9a2a", specialGlow: "#ff5a00",
  },
  noko: {
    id: "noko",
    name: "NOKO",
    title: "the Tide Heron",
    colors: {
      skin: "#dfe9f2", skinShade: "#a9bfd0",
      top: "#1f7fb8", topShade: "#125a86", topLight: "#4db2e8",
      pants: "#16324a", pantsShade: "#0d2033",
      boots: "#0f4c6e", hair: "#37d0c4", hairShade: "#149a8e",
      accent: "#9ff5e4", sash: "#37d0c4",
    },
    height: 196, weight: 1.08, walkBob: 0.85,
    specialName: "Tide Surge", specialColor: "#35c8ff", specialGlow: "#0077ff",
  },
};

// Keyboard map. Two players share one keyboard.
export const CONTROLS = {
  p1: { left: "KeyA", right: "KeyD", jump: "KeyW", block: "KeyS", punch: "KeyF", kick: "KeyG", special: "KeyH" },
  p2: { left: "ArrowLeft", right: "ArrowRight", jump: "ArrowUp", block: "ArrowDown", punch: "KeyK", kick: "KeyL", special: "Semicolon" },
};

// Easing helpers used by the animation poses.
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
export function easeInCubic(t) { return t * t * t; }
export function easeOutBack(t) {
  const c = 1.70158;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}
export function easeOutElastic(t) {
  if (t === 0 || t === 1) return t;
  const c = (2 * Math.PI) / 3;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c) + 1;
}
export function smoothstep(t) { return t * t * (3 - 2 * t); }
