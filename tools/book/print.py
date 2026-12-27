"""The cover picture, put together like a three-colour screen print: cream stock, mustard, red, then black toner.
usage: print.py <dir with sea/speaker/crowd.png> <out.webp>"""
import sys
import cv2
import numpy as np

SRC, OUT = sys.argv[1], sys.argv[2]
W, H = 1800, 2484
rng = np.random.default_rng(27)
CREAM, MUSTARD, RED, INK = [np.array(c, np.float32) for c in ((236, 226, 203), (222, 160, 38), (204, 47, 28), (24, 20, 19))]


def noise(size, seed, k=1.):
    r = np.random.default_rng(seed); n = r.standard_normal((max(2, int(H / size)), max(2, int(W / size)))).astype(np.float32)
    n = cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC); return n / n.std() * k


CLOUD = noise(420, 1) * .5 + noise(150, 2) * .3 + noise(46, 3) * .2
FINE = cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), .75); FINE /= FINE.std()
COARSE = noise(3.2, 5)


def ink(page, cover, colour, wear=.0, shift=(0, 0)):
    """lay one ink: slightly out of register, thin where the screen was dry"""
    if any(shift): cover = cv2.warpAffine(cover, np.float32([[1, 0, shift[0]], [0, 1, shift[1]]]), (W, H))
    dry = np.clip((FINE * .55 + COARSE * .6 + CLOUD * .9) - (2.15 - wear), 0, 1) * 1.6
    a = np.clip(cover * (1 - np.clip(dry, 0, .92)), 0, 1)[..., None]
    return page * (1 - a) + colour * a


def toner(grey, gain=1.):
    """photograph to black toner: hard stipple, so tone turns into grain instead of a soft gradient"""
    return np.clip((1 - grey + FINE * .20 * gain + COARSE * .07 - .5) * 3.2 + .5, 0, 1)


def poly(pts, r=0):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.int32(np.array(pts) * 16)], 255, cv2.LINE_AA, 4)
    if r: m = np.clip((cv2.GaussianBlur(m, (0, 0), r).astype(np.float32) - 110) * 7, 0, 255).astype(np.uint8)
    return m.astype(np.float32) / 255


def photo(name, x, y, w, angle=0):
    im = cv2.imread(f"{SRC}/{name}.png", cv2.IMREAD_UNCHANGED); k = w / im.shape[1]
    M = cv2.getRotationMatrix2D((im.shape[1] / 2, im.shape[0] / 2), angle, k); M[:, 2] += [x + w / 2 - im.shape[1] / 2, y + im.shape[0] * k / 2 - im.shape[0] / 2]
    im = cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); a = im[..., 3].astype(np.float32) / 255
    return cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2GRAY).astype(np.float32) / 255, a


page = np.ones((H, W, 3), np.float32) * CREAM
page *= (1 + CLOUD * .012 + FINE * .022 + COARSE * .008)[..., None]

SIT = (830, -92, 316)
# the frame: one still from a strip of film, hung a little crooked
A = np.radians(5.5); C = np.array([1160., 690.]); R = np.array([[np.cos(A), -np.sin(A)], [np.sin(A), np.cos(A)]])
at = lambda x, y: C + R @ np.array([x, y])
box = lambda x0, y0, x1, y1: [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)]
strip, still = poly(box(-600, -1400, 600, 640)), poly(box(-468, -470, 468, 520), 5)
above = poly(box(-468, -1500, 468, -540), 5)
holes = np.zeros((H, W), np.float32)
for i in range(-16, 9):
    for s in (-1, 1): holes = np.maximum(holes, poly(box(s * 534 - 31, i * 82 - 23, s * 534 + 31, i * 82 + 23), 4))

# what the voice throws: a wedge of light out of the microphone
MIC = np.array([398., 636.])
beam = poly([MIC + (-4, -10), at(-600, -760), at(-600, 610), MIC + (4, 14)])
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
beam *= np.clip(1.02 - .22 * np.clip((FINE + 1.2) * .5, 0, 1), 0, 1)
page = ink(page, beam, MUSTARD, .55)

# the other world: red sky, a paper moon, black water that will not stay inside the picture
moon = np.clip(118 - np.hypot(xx - at(205, -215)[0], yy - at(205, -215)[1]), 0, 1)
page = ink(page, np.clip(still + above, 0, 1), CREAM, 0)
page = ink(page, still * (1 - moon), RED, .5, (5, -3))
page = ink(page, above, MUSTARD, .5, (4, 3))
frame = strip * (1 - still) * (1 - above) * (1 - holes)
page = ink(page, frame, INK, .35)

