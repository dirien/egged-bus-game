// Deterministic game rules. No DOM, no three.js: step(input, dt) and read state + events.
import { BOUNDS, RAMP, RAMPS, START, STOPS, city, hitBuilding, inBuilding, mulberry, onLand, onSand } from "./world.js";
export const TUNE = {
  accel: 21, brake: 34, maxSpeed: 33, turboSpeed: 54, turboAccel: 60, reverse: 11, grip: 7.5, driftGrip: 1.5, steer: 1.55, driftSteer: 2.35,
  gravity: 24, boardRadius: 13, boardSpeed: 10, startTime: 100, knockPoints: 25, turboDrain: 0.42, crashSpeed: 9,
  blastEvery: 5.5, blastWarn: 1.5, blastRadius: 7.5, blastFrom: 22,
  nearMissSpeed: 60 / 3.6, nearMissGap: 2, nearMissPoints: 50, nearMissTurbo: 0.05,
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function createGame(seed = 7) {
  const rnd = mulberry(seed);
  const g = {
    rnd, time: TUNE.startTime, clock: 0, score: 0, combo: 0, comboTime: 0, over: false, delivered: 0, jumps: 0, crashes: 0, knocked: 0, dodged: 0, nearMisses: 0,
    bus: { ...START, y: 0, vx: 0, vz: 0, vy: 0, speed: 0, slip: 0, steer: 0, air: 0, turbo: 0.6, boosting: false, drifting: false, stun: 0, sand: false },
    safe: [{ ...START }], passengers: 0, target: null, phase: "pickup", events: [], cars: [], blasts: [], nextBlast: TUNE.blastFrom,
    props: city.props.map(([type, x, z, r]) => ({ type, x, z, r, yaw: rnd() * 6.28, s: 0.85 + rnd() * 0.35, hit: 0 })),
  };
  city.paths.forEach((path, i) => {
    for (let k = 0; k < Math.max(1, Math.floor(path.l / 170)); k++) g.cars.push({ type: ["sherut", "car_red", "car_blue"][(i + k) % 3], path: i, dir: (i + k) % 2 ? 1 : -1, s: rnd() * path.l, v: 8 + rnd() * 5, hit: 0, x: 0, z: 0, yaw: 0 });
  });
  g.target = nearestStop(g);
  moveCars(g, 0);
  return g;
}
const nearestStop = (g, not) => STOPS.filter((s) => s !== not).sort((a, b) => Math.hypot(a.x - g.bus.x, a.z - g.bus.z) - Math.hypot(b.x - g.bus.x, b.z - g.bus.z))[0];
export const forward = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];
export function groundHeight(x, z, y) {
  for (const r of RAMPS) {
    const [fx, fz] = forward(r.yaw), dx = x - r.x, dz = z - r.z, t = dx * fx + dz * fz, w = dx * -fz + dz * fx;
    if (Math.abs(t) <= RAMP.half && Math.abs(w) <= RAMP.width) { const h = ((t + RAMP.half) / (2 * RAMP.half)) * RAMP.height; if (h - y < 0.9) return h; }
  }
  return 0;
}
function moveCars(g, dt) {
  for (const c of g.cars) {
    const path = city.paths[c.path];
    if (c.hit) { c.hit += dt; if (c.hit > 5) { c.hit = 0; c.missed = false; c.s = c.dir > 0 ? 0 : path.l; } else continue; }
    c.s += c.v * c.dir * dt; if (c.s > path.l) c.s = 0; if (c.s < 0) c.s = path.l;
    let left = c.s, i = 0, ax, az, dx, dz, l;
    for (; ; i++) { [ax, az] = path.p[i]; dx = path.p[i + 1][0] - ax; dz = path.p[i + 1][1] - az; l = Math.hypot(dx, dz) || 1; if (left <= l || i === path.p.length - 2) break; left -= l; }
    dx = (dx / l) * c.dir; dz = (dz / l) * c.dir; // right-hand traffic
    c.x = ax + dx * c.dir * left - dz * path.o; c.z = az + dz * c.dir * left + dx * path.o; c.yaw = Math.atan2(-dx, -dz);
    c.edge = Math.min(1, c.s / 8, (path.l - c.s) / 8);
  }
}
const award = (g, points, turbo = 0) => { g.combo++; g.comboTime = 3; const p = Math.round(points * (1 + Math.min(g.combo, 20) * 0.1)); g.score += p; g.bus.turbo = Math.min(1, g.bus.turbo + turbo); return p; };
function launch(g, o) { const b = g.bus; o.hit = 0.001; const v = Math.hypot(b.vx, b.vz); o.lx = b.vx * 0.9 + (g.rnd() - 0.5) * 9; o.lz = b.vz * 0.9 + (g.rnd() - 0.5) * 9; o.ly = 7 + v * 0.22; o.spin = (g.rnd() - 0.5) * 16; }
const BODY = [4.3, 0, -4.3];
function collide(g, prev) {
  const b = g.bus; let impact = 0;
  for (let pass = 0; pass < 3; pass++) for (const off of BODY) {
    const [fx, fz] = forward(b.yaw), hit = hitBuilding(b.x + fx * off, b.z + fz * off, 1.45);
    if (!hit) continue;
    b.x += hit.nx * hit.push; b.z += hit.nz * hit.push;
    const vn = b.vx * hit.nx + b.vz * hit.nz;
    if (vn < 0) { impact = Math.max(impact, -vn); b.vx -= hit.nx * vn * 1.4; b.vz -= hit.nz * vn * 1.4; }
    if (off) b.yaw += Math.sign(off) * (fz * hit.nx - fx * hit.nz) * 0.05; // swing the hit end away from the wall
  }
  // Squeezed into a corner: go back to where we were rather than end up inside a wall.
  const [fx, fz] = forward(b.yaw);
  if (BODY.some((off) => inBuilding(b.x + fx * off, b.z + fz * off))) { Object.assign(b, prev); b.vx *= -0.3; b.vz *= -0.3; }
  for (const [k, lo, hi, v] of [["x", BOUNDS.minX, BOUNDS.maxX, "vx"], ["z", BOUNDS.minZ, BOUNDS.maxZ, "vz"]]) if (b[k] < lo || b[k] > hi) { impact = Math.max(impact, Math.abs(b[v])); b[k] = clamp(b[k], lo, hi); b[v] *= -0.4; }
  if (impact > TUNE.crashSpeed && !b.stun) { b.stun = 0.7; b.boosting = false; g.combo = 0; g.crashes++; g.events.push({ type: "crash", power: impact }); }
}
function sea(g) {
  const b = g.bus;
  if (!onLand(b.x, b.z)) {
    if (b.y > 0.3) return; // still flying: the splash can wait
    g.events.push({ type: "splash", x: b.x, z: b.z }); g.combo = 0; g.time = Math.max(1, g.time - 3);
    Object.assign(b, g.safe[0], { y: 0, vx: 0, vz: 0, vy: 0, air: 0, stun: 0.5, boosting: false });
  } else if (b.air === 0 && Math.floor(g.clock * 2) !== g.safeTick) { g.safeTick = Math.floor(g.clock * 2); g.safe.push({ x: b.x, z: b.z, yaw: b.yaw }); if (g.safe.length > 4) g.safe.shift(); }
}
/** The villain sun aims where the bus is heading. Dodge for turbo, or jump over it. */
function blasts(g, dt) {
  const b = g.bus;
  if (g.clock > g.nextBlast) {
    g.nextBlast = g.clock + Math.max(2.6, TUNE.blastEvery - g.delivered * 0.4);
    g.blasts.push({ x: b.x + b.vx * TUNE.blastWarn * 0.8 + (g.rnd() - 0.5) * 9, z: b.z + b.vz * TUNE.blastWarn * 0.8 + (g.rnd() - 0.5) * 9, t: TUNE.blastWarn }); g.events.push({ type: "aim" });
  }
  for (const s of g.blasts) {
    const armed = s.t > 0; s.t -= dt; if (!armed || s.t > 0) continue;
    const d = Math.hypot(s.x - b.x, s.z - b.z), hit = d < TUNE.blastRadius && b.y < 1.5; g.events.push({ type: "blast", x: s.x, z: s.z, hit });
    if (hit) { b.stun = 0.9; b.boosting = false; b.turbo = Math.max(0, b.turbo - 0.35); b.vx *= 0.3; b.vz *= 0.3; g.combo = 0; g.crashes++; }
    else if (d < 24) { g.dodged++; g.events.push({ type: "dodge", points: award(g, 150, 0.2) }); }
  }
  g.blasts = g.blasts.filter((s) => s.t > -0.8);
}
/** ギリギリ: a fast pass just outside a car's hit box arms the car; it pays once when the car leaves the band unhit. */
function nearMisses(g, fx, fz) {
  const b = g.bus, fast = Math.hypot(b.vx, b.vz) > TUNE.nearMissSpeed;
  for (const c of g.cars) {
    if (c.hit) continue;
    const dx = c.x - b.x, dz = c.z - b.z, t = dx * fx + dz * fz, w = Math.abs(dx * -fz + dz * fx);
    if (c.missed && Math.hypot(dx, dz) > 30) c.missed = false;
    const near = b.y < 2.5 && Math.abs(t) < 7.1 && w >= 2.3 && w < 2.3 + TUNE.nearMissGap;
    if (near) { if (fast && !c.missed) c.close = true; }
    else if (c.close) { c.close = false; c.missed = true; g.nearMisses++; g.events.push({ type: "nearmiss", points: award(g, TUNE.nearMissPoints, TUNE.nearMissTurbo) }); }
  }
}
export function step(g, input, dt = 1 / 60) {
  if (g.over) return g;
  const b = g.bus; g.clock += dt; g.time -= dt;
  if (g.time <= 0) { g.time = 0; g.over = true; g.events.push({ type: "over" }); return g; }
  b.stun = Math.max(0, b.stun - dt); if (g.comboTime > 0 && (g.comboTime -= dt) <= 0) g.combo = 0;
  const throttle = b.stun ? 0 : clamp(input.throttle || 0, -1, 1), steer = clamp(input.steer || 0, -1, 1); b.steer += (steer - b.steer) * Math.min(1, dt * 10);
  let [fx, fz] = forward(b.yaw), vf = b.vx * fx + b.vz * fz; const grounded = b.air === 0;
  const wasBoost = b.boosting; b.boosting = !!input.turbo && b.turbo > (wasBoost ? 0 : 0.15) && !b.stun;
  if (b.boosting && !wasBoost) g.events.push({ type: "turbo" });
  if (b.boosting) b.turbo = Math.max(0, b.turbo - TUNE.turboDrain * dt);
  b.yaw0 = b.yaw; const wasDrift = b.drifting; b.drifting = grounded && !!input.drift && Math.abs(vf) > 9 && Math.abs(b.steer) > 0.15;
  if (b.drifting && !wasDrift) g.events.push({ type: "drift" });
  b.yaw += b.steer * (b.drifting ? TUNE.driftSteer : TUNE.steer) * clamp(vf / 11, -1, 1) * (grounded ? 1 : 0.35) * dt;
  [fx, fz] = forward(b.yaw); const rx = -fz, rz = fx; vf = b.vx * fx + b.vz * fz; let vl = b.vx * rx + b.vz * rz;
  const sand = (b.sand = onSand(b.x, b.z)), top = (b.boosting ? TUNE.turboSpeed : TUNE.maxSpeed) * (sand && !b.boosting ? 0.65 : 1);
  if (grounded) {
    if (b.boosting) vf += TUNE.turboAccel * dt; else if (throttle > 0) vf += TUNE.accel * throttle * dt; else if (throttle < 0) vf += (vf > 0 ? TUNE.brake : TUNE.accel * 0.6) * throttle * dt;
    else vf -= Math.sign(vf) * Math.min(Math.abs(vf), 7 * dt);
    if (vf > top) vf += (top - vf) * Math.min(1, dt * 2.5); if (vf < -TUNE.reverse) vf = -TUNE.reverse;
    vl *= Math.exp(-(b.drifting ? TUNE.driftGrip : TUNE.grip) * dt);
  }
  b.vx = fx * vf + rx * vl; b.vz = fz * vf + rz * vl; b.speed = vf; b.slip = vl;
  if (b.drifting && Math.abs(vl) > 4) { b.turbo = Math.min(1, b.turbo + 0.3 * dt); g.score += 40 * dt; }
  const prev = { x: b.x, z: b.z, yaw: b.yaw0 };
  b.x += b.vx * dt; b.z += b.vz * dt;
  const ground = groundHeight(b.x, b.z, b.y);
  if (b.air === 0) {
    if (ground < b.y - 0.25) { b.vy = Math.max(3, Math.abs(vf) * 0.36); b.air = dt; g.jumps++; g.events.push({ type: "jump" }); } else b.y = ground;
  }
  if (b.air > 0) {
    b.air += dt; b.vy -= TUNE.gravity * dt; b.y += b.vy * dt; b.turbo = Math.min(1, b.turbo + 0.25 * dt);
    if (b.y <= ground) { b.y = ground; const air = b.air; b.air = 0; b.vy = 0; g.events.push({ type: "land", air, points: award(g, 100 * air, 0.1) }); }
  }
  collide(g, prev); moveCars(g, dt); sea(g); blasts(g, dt);
  [fx, fz] = forward(b.yaw);
  const hits = (o, r) => { const dx = o.x - b.x, dz = o.z - b.z, t = dx * fx + dz * fz, w = dx * -fz + dz * fx; return b.y < 2.5 && Math.abs(t) < 6.1 + r && Math.abs(w) < 1.3 + r; };
  const fast = Math.hypot(b.vx, b.vz) > 3;
  for (const p of g.props) if (!p.hit && fast && hits(p, p.r * 0.5)) { launch(g, p); g.knocked++; g.events.push({ type: "knock", what: p.type, points: award(g, TUNE.knockPoints, 0.03) }); }
  for (const c of g.cars) if (!c.hit && hits(c, 1)) { launch(g, c); c.close = false; g.knocked++; b.vx *= 0.88; b.vz *= 0.88; g.events.push({ type: "knock", what: "car", points: award(g, 100, 0.08) }); }
  nearMisses(g, fx, fz);
  const s = g.target;
  if (Math.hypot(s.x - b.x, s.z - b.z) < TUNE.boardRadius && Math.abs(vf) < TUNE.boardSpeed && b.air === 0) {
    if (g.phase === "pickup") { g.passengers = 3; g.phase = "deliver"; const far = STOPS.filter((o) => Math.hypot(o.x - s.x, o.z - s.z) > 260); g.target = far[(g.rnd() * far.length) | 0]; g.events.push({ type: "pickup", stop: s, target: g.target }); }
    else { const bonus = 500 + 100 * g.delivered; g.delivered++; g.passengers = 0; g.phase = "pickup"; g.time += 25; g.events.push({ type: "deliver", stop: s, points: award(g, bonus, 0.35) }); g.target = nearestStop(g, s); }
  }
  return g;
}
