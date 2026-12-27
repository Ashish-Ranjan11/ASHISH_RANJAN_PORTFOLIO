"""Export the two shelf pictures and note where the bulbs ended up, for the halos in BookScene.
usage: bulbs.py <dir with wide.png and tall.png>"""
import json, sys
from pathlib import Path
import cv2
import numpy as np

SRC, ROOT = Path(sys.argv[1]), Path(__file__).parent.parent.parent
found = {}
for k in ("wide", "tall"):
    im = cv2.imread(str(SRC / f"{k}.png"))[..., :3]; h, w = im.shape[:2]; u = w / {"wide": 5.8, "tall": 3}[k]
    hot = ((im[..., 2] > 215) & (im[..., 2].astype(int) - im[..., 0] > 45)).astype(np.uint8)
    n, _, st, c = cv2.connectedComponentsWithStats(hot)
    found[k] = [[round(float(c[i][0]) / w, 4), round(float(c[i][1]) / h, 4)] for i in range(1, n) if .02 * u < st[i][2] < .09 * u and .03 * u < st[i][3] < .11 * u and st[i][4] > .68 * st[i][2] * st[i][3]]
    cv2.imwrite(str(ROOT / f"public/shop/book/shelf-{k}.webp"), im, [cv2.IMWRITE_WEBP_QUALITY, 84]); print(k, w, h, len(found[k]))
(ROOT / "src/data/bulbs.json").write_text(json.dumps(found, separators=(",", ":")) + "\n")
