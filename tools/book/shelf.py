"""The shelf the storybook goes back to, modelled and lit. The middle of it is left empty for the book.
usage (Blender's python): shelf.py <spines.png> <desk.webp as png> <out dir> [wide|tall] [scale]"""
import math, random, sys
import bpy, mathutils

ART, WOOD, OUT, KIND, SCALE = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5]) if len(sys.argv) > 5 else 1
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
R = random.Random(8)
# columns of spines.png: thirteen I read, ten I made, fourteen I studied from
COLS = 37
FORGE, NETRA, ATLAS, FLINT, PULSE, ANEYE, ASHA, DIGI, HACK, MATCH = range(13, 23)
HAYKIN, DEEP, BISHOP, HANDS, AIMA, ALGO, DATA, SPEECH, STATS, REINF, VISION, IMAGE, LINEAR, CLEAN = range(23, 37)
FLOOR, STEP = -1.02, 2.42            # the book is 2.03 tall and stands with its middle at 0
CLOTH = ("f3e8d2 e2492f f4b53f f3c9a5 a9cbdc 24478f 5a2d1d fbf4e6 23283f 8f1b2b ee7c4b f7ead0 3b4a63 " "de3e22 181416 1f3a63 f0b23c f6ecd6 7a1a24 d9772f f3dfb4 33415c 181416 "
         "1f2740 f6ecd6 7a1a24 f3dfb4 b8452a 181416 a9b7bd d9772f f0b23c 33415c de3e22 c9b394 5a2d1d f6ecd6").split()


def lin(h):
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)


def mat(name, col, rough=.6, metal=0, img=None, emit=0, stretch=None, coat=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(col); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; b.inputs["Coat Weight"].default_value = coat
    if emit: b.inputs["Emission Color"].default_value = lin(col); b.inputs["Emission Strength"].default_value = emit
    if img:
        t = n.nodes.new("ShaderNodeTexImage"); t.image = img; n.links.new(t.outputs[0], b.inputs["Base Color"])
        if stretch:
            c, p = n.nodes.new("ShaderNodeTexCoord"), n.nodes.new("ShaderNodeMapping"); p.inputs["Scale"].default_value = stretch; n.links.new(c.outputs["Object"], p.inputs[0]); n.links.new(p.outputs[0], t.inputs[0]); t.extension = "MIRROR"; t.projection = "BOX"; t.projection_blend = .2
    return m


spines, wood = bpy.data.images.load(ART), bpy.data.images.load(WOOD)
JACKET = mat("jacket", "ffffff", .42, img=spines, coat=.25)
CLOTHS = [mat(f"c{i}", c, .5) for i, c in enumerate(CLOTH)]
PAGES = mat("pages", "efe0c0", .9); PLANK = mat("plank", "7a4524", .42, img=wood, stretch=(.16, .5, .5), coat=.2); WALL = mat("wall", "4a1420", .9)
BLACK = mat("black", "17141a", .4); BULB = mat("bulb", "ff9a2e", emit=2.2)


def add(o, m, bevel=0, smooth=True):
    o.data.materials.clear(); o.data.materials.append(m)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 4
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        if bevel: o.modifiers.new("n", "WEIGHTED_NORMAL")
    return o


def box(x, y, z, w, d, h, m, bevel=.01, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=rot); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False)
    return add(o, m, bevel)


def ball(x, y, z, r, m): bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=r, location=(x, y, z)); return add(bpy.context.object, m)


def book(col, w, h, d, at):
    """A rounded spine with its jacket, boards behind it, and paper between. Built standing, foot at the origin."""
    n, v, f, uv = 14, [], [], []
    for i in range(n + 1):
        t = i / n; a = t * 2 - 1; y = -.03 * math.sqrt(max(0, 1 - a * a * .93))
        for k in (0, 1): v.append(((t - .5) * w, y, k * h))
    for i in range(n): f.append((i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1)); uv += [(i / n, .003), ((i + 1) / n, .003), ((i + 1) / n, .997), (i / n, .997)]
    me = bpy.data.meshes.new("s"); me.from_pydata(v, [], f); l = me.uv_layers.new()
    for q, (a, b) in enumerate(uv): l.data[q].uv = ((col + .015 + a * .97) / COLS, b)
    o = bpy.data.objects.new("s", me); S.collection.objects.link(o); add(o, JACKET)
    parts = [o, box(-w / 2 + .007, d / 2 - .008, h / 2, .014, d, h, CLOTHS[col], .003), box(w / 2 - .007, d / 2 - .008, h / 2, .014, d, h, CLOTHS[col], .003), box(0, d / 2, h / 2, w - .03, d - .06, h - .04, PAGES, 0)]
    bpy.ops.object.empty_add(location=at); e = bpy.context.object
    for p in parts: p.parent = e


