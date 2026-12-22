"""Builds every 3D model for the game. Run: blender -b -P tools/build_assets.py
Blender +Y (forward) becomes three.js -Z. Each top-level empty is one asset."""
import bpy, math, os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "models", "assets.glb")
MATS = {}
def mat(name, hexc):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    c = [int(hexc[i:i+2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*c, 1)
    MATS[name] = m; return m
G = lambda: mat("green", "0b9a5b"); DG = lambda: mat("greenDark", "06633f"); GL = lambda: mat("glass", "14233f")
W = lambda: mat("white", "f7f3e6"); K = lambda: mat("black", "15151f"); GR = lambda: mat("grey", "8d97a8")
Y = lambda: mat("yellow", "ffc81f"); R = lambda: mat("red", "e8323c"); LT = lambda: mat("lamp", "fff3b0")
def fin(o, m, bevel=0, seg=2, angle=40):
    o.data.materials.clear(); o.data.materials.append(m)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier="b")
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle)); return o
def box(size, loc, m, bevel=0, rot=(0, 0, 0), seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size
    return fin(o, m, bevel, seg)
def cyl(r, h, loc, m, rot=(0, 0, 0), v=20, r2=None, bevel=0):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc, rotation=rot)
    return fin(bpy.context.object, m, bevel)
