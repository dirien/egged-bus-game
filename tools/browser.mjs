// Opens the game in headless Chromium with software WebGL. Run tools/agent-setup.sh play first.
import { createRequire } from "node:module"; import { homedir } from "node:os";
const { chromium } = createRequire(homedir() + "/.playtest/package.json")("playwright");
export async function openGame({ url = "http://localhost:5173/", width = 1280, height = 720 } = {}) {
  const browser = await chromium.launch({ args: ["--no-sandbox", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=gl-egl"] });
  const page = await browser.newPage({ viewport: { width, height } }), errors = [];
  page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(url); await page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
  return { browser, page, errors };
}
