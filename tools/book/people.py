"""People for the cover: MakeHuman's CC0 base mesh, posed by hand and dressed by growing a jacket off it.
usage: people.py <makehuman data dir> <out dir>   writes one .obj per figure"""
import json, sys
import numpy as np

D, OUT = sys.argv[1], sys.argv[2]
V, F, G, g = [], [], [], ""
for l in open(f"{D}/3dobjs/base.obj"):
    p = l.split()
    if not p: continue
    if p[0] == "v": V.append([float(q) for q in p[1:4]])
    elif p[0] == "g": g = p[1]
    elif p[0] == "f": F.append([int(q.split("/")[0]) - 1 for q in p[1:]]); G.append(g)
V, G = np.array(V), np.array(G)


def target(v, name, k):
    import gzip, os
    p = f"{D}/targets/macrodetails/{name}.target"; fh = gzip.open(p + ".gz", "rt") if os.path.exists(p + ".gz") else open(p)
    for l in fh:
        q = l.split()
        if len(q) == 4 and q[0] != "#": v[int(q[0])] += k * np.array([float(z) for z in q[1:]])


SK, WT = json.load(open(f"{D}/rigs/default.mhskel")), json.load(open(f"{D}/rigs/default_weights.mhw"))["weights"]
BONES = SK["bones"]; order = []
while len(order) < len(BONES): order += [b for b in BONES if b not in order and (not BONES[b]["parent"] or BONES[b]["parent"] in order)]
rot = lambda ax, d: (lambda a, u: np.eye(3) + np.sin(a) * np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]]) + (1 - np.cos(a)) * (np.outer(u, u) - np.eye(3)))(np.radians(d), np.array(ax, float))
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)


def person(name, sex, pose, turn=0, heavy=0., coat=False, long_hair=False):
    v = V.copy(); target(v, f"asian-{sex}-young", 1); target(v, f"universal-{sex}-young-averagemuscle-averageweight", 1 - heavy)
    if heavy: target(v, f"universal-{sex}-young-averagemuscle-maxweight", heavy)
    head = {b: v[SK["joints"][BONES[b]["head"]]].mean(0) for b in BONES}
    M = {}
    for b in order:
        R = np.eye(3)
        for ax, d in pose.get(b, []): R = rot(ax, d) @ R
        pa = BONES[b]["parent"]; P = M[pa] if pa else (np.eye(3), np.zeros(3)); A = P[0] @ R; M[b] = (A, P[0] @ head[b] + P[1] - A @ head[b])
    out, tot = np.zeros_like(v), np.zeros(len(v))
    W = {}
    for b, l in WT.items():
        if b not in M or not l: continue
        i = np.array([int(q[0]) for q in l]); w = np.array([q[1] for q in l]); np.add.at(out, i, w[:, None] * (v[i] @ M[b][0].T + M[b][1])); np.add.at(tot, i, w); W[b] = (i, w)
    ok = tot > 1e-4; out[ok] /= tot[ok, None]; out[~ok] = v[~ok]
    body = [f for f, k in zip(F, G) if k == "body"]
    # which parts are cloth, and how far it stands off the body there
    zone = np.zeros(len(v)); limb = lambda *k: [b for b in W if any(q in b for q in k)]
    for b in limb("upperarm", "lowerarm", "shoulder", "clavicle", "spine", "breast"): zone[W[b][0]] = np.maximum(zone[W[b][0]], W[b][1])
    legs = np.zeros(len(v))
    for b in limb("upperleg", "lowerleg", "pelvis", "root"): legs[W[b][0]] = np.maximum(legs[W[b][0]], W[b][1])
    for b in limb("neck", "head", "wrist", "finger", "metacarpal", "foot", "toe"): zone[W[b][0]] *= 1 - np.clip(W[b][1] * 2, 0, 1); legs[W[b][0]] *= 1 - np.clip(W[b][1] * 1.6, 0, 1)
    # sort every face into what will be cut from it: jacket, trousers, shoes, hair or skin
    c = head["head"]; top = v[np.unique(np.concatenate([np.array(f) for f in body]))][:, 1].max()
    foot = np.zeros(len(v), bool)
    for b in limb("foot", "toe"): foot[W[b][0][W[b][1] > .45]] = True
    scalp = (v[:, 1] > top - 1.12 + .55 * (v[:, 2] > c[2] + .55)) & (np.abs(v[:, 0]) < 1.1)
    parts = {k: [] for k in ("jacket", "trousers", "shoes", "hair", "skin")}
    for f in body:
        m = lambda q: np.mean(q[f])
        if m(foot.astype(float)) > .5: parts["shoes"].append(f); continue
        if m(scalp.astype(float)) > .6: parts["hair"].append(f)
        if m(zone) > .25: parts["jacket"].append(f)
        if m(legs) > .2: parts["trousers"].append(f)
        if m(zone) < .6 and m(legs) < .5: parts["skin"].append(f)
    if long_hair: parts["hair"] += [f for f, k in zip(F, G) if k == "helper-hair"]
    # the jacket hangs past the hips, so it borrows the top of the trousers
    hip = head["upperleg01.L"][1]; parts["jacket"] += [f for f in parts["trousers"] if v[f][:, 1].mean() > hip - (3.4 if coat else .9)]
    q = out @ rot(Y, turn).T * .1; q[:, 1] -= q[np.unique(np.concatenate([np.array(f) for f in body]))][:, 1].min()
    with open(f"{OUT}/{name}.obj", "w") as o:
        n0 = 1
        for k, fs in parts.items():
            if not fs: continue
            used = sorted({i for f in fs for i in f}); ix = {i: n0 + j for j, i in enumerate(used)}; n0 += len(used); o.write(f"o {k}\n")
            for i in used: o.write("v %.5f %.5f %.5f\n" % tuple(q[i]))
            for f in fs: o.write("f " + " ".join(str(ix[i]) for i in f) + "\n")
    used = [0]
    print(name, {k: len(f) for k, f in parts.items()})


