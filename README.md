# EGGED DRIFT · אגד דריפט · エゲッド・ドリフト

An anime arcade game where **the bus is the hero**. Drift through the real Tel Aviv beachfront, pick up passengers, and dodge the villain sun's heat blasts. Built with Three.js.

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # game rules, no browser needed
npm run build   # static site in dist/
```

| Key | Action |
| --- | --- |
| WASD / arrows | Drive |
| Space | Drift (charges turbo) |
| Shift | Turbo |
| H / C / M / R | Horn / chase camera / manga mode / reset |

Stop inside the green ring to pick up passengers, then take them to their stop for points and extra time.

Pass a car closely at over 60 km/h without touching it for a **ギリギリ!** near miss: 50 points (boosted by your combo) and a little turbo. Each car pays once per pass.

## Where things live

| Path | What |
| --- | --- |
| `src/sim.js` | All game rules. Deterministic, no graphics |
| `src/world.js` | Map queries and collisions |
| `src/city3d.js`, `src/toon.js`, `src/faces.js` | City meshes, anime shading, drawn faces |
| `src/main.js` | Rendering, camera, effects, HUD |
| `tools/build_assets.py` | Blender script that builds every model (`npm run assets`) |
| `tools/build_city.py` | Turns an OpenStreetMap export into `src/data/city.json` |

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the ODbL. Audio generated with ElevenLabs. Unofficial fan project, not affiliated with Egged.

## The factory

Four [Islo](https://islo.dev) lines build this game. Their definitions are in `factory/`.

| Line | Starts when | What happens |
| --- | --- | --- |
| Idea shaping | An issue gets the label `rubber-duck` | The Rubber Duck asks questions in the issue, then writes the feature issues |
| Feature delivery | An issue gets the label `build-it` | Planner → Builder ⇄ Playtester → pull request with a playable preview |
| PR care | Someone comments on a pull request | The PR Keeper fixes, replies and refreshes the preview |
| Marketing | A feature pull request is merged | Docs, a vertical short, and draft posts for LinkedIn and X |

People keep two jobs: merging, and publishing the posts.
