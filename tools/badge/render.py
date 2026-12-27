"""Set the type on the ID card and save public/shop/badge.webp (1116 x 1785)."""
import http.server, io, subprocess, sys, tempfile, threading
from functools import partial
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).parent.parent.parent
art = ROOT / "tools/badge/art.png"
subprocess.run([sys.executable, str(ROOT / "tools/badge/art.py"), str(art)], check=True)
bars = "".join(f'<i style="width:{w}px;margin-right:{g}px"></i>' for w, g in zip([2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2], [1, 2, 1, 1, 2, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 0]))
HTML = f"""<!doctype html><style>
@font-face {{ font-family: Archivo; src: url(/public/fonts/archivo-wdth.woff2); font-weight: 100 900; font-stretch: 62% 125%; }}
@font-face {{ font-family: Bodoni; src: url(/public/fonts/bodoni.woff2); }} @font-face {{ font-family: Bodoni; font-style: italic; src: url(/public/fonts/bodoni-italic.woff2); }}
@font-face {{ font-family: Mono; font-weight: 700; src: url(/public/fonts/jbm-700.woff2); }}
* {{ margin: 0; box-sizing: border-box; }} body {{ width: 372px; height: 595px; position: relative; overflow: hidden; background: url(/tools/badge/art.png) 0 0 / 372px 595px; color: #161110; }}
p, div {{ position: absolute; }} .m {{ font: 700 9.6px/1.42 Mono; letter-spacing: .1em; }}
.name {{ left: 21px; top: 88px; font: 900 124px/.8 Archivo; font-stretch: 62%; letter-spacing: -.022em; transform: scale(1, .73); transform-origin: 0 0; }}
.name b {{ display: block; font-weight: 900; }}
.bar {{ display: flex; height: 25px; }} .bar i {{ background: #161110; }}
.role {{ left: 23px; top: 488px; font: 400 26px/1 Bodoni; letter-spacing: -.02em; color: #f0e7d1; }}
.cta {{ left: 0; right: 0; bottom: 0; height: 57px; background: #cc2f1c; color: #f6ecd6; display: flex; align-items: center; justify-content: space-between; padding: 0 23px; font: 400 25px/1 Bodoni; letter-spacing: -.01em; }}
</style>
<p class="m" style="left:23px;top:24px">ASHISH RANJAN<br>PASS NO. 0011</p>
<div class="bar" style="right:23px;top:26px">{bars}</div>
<p class="m" style="left:23px;top:61px;color:#cc2f1c">ENGINEERED TO THINK</p><p class="m" style="right:21px;top:61px;color:#cc2f1c">DESIGNED TO BE FELT</p>
<div style="left:23px;right:23px;top:79px;height:1.2px;background:#161110"></div>
<div class="name" id="n"><b>ASHISH</b><b>RANJAN</b></div>
<div style="left:152px;top:13px;width:68px;height:12px;border-radius:6px;background:#161110"></div>
<p class="role">AI engineer</p>
<p class="m" style="left:178px;top:483px;color:#f0e7d1;font-size:9px;line-height:1.5;letter-spacing:.03em">EX-AI R&amp;D INTERN<br>C-DAC INDIA (MEITY)<br>CSE, SMIT, CLASS OF 2028</p>
<div class="cta"><span>Let&rsquo;s collaborate</span><svg width="34" height="16" viewBox="0 0 34 16" fill="none" stroke="#f6ecd6" stroke-width="1.7"><path d="M0 8h32M25 1l7 7-7 7"/></svg></div>
<script>for (const b of document.querySelectorAll('.name b')) {{ b.style.display='inline-block'; b.style.transformOrigin='0 0'; }}
document.fonts.ready.then(() => {{ for (const b of document.querySelectorAll('.name b')) {{ const r = document.createRange(); r.selectNodeContents(b); b.style.transform = `scaleX(${{327 / r.getBoundingClientRect().width}})`; b.style.display = 'block'; b.style.width = 'max-content'; }} document.body.dataset.ok = 1; }});</script>"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


page_file = ROOT / "tools/badge/card.html"; page_file.write_text(HTML)
web = http.server.ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT))); threading.Thread(target=web.serve_forever, daemon=True).start()
with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={"width": 372, "height": 595}, device_scale_factor=3)
    page.goto(f"http://127.0.0.1:{web.server_port}/tools/badge/card.html"); page.wait_for_selector("body[data-ok]"); page.wait_for_timeout(300)
    shot = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
page_file.unlink(); art.unlink()

# rub a little of the type away, so it sits in the paper instead of on it
import cv2
import numpy as np
im = np.asarray(shot).astype(np.float32); h, w = im.shape[:2]; r = np.random.default_rng(4)
fine = cv2.GaussianBlur(r.standard_normal((h, w)).astype(np.float32), (0, 0), .8); fine /= fine.std(); big = cv2.resize(r.standard_normal((h // 90, w // 90)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
rub = np.clip(fine * .6 + big * .75 - 1.55, 0, 1)[..., None] * .75; rub[int(h * .48):] = 0
im = im * (1 - rub) + np.array([226, 216, 194]) * rub
im = im * (1 + fine[..., None] * .018)
Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(ROOT / "public/shop/badge.webp", quality=84, method=6)
