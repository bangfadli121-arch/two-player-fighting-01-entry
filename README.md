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
- Hits land with hit-stop, screen shake, knockback slide, sparks and floating damage numbers; a blocked hit shows a blue guard spark instead.

## Feel and polish

- Fully articulated fighters with real bodies — tapered torso, shoulders, arms with elbows, legs with knees, boots, and a face with eyes, brow and mouth — plus distinct silhouettes (fox ears, headband and tail vs heron crest, beak and scarf). Poses are driven by joint angles with easing: idle breathing, walk cycle, punch wind-up and follow-through, kick chamber, hit recoil, block guard, win celebration and a full KO fall with dizzy stars.
- Parallax sunset stage: glowing sun, two skylines with lit windows, drifting embers, flickering torches.
- Synthesized WebAudio sound effects and a looping background groove — no audio files.
- HUD with health bars (with damage ghost), round pips, 60-second timer and special meters.

## Files

- `game/` — the playable game, plain static files, no network requests.
  - `src/settings.js` — constants, move table and fighter definitions
  - `src/keys.js` — two-player keyboard input and virtual pads
  - `src/sound.js` — synthesized WebAudio SFX and music
  - `src/fighter.js` — fighter physics, joint-angle poses, moves, demo AI
  - `src/match.js` — match flow (title, rounds, KO, rematch), hit detection
  - `src/draw.js` — stage, fighters, HUD, particles
  - `src/boot.js` — fixed-timestep loop, canvas scaling, screenshot staging
- `main.ts` — the make.fun entry program (Node 22): copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — real renders of the game running in headless Chrome (title, gameplay, special, KO).

## License

MIT — see [LICENSE](LICENSE).
