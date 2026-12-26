"""Film a site scrolling from top to bottom, one stepped frame at a time.
usage: scroll.py <build dir> <out.mp4> [still seconds ...]"""
import sys, subprocess, functools, http.server, threading
from playwright.sync_api import sync_playwright

ROOT, OUT, STILLS = sys.argv[1], sys.argv[2], [float(x) for x in sys.argv[3:]]
FPS, W, H = 30, 1280, 800     # a laptop window; saved at 1120 x 700 like the other films
LEAD = 1.95     # the boot screen is on its way out here, the title about to arrive

CLOCK = """(() => {
  let now = 0, id = 1; const base = 1.79e12; let raf = new Map(), tm = new Map(); const born = new WeakMap();
  window.__real = window.requestAnimationFrame.bind(window);
  performance.now = () => now; Date.now = () => base + now;
  window.requestAnimationFrame = f => (raf.set(++id, f), id); window.cancelAnimationFrame = i => raf.delete(i);
  window.setTimeout = (f, d = 0, ...a) => (tm.set(++id, { at: now + (+d || 0), f, a }), id); window.clearTimeout = i => tm.delete(i);
  window.setInterval = (f, d = 16, ...a) => (tm.set(++id, { at: now + d, f, a, every: d }), id); window.clearInterval = i => tm.delete(i);
  window.__step = async (dt, y, draw) => {
    now += dt;
    if (y != null) window.scrollTo({ top: y, behavior: 'instant' });
    for (const [i, t] of [...tm]) if (t.at <= now) { if (t.every) t.at = now + t.every; else tm.delete(i); typeof t.f === 'function' && t.f(...t.a); }
    await new Promise(r => __real(r));
    const q = raf; raf = new Map(); q.forEach(f => f(now));
    for (const a of document.getAnimations()) {
      if (a.timeline !== document.timeline) continue;   // tied to the scroll, not the clock
      if (!born.has(a)) born.set(a, now);
      const end = a.effect ? a.effect.getComputedTiming().endTime : 0, at = now - born.get(a);
      if (at >= end && end !== Infinity) a.finish(); else { a.pause(); a.currentTime = at; }
    }
    if (draw) await Promise.all([...document.querySelectorAll('video')].map(v => {
      v.pause(); const b = v.getBoundingClientRect(); if (b.bottom < -40 || b.top > innerHeight + 40 || !v.duration) return;
      return new Promise(r => { v.onseeked = r; v.currentTime = (now / 1000) % (v.duration - .06); });
    }));
    await new Promise(r => __real(() => __real(r)));
  };
})()"""

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

TOP = "q=>{const b=document.querySelector(q).getBoundingClientRect();return [b.top+scrollY,b.height]}"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--force-color-profile=srgb", "--autoplay-policy=no-user-gesture-required"])
    g = b.new_page(viewport={"width": W, "height": H})
    g.on("pageerror", lambda e: print("ERR", str(e)[:200]))
    g.add_init_script(CLOCK)
    g.goto(f"http://127.0.0.1:{srv.server_port}/", wait_until="load")
    g.add_style_tag(content="html,body{scroll-behavior:auto!important}::-webkit-scrollbar{display:none}")
    # whole clips in memory: a plain file server can't seek
    g.evaluate("""() => Promise.all([...document.querySelectorAll('video')].map(async v => {
      const u = v.currentSrc || v.querySelector('source').src, blob = await (await fetch(u)).blob();
      await new Promise(r => { v.onloadeddata = r; v.preload = 'auto'; v.src = URL.createObjectURL(blob); v.load(); });
    }))""")
    mid = lambda q: (lambda r: max(0, r[0] + r[1] / 2 - H / 2))(g.evaluate(TOP, q))
    end = g.evaluate("document.documentElement.scrollHeight-innerHeight")
    a = ".forge-evidence-sequence article:nth-child(%d)"
    # (where, seconds to travel there, seconds to rest)
    stops = [(0, 0, 2.5), (mid(".forge-metrics-section"), 1.2, 1.1), (mid(".forge-story"), 1.0, 1.0),
             (mid(a % 1), 1.0, .8), (mid(a % 2), .95, .8), (mid(a % 3), .95, .8), (mid(".forge-explainability"), .95, .8),
             (g.evaluate(TOP, ".forge-engines-section")[0] - 70, 1.0, .9), (mid(".forge-engine-grid"), .9, 1.1), (end, 1.2, 1.9)]
    keys, t = [], 0
    for y, go, rest in stops:
        t += go; keys.append((t - go, t, y)); t += rest
    N = round(t * FPS)
    def at(s):
        y = 0
        for t0, t1, y1 in keys:
            if s >= t1: y = y1
            elif s > t0:
                k = (s - t0) / (t1 - t0); k = k * k * k * (k * (6 * k - 15) + 10); return y + (y1 - y) * k
            else: break
        return y
    print("seconds", round(t, 2), "stops", [round(s[0]) for s in stops], flush=True)
    step = lambda y, draw=True: g.evaluate("([d,y,v])=>__step(d,y,v)", [1000 / FPS, y, draw])
    for _ in range(round(LEAD * FPS)): step(0, False)
    want = {round(s * FPS) for s in STILLS}
    enc = None
    if not STILLS:
        enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
            "-vf", "scale=1120:700:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-maxrate", "2200k", "-bufsize", "4400k", "-g", "60",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", OUT + ".part.mp4"], stdin=subprocess.PIPE)
    for n in range(N):
        step(at(n / FPS), enc is not None or n in want)
        if enc: enc.stdin.write(g.screenshot(type="jpeg", quality=92))
        elif n in want: g.screenshot(path=f"{OUT}.{n:04d}.jpg", type="jpeg", quality=88)
    if enc:
        enc.stdin.close()
        if enc.wait() == 0: subprocess.run(["mv", OUT + ".part.mp4", OUT], check=True)
    b.close()