def arms(l=(0, 0, 0), r=(0, 0, 0), le=0, re=0): return {"upperarm01.L": [(Z, l[0]), (X, l[1]), (Y, l[2])], "upperarm01.R": [(Z, -r[0]), (X, r[1]), (Y, -r[2])], "lowerarm01.L": [(X, le)], "lowerarm01.R": [(X, re)]}


legs = lambda a, b, k=8: {"upperleg01.L": [(X, a)], "upperleg01.R": [(X, b)], "lowerleg01.L": [(X, k)], "lowerleg01.R": [(X, k * .4)]}
person("speaker", "male", {**arms((-38, -18, 0), (30, -20, 40), -118, -18), **legs(-9, 10), "spine03": [(X, -4)], "neck01": [(X, 3)], "head": [(X, -6)]}, 62)
person("sit", "female", {**arms((-42, -25, 0), (-42, -25, 0), -40, -40), "upperleg01.L": [(X, -86)], "upperleg01.R": [(X, -80)], "lowerleg01.L": [(X, 84)], "lowerleg01.R": [(X, 66)], "head": [(X, -14)]}, 75, long_hair=True, coat=True)
for i, (s, t, hv, lh) in enumerate([("male", 4, .2, False), ("female", -6, 0, True), ("male", -8, .7, False), ("female", 9, .3, True), ("male", 2, 0, False)]): person(f"back{i}", s, {**arms((-42, 0, 0), (-42, 0, 0), -12, -12), "neck01": [(Z, [3, -7, 0, 6, -4][i]), (X, 4)], "head": [(Y, [10, -14, 4, 18, -9][i])]}, t, hv, long_hair=lh)
person("hand", "male", {**arms((-42, 0, 0), (95, 0, 0), -12, -10), "head": [(Y, -10)]}, -4)
