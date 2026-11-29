# Ember Clash — Two-Player Fighting

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/bangfadli121-arch/two-player-fighting-01-entry/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/bangfadli121-arch/two-player-fighting-01-entry/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

<sub>Entered on [make.fun](https://make.fun/?ref=muhammad-fadli&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>

**Ember Clash** is a complete two-player fighting game that runs offline in a desktop browser. Two original fighters — **Kira, the Ember Fox** and **Noko, the Tide Heron** — duel in the Sky Cathedral at sunset. Best of 3 rounds, 60 seconds a round, first to 2 round wins takes the match.

This version (v4) is built on real generated sprite art: each fighter is a 9-pose anime sprite sheet, chroma-keyed off a green screen at load time and drawn as proper sprites — no more code-drawn figures. The stage is a painted cathedral sunset, and the HUD follows the Guilty Gear style: round character portraits, angled health bars with a draining ghost, a centre timer medallion, and Tension meters along the bottom.

## How to play

Open `game/index.html` in desktop Chrome, or serve the `game/` folder with any static server:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

Press **Enter** on the title screen to fight. **Enter** again after a match for a rematch. Add `?demo=1` to the URL to watch the CPU play both sides.

| | Player 1 — Kira | Player 2 — Noko |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Punch (fast, close) | F | K |
| Kick (slower, longer reach) | G | L |
| Special (projectile, costs 50 meter) | H | ; |

## Moves and depth

- **Punch** — fast jab, short range, low damage, quick recovery. Safe to poke with.
- **Kick** — longer reach and more damage, but slower to start and easier to punish.
- **Special** — a fireball (Kira) or water wave (Noko) that travels across the arena. Costs 50 meter; meter builds when you land hits and when you take them.
- **Block** — hold the block key to cut damage to 1 chip point. Blocking the wrong way (facing away) does nothing, so spacing matters.
- **Counter hits** — catching the opponent mid-startup deals +25% damage and shows a COUNTER! callout.
- Hits land with a giant crescent slash that crosses most of the screen, a shockwave ring, starburst sparks, floating damage numbers and a full-screen impact flash; a blocked hit shows a big blue guard ring instead. Jump over a projectile to dodge it — it flies at chest height. Heavy hits also fire a white impact flash, a star burst at the hit point, and a brief camera zoom-in; landings and dashes kick up thick dust, and fast attacks trail long speed lines. Specials play under cinematic letterbox bars, and a KO lands with an aggressive zoom, a slow-motion beat and a red vignette while the glowing K.O. callout fills the frame.

## Feel and polish

- Both fighters are drawn at one uniform scale taken from their idle pose, so a fighter never grows or shrinks between poses; a knocked-out fighter lies flat at that same scale, and every pose is anchored by the feet on the same floor line, with a warm light pool and a thin contact shadow under each fighter so the boots read as standing on the floor.
- Synthesized WebAudio sound: punch/kick thuds, guard pings, special whooshes, round bell, KO boom, and a 132 BPM bass-and-hats loop (M mutes).
- Hit-stop freezes the action on every clean hit (longer on counters and heavy hits); heavy hits shake the screen hard.
- Round intro (ROUND 1 … FIGHT!), K.O. banner, winner pose and rematch flow; timer timeout goes to the higher-HP fighter. The COUNTER! callout is large with a red-to-gold gradient, a glow and a shake; the Tension meter blinks gold when full; 48 embers drift up through the cathedral under a warm sunset glow.

## Files

- `game/index.html` — the page; `game/src/` — the game, one job per file: `config.js` (tuning), `sprites.js` (sheet slicing + green-screen keying), `audio.js` (synth SFX + music), `input.js` (keyboard), `world.js` (pure combat sim, headless-testable), `render.js` (stage, fighters, HUD, effects), `shots.js` (deterministic screenshot scenes), `main.js` (boot + loop).
- `game/assets/` — the generated art: `kira-sheet.png`, `noko-sheet.png` (3×3 pose sheets), `stage.png` (Sky Cathedral).
- `screenshots/` — 4 real renders of the game's own code: title, mid-fight counter, special, K.O.
- `main.ts` — the make.fun hand-in program (Node 22, stdlib only); `vendor/makefun-game.ts` is the kit's copy, unchanged.
