# Working on this repo

- Rules live in `src/sim.js` and must stay deterministic: use `game.rnd()`, never `Math.random()`, and no DOM or three.js imports. Every rule change needs a test in `test/`.
- The simulation reports what happened through `game.events`; `src/main.js` turns events into sound, subtitles and effects.
- Do not edit `src/data/city.json` or `public/models/assets.glb` by hand. Change the script in `tools/` and rebuild.
- Player-facing lines are Hebrew first, Japanese second. Keep the anime look: ink outlines, stepped light, katakana sound effects.
- Before opening a PR run `npm test` and `npm run build`, and look at the game in a browser. Keep screenshots out of the repo.
