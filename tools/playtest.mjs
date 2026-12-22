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
console.log(JSON.stringify({ errors, score: await page.evaluate(() => __game.sim.score), out })); await browser.close(); process.exit(errors.length ? 1 : 0);
