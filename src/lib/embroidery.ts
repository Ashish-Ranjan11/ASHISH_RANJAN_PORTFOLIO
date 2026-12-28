/**
 * Needlework. Everything here is built from single stitches: short straight threads whose
 * brightness depends on the way they lie, which is all that makes satin stitch look like satin.
 */
export type Stitch = [x0: number, y0: number, x1: number, y1: number, width: number, silk: number, /** when it goes in, 0..1 */ at: number];
type P = [number, number];

/** thread colours, from the side turned away from the light to the side that faces it */
const SILKS: [number[], number[]][] = [
  [[124, 76, 18], [255, 222, 142]], // gold
  [[126, 18, 62], [255, 142, 178]], // bougainvillea
  [[150, 112, 66], [255, 246, 222]], // cream
  [[16, 74, 56], [124, 206, 158]], // leaf, a little lighter than the ground
  [[92, 16, 20], [232, 74, 62]], // red
  [[22, 74, 92], [96, 176, 190]], // river
  [[84, 44, 18], [186, 118, 56]], // tobacco
];
const rand = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

/** A smooth line through points (Catmull-Rom), sampled evenly enough for sewing. */
export function through(pts: P[], n: number): P[] {
  const out: P[] = [], m = pts.length - 1;
  for (let i = 0; i <= n; i++) {
    const f = (i / n) * m, k = Math.min(m - 1, Math.floor(f)), t = f - k;
    const a = pts[Math.max(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[Math.min(m, k + 2)];
    const c1 = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    out.push([c1(0), c1(1)]);
  }
  return out;
}

export class Hoop {
  s: Stitch[] = []; r = rand(41);
  constructor(readonly u: number) {}
  put(x0: number, y0: number, x1: number, y1: number, silk: number, at: number, w = 2.1) { const j = () => (this.r() - 0.5) * 0.9 * this.u; this.s.push([x0 + j(), y0 + j(), x1 + j(), y1 + j(), w * this.u, silk, at]); }
  /** a filled shape with a spine: stitches run off it on both sides at a slant */
  satin(spine: P[], half: (t: number) => number, silk: number, at: number, span: number, slant = 0.75, step = 1.75) {
    const n = spine.length - 1; let run = 0;
    for (let i = 1; i <= n; i++) {
      const [ax, ay] = spine[i - 1], [bx, by] = spine[i], l = Math.hypot(bx - ax, by - ay) || 1, tx = (bx - ax) / l, ty = (by - ay) / l;
      run += l; if (run < step * this.u) continue; run = 0;
      const t = i / n, w = half(t); if (w < 0.6 * this.u) continue;
      for (const q of [1, -1]) this.put(bx + ty * 0.5 * q, by - tx * 0.5 * q, bx + (-ty * q + tx * slant) * w, by + (tx * q + ty * slant) * w, silk, at + span * t);
    }
  }
  leaf(x: number, y: number, a: number, len: number, silk: number, at: number, fat = 0.27) {
    const L = len * this.u, c = Math.cos(a), s = Math.sin(a), bend = (this.r() - 0.5) * 0.5;
    const spine: P[] = Array.from({ length: 40 }, (_, i) => { const t = i / 39, b = Math.sin(t * Math.PI) * bend * L * 0.3; return [x + c * L * t - s * b, y + s * L * t + c * b]; });
    this.satin(spine, (t) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)), 0.8) * L * fat * (1.15 - t * 0.45), silk, at, 0.05);
  }
  /** petals sewn from the eye of the flower outwards, then knots in the middle */
  flower(x: number, y: number, size: number, petals: number, silk: number, at: number, turn = 0) {
    const R = size * this.u;
    for (let p = 0; p < petals; p++) {
      const a = turn + (p / petals) * Math.PI * 2, wide = (Math.PI / petals) * 0.98, n = Math.round((R * wide * 2) / (1.5 * this.u));
      for (let i = 0; i <= n; i++) {
        const f = (i / n) * 2 - 1, th = a + f * wide, rim = R * (0.74 + 0.26 * Math.sqrt(Math.max(0, 1 - f * f)) - 0.13 * Math.exp(-f * f * 40)), mid = rim * (0.5 + this.r() * 0.16), c = Math.cos(th), s = Math.sin(th), t0 = at + 0.05 * (p / petals) + (0.05 / petals) * (i / n);
        if (Math.abs(f) > 0.94) continue;
        this.put(x + c * mid, y + s * mid, x + c * rim, y + s * rim, silk, t0);
        this.put(x + c * R * 0.17, y + s * R * 0.17, x + c * (mid + 2 * this.u), y + s * (mid + 2 * this.u), silk === 2 ? 0 : i % 3 ? silk : 2, t0 + 0.004);
      }
    }
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i / 16) * R * 0.2; this.put(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * r + 1.4 * this.u, y + Math.sin(a) * r + this.u, 0, at + 0.07, 4.2); }
  }
  /** rope stitch: short slanted threads lapped along a line */
  rope(line: P[], silk: number, at: number, span: number, w = 3.1) {
    let run = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], l = Math.hypot(bx - ax, by - ay) || 1; run += l; if (run < 2.3 * this.u) continue; run = 0;
      const tx = (bx - ax) / l, ty = (by - ay) / l, k = w * this.u;
      this.put(bx - tx * k * 1.1 - ty * k * 0.55, by - ty * k * 1.1 + tx * k * 0.55, bx + tx * k * 1.1 + ty * k * 0.55, by + ty * k * 1.1 - tx * k * 0.55, silk, at + span * (i / line.length), 1.7);
    }
  }
  /** a stem with leaves either side; flowers go on after */
  spray(pts: P[], at: number, span: number, leaves: number, size: number) {
    const line = through(pts, 260); this.rope(line, 0, at, span);
    for (let i = 0; i < leaves; i++) {
      const t = 0.1 + (0.88 * i) / leaves, k = Math.floor(t * 259), [x, y] = line[k], [nx, ny] = line[k + 1], a = Math.atan2(ny - y, nx - x), q = i % 2 ? 1 : -1;
      this.leaf(x, y, a + q * (0.75 + this.r() * 0.35), size * (0.75 + this.r() * 0.5) * (1.1 - t * 0.35), i % 3 === 1 ? 3 : 0, at + span * t + 0.02);
    }
    return line;
  }
  /** a swallow, flying to the left with something in its beak */
  bird(x: number, y: number, k: number, at: number) {
    const q = (px: number, py: number): P => [x + px * k * this.u, y + py * k * this.u];
    // tail, far wing, body, near wing
    this.satin(through([q(58, 14), q(92, 22), q(134, 18)], 60), (t) => (1 - t * 0.75) * 6 * k * this.u, 0, at, 0.03, 1.5);
    this.satin(through([q(56, 18), q(86, 34), q(118, 46)], 60), (t) => (1 - t * 0.75) * 6 * k * this.u, 0, at + 0.01, 0.03, 1.5);
    this.satin(through([q(32, 2), q(46, -34), q(84, -74)], 80), (t) => Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.8)) * 13 * k * this.u, 3, at + 0.03, 0.05, 1.2);
    this.satin(through([q(3, 3), q(28, 6), q(66, 17)], 90), (t) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.13 + t * 0.87)), 0.7) * 12.5 * k * this.u, 2, at + 0.05, 0.05, 0.9);
    this.satin(through([q(3, 0), q(24, -1), q(58, 10)], 80), (t) => Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.85)) * 7 * k * this.u, 0, at + 0.08, 0.04, 0.9);
    this.satin(through([q(24, 3), q(52, -26), q(112, -48)], 110), (t) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)), 0.8) * 16 * k * this.u, 0, at + 0.1, 0.07, 1.35);
    this.put(...q(2, 3), ...q(-10, 5), 4, at + 0.17, 3); this.put(...q(8, -1), ...q(9.4, -0.6), 4, at + 0.18, 4);
    this.satin(through([q(5, 8), q(12, 11), q(20, 10)], 30), (t) => Math.sin(Math.PI * t) * 4.5 * k * this.u, 4, at + 0.17, 0.02);
  }
}

