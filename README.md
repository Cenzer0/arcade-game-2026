# arcade-game-2026

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Cenzer0/arcade-game-2026/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Cenzer0/arcade-game-2026/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

NOVA SALVAGE is an original 2D arcade game: pilot a salvage skiff through a
debris field around a dying star, reel glowing cores in with your tether,
and don't kiss the rocks. Chain pickups within 3 seconds to raise the combo
to x5, graze a rock for a CLOSE CALL bonus, and clear each wave's core quota
to advance — the field gets faster and thicker every wave. Three hulls, one
skiff, endless waves.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. WASD / arrows thrust,
mouse aims the tether, click or Space fires it, Shift boosts, P pauses,
M mutes, Enter restarts. No build step, no network requests — every file the
game loads lives under `game/`.

## Layout

- `game/index.html` + `game/src/` — the game (canvas 2D, ES modules, Web Audio synth SFX)
- `screenshots/` — 3–4 real renders of the game, taken in desktop Chrome
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=7gqwf76w&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
