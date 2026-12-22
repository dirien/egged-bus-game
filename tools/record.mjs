// node tools/record.mjs OUT.mp4 [seconds] [url]: renders gameplay frame by frame to a silent vertical video.
// Edit `inputAt` to show the feature. Frames are drawn on demand, so slow machines still give smooth video.
import { mkdtempSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { execFileSync } from "node:child_process"; import { openGame } from "./browser.mjs";
const [out = "/tmp/short.mp4", seconds = "12", url] = process.argv.slice(2), FPS = 15, dir = mkdtempSync(join(tmpdir(), "rec-"));
const inputAt = (t) => ({ throttle: 1, steer: Math.sin(t * 0.9) * 0.5, drift: t % 5 > 3.6, turbo: t % 6 > 4.4 });
const { browser, page } = await openGame({ url, width: 540, height: 960 });
await page.evaluate(() => { window.__input = { throttle: 0, steer: 0 }; window.__manual = true; __game.start(); });
for (let f = 0; f < Number(seconds) * FPS; f++) {
  await page.evaluate(([i, t, fps]) => { for (let k = 0; k < 60 / fps; k++) __game.step(__game.sim, i); __game.events(); __game.frame(t, 1 / fps); }, [inputAt(f / FPS), f / FPS, FPS]);
  await page.screenshot({ path: join(dir, `${String(f).padStart(5, "0")}.png`) });
}
await browser.close();
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "%05d.png"), "-vf", "scale=1080:1920:flags=lanczos", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30", out]); rmSync(dir, { recursive: true }); console.log(out);
