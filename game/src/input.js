'use strict';
/* Ember Clash — keyboard input for two players on one keyboard,
   plus a simple CPU driver used by demo mode (?demo=1). */

const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
        punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
        punch: 'KeyK', kick: 'KeyL', special: 'Semicolon' },
};

const heldKeys = {};
const pressedKeys = {};
let enterPressed = false;

function installKeyboard() {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    heldKeys[e.code] = true;
    pressedKeys[e.code] = true;
    if (e.code === 'Enter') enterPressed = true;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => { heldKeys[e.code] = false; });
  window.addEventListener('blur', () => {
    for (const k in heldKeys) heldKeys[k] = false;
  });
}

function readPlayerInput(map) {
  const out = {
    left: !!heldKeys[map.left],
    right: !!heldKeys[map.right],
    jump: !!pressedKeys[map.jump],
    block: !!heldKeys[map.block],
    punch: !!pressedKeys[map.punch],
    kick: !!pressedKeys[map.kick],
    special: !!pressedKeys[map.special],
  };
  return out;
}

function clearPressed() {
  for (const k in pressedKeys) pressedKeys[k] = false;
  enterPressed = false;
}

function takeEnter() {
  const v = enterPressed;
  enterPressed = false;
  return v;
}

/* CPU driver: walks toward the foe, attacks in range, blocks sometimes,
   jumps over projectiles, fires a special when the meter is full. */
function cpuInput(self, foe, tick) {
  const out = { left: false, right: false, jump: false, block: false,
                punch: false, kick: false, special: false };
  if (!foe || foe.hp <= 0) return out;
  const dist = Math.abs(foe.x - self.x);
  const toward = foe.x > self.x ? 'right' : 'left';
  const away = foe.x > self.x ? 'left' : 'right';
  const foeAttacking = foe.state === 'punch' || foe.state === 'kick' || foe.state === 'special';
  const seed = (tick * 7919 + (self.side === 'p1' ? 13 : 57)) % 1000;
  if (foeAttacking && dist < 200 && seed < 320) { out.block = true; return out; }
  if (foe.projectilesNear && dist > 240 && seed < 500) { out.jump = true; return out; }
  if (dist > 165) { out[toward] = true; return out; }
  if (self.meter >= EMBER.SPECIAL_COST && self.specialCd <= 0 && dist < 420 && seed < 260) {
    out.special = true; return out;
  }
  if (dist <= 165 && seed < 420) { out.kick = true; return out; }
  if (dist <= 125 && seed < 700) { out.punch = true; return out; }
  if (seed < 120) { out[away] = true; }
  return out;
}
