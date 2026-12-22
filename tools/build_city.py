"""Bakes OpenStreetMap data (ODbL, (c) OpenStreetMap contributors) into src/data/city.json.
Get the input with:
  curl --compressed "https://api.openstreetmap.org/api/0.6/map.json?bbox=34.7655,32.0765,34.7750,32.0850" -o osm.json
  python3 tools/build_city.py osm.json
Units are metres scaled by SCALE; x = east, z = south."""
import json, math, random, sys, os, collections
SCALE, LAT0, LON0 = 1.35, 32.0808, 34.7700
random.seed(48)
els = json.load(open(sys.argv[1]))["elements"]
P = lambda lat, lon: ((lon - LON0) * 111320 * math.cos(math.radians(LAT0)) * SCALE, -(lat - LAT0) * 110900 * SCALE)
nodes = {e["id"]: P(e["lat"], e["lon"]) for e in els if e["type"] == "node"}
ways = [(e.get("tags", {}), [nodes[n] for n in e["nodes"] if n in nodes], e["nodes"]) for e in els if e["type"] == "way"]
(x0, z1), (x1, z0) = P(32.0765, 34.7655), P(32.0850, 34.7750)
B = dict(minX=x0 + 20, maxX=x1 - 12, minZ=z0 + 12, maxZ=z1 - 12)
R1 = lambda p: [round(p[0], 1), round(p[1], 1)]
inb = lambda p, m=0: B["minX"] - m <= p[0] <= B["maxX"] + m and B["minZ"] - m <= p[1] <= B["maxZ"] + m
def inside(p, poly):
    r = False; j = len(poly) - 1
    for i in range(len(poly)):
        (ax, az), (bx, bz) = poly[i], poly[j]
        if (az > p[1]) != (bz > p[1]) and p[0] < (bx - ax) * (p[1] - az) / (bz - az) + ax: r = not r
        j = i
    return r
def segd(p, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; L = dx * dx + dz * dz
    t = 0 if L == 0 else max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L)); return math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz)
# --- roads ---
WIDTH = dict(secondary=19, secondary_link=11, tertiary=16, residential=12.5, unclassified=12, living_street=11, pedestrian=11)
roads = []
for t, p, _ in ways:
    k = t.get("highway")
    if k in WIDTH and len(p) > 1 and t.get("area") != "yes" and any(inb(q) for q in p): roads.append(dict(k=k, w=WIDTH[k], n=t.get("name:en", ""), p=p))
