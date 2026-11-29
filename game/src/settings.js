'use strict';
/* Ember Clash — shared constants, fighter palettes and move data.
   Two original fighters, Kira the Ember Fox and Noko the Tide Heron,
   drawn in a cel-shaded anime style: thick outlines, two-tone shading,
   layered hair, detailed costumes. */

const EMBER = {
  W: 1280,
  H: 720,
  GROUND_Y: 598,
  GRAVITY: 0.85,
  WALK_SPEED: 3.6,
  JUMP_V: -15.2,
  ROUND_TIME: 60,
  MAX_HP: 100,
  MAX_METER: 100,
  SPECIAL_COST: 50,
  SPECIAL_COOLDOWN: 170,
  /* fighters render 1.35x their physics skeleton: big on screen, GGST-like */
  SCALE: 1.35,
};

/* Move frames are counted in 60fps ticks. */
const MOVES = {
  punch:   { startup: 5,  active: 3,  recover: 9,  reach: 122, dmg: 6,  kb: 5,  meter: 9 },
  kick:    { startup: 10, active: 4,  recover: 15, reach: 168, dmg: 10, kb: 9,  meter: 13 },
  special: { startup: 14, active: 2,  recover: 20, reach: 0,   dmg: 13, kb: 11, meter: 0 },
};

const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    accent: '#ff5a1e',
    accentDark: '#c22e05',
    accentLight: '#ffb347',
    skin: '#ffd9b0',
    skinShadow: '#e8a97c',
    hair: '#ff8a2a',
    hairDark: '#d95d0e',
    hairLight: '#ffd23e',
    top: '#e8442a',
    topDark: '#a91f12',
    topLight: '#ff7a52',
    trim: '#ffe9b0',
    pants: '#2b2f4e',
    pantsDark: '#171a30',
    boots: '#4a2418',
    bootsDark: '#2c130c',
    eye: '#7a2d00',
    meter: '#ff7a1e',
    face: '#ffd9b0',
  },
  noko: {
    id: 'noko',
    name: 'NOKO',
    title: 'the Tide Heron',
    accent: '#19c3d6',
    accentDark: '#0a7d92',
    accentLight: '#8ff2ff',
    skin: '#ffe3c4',
    skinShadow: '#eab183',
    hair: '#1fc4d8',
    hairDark: '#0b7f96',
    hairLight: '#b8f6ff',
    top: '#12a5b8',
    topDark: '#076b7d',
    topLight: '#5fe3f2',
    trim: '#eafcff',
    pants: '#16324a',
    pantsDark: '#0b1c2e',
    boots: '#123a4d',
    bootsDark: '#081f2c',
    eye: '#07303c',
    meter: '#2fd8ef',
    face: '#ffe3c4',
  },
};

/* Pose keyframes. Angles are radians; 0 = limb hanging straight down,
   positive = swung forward (toward the foe). The renderer blends between
   keyframes with easing, so motion stays smooth instead of snapping. */
const POSES = {
  idle:   { lean: 0.10, crouch: 6,  head: 0.00,
            armF: { sh: 0.55, el: 1.15 }, armB: { sh: 0.30, el: 1.35 },
            legF: { hip: 0.22, knee: 0.30 }, legB: { hip: -0.18, knee: 0.42 } },
  walk:   { lean: 0.16, crouch: 8,  head: 0.00,
            armF: { sh: 0.45, el: 1.05 }, armB: { sh: 0.20, el: 1.25 },
            legF: { hip: 0.55, knee: 0.25 }, legB: { hip: -0.45, knee: 0.55 } },
  walk2:  { lean: 0.16, crouch: 8,  head: 0.00,
            armF: { sh: 0.45, el: 1.05 }, armB: { sh: 0.20, el: 1.25 },
            legF: { hip: -0.45, knee: 0.55 }, legB: { hip: 0.55, knee: 0.25 } },
  jump:   { lean: 0.05, crouch: 2,  head: -0.05,
            armF: { sh: 0.90, el: 0.70 }, armB: { sh: -0.30, el: 0.90 },
            legF: { hip: 0.45, knee: 1.05 }, legB: { hip: -0.20, knee: 1.25 } },
  punchWind: { lean: 0.02, crouch: 10, head: 0.05,
            armF: { sh: -0.35, el: 1.55 }, armB: { sh: 0.55, el: 1.30 },
            legF: { hip: 0.30, knee: 0.45 }, legB: { hip: -0.25, knee: 0.55 } },
  punchHit:  { lean: 0.42, crouch: 7,  head: -0.04,
            armF: { sh: 1.62, el: 0.06 }, armB: { sh: -0.55, el: 1.10 },
            legF: { hip: 0.42, knee: 0.18 }, legB: { hip: -0.42, knee: 0.70 } },
  kickWind:  { lean: -0.12, crouch: 12, head: 0.08,
            armF: { sh: 0.75, el: 0.90 }, armB: { sh: -0.45, el: 1.20 },
            legF: { hip: -0.35, knee: 1.35 }, legB: { hip: 0.15, knee: 0.35 } },
  kickHit:   { lean: -0.30, crouch: 4,  head: -0.10,
            armF: { sh: 1.15, el: 0.55 }, armB: { sh: -0.85, el: 0.80 },
            legF: { hip: 1.55, knee: 0.08 }, legB: { hip: -0.10, knee: 0.22 } },
  specialWind: { lean: -0.08, crouch: 12, head: 0.10,
            armF: { sh: -0.70, el: 1.70 }, armB: { sh: -0.60, el: 1.60 },
            legF: { hip: 0.35, knee: 0.55 }, legB: { hip: -0.30, knee: 0.65 } },
  specialHit:  { lean: 0.38, crouch: 6,  head: -0.06,
            armF: { sh: 1.55, el: 0.10 }, armB: { sh: 1.35, el: 0.25 },
            legF: { hip: 0.45, knee: 0.20 }, legB: { hip: -0.45, knee: 0.75 } },
  block:  { lean: 0.22, crouch: 16, head: 0.06,
            armF: { sh: 1.05, el: 1.85 }, armB: { sh: 0.85, el: 1.95 },
            legF: { hip: 0.45, knee: 0.75 }, legB: { hip: -0.35, knee: 0.95 } },
  hit:    { lean: -0.28, crouch: 5,  head: -0.18,
            armF: { sh: 0.95, el: 0.45 }, armB: { sh: -0.55, el: 0.60 },
            legF: { hip: 0.15, knee: 0.25 }, legB: { hip: -0.30, knee: 0.45 } },
  ko:     { lean: 0, crouch: 0, head: 0,
            armF: { sh: 0.4, el: 0.3 }, armB: { sh: -0.3, el: 0.4 },
            legF: { hip: 0.1, knee: 0.15 }, legB: { hip: -0.1, knee: 0.2 } },
  win:    { lean: -0.06, crouch: 4,  head: -0.12,
            armF: { sh: 2.60, el: 0.25 }, armB: { sh: 0.35, el: 1.10 },
            legF: { hip: 0.18, knee: 0.22 }, legB: { hip: -0.22, knee: 0.40 } },
};

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOut(t) { return 1 - (1 - t) * (1 - t); }
function easeIn(t) { return t * t; }
function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