export type Pattern = { stitches: Stitch[]; /** the thread's way across, once it has come undone */ path: P[]; knot: { x: number; y: number; r: number }; dash: [number, number] };

/** The whole cloth for a stage this size, in CSS pixels. */
export function pattern(w: number, h: number): Pattern {
  const tall = w < 900 && h > w, u = tall ? Math.min(1, w / 400) * 0.74 : Math.min(w / 1440, h / 780), H = new Hoop(u), at = (x: number, y: number): P => [x * w, y * h];
  let path: P[], beak: P;
  if (tall) {
    beak = at(0.7, 0.335);
    path = [at(-0.06, 0.52), at(0.04, 0.4), at(0.2, 0.345), at(0.36, 0.42), at(0.27, 0.47), at(0.26, 0.38), at(0.5, 0.325), beak];
    H.bird(...beak, 0.86, 0.72);
    const a = H.spray([at(-0.02, 0.4), at(0.06, 0.35), at(0.1, 0.29), at(0.21, 0.268)], 0.05, 0.3, 7, 38); H.flower(...a[258], 21, 5, 1, 0.36); H.flower(a[90][0] - 8, a[90][1], 26, 5, 2, 0.3, 0.4);
    const b = H.spray([at(1.03, 0.77), at(0.95, 0.735), at(0.94, 0.68), at(0.9, 0.65)], 0.4, 0.22, 6, 32); H.flower(...b[70], 20, 5, 1, 0.6);
    const c = H.spray([at(-0.03, 0.78), at(0.05, 0.745), at(0.05, 0.695), at(0.1, 0.665)], 0.45, 0.22, 6, 32); H.flower(...c[70], 20, 5, 4, 0.66, 0.5);
  } else {
    beak = at(0.845, 0.4);
    path = [at(-0.03, 0.72), at(0.06, 0.63), at(0.2, 0.41), at(0.36, 0.38), at(0.5, 0.5), at(0.47, 0.66), at(0.41, 0.6), at(0.5, 0.41), at(0.68, 0.335), beak];
    H.bird(...beak, 1.35, 0.7);
    const a = H.spray([at(-0.01, 0.7), at(0.05, 0.6), at(0.085, 0.5), at(0.105, 0.42), at(0.16, 0.385)], 0, 0.34, 11, 74);
    H.flower(...a[258], 40, 5, 1, 0.36, 0.3); H.flower(a[112][0] + 6 * u, a[112][1], 52, 5, 2, 0.24); H.flower(a[190][0], a[190][1] + 4 * u, 31, 5, 4, 0.33, 0.7);
    const a2 = H.spray([a[70], at(0.075, 0.62), at(0.12, 0.64), at(0.175, 0.6)], 0.3, 0.16, 6, 52); H.flower(...a2[256], 27, 5, 1, 0.47, 0.1);
    const b = H.spray([at(1.01, 0.8), at(0.955, 0.75), at(0.93, 0.66), at(0.945, 0.57), at(0.9, 0.52)], 0.2, 0.34, 11, 70);
    H.flower(...b[100], 50, 5, 1, 0.42, 0.5); H.flower(...b[258], 33, 5, 2, 0.56); H.flower(b[182][0] + 5 * u, b[182][1], 36, 5, 4, 0.5, 0.2);
    const b2 = H.spray([b[62], at(0.92, 0.77), at(0.875, 0.755), at(0.835, 0.69)], 0.46, 0.18, 7, 52); H.flower(...b2[256], 30, 5, 1, 0.66, 0.4);
    const c = H.spray([at(1.01, 0.2), at(0.965, 0.25), at(0.955, 0.32)], 0.6, 0.12, 5, 46); H.flower(...c[256], 25, 5, 2, 0.74, 0.2);
  }
  return { stitches: H.s.sort((p, q) => p[6] - q[6]), path: through(path, 420), knot: tall ? { x: w * 0.5, y: h * 0.5, r: w * 0.25 } : { x: w * 0.5, y: h * 0.62, r: Math.min(h * 0.235, w * 0.15) }, dash: tall ? [9, 6] : [13 * u + 2, 9 * u] };
}

