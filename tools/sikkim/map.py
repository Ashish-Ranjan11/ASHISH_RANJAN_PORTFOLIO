"""Sikkim for the embroidery behind the ID badge.
State outline and districts: DataMeet (CC BY 2.5 IN). Teesta: Natural Earth (public domain).
usage: map.py <datameet maps dir> <natural earth rivers geojson> <out.json>"""
import glob, json, sys
import shapefile
from shapely.geometry import shape, LineString
from shapely.affinity import affine_transform
from shapely.ops import unary_union

DM, NE, OUT = sys.argv[1:4]
state = next(shape(s.shape.__geo_interface__) for s in shapefile.Reader(f"{DM}/States/Admin2.shp").shapeRecords() if "Sikkim" in s.record[:])
dist = [shape(s.shape.__geo_interface__) for s in shapefile.Reader(glob.glob(f"{DM}/Districts/Census_2011/*.shp")[0]).shapeRecords() if "Sikkim" in s.record[:]]
x0, y0, x1, y1 = state.bounds
k = 1000 / (y1 - y0)
fit = lambda g: affine_transform(g, [k * .887, 0, 0, -k, -x0 * k * .887, y1 * k])   # 1000 units tall, true proportions at 27.6 N
pt = lambda lat, lon: [round((lon - x0) * k * .887), round((y1 - lat) * k)]
flat = lambda l: [[round(a, 1), round(b, 1)] for a, b in l.coords]
rings = lambda g: [p.exterior for p in (g.geoms if hasattr(g, "geoms") else [g]) if p.exterior.length > 160]

s = fit(state)
echo = [[flat(r) for r in rings(s.buffer(-d).simplify(1.2))] for d in (17, 38)]
inner = unary_union([fit(d).boundary for d in dist]).difference(s.boundary.buffer(14)).simplify(1.4)
river = next(shape(f["geometry"]) for f in json.load(open(NE))["features"] if f["properties"].get("name") == "Tista")
teesta = fit(river).intersection(s.buffer(4))
teesta = max(teesta.geoms, key=lambda g: g.length) if hasattr(teesta, "geoms") else teesta
json.dump({"w": round((x1 - x0) * k * .887), "h": 1000, "edge": flat(s.simplify(1.3).exterior), "echo": [r for e in echo for r in e],
           "inner": [flat(l) for l in (inner.geoms if hasattr(inner, "geoms") else [inner]) if l.length > 40], "teesta": flat(teesta),
           "gangtok": pt(27.3389, 88.6065), "here": pt(27.177, 88.530)}, open(OUT, "w"), separators=(",", ":"))
