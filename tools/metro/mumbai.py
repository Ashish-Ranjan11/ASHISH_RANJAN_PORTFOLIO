"""Mumbai, for the ground under the metro map. The shoreline is the city's real ward boundary; streets are filled in.
Two printing plates per sheet: ground (red = blocks, green = parks or inland water, blue = water) and lamps
(red = lights, green = railway and bridges). Wide screens get it lying down, north to the right; phones get it upright.

usage: mumbai.py <BMC_Wards.geojson>
Ward boundaries: DataMeet, Municipal_Spatial_Data, CC BY-SA 2.5 IN. The plates drawn from them carry the same licence."""
import io, json, random, sys
from pathlib import Path
import cairocffi as cairo
import numpy as np
from PIL import Image
from scipy.spatial import Voronoi
from shapely.affinity import rotate
from shapely.geometry import LineString, Point, Polygon, box, shape
from shapely import transform
from shapely.ops import unary_union

ROOT = Path(__file__).parent.parent.parent
CITY = unary_union([shape(f["geometry"]).buffer(0) for f in json.load(open(sys.argv[1]))["features"]]).buffer(.0002)
ll = lambda *p: [(b, a) for a, b in p]  # written lat, lon

# across the creek, and the bits north of the city limits
NAVI = Polygon(ll((19.24, 73.0), (19.215, 72.99), (19.19, 72.984), (19.165, 72.988), (19.14, 72.992), (19.11, 72.998), (19.085, 72.996), (19.068, 72.988), (19.045, 72.999), (19.02, 73.006), (19.005, 73.012), (18.998, 73.03), (18.985, 73.02), (18.975, 72.99), (18.962, 72.962), (18.95, 72.945), (18.93, 72.94), (18.9, 72.925), (18.875, 72.922), (18.84, 72.93), (18.7, 72.92), (18.7, 73.4), (19.24, 73.4)))
NORTH = Polygon(ll((19.262, 72.86), (19.268, 72.83), (19.262, 72.8), (19.275, 72.79), (19.3, 72.795), (19.315, 72.82), (19.32, 72.86), (19.31, 72.9), (19.29, 72.93), (19.27, 72.96), (19.25, 72.995), (19.215, 72.985), (19.19, 72.975), (19.17, 72.955), (19.2, 72.93), (19.25, 72.9)))
FAR = Polygon(ll((19.335, 72.8), (19.34, 72.85), (19.33, 72.9), (19.305, 72.94), (19.285, 72.98), (19.26, 73.01), (19.24, 73.4), (19.6, 73.4), (19.6, 72.78)))
ELEPHANTA = Point(72.931, 18.963).buffer(.0085)
GORAI = Polygon(ll((19.215, 72.81), (19.272, 72.812), (19.275, 72.875), (19.23, 72.865)))
LAND = unary_union([CITY, GORAI, NAVI, NORTH, FAR, ELEPHANTA])

line = lambda w, *p: LineString(ll(*p)).buffer(w)
MITHI = line(.0011, (19.146, 72.898), (19.128, 72.888), (19.112, 72.884), (19.098, 72.879), (19.082, 72.873), (19.069, 72.869), (19.062, 72.86), (19.056, 72.85), (19.048, 72.843), (19.043, 72.836)).union(line(.0024, (19.062, 72.86), (19.056, 72.85), (19.048, 72.843), (19.043, 72.834)))
MALAD = line(.0032, (19.136, 72.8), (19.15, 72.811), (19.166, 72.819), (19.183, 72.817)).union(line(.0015, (19.183, 72.817), (19.196, 72.824), (19.206, 72.822)))
MANORI = line(.0026, (19.2, 72.782), (19.209, 72.798), (19.222, 72.81), (19.236, 72.813)).union(line(.0014, (19.236, 72.813), (19.25, 72.826), (19.262, 72.832)))
LAKES = unary_union([
    Polygon(ll((19.137, 72.908), (19.145, 72.903), (19.156, 72.905), (19.164, 72.914), (19.156, 72.919), (19.146, 72.917))).buffer(.0015),
    Polygon(ll((19.186, 72.914), (19.193, 72.913), (19.195, 72.922), (19.188, 72.923))).buffer(.001),
    Polygon(ll((19.122, 72.899), (19.128, 72.898), (19.13, 72.909), (19.124, 72.912))).buffer(.0012)])
