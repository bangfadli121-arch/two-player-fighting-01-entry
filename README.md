# Ember Clash — Two-Player Fighting

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/bangfadli121-arch/two-player-fighting-01-entry/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/bangfadli121-arch/two-player-fighting-01-entry/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

<sub>Entered on [make.fun](https://make.fun/?ref=muhammad-fadli&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>

**Ember Clash** is a complete two-player fighting game that runs offline in a desktop browser. Two original fighters — **Kira, the Ember Fox** and **Noko, the Tide Heron** — duel on a sunset rooftop. Best of 3 rounds, 60 seconds a round, first to 2 round wins takes the match.

## How to play

Open `game/index.html` in desktop Chrome, or serve the `game/` folder with any static server:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

Press **Enter** on the title screen to fight. **Enter** again after a match for a rematch.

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
- **Special** — a fireball (Kira) or water wave (Noko) that travels across the arena. Costs 50 meter; meter builds when you land hits and when you take them. 3-second cooldown.
- **Block** — hold the block key to cut damage to 1 chip point. Blocking the wrong way (facing away) does nothing, so spacing matters.
- Hits land with hit-stop, screen shake, sparks and floating damage numbers; a blocked hit shows a blue guard spark instead.

## Feel and polish

- Procedurally drawn fighters with distinct silhouettes (fox ears and headband vs heron crest and beak) and readable idle / walk / attack / hit / KO poses.
- Parallax sunset stage: glowing sun, two skylines, drifting embers, flickering torches.
- Synthesized WebAudio sound effects and a looping background groove — no audio files.
- HUD with health bars (with damage ghost), round pips, 60-second timer and special meters.

## Files

- `game/` — the playable game, plain static files, no network requests.
  - `src/config.js` — constants, moves and fighter definitions
  - `src/input.js` — two-player keyboard input
  - `src/audio.js` — synthesized WebAudio SFX and music
  - `src/fighter.js` — fighter physics, moves, projectiles, demo CPU
  - `src/render.js` — stage, fighters, HUD, particles
  - `src/game.js` — match flow (title, rounds, KO, rematch)
  - `src/main.js` — fixed-timestep loop and canvas scaling
- `main.ts` — the make.fun entry program (Node 22): copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — real renders of the game running in headless Chrome.

## License

MIT — see [LICENSE](LICENSE).
