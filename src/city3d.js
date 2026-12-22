// Turns the city data into toon meshes, split into chunks so off-screen blocks cost nothing.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { city, STOPS, RAMPS, mulberry } from "./world.js";
import { toon, ink, shell, shared } from "./toon.js";
const CHUNK = 220, key = (x, z) => Math.floor(x / CHUNK) + "," + Math.floor(z / CHUNK);
const flat = (poly, y, color, scene) => { const s = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ color, gradientMap: toon().gradientMap })); m.position.y = y; m.receiveShadow = true; scene.add(m); return m; };
function ribbon(list, y, color, scene, { basic = false, opacity = 1 } = {}) {
  const pos = [], idx = []; const quad = (a, b, c, d) => { const n = pos.length / 3; pos.push(a[0], 0, a[1], b[0], 0, b[1], c[0], 0, c[1], d[0], 0, d[1]); idx.push(n, n + 2, n + 1, n, n + 3, n + 2); };
  for (const { p, w } of list) p.forEach((a, i) => {
    const n = pos.length / 3; pos.push(a[0], 0, a[1]); for (let k = 0; k < 14; k++) pos.push(a[0] + (Math.cos((k / 14) * 6.283) * w) / 2, 0, a[1] + (Math.sin((k / 14) * 6.283) * w) / 2); for (let k = 0; k < 14; k++) idx.push(n, n + 1 + ((k + 1) % 14), n + 1 + k);
    const b = p[i + 1]; if (!b) return; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * (w / 2), nz = ((b[0] - a[0]) / l) * (w / 2); quad([a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const m = new THREE.Mesh(g, basic ? new THREE.MeshBasicMaterial({ color, side: 2, transparent: opacity < 1, opacity }) : toon({ vertexColors: false, color, side: THREE.DoubleSide })); m.position.y = y; m.receiveShadow = !basic; scene.add(m); return m;
}
function dashes(list, len, gap, w, off = 0) { const out = []; for (const { p, w: rw } of list) for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 4) continue; const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; for (let s = gap; s + len < l; s += len + gap) out.push({ x: a[0] + ux * (s + len / 2) - uz * off * rw, z: a[1] + uz * (s + len / 2) + ux * off * rw, yaw: Math.atan2(-ux, -uz), len, w }); } return out; }
function plates(items, y, color, scene) { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color }), items.length), o = new THREE.Object3D(); items.forEach((d, i) => { o.position.set(d.x, y, d.z); o.rotation.y = d.yaw; o.scale.set(d.w, 1, d.len); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; scene.add(m); }
export function buildCity3D(scene, assets) {
  const rnd = mulberry(5);
  // sea with cel-shaded waves
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3600).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: shared, vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader: `uniform float uTime;varying vec3 w;float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.,311.)),dot(i+vec2(1,0),vec2(127.,311.)),dot(i+vec2(0,1),vec2(127.,311.)),dot(i+1.,vec2(127.,311.))))*43758.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
    void main(){vec2 p=w.xz*.07;float a=n(p+vec2(uTime*.35,uTime*.1)),b=n(p*2.3-vec2(uTime*.4,0.));float v=abs(a-b*.6-.2);vec3 c=mix(vec3(.0,.2,.72),vec3(.0,.42,.95),step(.35,a));c=mix(c,vec3(.1,.68,1.),step(.62,a));if(v<.035)c=vec3(.85,.98,1.);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` })); sea.position.set(-1200, -0.9, 0); scene.add(sea);
  flat(city.land, 0, 0xe9d9b8, scene); city.beaches.forEach((b) => flat(b, 0.02, 0xffd673, scene)); city.parks.forEach((b) => flat(b, 0.03, 0x4fd06a, scene));
  const coast = city.land.slice(1, -3); ribbon([{ p: coast, w: 9 }], -0.35, 0xffffff, scene, { basic: true, opacity: 0.85 }); const foam = ribbon([{ p: coast, w: 20 }], -0.6, 0x8fe6ff, scene, { basic: true, opacity: 0.6 });
  const drive = city.roads.filter((r) => r.k !== "pedestrian"), walk = city.roads.filter((r) => r.k === "pedestrian");
  ribbon(city.roads.map((r) => ({ p: r.p, w: r.w + 5 })), 0.05, 0xf6ead2, scene); ribbon(drive.map((r) => ({ p: r.p, w: r.w + 0.9 })), 0.08, 0xffffff, scene); ribbon(drive.map((r) => ({ p: r.p, w: r.w })), 0.11, 0x59618a, scene); ribbon(walk.map((r) => ({ p: r.p, w: r.w })), 0.09, 0xffb98a, scene);
  plates(dashes(drive, 3, 4, 0.35), 0.14, 0xffffff, scene); plates(dashes(drive.filter((r) => r.w > 15), 2.2, 2.2, 0.5, 0.485), 0.14, 0xff3b45, scene); plates(dashes(walk, 1.4, 1.4, 9), 0.12, 0xfff1d6, scene);
  // buildings: real footprints
  const wall = [0xfff3dc, 0xffdca6, 0xe3ecff, 0xffb8a0, 0xa9e6da, 0xffe07a, 0xffa9c4].map((c) => new THREE.Color(c)), chunks = new Map(), roof = { heater: [] };
  const push = (x, z, g) => { const k = key(x, z); if (!chunks.has(k)) chunks.set(k, []); chunks.get(k).push(g); };
  const paint = (g, c, top) => { g.deleteAttribute("uv"); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.setAttribute("aTop", new THREE.BufferAttribute(new Float32Array(n).fill(top), 1)); return g.index ? g.toNonIndexed() : g; };
  for (const b of city.buildings) {
    const c = wall[(rnd() * wall.length) | 0], s = new THREE.Shape(b.p.map(([x, z]) => new THREE.Vector2(x, -z))); push(...b.c, paint(new THREE.ExtrudeGeometry(s, { depth: b.h, bevelEnabled: false }).rotateX(-Math.PI / 2), c, b.h));
    const edges = b.p.map((p, i) => [p, b.p[(i + 1) % b.p.length]]).map(([a, d]) => ({ a, d, l: Math.hypot(d[0] - a[0], d[1] - a[1]) })).sort((p, q) => q.l - p.l), long = edges[0], yaw = Math.atan2(-(long.d[1] - long.a[1]), long.d[0] - long.a[0]);
    if (b.h < 28) for (const e of edges.slice(0, 3)) if (e.l > 8 && rnd() < 0.8) { // rounded Bauhaus balconies
      const ang = Math.atan2(-(e.d[1] - e.a[1]), e.d[0] - e.a[0]), w = e.l * (0.45 + rnd() * 0.3), mx = (e.a[0] + e.d[0]) / 2, mz = (e.a[1] + e.d[1]) / 2;
      for (let y = 3.4; y + 3 < b.h; y += 3.4) push(...b.c, paint(new THREE.CapsuleGeometry(0.95, Math.max(1, w - 1.9), 1, 8).rotateZ(Math.PI / 2).scale(1, 0.55, 1.25).rotateY(ang).translate(mx, y + 0.42, mz), c, 999));
    }
    if (b.h < 32 && b.a > 90) for (let i = 0; i < Math.min(4, b.a / 90); i++) roof.heater.push({ x: b.c[0] + Math.cos(yaw) * (i - 1.2) * 2.4, y: b.h, z: b.c[1] - Math.sin(yaw) * (i - 1.2) * 2.4, yaw: 0, s: 1 });
  }
  const wm = toon({ cut: true, windows: true });
  for (const list of chunks.values()) { const g = mergeGeometries(list), m = new THREE.Mesh(g, wm); m.castShadow = m.receiveShadow = true; scene.add(m, new THREE.Mesh(shell(g), ink(1.1, true))); }
  // instanced assets, chunked
  const o = new THREE.Object3D();
  function scatter(geo, items, { cut = true, thick = 1, shadow = true, refs } = {}) {
    const by = new Map(); items.forEach((it, i) => { const k = key(it.x, it.z); if (!by.has(k)) by.set(k, []); by.get(k).push(i); }); const mat = toon({ cut }), hull = shell(geo);
    for (const ids of by.values()) { const a = new THREE.InstancedMesh(geo, mat, ids.length), b = new THREE.InstancedMesh(hull, ink(thick, cut), ids.length); a.castShadow = shadow; b.instanceMatrix = a.instanceMatrix;
      ids.forEach((id, n) => { const it = items[id]; o.position.set(it.x, it.y ?? 0, it.z); o.rotation.set(0, it.yaw, 0); o.scale.setScalar(it.s ?? 1); o.updateMatrix(); a.setMatrixAt(n, o.matrix); if (refs) refs[id] = { mesh: a, n }; }); a.computeBoundingSphere(); a.boundingSphere.radius += 40; b.boundingSphere = a.boundingSphere; scene.add(a, b); }
  }
  const tank = mergeGeometries([[new THREE.CylinderGeometry(0.42, 0.42, 1.5, 10).rotateZ(Math.PI / 2).translate(0, 1.2, -0.4), 0xffffff], [new THREE.BoxGeometry(1.5, 0.1, 1.5).rotateX(0.6).translate(0, 0.65, 0.6), 0x2456c8]].map(([g, c]) => { g = g.toNonIndexed(); g.deleteAttribute("uv"); const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; }));
  scatter(tank, roof.heater, { thick: 0.7, shadow: false });
  scatter(assets.stop, STOPS.map((s) => ({ x: s.sx, z: s.sz, yaw: s.yaw })), { cut: true }); scatter(assets.ramp, RAMPS, { cut: false }); scatter(assets.depot, [city.depot], { cut: true });
  scatter(assets.azrieli_round, [{ x: 720, z: 300, yaw: 0 }]); scatter(assets.azrieli_tri, [{ x: 735, z: 350, yaw: 0 }]); scatter(assets.azrieli_square, [{ x: 760, z: 318, yaw: 0 }]);
  return { scatter, tick(t) { foam.scale.setScalar(1); foam.position.y = -0.6 + Math.sin(t * 1.3) * 0.12; foam.position.x = Math.sin(t * 0.9) * 1.8 - 2; } };
}