def ball(r, loc, m, scale=(1, 1, 1), s=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=s, ring_count=max(6, s // 2), radius=r, location=loc)
    o = bpy.context.object; o.scale = scale; return fin(o, m, angle=80)
def prism(pts, width, m, bevel=0, seg=3, axis="X"):
    """Extrude a (y,z) side profile across X, or an (x,y) plan up Z."""
    n = len(pts); h = width / 2
    v = [(-h, a, b) for a, b in pts] + [(h, a, b) for a, b in pts] if axis == "X" else [(a, b, 0) for a, b in pts] + [(a, b, width) for a, b in pts]
    f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
    me = bpy.data.meshes.new("p"); me.from_pydata(v, [], f); o = bpy.data.objects.new("p", me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
    return fin(o, m, bevel, seg)
def asset(name, parts, extras=()):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.object
    bpy.context.scene.cursor.location = (0, 0, 0); bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    o.name = name + "_mesh"; e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e); o.parent = e
    for x in extras: x.parent = e
    return e
H = math.pi / 2
# --- the hero bus: 12 m, forward +Y ---
def bus():
    p = [prism([(-6, .5), (-6.05, 1.4), (-5.9, 3.15), (-5.6, 3.35), (5.2, 3.45), (5.62, 3.25), (6.1, 1.62), (6.28, 1.25), (6.2, .45)], 2.6, G(), .2)]
    p.append(prism([(5.68, 3.24), (6.17, 1.6), (6.10, 1.55), (5.55, 3.3)], 2.42, GL(), .05))           # windshield
    for s in (-1, 1):
        p.append(box((.1, 10.7, 1.12), (s * 1.285, -.3, 2.42), GL(), .04))
        for y in range(-5, 5): p.append(box((.04, .07, 1.12), (s * 1.345, y + .2, 2.42), K()))
        p.append(box((.06, 11.4, .16), (s * 1.31, 0, .62), DG(), .02))
        p.append(box((.06, 11.2, .09), (s * 1.31, 0, 1.62), W()))
        for y in (3.75, -3.4): p.append(cyl(.68, .12, (s * 1.27, y, .62), K(), (0, H, 0), 24))        # arches
        p += [box((.55, .1, .1), (s * 1.5, 5.75, 3.15), K(), .03), box((.3, .22, .72), (s * 1.76, 5.85, 2.75), K(), .08)]  # mirrors
        p += [cyl(.24, .12, (s * .98, 6.27, 1.12), LT(), (H, 0, 0), 18), cyl(.15, .12, (s * .56, 6.29, 1.1), LT(), (H, 0, 0), 16)]
        p.append(box((.72, .1, .4), (s * .84, 6.215, 1.11), K(), .08))
        p.append(box((.16, .08, .5), (s * 1.1, -6.05, 1.2), R(), .03))
    for y in (4.62, .1): p += [box((.08, 1.15, 2.3), (1.31, y, 1.62), GL(), .04), box((.1, .06, 2.3), (1.33, y, 1.62), G())]  # doors, right side
    p += [box((1.7, 3.2, .32), (0, -2.6, 3.52), W(), .1), box((1.3, 1.5, .24), (0, 1.8, 3.52), GR(), .08)]
    p += [box((2.0, .1, .95), (0, -5.98, 2.55), GL(), .04, (-.08, 0, 0)), box((2.5, .25, .3), (0, 6.18, .52), DG(), .08), box((2.5, .2, .3), (0, -6.02, .6), DG(), .08)]
    p.append(box((.62, .06, .17), (0, 6.33, .52), Y(), .02))
    wheels = []
    for n, x, y in (("wheelFL", -1.12, 3.75), ("wheelFR", 1.12, 3.75), ("wheelBL", -1.12, -3.4), ("wheelBR", 1.12, -3.4)):
        s = 1 if x > 0 else -1
        ws = [cyl(.56, .4, (x, y, .56), K(), (0, H, 0), 24, bevel=.06), cyl(.33, .44, (x, y, .56), GR(), (0, H, 0), 16), cyl(.13, .5, (x, y, .56), W(), (0, H, 0), 8)]
        bpy.ops.object.select_all(action="DESELECT"); [w.select_set(True) for w in ws]; bpy.context.view_layer.objects.active = ws[0]; bpy.ops.object.join()
        o = bpy.context.object; bpy.context.scene.cursor.location = (x, y, .56); bpy.ops.object.origin_set(type="ORIGIN_CURSOR"); o.name = n; wheels.append(o)
    asset("bus", p, wheels)
def heater(x, y, z): return [cyl(.32, 1.1, (x, y + .3, z + .75), W(), (0, H, 0), 12), box((1.1, 1.1, .06), (x, y - .4, z + .4), mat("solar", "1d3b78"), 0, (.7, 0, 0))]
# --- Bauhaus apartment blocks, footprint 16 x 13 ---
def bauhaus(name, wall, floors, style):
    wm = mat("wall_" + name, wall); p = [box((15, 12, floors * 3.2 + 1), (0, 0, (floors * 3.2 + 1) / 2), wm, .25)]
    sh = mat("shade", "cfd3da"); win = mat("window", "2a4f86")
    for f in range(floors):
        z = 2.6 + f * 3.2
        for s in (-1, 1):
            p.append(box((12.2, .16, 1.25), (0, s * 6.0, z), win)); p.append(box((.16, 9, 1.25), (s * 7.5, 0, z), win))
            if style == 0: p += [box((10, 1.7, .95), (1.6 * s, s * 6.6, z - 1.35), wm, .5, seg=4), box((9.4, 1.4, .1), (1.6 * s, s * 6.6, z - .85), sh)]
            elif style == 1: p.append(box((14.4, 1.2, .3), (0, s * 6.5, z + .85), wm, .1))
            else: p += [box((4.2, 1.8, 1), (x, s * 6.7, z - 1.3), wm, .12) for x in (-4.6, 4.6)]
    top = floors * 3.2 + 1
    p += [box((4, 4, 2.4), (3, 1, top + 1.2), wm, .15), box((15.4, 12.4, .3), (0, 0, top), sh, .05)]
    if style == 0: p.append(cyl(2.6, top - .4, (-6.2, -4.7, top / 2), wm, v=24))
    for x in (-5, -2.6): p += heater(x, 2, top)
    p += [box((3, .3, 2.6), (0, -6.05, 1.3), mat("door", "b5532e"), .05), box((3, .3, 2.6), (0, 6.05, 1.3), mat("door", "b5532e"), .05)]
    asset(name, p)
def tower(name, plan, floors, band):
    g = mat("towerGlass", "4a8fe0"); b = mat(band, "eef4ff"); p = [prism(plan, floors * 3.4, g, axis="Z")]
    for f in range(floors + 1):
        o = prism([(x * 1.03, y * 1.03) for x, y in plan], .75 if f % 2 else 1.1, b, axis="Z"); o.location.z = f * 3.4; p.append(o)
    top = floors * 3.4; p += [cyl(.5, 9, (0, 0, top + 4), R(), r2=.12, v=8)]
    asset(name, p)
circ = [(11 * math.cos(a * math.tau / 28), 11 * math.sin(a * math.tau / 28)) for a in range(28)]
tri = []
for k in range(3):
    for d in (-.17, .17):
        a = k * math.tau / 3 + d + H; tri.append((13.5 * math.cos(a), 13.5 * math.sin(a)))
def palm():
    tr = mat("trunk", "a8713d"); lf = mat("leaf", "1fae54"); p = []
    for i in range(6): p.append(cyl(.34 - i * .025, 1.25, (.05 * i * i * .5, 0, .6 + i * 1.12), tr, (0, .05 * i, 0), 9, .27 - i * .025))
    x, z = .7, 7.1
    for i in range(9):
        a = i * math.tau / 9
        for r, dz, dn in ((1.1, .35, -.1), (2.5, .05, .45)):
            p.append(ball(1, (x + r * math.cos(a), r * math.sin(a), z + dz), lf, (.95, .3, .08), 8)); o = p[-1]
            o.rotation_euler = (0, dn, a)
    p += [ball(.24, (x + .3 * math.cos(a), .3 * math.sin(a), z - .2), mat("coco", "7a4a22"), s=8) for a in (0, 2, 4)]
    asset("palm", p)
def tree():
    l = mat("ficus", "2c9c4b"); asset("tree", [cyl(.4, 3, (0, 0, 1.5), mat("trunk", "a8713d"), v=8, r2=.28)] + [ball(r, c, l, s=12) for r, c in ((1.9, (0, 0, 4)), (1.4, (1.3, .5, 3.6)), (1.4, (-1.1, -.7, 3.7)), (1.2, (.1, .3, 5.4)))])
def car(name, col, taxi):
    c = mat("car_" + name, col); van = taxi; hgt = 2.1 if van else 1.5
    p = [box((1.8, 4.4, .75), (0, 0, .75), c, .2, seg=3), box((1.6, 3.4 if van else 2.4, hgt - .75), (0, -.25, .95 + (hgt - .75) / 2), GL(), .22), box((1.55, 3.1 if van else 2, .14), (0, -.25, hgt + .2), c, .06)]
    for s in (-1, 1): p += [cyl(.17, .08, (s * .6, 2.2, .85), LT(), (H, 0, 0), 12), box((.35, .08, .16), (s * .6, -2.2, .85), R())] + [cyl(.36, .26, (s * .82, y, .36), K(), (0, H, 0), 14) for y in (1.35, -1.35)]
    if van: p.append(box((.8, .3, .25), (0, 0, hgt + .38), Y(), .05))
    asset(name, p)
def stop():
    p = [box((5.6, 2.2, .2), (0, 0, 2.85), G(), .06), box((5.2, .08, 1.7), (0, .95, 1.6), mat("shelterGlass", "8fd8ff")), box((3.6, .5, .12), (0, .5, .62), W(), .03)]
    p += [cyl(.07, 2.8, (x, y, 1.4), GR(), v=8) for x in (-2.5, 2.5) for y in (-.8, .95)] + [cyl(.08, 3.8, (3.5, -.6, 1.9), GR(), v=8), box((1.3, .14, 1.3), (3.5, -.6, 3.9), Y(), .08)]
    asset("stop", p)
def person(name, shirt, hair):
    sk = mat("skin", "ffcf9f"); sm = mat("shirt_" + name, shirt); hm = mat("hair_" + name, hair)
    p = [box((.22, .24, .75), (s * .15, 0, .4), mat("jeans", "2d3f78"), .05) for s in (-1, 1)] + [box((.62, .36, .7), (0, 0, 1.08), sm, .1), ball(.33, (0, 0, 1.75), sk), ball(.36, (0, -.05, 1.85), hm, (1, 1, .85))]
    p += [cyl(.14, .4, (.22 * math.cos(a), .2 * math.sin(a) - .05, 2.15), hm, (-.7 * math.sin(a), .7 * math.cos(a), 0), 5, 0) for a in (0, 1.3, 2.5, 3.8, 5)]
    p += [box((.15, .15, .7), (-.42, 0, 1.05), sm, .04), box((.15, .15, .75), (.45, 0, 1.6), sk, .04, (0, .3, 0))]
    asset(name, p)
def depot():
    c = mat("concrete", "d9dde6"); p = []
    for i in range(4):
        x = -18 + i * 12
        p += [box((1, 22, 8), (x - 6, 0, 4), c, .1), prism([(-11, 8), (-11, 10.5), (11, 8.6), (11, 8)], 12.4, G())]; p[-1].location.x = x
        p.append(box((10, .4, .7), (x, 11, 8.1), Y()))
    p += [box((1, 22, 8), (24, 0, 4), c, .1), box((48, .8, 8), (-0, -11, 4), c), box((20, .8, 3.6), (0, 11.4, 11.4), DG(), .15)]
    asset("depot", p)
def ramp():
    p = [prism([(-5, 0), (5, 0), (5, 2.2)], 7, mat("rampBase", "ff7a1a"))]
    for i in range(4): p.append(box((5.6, .8, .06), (0, -3.6 + i * 2.4, .34 + i * .528), Y() if i % 2 else W(), 0, (.2165, 0, 0)))
    asset("ramp", p)
def sun():
    s = mat("sunBody", "ffc414"); sp = mat("sunSpike", "ff9d0a"); gold = mat("gold", "e0a010"); p = [ball(5, (0, 0, 0), s, (1, .55, 1), 32)]
    for i in range(12):
        a = i * math.tau / 12 + .13; r = 5.9; p.append(cyl(1.25, 3.1 if i % 2 else 4, (r * math.sin(a), 0, r * math.cos(a)), sp, (0, a, 0), 4, 0))
    p += [ball(4.75, (0, -.1, 2.1), K(), (1.04, .72, .78), 32), cyl(3.9, .32, (0, 2.6, 2.05), K(), (-.16, 0, 0), 32, bevel=.1), ball(.4, (0, 0, 5.8), K())]
    for i in range(17):
        a = -1.9 + i * 3.8 / 16; bpy.ops.mesh.primitive_torus_add(major_radius=.5, minor_radius=.17, major_segments=12, minor_segments=6, location=(5.1 * math.sin(a), 1.6, -5.1 * math.cos(a)), rotation=(H if i % 2 else .5, -a, 0)); p.append(fin(bpy.context.object, gold, angle=80))
    asset("sun", p)
def umbrella():
    asset("umbrella", [cyl(.06, 2.6, (0, 0, 1.3), W(), v=6), cyl(1.7, .7, (0, 0, 2.6), R(), v=10, r2=.05), cyl(1.15, .5, (0, 0, 2.78), W(), v=10, r2=.05), box((.8, 2, .15), (1.4, 0, .35), Y(), .04)])
bus()
bauhaus("bauhaus_a", "fff6df", 4, 0); bauhaus("bauhaus_b", "ffe2c2", 5, 1); bauhaus("bauhaus_c", "f4fbff", 3, 2); bauhaus("bauhaus_d", "ffd0c4", 4, 2)
tower("azrieli_round", circ, 26, "band"); tower("azrieli_tri", tri, 23, "band"); tower("azrieli_square", [(-9.5, -9.5), (9.5, -9.5), (9.5, 9.5), (-9.5, 9.5)], 20, "band")
palm(); tree(); car("sherut", "fff9ea", True); car("car_red", "ff4b4b", False); car("car_blue", "3fa9ff", False)
stop(); person("person_a", "15151f", "2a1a14"); person("person_b", "ff5fa2", "7a3cff"); person("person_c", "ffd23f", "15151f")
depot(); ramp(); sun(); umbrella()
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_yup=True, export_animations=False, export_texcoords=False, export_apply=True)
print("ASSETS OK", os.path.getsize(OUT), "tris", sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons))
