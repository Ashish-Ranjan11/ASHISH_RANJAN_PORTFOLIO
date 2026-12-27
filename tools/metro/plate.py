"""The phone's picture of the city. It prints the big-screen shader once from the two upright plates, so a phone
only has to load it. The lamps sheet comes out smaller, with the water marked in its blue channel.

usage: plate.py   (after mumbai.py; needs Playwright and Chrome)"""
import base64, io, re
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).parent.parent.parent
SHOP, W, H = ROOT / "public/shop", 880, 2170
src = (ROOT / "src/components/CityField.tsx").read_text()
VERT, FRAG = (re.search(rf"const {n} = `(.*?)`;", src, re.S)[1] for n in ("VERT", "FRAG"))
sheet = lambda n: "data:image/webp;base64," + base64.b64encode((SHOP / f"{n}-tall.webp").read_bytes()).decode()

JS = """async ([vs, fs, urls, w, h]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const gl = cv.getContext("webgl2"), pr = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); }
  gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  for (const [i, n] of ["ground", "lamps"].entries()) {
    const im = new Image(); im.src = urls[i]; await im.decode(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(pr, n), i);
  }
  const at = (n) => gl.getUniformLocation(pr, n);
  gl.uniform1f(at("t"), 119); gl.uniform1f(at("up"), 1); gl.uniform1f(at("gone"), 0); gl.uniform1f(at("ar"), w / h); gl.uniform2f(at("size"), w, h); gl.uniform4f(at("hand"), .5, .5, 0, 0); gl.uniform3f(at("drop"), .5, .5, 9);
  gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let s = ""; for (let i = 0; i < px.length; i += 32768) s += String.fromCharCode(...px.subarray(i, i + 32768)); return btoa(s);
}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    raw = b.new_page().evaluate(JS, [VERT, FRAG, [sheet("ground"), sheet("lamps")], W, H]); b.close()
px = np.frombuffer(base64.b64decode(raw), np.uint8).reshape(H, W, 4)[::-1]
Image.fromarray(px[..., :3].copy()).save(SHOP / "city-tall.webp", quality=80, method=6)
lamps = np.array(Image.open(SHOP / "lamps-tall.webp").convert("RGB").resize((W, H), Image.LANCZOS)); lamps[..., 2] = px[..., 3]
Image.fromarray(lamps).save(SHOP / "city-lamps-tall.webp", quality=82, method=6)
