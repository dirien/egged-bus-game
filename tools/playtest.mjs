// node tools/playtest.mjs OUT_DIR [url]: plays a short scripted session and saves screenshots. Extend it for a new feature.
import { mkdirSync } from "node:fs"; import { openGame } from "./browser.mjs";
const [out = "/tmp/playtest", url] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const { browser, page, errors } = await openGame({ url });
const shot = (n) => page.screenshot({ path: `${out}/${n}.png` });
await shot("title");
await page.evaluate(() => { window.__input = { throttle: 0, steer: 0 }; __game.start(); }); await page.waitForTimeout(1500);
// Steps the rules directly: software rendering is far slower than real time.
const drive = (input, seconds) => page.evaluate(([i, s]) => { for (let k = 0; k < s * 60; k++) __game.step(__game.sim, i); window.__input = i; }, [input, seconds]);
await drive({ throttle: 1, steer: 0 }, 3); await page.waitForTimeout(1200); await shot("drive");
await drive({ throttle: 1, steer: 0.6, drift: true }, 1.5); await page.waitForTimeout(1200); await shot("drift");
await drive({ throttle: 1, steer: 0, turbo: true }, 1); await page.waitForTimeout(1200); await shot("turbo");
// Near miss: park a car mid-way along the long straight (path 35) and pass it at 90 km/h, 3.3 m to the side.
await page.evaluate(() => { const g = __game.sim, c = g.cars.find((o) => o.path === 35); Object.assign(c, { v: 0, hit: 0, dir: 1, s: 174, close: false, missed: false }); g.blasts = []; g.nextBlast = g.clock + 99; __game.step(g, { throttle: 0 });
  const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw); Object.assign(g.bus, { x: c.x - fx * 15 + fz * 3.3, z: c.z - fz * 15 - fx * 3.3, yaw: c.yaw, y: 0, air: 0, vy: 0, stun: 0, boosting: false });
  for (let k = 0; k < 60 * 1.2; k++) { g.bus.vx = fx * 25; g.bus.vz = fz * 25; __game.step(g, { throttle: 1 }); } window.__input = { throttle: 1, steer: 0 }; });
await page.waitForTimeout(250); await shot("nearmiss");
console.log(JSON.stringify({ errors, score: await page.evaluate(() => __game.sim.score), nearMisses: await page.evaluate(() => __game.sim.nearMisses), out })); await browser.close(); process.exit(errors.length ? 1 : 0);
