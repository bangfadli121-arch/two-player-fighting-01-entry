// Ember Clash v4 — keyboard input with per-frame edge detection.
// Held keys report `down`; freshly pressed keys report `pressed` for
// exactly one frame, so a tap never fires an attack twice.

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const GAME_KEYS = new Set([
    'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH',
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
    'KeyK', 'KeyL', 'Semicolon', 'Enter', 'KeyM',
  ]);

  function onKeyDown(e) {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    held.add(e.code);
    pressed.add(e.code);
  }
  function onKeyUp(e) {
    held.delete(e.code);
  }
  function onBlur() {
    held.clear();
    pressed.clear();
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    down(code) { return held.has(code); },
    pressed(code) { return pressed.has(code); },
    // Call once per frame after the world has read the input.
    endFrame() { pressed.clear(); },
    // For the demo AI and the shot scenes: pretend a key is held/pressed.
    inject(code, isPressed) {
      held.add(code);
      if (isPressed) pressed.add(code);
    },
    release(code) { held.delete(code); },
    releaseAll() { held.clear(); pressed.clear(); },
  };
}
