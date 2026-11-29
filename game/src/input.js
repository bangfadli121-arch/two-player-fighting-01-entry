// Ember Clash — keyboard input for two players on one keyboard.
// Player 1: WASD to move/jump/block, F punch, G kick, H special.
// Player 2: Arrow keys to move/jump/block, K punch, L kick, ; special.
// Enter confirms menus / rematch. M toggles music.
'use strict';

const Input = {
  keys: new Set(),
  pressed: new Set(), // codes pressed since last frame consume
  anyKey: false,

  init() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.keys.add(e.code);
        this.pressed.add(e.code);
      }
      this.anyKey = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.pressed.clear(); });
  },

  down(code) { return this.keys.has(code); },
  // True once per physical press. Consume-on-read: a press that lands
  // while the game is in hit-stop stays queued until the fight logic
  // reads it, instead of being wiped by the frame loop.
  hit(code) {
    if (this.pressed.has(code)) { this.pressed.delete(code); return true; }
    return false;
  },

  // Per-player control state, read fresh every frame.
  playerState(p, facing) {
    if (p === 0) {
      return {
        left: this.down('KeyA'),
        right: this.down('KeyD'),
        jump: this.hit('KeyW'),
        block: this.down('KeyS'),
        punch: this.hit('KeyF'),
        kick: this.hit('KeyG'),
        special: this.hit('KeyH'),
      };
    }
    return {
      left: this.down('ArrowLeft'),
      right: this.down('ArrowRight'),
      jump: this.hit('ArrowUp'),
      block: this.down('ArrowDown'),
      punch: this.hit('KeyK'),
      kick: this.hit('KeyL'),
      special: this.hit('Semicolon'),
    };
  },
};
