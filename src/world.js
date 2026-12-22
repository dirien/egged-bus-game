// Pure city data: no three.js here. Units are metres, x = east, z = south.
// Geometry comes from OpenStreetMap via tools/build_city.py.
import city from "./data/city.json" with { type: "json" };
export { city };
export const BOUNDS = city.bounds, START = city.start, STOPS = city.stops, RAMPS = city.ramps;
export const RAMP = { half: 5, width: 3.5, height: 2.2 };
export function mulberry(seed) {
  return () => { let t = (seed += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function inside(x, z, poly) {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, az] = poly[i], [bx, bz] = poly[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) r = !r; }
  return r;
}
export const onLand = (x, z) => inside(x, z, city.land);
export const onSand = (x, z) => city.beaches.some((b) => inside(x, z, b));
const CELL = 24, grid = new Map();
city.colliders.forEach((poly, i) => {
  const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
  for (let a = Math.floor((Math.min(...xs) - 3) / CELL); a <= Math.floor((Math.max(...xs) + 3) / CELL); a++) for (let b = Math.floor((Math.min(...zs) - 3) / CELL); b <= Math.floor((Math.max(...zs) + 3) / CELL); b++) {
    const k = a * 1000 + b; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i);
  }
});
const near = (x, z) => grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) ?? [];
export const inBuilding = (x, z) => near(x, z).some((i) => inside(x, z, city.colliders[i]));
/** Push needed to move a circle out of the building it overlaps most, or null. */
export function hitBuilding(x, z, r) {
  let best = null;
  for (const i of near(x, z)) {
    const poly = city.colliders[i], within = inside(x, z, poly); let d = Infinity, qx = 0, qz = 0;
    for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      const [ax, az] = poly[a], dx = poly[b][0] - ax, dz = poly[b][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * t, pz = az + dz * t, l = Math.hypot(x - px, z - pz);
      if (l < d) { d = l; qx = px; qz = pz; }
    }
    if (!within && d >= r) continue;
    const s = within ? -1 : 1, push = within ? r + d : r - d;
    if (d > 1e-6 && (!best || push > best.push)) best = { nx: ((x - qx) / d) * s, nz: ((z - qz) / d) * s, push };
  }
  return best;
}
