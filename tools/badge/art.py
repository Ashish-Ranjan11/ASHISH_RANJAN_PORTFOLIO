"""The picture on the ID card: public/me/avatar.jpg pulled apart and printed again in red, mustard and black,
with a low sun put behind it. usage: art.py <out.png>"""
import sys
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).parent.parent.parent
S = 3; W, H = 372 * S, 595 * S
rng = np.random.default_rng(11)
PAPER, RED, MUSTARD, INK, CREAM = [np.array(c, np.float32) for c in ((226, 216, 194), (204, 47, 28), (226, 160, 42), (22, 17, 16), (240, 231, 209))]


def noise(size, seed):
    n = np.random.default_rng(seed).standard_normal((max(2, int(H / size)), max(2, int(W / size)))).astype(np.float32)
    n = cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC); return n / n.std()


FINE = cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), .7); FINE /= FINE.std()
CLOUD = noise(300, 1) * .55 + noise(90, 2) * .3 + noise(28, 3) * .15
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
over = lambda page, a, c: page * (1 - a[..., None]) + c * a[..., None]
page = np.ones((H, W, 3), np.float32) * PAPER * (1 + CLOUD * .016 + FINE * .038)[..., None]

# the sun: heat rather than a disc, soft where it meets the paper
cx, cy, r = 218 * S, 262 * S, 104 * S
d = np.hypot(xx - cx, yy - cy) / r
warp = noise(210, 5) * .5 + noise(120, 6) * .3
body = np.clip((1.0 - d) / .13, 0, 1); body = body * body * (3 - 2 * body)
heat = np.clip(.5 + .42 * warp + (.45 - np.hypot(xx - cx + 30 * S, yy - cy - 18 * S) / r) * .75, 0, 1)
stops = [(0, (150, 20, 16)), (.3, (204, 47, 28)), (.62, (232, 108, 34)), (.86, (246, 184, 66)), (1, (252, 222, 140))]
glow = np.stack([np.interp(heat, [s for s, _ in stops], [c[k] for _, c in stops]) for k in range(3)], -1)
page = page * (1 - body[..., None]) + glow * (1 + FINE * .07)[..., None] * body[..., None]

# take the old picture apart by colour
im = cv2.imread(str(ROOT / "public/me/avatar.jpg")); k = .93 * S; x0, y0 = -26 * S, 80 * S
M = np.float32([[k, 0, x0], [0, k, y0]]); soft = cv2.bilateralFilter(im, 7, 34, 5)
big = cv2.warpAffine(soft, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
big = cv2.GaussianBlur(big, (0, 0), 1.5); b, g, rd = [big[..., i].astype(np.float32) for i in range(3)]
at = lambda x, y: (x0 + x * k, y0 + y * k); step = lambda v, lo, hi: np.clip((v - lo) / (hi - lo), 0, 1)
blue = step(b - np.maximum(g, rd), 28, 52); green = step(g - np.maximum(b, rd), 14, 34)
light = (b * .2 + g * .45 + rd * .35); black = 1 - step(light, 46, 78); white = step(np.minimum(np.minimum(b, g), rd), 128, 168)
gy = np.interp(xx[0], [at(0, 0)[0], at(130, 0)[0], at(300, 0)[0], at(460, 0)[0]], [at(0, 181)[1], at(0, 192)[1], at(0, 206)[1], at(0, 221)[1]])[None]
ground = step(yy, gy - 2, gy + 2)
box = lambda x1, y1, x2, y2: ((xx > at(x1, 0)[0]) & (xx < at(x2, 0)[0]) & (yy > at(0, y1)[1]) & (yy < at(0, y2)[1])).astype(np.float32)
inside = box(318, 224, 415, 306)
page = over(page, ground, RED * .97)
dry = np.clip(FINE * .5 + CLOUD * .8 - 1.45, 0, 1); page = over(page, ground * dry * .8, PAPER)
solid = np.maximum(ground, np.maximum(box(170, 180, 236, 260), np.maximum(inside, box(290, 178, 460, 226)))) * (1 - blue * (1 - inside))
wood = solid * (1 - green) * (1 - black) * (1 - white) * (1 - blue) * np.maximum(box(140, 225, 430, 420), 0)
page = over(page, wood, np.array([233, 150, 84], np.float32)); page = over(page, white * solid, CREAM); page = over(page, blue * inside, MUSTARD)
page = over(page, inside * wood, CREAM * .93)
grit = np.clip(black * 1.15 - np.clip(FINE * .35 + CLOUD * .1 - .55, 0, .5), 0, 1); page = over(page, grit * solid, INK)

# the field runs down into the dark, in grain rather than a gradient
fall = step(yy, 432 * S, 508 * S); page = over(page, np.clip((fall * 1.5 - .25 + FINE * .2) * 2.6 - .8 * (1 - fall), 0, 1) * (yy > 428 * S), INK)
page = over(page, (yy > 500 * S) * np.clip(FINE * .25 - .5, 0, .35), PAPER)
cv2.imwrite(sys.argv[1], np.clip(page, 0, 255).astype(np.uint8)[..., ::-1])