WATER = unary_union([MITHI, MALAD, MANORI, LAKES])
PARK = unary_union([
    Polygon(ll((19.15, 72.878), (19.168, 72.872), (19.19, 72.873), (19.215, 72.872), (19.24, 72.876), (19.262, 72.884), (19.268, 72.905), (19.25, 72.928), (19.225, 72.945), (19.2, 72.943), (19.175, 72.932), (19.158, 72.925), (19.143, 72.925), (19.14, 72.9))).buffer(.004),
    Polygon(ll((18.979, 72.818), (18.986, 72.817), (18.987, 72.822), (18.98, 72.823))).buffer(.0012),
    Polygon(ll((18.952, 72.803), (18.957, 72.802), (18.958, 72.806), (18.953, 72.806))).buffer(.001),
    Polygon(ll((19.023, 72.918), (19.038, 72.91), (19.034, 72.93))).buffer(.002), ELEPHANTA.buffer(-.002)])
RUNWAY = [ll((19.0885, 72.8505), (19.0908, 72.884)), ll((19.0985, 72.8515), (19.079, 72.873))]
AIRPORT = unary_union([LineString(r).buffer(.0035) for r in RUNWAY])

# Western, Central and Harbour
RAIL = [
    ll((18.935, 72.827), (18.946, 72.8235), (18.952, 72.819), (18.963, 72.816), (18.969, 72.8195), (18.983, 72.824), (18.996, 72.83), (19.018, 72.843), (19.04, 72.847), (19.054, 72.841), (19.082, 72.8415), (19.119, 72.8465), (19.165, 72.8495), (19.187, 72.8485), (19.204, 72.852), (19.229, 72.857), (19.25, 72.859), (19.281, 72.856), (19.311, 72.852)),
    ll((18.94, 72.835), (18.959, 72.838), (18.976, 72.833), (18.992, 72.833), (19.009, 72.8375), (19.018, 72.843), (19.028, 72.855), (19.046, 72.863), (19.065, 72.879), (19.08, 72.895), (19.086, 72.908), (19.111, 72.928), (19.143, 72.938), (19.172, 72.957), (19.186, 72.975)),
    ll((18.959, 72.838), (18.976, 72.844), (18.999, 72.855), (19.016, 72.859), (19.038, 72.864), (19.065, 72.879), (19.062, 72.901), (19.048, 72.932), (19.055, 72.955), (19.063, 72.999), (19.033, 73.018))]
SEALINK = ll((19.0405, 72.8195), (19.035, 72.8135), (19.027, 72.8112), (19.019, 72.8128), (19.0155, 72.8165))
# the Sea Link, Atal Setu, and the Vashi and Airoli bridges
BRIDGES = [SEALINK, ll((18.996, 72.86), (18.985, 72.885), (18.973, 72.915), (18.962, 72.945), (18.957, 72.985)), ll((19.057, 72.952), (19.066, 72.99)), ll((19.154, 72.962), (19.158, 72.99))]
MARINE = ll((18.9265, 72.8205), (18.9315, 72.8233), (18.938, 72.8238), (18.945, 72.8226), (18.951, 72.8185), (18.9545, 72.813))
# names are set by hand, near the real spot and clear of the stations: (name, x, y, is it water) in map units
PLACES = {
    "wide": [("Arabian Sea", 678, -8, 1), ("Thane Creek", 801, 683, 1), ("Colaba", 69, 99, 0), ("Marine Drive", 150, 64, 0), ("Worli", 392, 110, 0), ("Dadar", 475, 239, 0), ("Bandra", 709, 176, 0), ("Juhu", 888, 172, 0), ("Andheri", 972, 274, 0), ("Kurla", 759, 396, 0), ("Chembur", 674, 456, 0), ("Powai", 997, 508, 0), ("Malad", 1191, 291, 0), ("Borivali", 1329, 274, 0), ("Mulund", 1200, 657, 0)],
    "tall": [("Arabian Sea", 45, 545, 1), ("Worli", 80, 482, 0), ("Dadar", 146, 456, 0), ("Marine Drive", 66, 598, 0), ("Colaba", 72, 662, 0), ("Powai", 233, 274, 0)]}
