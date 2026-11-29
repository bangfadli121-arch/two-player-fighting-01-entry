# Ember Clash — Two-Player Fighting

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/bangfadli121-arch/two-player-fighting-01-entry/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/bangfadli121-arch/two-player-fighting-01-entry/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

<sub>Entered on [make.fun](https://make.fun/?ref=muhammad-fadli&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>

**Ember Clash** is a complete two-player fighting game that runs offline in a desktop browser. Two original fighters — **Kira, the Ember Fox** and **Noko, the Tide Heron** — duel in the Sky Cathedral, a grand gothic arena at sunset. Best of 3 rounds, 60 seconds a round, first to 2 round wins takes the match.

The look is loud anime: thick outlines, hard two-tone cel shading, layered hair, detailed costumes, huge slash arcs, and a HUD with character portraits and glowing Tension meters.

## How to play

Open `game/index.html` in desktop Chrome, or serve the `game/` folder with any static server:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

Press **Enter** on the title screen to fight. **Enter** again after a match for a rematch. Add `?demo=1` to watch CPU vs CPU.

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
- **Special** — Foxfire (Kira) or Tide Surge (Noko), a projectile that travels across the arena. Costs 50 meter; meter builds when you land hits and when you take them. 3-second cooldown.
- **Counter** — hitting the foe during their attack's startup deals +25% damage and flashes COUNTER!
- **Block** — hold the block key to cut damage to 1 chip point. Blocking the wrong way (facing away) does nothing, so spacing matters.
- Hits land with hit-stop, screen shake, slash arcs, sparks and floating damage numbers; a blocked hit shows a blue guard spark instead.

## Feel and polish

- Pose-driven fighters: every move is a wind-up, strike and recovery with eased joint blends, so motion flows instead of snapping.
- Cel-shaded anime art drawn in code: tapered limbs, hard shadows, expressive faces, layered hair, fox ears and tail vs heron crest and flowing scarf.
- Sky Cathedral stage: sunset sky, god rays, stained-glass rose window, pointed arches, columns, banners, torches and drifting embers.
- Synthesized WebAudio sound effects and a looping 132 BPM groove — no audio files.
- HUD with portraits, health bars (with damage ghost), round pips, 60-second timer and Tension meters.

## Files

- `game/` — the playable game, plain static files, no network requests.
  - `src/settings.js` — constants, fighter palettes and pose keyframes
  - `src/input.js` — two-player keyboard input and the CPU driver
  - `src/audio.js` — synthesized WebAudio SFX and music
  - `src/fighter.js` — fighter state machine, physics and combat
  - `src/stage.js` — Sky Cathedral stage rendering
  - `src/render.js` — cel-shaded fighters, HUD, slash effects and banners
  - `src/game.js` — match flow (title, rounds, KO, rematch, demo, staged shots)
  - `src/main.js` — fixed-timestep loop and boot
- `main.ts` — the make.fun entry program (Node 22): copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — real renders of the game running in headless Chrome.

## License

MIT — see [LICENSE](LICENSE).
