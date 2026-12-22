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