g, a = photo("sea", 330, 370, 1640, -5.5)
g = np.clip((g - .06) * 1.22, 0, 1) ** .92
inside = a * still
page = ink(page, inside, CREAM, 0); page = ink(page, inside * toner(g), INK, .1)

# someone has climbed up to sit on the frame line and watch
g, a = photo("sit", SIT[0], SIT[1], SIT[2], -4)
page = ink(page, cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) * (yy > 128), CREAM, 0); page = ink(page, a * toner(np.clip(g * .9 - .1, 0, .45)), INK, .05)

# it pours over the bottom edge of the frame and falls on the crowd
g2, a2 = photo("sea", 10, 462, 2240, -4)
lip = at(0, 556)[1] + (xx - C[0]) * np.tan(A) + CLOUD * 26 + noise(60, 9) * 16
left = 640 + (yy - 1160) * -.42 + noise(52, 11) * 26 + noise(17, 12) * 9
pour = np.clip((yy - lip) / 3, 0, 1) * np.clip((xx - left) / 3, 0, 1) * a2 * np.clip((1900 - yy) / 3, 0, 1)
g2 = np.clip((g2 - .05) * 1.25, 0, 1)
page = ink(page, pour, CREAM, 0); page = ink(page, pour * toner(g2), INK, .1)
spray = ((FINE * .7 + COARSE) > 2.35).astype(np.float32) * np.clip(1 - np.abs(xx - left) / 110, 0, 1) * (yy > 1110)
page = ink(page, cv2.GaussianBlur(spray, (0, 0), .8), INK)

# the stage and the one person on it
slab = poly([(-10, 1398), (566, 1398), (548, 1960), (-10, 1960)])
rough = np.clip(.30 + CLOUD * .13 + noise(24, 21) * .08 + noise(7, 22) * .07 - (yy - 1398) / 2400, 0, 1); rough[1398:1410] = .92
page = ink(page, slab, CREAM, 0); page = ink(page, slab * toner(rough), INK, .1)
k = 1020; g, a = photo("speaker", -150, 1398 - k * .927, k)
g = np.clip(g * 1.35 - .12, 0, .62); g[:742, :366] *= .35
page = ink(page, a, CREAM, 0); page = ink(page, a * toner(g), INK, .05)

# everyone who came to listen
g, a = photo("crowd", -110, 1395, 2020)
fill = np.clip((yy - 1990) / 2, 0, 1); a = np.maximum(a, fill); g = np.where(fill > .5, g * np.clip(1 - (yy - 1990) / 300, 0, 1), g)
page = ink(page, a, CREAM, 0); page = ink(page, a * toner(np.clip(g * 2.1 - .05, 0, .8) * np.clip(1.15 - (yy - 1700) / 900, .1, 1)), INK, .02)


def worn(page):
    """handled for a few years"""
    edge = np.minimum.reduce([xx, yy, W - xx, H - yy]); rub = np.clip((3 - edge + CLOUD * 5 + COARSE * 3) / 4, 0, 1)
    page = page * (1 - rub[..., None] * .8) + CREAM * rub[..., None] * .8
    scratch = np.zeros((H, W), np.uint8)
    for _ in range(26):
        x, y = rng.uniform(0, W), rng.uniform(0, H); d = rng.uniform(-.25, .25); l = rng.uniform(60, 420); cv2.line(scratch, (int(x), int(y)), (int(x + l * d), int(y + l)), int(rng.uniform(50, 150)), 1, cv2.LINE_AA)
    s = (scratch.astype(np.float32) / 255 * (COARSE > -.1))[..., None]; page = page * (1 - s) + CREAM * s
    return np.clip(page, 0, 255).astype(np.uint8)


front = worn(page)

# the back: the other side of the frame, with nobody in it but the sea
page = np.ones((H, W, 3), np.float32) * CREAM * (1 + FINE * .022 + COARSE * .008)[..., None]
moon = np.clip(300 - np.hypot(xx - 900, yy - 820), 0, 1)
page = ink(page, 1 - moon, RED, .5)
g, a = photo("sea", -420, 690, 2640, 0); g = np.clip((g - .06) * 1.22, 0, 1) * np.clip(1.25 - (yy - 1700) / 900, 0, 1); a = np.maximum(a, yy > 2300)
page = ink(page, a, CREAM, 0); page = ink(page, a * toner(g), INK, .1)
back = worn(page)
both = np.hstack([front, back])
cv2.imwrite(OUT, both[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 92])
cv2.imwrite("/tmp/art.jpg", cv2.resize(both, (1800, 1242), interpolation=cv2.INTER_AREA)[..., ::-1])
