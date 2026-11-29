// Ember Clash — keys.js
// One clear job: turn raw keyboard events into per-player intents.
// Tracks held keys and one-frame "just pressed" edges, and offers a
// virtual pad the AI and the screenshot staging use instead of a keyboard.

export function makeKeyboard() {
  const held = new Set();
  const pressed = new Set();
  let anyKey = false;

  function onKeyDown(e) {
    if (e.repeat) return;
    held.add(e.code);
    pressed.add(e.code);
    anyKey = true;
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
  }
  function onKeyUp(e) { held.delete(e.code); }
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  return {
    held,
    pressed,
    consumeAnyKey() { const v = anyKey; anyKey = false; return v; },
    endFrame() { pressed.clear(); },
  };
}

// A pad is the per-player view of the controls: left/right/jump/block held,
// punch/kick/special as fresh presses. Virtual pads let the AI and the
// staged screenshots drive a fighter exactly like a human would.
export function makePad(keyboard, map) {
  return {
    left() { return keyboard.held.has(map.left); },
    right() { return keyboard.held.has(map.right); },
    jump() { return keyboard.pressed.has(map.jump); },
    block() { return keyboard.held.has(map.block); },
    punch() { return keyboard.pressed.has(map.punch); },
    kick() { return keyboard.pressed.has(map.kick); },
    special() { return keyboard.pressed.has(map.special); },
  };
}

export function makeVirtualPad() {
  const state = {
    left: false, right: false, jump: false, block: false,
    punch: false, kick: false, special: false,
  };
  return {
    state,
    left() { return state.left; },
    right() { return state.right; },
    jump() { return state.jump; },
    block() { return state.block; },
    punch() { return state.punch; },
    kick() { return state.kick; },
    special() { return state.special; },
    // Edges are one-frame: clear them after the fighter reads them.
    endFrame() {
      state.jump = false; state.punch = false; state.kick = false; state.special = false;
    },
  };
}
