import test from "node:test";
import assert from "node:assert/strict";
import { createGame, step, TUNE, forward } from "../src/sim.js";
import { BOUNDS, RAMPS, START, STOPS, city, inBuilding, mulberry, onLand } from "../src/world.js";
// A real stretch of road with nothing in the way: Bograshov beach stop.
const ROAD = [STOPS[2].x, STOPS[2].z, STOPS[2].road];
const run = (g, input, seconds) => { for (let i = 0; i < seconds * 60; i++) step(g, input); return g; };
const place = (g, x, z, yaw = 0, v = 0) => { const [fx, fz] = forward(yaw); Object.assign(g.bus, { x, z, yaw, vx: fx * v, vz: fz * v, y: 0, air: 0, vy: 0, stun: 0 }); };
test("the bus leaves the depot under its own power without crashing", () => {
  const g = run(createGame(), { throttle: 1 }, 1.6); assert.ok(Math.hypot(g.bus.x - START.x, g.bus.z - START.z) > 14); assert.equal(g.crashes, 0);
});
test("steering left turns the bus left", () => { const g = createGame(); place(g, ...ROAD, 15); const x = g.bus.yaw; run(g, { throttle: 1, steer: 1 }, 0.3); assert.ok(g.bus.yaw > x + 0.1); });
test("turbo is faster than normal driving and drains the meter", () => {
  const a = createGame(), b = createGame(); for (const g of [a, b]) { place(g, ...ROAD); g.cars = []; } b.bus.turbo = 1;
  run(a, { throttle: 1 }, 1.2); run(b, { throttle: 1, turbo: true }, 1.2); assert.ok(b.bus.speed > a.bus.speed + 8); assert.ok(b.bus.turbo < 0.6);
});
test("drifting slides sideways and charges turbo", () => { const g = createGame(); place(g, ...ROAD, 28); g.bus.turbo = 0; run(g, { throttle: 1, steer: 1, drift: true }, 0.4); assert.ok(Math.abs(g.bus.slip) > 4); assert.ok(g.bus.turbo > 0); });
test("every ramp launches the bus, and it lands again", () => {
  for (const r of RAMPS) { const g = createGame(), [fx, fz] = forward(r.yaw); g.cars = []; g.props = []; place(g, r.x - fx * 9, r.z - fz * 9, r.yaw, 30); run(g, { throttle: 1 }, 2.5); assert.equal(g.jumps, 1, JSON.stringify(r)); assert.ok(g.events.some((e) => e.type === "land")); }
});
test("a pickup then a delivery scores and adds time, at every stop", () => {
  for (const stop of STOPS) { const g = createGame(); g.target = stop; place(g, stop.x, stop.z, stop.road); step(g, {}); assert.equal(g.phase, "deliver", stop.id); assert.equal(g.passengers, 3);
    const time = g.time; place(g, g.target.x, g.target.z, g.target.road); step(g, {}); assert.equal(g.delivered, 1); assert.ok(g.time > time + 20); assert.ok(g.score >= 500); }
});
test("hitting a wall fast is a crash; the bus never enters a building", () => {
  for (let seed = 1; seed <= 6; seed++) {
    const g = createGame(seed), r = mulberry(seed * 99); let input = {};
    for (let i = 0; i < 60 * 80; i++) {
      if (i % 25 === 0) input = { throttle: r() < 0.85 ? 1 : -1, steer: r() * 2 - 1, drift: r() < 0.3, turbo: r() < 0.4 };
      step(g, input); const b = g.bus;
      assert.ok([b.x, b.y, b.z, b.yaw, b.vx, b.vz].every(Number.isFinite)); assert.ok(b.x >= BOUNDS.minX && b.x <= BOUNDS.maxX && b.z >= BOUNDS.minZ && b.z <= BOUNDS.maxZ);
      assert.ok(!inBuilding(b.x, b.z), `inside a building, seed ${seed} step ${i}`); assert.ok(b.y > 0.2 || onLand(b.x, b.z));
    }
    assert.ok(g.crashes > 0);
  }
});
test("time runs out exactly once", () => { const g = createGame(); g.time = 0.5; run(g, {}, 2); assert.ok(g.over); assert.equal(g.events.filter((e) => e.type === "over").length, 1); });
test("the same seed and input replay identically", () => {
  const play = () => { const g = createGame(3); for (let i = 0; i < 1200; i++) step(g, { throttle: 1, steer: Math.sin(i / 40), drift: i % 200 > 150, turbo: i % 300 > 250 }); return JSON.stringify([g.bus, g.score, g.cars]); }; assert.equal(play(), play());
});
test("tuning keeps turbo above cruising speed", () => assert.ok(TUNE.turboSpeed > TUNE.maxSpeed));
test("the map is the real beachfront: buildings, stops on land, clear roads", () => {
  assert.ok(city.buildings.length > 500); assert.ok(STOPS.length >= 8); for (const s of STOPS) { assert.ok(onLand(s.x, s.z)); assert.ok(!inBuilding(s.x, s.z), s.id); }
});
test("a standing bus gets hit by the sun, a jumping one does not", () => {
  const g = createGame(); g.blasts = [{ x: g.bus.x, z: g.bus.z, t: 0.01 }]; step(g, {}); assert.ok(g.bus.stun > 0);
  const h = createGame(); h.bus.y = 4; h.bus.air = 1; h.bus.vy = 5; h.blasts = [{ x: h.bus.x, z: h.bus.z, t: 0.01 }]; step(h, {}); assert.equal(h.dodged, 1);
});
test("driving into the sea splashes and puts the bus back on land", () => { const g = createGame(); g.bus.x = BOUNDS.minX + 5; g.bus.z = -300; step(g, {}); assert.ok(g.events.some((e) => e.type === "splash")); assert.ok(onLand(g.bus.x, g.bus.z)); });
