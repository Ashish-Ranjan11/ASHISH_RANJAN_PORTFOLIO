"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import MAP from "@/data/sikkim.json";
import { Hoop, sew, through, type Stitch } from "@/lib/embroidery";

type P = [number, number];
/** Milliseconds to sew the whole thing: about as long as the badge takes to fall and settle. */
const SEW = 1900;
const at = ([x, y]: number[]) => ({ "--x": `${(x / MAP.w) * 100}%`, "--y": `${y / 10}%` }) as CSSProperties;

/** Everything on the map as stitches, for a cloth `h` pixels tall. The quilting is kept apart: it's sewn in a thinner thread. */
function draft(h: number) {
  const k = h / 1000, u = Math.max(0.62, h / 760), top = new Hoop(u), quilt = new Hoop(u), px = (l: number[][]) => l.map(([x, y]) => [x * k, y * k] as P);
  /** evenly spaced points, so stitches come out the same length whatever the survey did */
  const even = (l: P[], step: number) => { const out: P[] = [l[0]]; let left = step; for (let i = 1; i < l.length; i++) { let [ax, ay] = l[i - 1]; const [bx, by] = l[i]; let d = Math.hypot(bx - ax, by - ay); while (d >= left) { ax += ((bx - ax) * left) / d; ay += ((by - ay) * left) / d; out.push([ax, ay]); d -= left; left = step; } left -= d; } return out; };
  const run = (l: P[], silk: number, from: number, span: number, len: number, w: number) => { const p = even(l, len * u); for (let i = 0; i < p.length - 1; i += 2) quilt.put(...p[i], ...p[i + 1], silk, from + (span * i) / p.length, w); };

  top.rope(even(px(MAP.edge), 1.2 * u), 4, 0, 0.55, 3.4);
  MAP.echo.slice(0, 2).forEach((l, i) => run(px(l), 6, 0.2 + i * 0.08, 0.25, 6.5, 1.35));
  MAP.inner.forEach((l) => run(px(l), 6, 0.5, 0.2, 4, 1.7));
  top.rope(through(px(MAP.teesta.filter((_, i) => i % 3 === 0)), 420), 5, 0.42, 0.24, 3);

  // mountains the way old maps draw them: two strokes and a little shading, larger towards the high north
  const inside = (x: number, y: number, ring: number[][]) => { let q = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[i], [bx, by] = ring[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) q = !q; } return q; };
  const clear = [[640, 150, 125, 52], [MAP.gangtok[0] + 40, MAP.gangtok[1], 95, 34], [MAP.here[0], MAP.here[1], 285, 22]];
  const sketch = (pts: P[], from: number, w: number) => { const p = even(pts.map(([x, y]) => [x * k, y * k] as P), 3.1 * u); for (let i = 0; i < p.length - 1; i++) top.put(...p[i], ...p[i + 1], 6, from + i * 0.0012, w); };
  for (let y = 120, row = 0; y < 960; row++) {
    const s = 1.12 - y / 1700, tall = 50 * s, half = 38 * s;
    for (let x = (row % 2) * half * 1.35 + 20; x < MAP.w; x += half * 2.7) {
      const X = x + (top.r() - 0.5) * 12, Y = y + (top.r() - 0.5) * 9, h = tall * (0.8 + top.r() * 0.4);
      // only where the whole peak fits, and never over the river, the flowers or a name
      if (![[-half, 6], [half, 6], [0, -h]].every(([dx, dy]) => inside(X + dx * 1.15, Y + dy * 1.12, MAP.echo[0]))) continue;
      if (clear.some(([cx, cy, cw, ch]) => Math.abs(X - cx) < cw + half && Y > cy - ch && Y - h < cy + ch) || MAP.teesta.some(([tx, ty]) => Math.abs(tx - X) < half + 9 && ty < Y + 8 && ty > Y - h - 8)) continue;
      const t = 0.5 + (1 - y / 1000) * 0.3;
      sketch([[X - half, Y], [X - half * 0.42, Y - h * 0.52], [X - half * 0.3, Y - h * 0.5], [X, Y - h], [X + half * 0.36, Y - h * 0.55], [X + half * 0.5, Y - h * 0.52], [X + half, Y]], t, 1.5);
      for (let i = 0; i < 4; i++) { const q = 0.16 + i * 0.2; sketch([[X + half * q * 0.9, Y - h * (1 - q)], [X + half * (q * 0.9 - 0.16), Y - h * (1 - q) + h * (0.3 + 0.08 * i)]], t + 0.03, 1.05); }
    }
    y += tall * 1.28;
  }
  // rhododendrons, which is what the hills do in April
  const [gx, gy] = MAP.gangtok.map((v) => v * k);
  top.leaf(gx + 3 * u, gy, -0.5, 34, 3, 0.8); top.leaf(gx, gy, 2.5, 30, 3, 0.81); top.flower(gx, gy, 19, 5, 4, 0.84, 0.3); top.flower(gx + 25 * u, gy + 14 * u, 13, 5, 1, 0.88);
  const order = (h: Hoop) => h.s.sort((a, b) => a[6] - b[6]);
  return [order(quilt), order(top)] as [Stitch[], Stitch[]];
}