/** Sews stitches [a, b) on to a canvas. `lit` is the same thread with the lamp turned towards it. */
export function sew(g: CanvasRenderingContext2D, s: Stitch[], a: number, b: number, lit = false) {
  g.lineCap = "round";
  if (!lit) {
    g.strokeStyle = "rgba(0, 16, 11, .42)";
    for (let i = a; i < b; i++) { const [x0, y0, x1, y1, w] = s[i]; g.lineWidth = w * 1.25; g.beginPath(); g.moveTo(x0 + w * 0.5, y0 + w * 0.95); g.lineTo(x1 + w * 0.5, y1 + w * 0.95); g.stroke(); }
  }
  for (let i = a; i < b; i++) {
    const [x0, y0, x1, y1, w, silk] = s[i], th = Math.atan2(y1 - y0, x1 - x0), f = 0.16 + 0.74 * Math.pow(Math.abs(Math.sin(th - 0.62)), 1.4) + (((i * 7919) % 13) / 13 - 0.5) * 0.18, k = Math.min(1, Math.max(0, lit ? f * 0.55 + 0.6 : f)), [d, l] = SILKS[silk];
    g.strokeStyle = `rgb(${d.map((c, j) => Math.round(c + (l[j] - c) * k)).join(",")})`; g.lineWidth = w;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
}

/** The knot at rest: the same number of points as the path, wound up in a ball with two loose ends. */
export function tangle(p: Pattern): P[] {
  const n = p.path.length, { x, y, r } = p.knot;
  return p.path.map((_, i) => {
    const t = i / (n - 1), a = t * Math.PI * 2, end = Math.min(1, Math.min(t, 1 - t) / 0.06), rr = r * (0.62 + 0.38 * Math.sin(a * 5.3 + 1));
    const bx = x + rr * (0.78 * Math.sin(a * 9.1) + 0.3 * Math.sin(a * 4.3 + 0.8)), by = y + rr * 0.86 * (0.76 * Math.cos(a * 7.3 + 0.4) + 0.34 * Math.sin(a * 11.7));
    const e = end * end * (3 - 2 * end), q = t < 0.5 ? -1 : 1;
    return [bx * e + (x + q * r * (1.5 + (1 - end) * 0.5)) * (1 - e), by * e + (y + r * (q < 0 ? 0.62 : -0.5)) * (1 - e)] as P;
  });
}
