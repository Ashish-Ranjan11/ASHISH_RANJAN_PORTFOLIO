"""Print the book: draws pages.ts in a browser and saves each surface to public/shop/book."""
import base64, http.server, io, subprocess, threading
from functools import partial
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).parent.parent.parent
OUT = ROOT / "public/shop/book"
OUT.mkdir(parents=True, exist_ok=True)
js = subprocess.run(["npx", "esbuild", "tools/book/pages.ts", "--bundle", "--global-name=book"], cwd=ROOT, capture_output=True, text=True, check=True).stdout


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


web = http.server.ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT)))
threading.Thread(target=web.serve_forever, daemon=True).start()
with sync_playwright() as p:
    page = p.chromium.launch().new_page()
    page.goto(f"http://127.0.0.1:{web.server_port}/tools/book/art.webp")
    page.add_script_tag(content=js)
    sheets = page.evaluate("""async () => {
      const face = (n, f, style) => new FontFace(n, `url(/public/fonts/${f}.woff2)`, { style, sizeAdjust: n.endsWith('Text') ? '80%' : '84%' }).load().then((x) => document.fonts.add(x));
      await Promise.all([face('Bodoni', 'bodoni', 'normal'), face('Bodoni', 'bodoni-italic', 'italic'), face('Bodoni Text', 'bodoni-text', 'normal'), face('Bodoni Text', 'bodoni-text-italic', 'italic')]);
      const more = (n, f, d) => new FontFace(n, `url(/public/fonts/${f}.woff2)`, d).load().then((x) => document.fonts.add(x));
      await Promise.all([more('Archivo', 'archivo-wdth', { weight: '100 900', stretch: '62% 125%' }), more('Bricolage', 'bricolage-wdth', { weight: '200 800', stretch: '75% 100%' }), more('Pen', 'pen', {}), more('Mono', 'jbm-700', { weight: '700' })]);
      const im = new Image(); im.src = '/tools/book/art.webp'; await im.decode();
      return Object.fromEntries(Object.entries(book.print(im)).map(([k, c]) => [k, c.toDataURL('image/png').split(',')[1]]));
    }""")
for name, data in sheets.items():
    if name == "shelf":   # only shelf.py needs this one
        (ROOT / "tools/book/spines.png").write_bytes(base64.b64decode(data)); continue
    im = Image.open(io.BytesIO(base64.b64decode(data)))
    clear = im.getchannel("A").getextrema()[0] < 255
    (im if clear else im.convert("RGB")).save(OUT / f"{name}.webp", quality=84, method=6)