/**
 * Sikkim, where I live and study, sewn on to the paper behind the badge. The needle starts the
 * moment the badge is let go, and is done about when it stops swinging. After that it's a still picture.
 */
export default function Sikkim() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!, cv = el.querySelector("canvas")!, g = cv.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let sets: [Stitch[], Stitch[]] | null = null, done = [0, 0], p = 0, raf = 0, was = 0, H = 0;
    const to = (q: number) => sets!.forEach((s, i) => {
      let n = done[i]; while (n < s.length && (q >= 1 || s[n][6] <= q)) n++;
      if (n > done[i]) { g.globalAlpha = i ? 1 : 0.62; sew(g, s, done[i], n); done[i] = n; }
    });
    const size = () => {
      const w = el.clientWidth, h = el.clientHeight; if (!h || Math.abs(h - H) < 2) return;
      H = h; const d = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round((w + 24) * d); cv.height = Math.round((h + 24) * d); g.setTransform(d, 0, 0, d, 12 * d, 12 * d);
      sets = draft(h); done = [0, 0]; if (p > 0) to(1 - (1 - p) * (1 - p));
    };
    const tick = (now: number) => {
      p = Math.min(1, p + Math.min(120, now - (was || now)) / SEW); was = now; to(1 - (1 - p) * (1 - p));
      if (p > 0.55) el.classList.add("is-sewn");
      raf = p < 1 ? requestAnimationFrame(tick) : 0;
    };
    const ready = () => { if (!sets) { size(); ro.observe(el); } };
    const start = () => { clearTimeout(wait); ready(); if (still || !sets || raf || p > 0) return; was = 0; raf = requestAnimationFrame(tick); };
    let wait: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(wait);
      if (!e.isIntersecting) {
        // unpicked once it's out of sight, so it goes with the badge every time that drops
        if (!still && sets) { cancelAnimationFrame(raf); raf = 0; p = 0; done = [0, 0]; g.clearRect(-12, -12, cv.width, cv.height); el.classList.remove("is-sewn"); }
        return;
      }
      ready();
      if (still) { p = 1; to(1); el.classList.add("is-sewn"); } else if (e.intersectionRatio > 0.3) wait = setTimeout(start, 1500); // in case the badge never comes
    }, { threshold: [0, 0.3] });
    addEventListener("badge-drop", start);
    const ro = new ResizeObserver(size);
    io.observe(el);
    return () => { removeEventListener("badge-drop", start); clearTimeout(wait); io.disconnect(); ro.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div className="sk" ref={root} style={{ aspectRatio: `${MAP.w} / ${MAP.h}` }} role="img" aria-label="An embroidered map of Sikkim, with its mountains, the Teesta, Gangtok and Rangpo, where I'm based">
      <canvas />
      <b className="sk-name">Sikkim</b>
      <span className="sk-l sk-town" style={at(MAP.gangtok)}>Gangtok</span>
      <span className="sk-l sk-here" style={at(MAP.here)}><i />Rangpo, where I&apos;m based</span>
    </div>
  );
}
