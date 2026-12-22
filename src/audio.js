const NAMES = ["music", "engine", "drift", "horn", "turbo", "crash", "door", "v_start", "v_turbo", "v_pickup", "v_deliver", "v_crash"];
export function createAudio() {
  let ctx, master; const buf = {}, loops = {}, last = {};
  const raw = Promise.all(NAMES.map((n) => fetch(`${import.meta.env.BASE_URL}audio/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => [n, b]).catch(() => [n, null])));
  const play = (n, vol = 1, rate = 1, loop = false) => { if (!buf[n]) return null; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; s.loop = loop; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(master); s.start(); return { s, g }; };
  return {
    async start() { if (ctx) return; ctx = new AudioContext(); master = ctx.createDynamicsCompressor(); master.connect(ctx.destination); for (const [n, b] of await raw) if (b) try { buf[n] = await ctx.decodeAudioData(b); } catch { /* a missing sound must never stop the game */ } loops.music = play("music", 0.34, 1, true); loops.engine = play("engine", 0.2, 1, true); loops.drift = play("drift", 0, 1, true); play("v_start", 1); },
    sfx(n, vol = 1, rate = 1) { if (ctx) play(n, vol, rate); },
    voice(n, gap = 5) { if (ctx && ctx.currentTime - (last[n] ?? -99) > gap && ctx.currentTime - (last.any ?? -99) > 1.6) { last[n] = last.any = ctx.currentTime; play(n, 1); } },
    engine(speed, drifting, boosting) { if (!loops.engine) return; const t = ctx.currentTime; loops.engine.s.playbackRate.setTargetAtTime(0.7 + Math.abs(speed) / 30 + (boosting ? 0.4 : 0), t, 0.1); loops.engine.g.gain.setTargetAtTime(0.14 + Math.abs(speed) / 200, t, 0.1); loops.drift?.g.gain.setTargetAtTime(drifting ? 0.32 : 0, t, 0.05); loops.music?.s.playbackRate.setTargetAtTime(boosting ? 1.06 : 1, t, 0.2); },
  };
}