KX = .945  # how much a degree of longitude shrinks up here


def polys(g):
    if g.is_empty:
        return []
    return [g] if g.geom_type == "Polygon" else [p for p in getattr(g, "geoms", []) if p.geom_type == "Polygon"]


def smooth(p, k=3):
    for _ in range(k):
        p = [p[0]] + [t for a, b in zip(p, p[1:]) for t in ((a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75))] + [p[-1]]
    return p


def sheet(name, x0, y0, w, h, at, px, cell, block, seed):
    R = random.Random(seed)
    page = box(x0, y0, x0 + w, y0 + h)
    geo = lambda g: transform(g, lambda p: np.stack(at(p[:, 0], p[:, 1]), -1)).buffer(0).intersection(page.buffer(30))
    path = lambda p: [at(x, y) for x, y in smooth(p)]
    surf = []
    for _ in range(2):
        s = cairo.ImageSurface(cairo.FORMAT_RGB24, int(w * px), int(h * px)); c = cairo.Context(s); c.scale(px, px); c.translate(-x0, -y0); surf.append((s, c))
    c, d = surf[0][1], surf[1][1]

    def fill(g, col):
        for p in polys(g):
            for ring in [p.exterior, *p.interiors]:
                q = list(ring.coords); c.move_to(*q[0]); [c.line_to(*t) for t in q[1:]]; c.close_path()
            c.set_source_rgb(*col); c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); c.fill()

    land, water, park, airport = geo(LAND), geo(WATER), geo(PARK), geo(AIRPORT)
    c.set_source_rgb(0, 0, 1); c.paint(); fill(land, (0, 0, 0))
    tracks = [LineString(path(r)) for r in RAIL]
    built = land.buffer(-block * .1).difference(unary_union([water.buffer(block * .12), park, airport, *[t.buffer(block * .13) for t in tracks]]))
    nx, ny = int(w / cell) + 3, int(h / cell) + 3
    V = Voronoi(np.array([(x0 + (i - 1 + R.uniform(.12, .88)) * cell, y0 + (j - 1 + R.uniform(.12, .88)) * cell) for i in range(nx) for j in range(ny)]))
    for rg in V.point_region:
        reg = V.regions[rg]
        if -1 in reg or len(reg) < 3:
            continue
        ward = Polygon([V.vertices[q] for q in reg]).buffer(-block * .17).intersection(built)
        if ward.is_empty or ward.area < block:
            continue
        an = R.choice([0, 6, -8, 12, -14, 24, 45, 90, 84]); bw = block * R.uniform(.8, 1.25); bh = bw * R.uniform(.45, .75); st = block * .14
        cx, cy = ward.centroid.coords[0]; m = max(ward.bounds[2] - ward.bounds[0], ward.bounds[3] - ward.bounds[1]); ix, iy = int(m / bw) + 2, int(m / bh) + 2
        for i in range(-ix, ix):
            for j in range(-iy, iy):
                if R.random() < .04:
                    continue
                plot = rotate(box(cx + i * bw + st / 2, cy + j * bh + st / 2, cx + (i + 1) * bw - st / 2, cy + (j + 1) * bh - st / 2), an, origin=(cx, cy))
                if not plot.intersects(ward):
                    continue
                b = plot.intersection(ward)
                if b.area < bw * bh * .12:
                    continue
                fill(b, (R.uniform(.34, .48), 0, 0))
                if R.random() < .6 and b.area > bw * bh * .5:
                    n = R.randint(2, 4)
                    for q in range(n):
                        roof = rotate(box(cx + (i + .12 + .76 * (q / n)) * bw + st / 2, cy + (j + .2) * bh, cx + (i + .12 + .76 * ((q + .76) / n)) * bw, cy + (j + R.uniform(.55, .82)) * bh), an, origin=(cx, cy))
                        fill(roof.intersection(b), (R.uniform(.7, .95), 0, 0))
    for g in polys(park):
        fill(g, (0, .6, 0)); b = g.bounds
        for _ in range(int(g.area / (block * block * .1))):
            p = Point(R.uniform(b[0], b[2]), R.uniform(b[1], b[3]))
            if g.contains(p):
                fill(p.buffer(block * R.uniform(.06, .15), quad_segs=5), (0, R.uniform(.35, .95), 0))
    fill(water, (0, 1, 1))

    def stroke(p, lw, col, dash=()):
        d.move_to(*p[0]); [d.line_to(*q) for q in p[1:]]
        d.set_line_width(lw); d.set_source_rgb(*col); d.set_dash(list(dash)); d.set_line_cap(cairo.LINE_CAP_ROUND); d.set_line_join(cairo.LINE_JOIN_ROUND); d.stroke()

    def lamp(q, r, k=1.):
        d.arc(q.x, q.y, r, 0, 7); d.set_source_rgb(k, 0, 0); d.fill()

    d.set_operator(cairo.OPERATOR_ADD); u = block / 25
    for t in tracks:
        stroke(list(t.coords), 2.1 * u, (0, .5, 0)); stroke(list(t.coords), 1.1 * u, (0, .5, 0), (.1, 6 * u))
    for b in BRIDGES:
        stroke(path(b), 3 * u, (0, .8, 0))
    for p, gap, r in [(MARINE, 8, 2.9), *[(b, 9, 1.35) for b in BRIDGES], *[(r, 6, 1) for r in RUNWAY]]:
        ln = LineString(path(p)); n = max(2, int(ln.length / (gap * u)))
        for i in range(n + 1):
            lamp(ln.interpolate(i / n, normalized=True), r * u)
    # the shore road, all the way round
    for g in polys(geo(CITY).buffer(-block * .22)):
        n = int(g.exterior.length / (15 * u))
        for i in range(n):
            q = g.exterior.interpolate((i + R.uniform(-.2, .2)) % n / n, normalized=True)
            if R.random() < .72:
                lamp(q, 1.1 * u, .8)
    for (s, _), k in zip(surf, ("ground", "lamps")):
        b = io.BytesIO(); s.write_to_png(b); f = ROOT / f"public/shop/{k}-{name}.webp"
        im = Image.open(b).convert("RGB"); im.save(f, quality=80 if k == "ground" else 70, method=6); print(f.name, im.size, f.stat().st_size // 1024, "KB")
    put = lambda lat, lon: [round(float(v), 1) for v in at(lon, lat)]
    return dict(places=PLACES[name], link=[put(b, a) for a, b in smooth(SEALINK, 2)])


wide = sheet("wide", -420, -330, 2412, 1400, lambda lon, lat: ((lat - 18.894) * 4240 + 14, (lon - 72.7763) * KX * 4240 - 34), 2048 / 2412, 118, 25, 11)
tall = sheet("tall", -30, -190, 438, 1080, lambda lon, lat: ((lon - 72.7763) * KX * 1840 + 14, (19.27 - lat) * 1840 - 6), 2.3, 52, 10.5, 5)
(ROOT / "src/data/mumbai.json").write_text(json.dumps({"wide": wide, "tall": tall}, separators=(",", ":")) + "\n")
