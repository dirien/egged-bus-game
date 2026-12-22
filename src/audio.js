const NAMES = ["menu", "music", "engine", "drift", "horn", "turbo", "crash", "door", "v_start", "v_turbo", "v_pickup", "v_deliver", "v_crash"];
export function createAudio() {
  let ctx, master; const buf = {}, loops = {}, last = {};
  const raw = Promise.all(NAMES.map((n) => fetch(`${import.meta.env.BASE_URL}audio/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => [n, b]).catch(() => [n, null])));
  const play = (n, vol = 1, rate = 1, loop = false) => { if (!buf[n]) return null; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; s.loop = loop; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(master); s.start(); return { s, g }; };
  let ready, playing = false;
  const open = () => (ready ??= (async () => { ctx = new AudioContext(); master = ctx.createDynamicsCompressor(); master.connect(ctx.destination); await Promise.all((await raw).map(async ([n, b]) => { if (b) try { buf[n] = await ctx.decodeAudioData(b); } catch { /* a missing sound must never stop the game */ } })); })());
  const fade = (l, v, end) => { if (!l) return; l.g.gain.setTargetAtTime(v, ctx.currentTime, 0.25); if (end) l.s.stop(ctx.currentTime + 1.5); };
  return {
    /** Title theme. Browsers only allow sound after a click or key press, so call this from one. */
    async menu() { await open(); if (playing || loops.menu) return; loops.menu = buf.menu ? play("menu", 0.5, 1, true) : play("music", 0.4, 0.88, true); fade(loops.music, 0); fade(loops.engine, 0); fade(loops.drift, 0); },
    async start() { playing = true; await open(); fade(loops.menu, 0, true); loops.menu = null; if (loops.music) { fade(loops.music, 0.34); play("v_start", 1); return; } loops.music = play("music", 0.34, 1, true); loops.engine = play("engine", 0.2, 1, true); loops.drift = play("drift", 0, 1, true); play("v_start", 1); },
    stop() { playing = false; },
    sfx(n, vol = 1, rate = 1) { if (ctx) play(n, vol, rate); },
    voice(n, gap = 5) { if (ctx && ctx.currentTime - (last[n] ?? -99) > gap && ctx.currentTime - (last.any ?? -99) > 1.6) { last[n] = last.any = ctx.currentTime; play(n, 1); } },
    engine(speed, drifting, boosting) { if (!loops.engine || !playing) return; const t = ctx.currentTime; loops.engine.s.playbackRate.setTargetAtTime(0.7 + Math.abs(speed) / 30 + (boosting ? 0.4 : 0), t, 0.1); loops.engine.g.gain.setTargetAtTime(0.14 + Math.abs(speed) / 200, t, 0.1); loops.drift?.g.gain.setTargetAtTime(drifting ? 0.32 : 0, t, 0.05); loops.music?.s.playbackRate.setTargetAtTime(boosting ? 1.06 : 1, t, 0.2); },
  };
}