def row(ids, side, floor, start=.1, end=3.6):
    """books packed from the gap outwards, no space left; past the end of the list it starts again"""
    x, i = start, 0
    while x < end:
        c = ids[i % len(ids)]; i += 1; w = .145 + R.random() * .035 + (.02 if c >= 23 else 0); h = 1.66 + R.random() * .3 - (.1 if c in (12, 6, 4) else 0)
        book(c, w - .004, h, 1.1, (side * (x + w / 2), R.random() * .035, floor)); x += w


# ---- the case itself
for k in range(-2, 3): box(0, .62, FLOOR - .07 + k * STEP, 14, 1.5, .14, PLANK, .02)
add(box(0, 1.32, 0, 14, .05, 14, WALL), WALL)

# ---- the shelf that matters, in an order that lets the colours talk; the first eight each side are what a phone sees
LEFT = [9, FORGE, HAYKIN, 4, 1, ATLAS, 2, 12, DEEP, PULSE, 5, STATS, AIMA, DIGI, DATA, ALGO, ASHA, CLEAN]
RIGHT = [0, NETRA, 10, 8, FLINT, 3, HANDS, 7, 6, BISHOP, 11, ANEYE, SPEECH, HACK, REINF, MATCH, IMAGE, VISION, LINEAR]
row(LEFT, -1, FLOOR); row(RIGHT, 1, FLOOR)
if KIND == "wide":
    for k in (-1, 1): row(RIGHT[::-1], -1, FLOOR + k * STEP, 0); row(LEFT[::-1], 1, FLOOR + k * STEP, 0)
else:
    row([ALGO, DEEP, BISHOP, STATS, CLEAN, AIMA, DATA, VISION], -1, FLOOR + STEP, 0); row([SPEECH, REINF, IMAGE, LINEAR, 11, MATCH, 5, ANEYE], 1, FLOOR + STEP, 0)
    row([PULSE, 6, DIGI, HACK, LINEAR, ASHA, DEEP, 3], -1, FLOOR - STEP, 0); row([11, MATCH, 5, ANEYE, DATA, SPEECH, ALGO, STATS], 1, FLOOR - STEP, 0)

# ---- a string of lights along the lip of each shelf, sagging between nails
for k in range(-1, 3):
    top, pts = FLOOR - .08 + k * STEP, []
    for i in range(141): q = i / 140 * 9 - 4.5; pts.append((q, -.17, top - .035 - .11 * abs(math.sin(q * math.pi / 1.5))))
    c = bpy.data.curves.new("wire", "CURVE"); c.dimensions = "3D"; c.bevel_depth = .006; sp = c.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new("wire", c); S.collection.objects.link(o); c.materials.append(BLACK)
    for i in range(4, 141, 5): b = ball(pts[i][0], -.18, pts[i][2] - .035, .024, BULB); b.scale.z = 1.35


def area(loc, to, power, size, col):
    l = bpy.data.lights.new("l", "AREA"); l.energy, l.size, l.color = power, size, lin(col)[:3]
    o = bpy.data.objects.new("l", l); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (mathutils.Vector(to) - o.location).to_track_quat("-Z", "Y").to_euler()


area((-3.4, -5.4, 3.6), (0, 0, 0), 400, 1.8, "ffe4c4"); area((4.4, -5.5, .6), (0, 0, 0), 90, 4, "ffc9a8")
S.world = bpy.data.worlds.new("w"); S.world.use_nodes = True; S.world.node_tree.nodes["Background"].inputs[0].default_value = lin("5a2a24"); S.world.node_tree.nodes["Background"].inputs[1].default_value = .5

# the camera looks straight on; the frame is exactly the plane the page hangs in front of it
FW, FH = (5.8, 3.4) if KIND == "wide" else (3.0, 6.4)
D = 6.0 if KIND == "wide" else 12.0
c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); S.collection.objects.link(o); o.location = (0, -D, 0); o.rotation_euler = (math.pi / 2, 0, 0)
c.sensor_fit = "HORIZONTAL"; c.sensor_width = 36; c.lens = 36 * D / FW; S.camera = o
W = int((2200 if KIND == "wide" else 1000) * SCALE); S.render.resolution_x, S.render.resolution_y = W, round(W * FH / FW)
S.render.engine = "CYCLES"; S.cycles.samples = 40; S.cycles.use_denoising = True; S.cycles.max_bounces = 5
S.view_settings.view_transform = "AgX"; S.view_settings.look = "AgX - Punchy"; S.view_settings.exposure = 1.2
S.render.image_settings.file_format = "PNG"; S.render.filepath = f"{OUT}/{KIND}.png"
bpy.ops.render.render(write_still=True)