CELL = 25; grid = collections.defaultdict(set); segs = []
for r in roads:
    for a, b in zip(r["p"], r["p"][1:]):
        i = len(segs); segs.append((a, b, r["w"] / 2, r)); n = int(math.dist(a, b) / 8) + 1
        for s in range(n + 1):
            q = (a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n)
            for dx in (-1, 0, 1):
                for dz in (-1, 0, 1): grid[int(q[0] // CELL) + dx, int(q[1] // CELL) + dz].add(i)
def road_gap(p, skip=None):
    return min((segd(p, segs[i][0], segs[i][1]) - segs[i][2] for i in grid[int(p[0] // CELL), int(p[1] // CELL)] if segs[i][3] is not skip), default=99)
# --- coast: OSM keeps land on the left, so these run north to south here ---
coast = [(ids[0], ids[-1], p) for t, p, ids in ways if t.get("natural") == "coastline"]
chain = coast.pop(0); used = True
while used and coast:
    used = False
    for c in coast:
        if c[0] == chain[1]: chain = (chain[0], c[1], chain[2] + c[2]); coast.remove(c); used = True; break
        if c[1] == chain[0]: chain = (c[0], chain[1], c[2] + chain[2]); coast.remove(c); used = True; break
line = chain[2]
if line[0][1] > line[-1][1]: line = line[::-1]
print("coast", len(line), "from", R1(line[0]), "to", R1(line[-1]), "unused", len(coast))
line = [q for q in line if z0 - 380 < q[1] < z1 + 380]  # the way runs on for kilometres; keep our stretch
land = [(line[0][0], z0 - 400)] + line + [(line[-1][0], z1 + 400), (x1 + 500, z1 + 400), (x1 + 500, z0 - 400)]
beaches = [p for t, p, _ in ways if t.get("natural") == "beach"]
parks = [p for t, p, _ in ways if t.get("leisure") in ("park", "garden") or t.get("landuse") in ("grass", "village_green")]
# --- buildings: shrink towards the centre until the (widened) road is clear ---
def sample(poly):
    for a, b in zip(poly, poly[1:] + poly[:1]):
        n = int(math.dist(a, b) / 4) + 1
        for s in range(n): yield (a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n)
buildings, dropped = [], 0
for t, p, _ in ways:
    if "building" not in t or len(p) < 4: continue
    p = p[:-1] if p[0] == p[-1] else p
    cx, cz = sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p)
    if not inb((cx, cz), 40) or t["building"] in ("roof",): continue
    out = [p[0]]
    for q in p[1:]:
        if math.dist(q, out[-1]) > 1.6: out.append(q)
    p = out; ok = False
    if len(p) < 3: continue
    for i in range(12):
        s = 1 - i * .05; q = [(cx + (a - cx) * s, cz + (b - cz) * s) for a, b in p]
        if min(road_gap(z) for z in sample(q)) > 2.2: ok = True; break
    area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1]))) / 2
    if not ok or area < 45: dropped += 1; continue
    try: lv = float(t.get("building:levels", 0))
    except ValueError: lv = 0
    try: lv = lv or float(t.get("height", "0").split()[0]) / 3.2
    except ValueError: pass
    lv = lv or random.choice([3, 3, 4, 4, 4, 5])
    buildings.append(dict(p=[R1(z) for z in q], h=round(min(lv, 26) * 3.4 + 1, 1), c=[round(cx, 1), round(cz, 1)], a=round(area)))
polys = [b["p"] for b in buildings]
bgrid = collections.defaultdict(set)
for i, q in enumerate(polys):
    for z in sample(q):
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1): bgrid[int(z[0] // CELL) + dx, int(z[1] // CELL) + dz].add(i)
def build_gap(p):
    d = 99
    for i in bgrid[int(p[0] // CELL), int(p[1] // CELL)]:
        q = polys[i]
        if inside(p, q): return -1
        d = min(d, min(segd(p, a, b) for a, b in zip(q, q[1:] + q[:1])))
    return d
sandy = lambda p: any(inside(p, b) for b in beaches)
sea_gap = lambda p: min(segd(p, a, b) for a, b in zip(line, line[1:])) if inside(p, land) else -1
yaw = lambda dx, dz: math.atan2(-dx, -dz)
# --- real bus stops ---
NAMES = [("Gordon Beach", "חוף גורדון", "ゴードンビーチ"), ("Frischmann Beach", "חוף פרישמן", "フリシュマンビーチ"), ("Bugrashov Beach/Promenade", "חוף בוגרשוב", "ボグラショフビーチ"),
  ("HaYarkon/Ben Gurion Boulevard", "הירקון", "ハヤルコン通り"), ("Gordon/Dov Hoz", "גורדון", "ゴードン通り"), ("Dizengoff/Frishman", "דיזנגוף", "ディゼンゴフ通り"), ("Dizengoff Square/Dizengoff", "כיכר דיזנגוף", "ディゼンゴフ広場"),
  ("Disengoff/Shatz", "שץ", "シャッツ"), ("Ben Gurion Boulevard/Ben Yehuda", "שדרות בן גוריון", "ベングリオン大通り"), ("Frishman/Dov Hoz", "פרישמן", "フリシュマン通り")]
stops = []
for en, he, ja in NAMES:
    for e in els:
        t = e.get("tags", {})
        if t.get("highway") == "bus_stop" and t.get("name:en") == en and inb(nodes[e["id"]], -8):
            p = nodes[e["id"]]; a, b, hw, r = min((s for s in segs if s[3]["k"] != "pedestrian"), key=lambda s: segd(p, s[0], s[1]))
            L = math.dist(a, b); ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L; k = max(0, min(L, (p[0] - a[0]) * ux + (p[1] - a[1]) * uz)); rx, rz = a[0] + ux * k, a[1] + uz * k
            side = 1 if (p[0] - rx) * -uz + (p[1] - rz) * ux >= 0 else -1; nx, nz = -uz * side, ux * side
            stops.append(dict(id=en, en=en.replace("Disengoff", "Dizengoff").replace("Frischmann", "Frishman").replace("Bugrashov", "Bograshov"), he=he, ja=ja, x=round(rx, 1), z=round(rz, 1), sx=round(rx + nx * (hw + 1.6), 1), sz=round(rz + nz * (hw + 1.6), 1), yaw=round(yaw(nx, nz), 3), road=round(yaw(ux, uz), 3)))
            break
    else: print("no stop", en)
# --- depot: nearest clear spot to Gordon beach with a drive-out to a road ---
best = None; g0 = stops[0]
for ix in range(-90, 91, 4):
    for iz in range(-150, 151, 6):
        c = (g0["x"] + ix, g0["z"] + iz)
        for ang in (0, .2, -.2, math.pi / 2, math.pi / 2 + .2, -math.pi / 2, -math.pi / 2 + .2, math.pi):
            f = (-math.sin(ang), -math.cos(ang)); s = (-f[1], f[0])
            pts = [(c[0] + f[0] * u + s[0] * v, c[1] + f[1] * u + s[1] * v) for u in (-13, 0, 13) for v in (-27, -13, 0, 13, 27)]
            if any(build_gap(q) < 1 or road_gap(q) < .5 or sea_gap(q) < 6 for q in pts): continue
            lane = [(c[0] + f[0] * u + s[0] * 6, c[1] + f[1] * u + s[1] * 6) for u in range(12, 60, 3)]; hit = next((i for i, q in enumerate(lane) if road_gap(q) < 0), None)
            if hit is None or any(build_gap(q) < 3 or sea_gap(q) < 4 for q in lane[:hit + 1]): continue
            score = math.hypot(ix, iz) + hit * 5
            if best is None or score < best[0]: best = (score, c, ang)
print("depot", best); _, dc, da = best
f = (-math.sin(da), -math.cos(da)); s = (-f[1], f[0]); W = lambda u, v: (dc[0] + f[0] * u + s[0] * v, dc[1] + f[1] * u + s[1] * v)
rect = lambda u0, u1, v0, v1: [R1(W(u, v)) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
depot = dict(x=round(dc[0], 1), z=round(dc[1], 1), yaw=round(da, 3)); start = W(2, 6)
colliders = [b["p"] for b in buildings if inb(b["c"], 30)] + [rect(-11, 11, v - .6, v + .6) for v in (-24, -12, 0, 12, 24)] + [rect(-11.6, -10.4, -24, 24)]
near_depot = lambda p: abs((p[0] - dc[0]) * f[0] + (p[1] - dc[1]) * f[1] - 14) < 34 and abs((p[0] - dc[0]) * s[0] + (p[1] - dc[1]) * s[1]) < 28
# --- ramps along the bigger roads and on the sand ---
ramps = []
def add_ramp(p, y):
    fx, fz = -math.sin(y), -math.cos(y); run = [(p[0] + fx * u + -fz * v, p[1] + fz * u + fx * v) for u in range(-18, 46, 4) for v in (-3, 0, 3)]
    if all(math.dist(p, (r["x"], r["z"])) > 105 for r in ramps) and all(math.dist(p, (q["x"], q["z"])) > 30 for q in stops) and all(build_gap(q) > 2 and sea_gap(q) > 5 and inb(q, -4) for q in run) and not near_depot(p):
        ramps.append(dict(x=round(p[0], 1), z=round(p[1], 1), yaw=round(y, 3)))
order = [g for g in segs if g[2] >= 8 and math.dist(g[0], g[1]) > 28]; random.shuffle(order)
for a, b, hw, r in order: add_ramp(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), yaw(b[0] - a[0], b[1] - a[1]) + (math.pi if random.random() < .5 else 0))
for _ in range(500):
    p = (random.uniform(B["minX"], B["maxX"]), random.uniform(B["minZ"], B["maxZ"]))
    if sandy(p) and len(ramps) < 30: add_ramp(p, random.choice([.2, math.pi + .2]))
# --- props ---
props, pg = [], collections.defaultdict(list)
def prop(kind, p, r, gap=3.2):
    k = (int(p[0] // 10), int(p[1] // 10))
    if not inb(p) or near_depot(p) or any(math.dist(p, q) < gap for i in (-1, 0, 1) for j in (-1, 0, 1) for q in pg[k[0] + i, k[1] + j]): return
    if any(math.dist(p, (q["sx"], q["sz"])) < 6 for q in stops) or any(math.dist(p, (q["x"], q["z"])) < 9 for q in ramps): return
    pg[k].append(p); props.append([kind, round(p[0], 1), round(p[1], 1), r])
for r in roads:
    palmy = r["k"] in ("secondary", "pedestrian") or "Gordon" in r["n"] or "Frishman" in r["n"]; step = 17 if palmy else 21; acc = random.random() * step
    for a, b in zip(r["p"], r["p"][1:]):
        L = math.dist(a, b)
        if L < .1: continue
        while acc < L:
            for sd in (-1, 1):
                o = r["w"] / 2 + 1; p = (a[0] + (b[0] - a[0]) * acc / L - (b[1] - a[1]) / L * o * sd, a[1] + (b[1] - a[1]) * acc / L + (b[0] - a[0]) / L * o * sd)
                if road_gap(p, r) > .8 and build_gap(p) > .8 and sea_gap(p) > 2: prop("palm" if palmy else "tree", p, .7, 7)
            acc += step
        acc -= L
for _ in range(9000):
    p = (random.uniform(B["minX"], B["maxX"]), random.uniform(B["minZ"], B["maxZ"]))
    if sandy(p) and road_gap(p) > 3 and build_gap(p) > 3 and sea_gap(p) > 5: prop("umbrella", p, 1.1, 8.5)
    elif any(inside(p, q) for q in parks) and road_gap(p) > 2 and build_gap(p) > 2 and inside(p, land): prop("tree", p, .7, 9)
# --- traffic ---
paths = []
for r in roads:
    if r["k"] == "pedestrian": continue
    q = [p for p in r["p"] if inb(p, 10)]; L = sum(math.dist(a, b) for a, b in zip(q, q[1:]))
    if L > 110: paths.append(dict(p=[R1(z) for z in q], l=round(L, 1), o=round(r["w"] / 4, 1)))
city = dict(bounds={k: round(v, 1) for k, v in B.items()}, start=dict(x=round(start[0], 1), z=round(start[1], 1), yaw=round(da, 3)), depot=depot, land=[R1(p) for p in land], beaches=[[R1(q) for q in p] for p in beaches], parks=[[R1(q) for q in p] for p in parks],
    roads=[dict(k=r["k"], w=r["w"], n=r["n"], p=[R1(q) for q in r["p"]]) for r in roads], buildings=buildings, colliders=colliders, stops=stops, ramps=ramps, props=props, paths=paths)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "data", "city.json"); json.dump(city, open(out, "w"), ensure_ascii=False, separators=(",", ":"))
print("bounds", city["bounds"], "buildings", len(buildings), "dropped", dropped, "roads", len(roads), "stops", len(stops), "ramps", len(ramps), "props", collections.Counter(p[0] for p in props), "paths", len(paths), "bytes", os.path.getsize(out))
