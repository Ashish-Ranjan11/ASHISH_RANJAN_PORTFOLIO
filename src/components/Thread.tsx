"use client";
import { useEffect, useRef, type RefObject } from "react";
import { pattern, sew, tangle, type Pattern } from "@/lib/embroidery";

export type Yarn = { /** 0 knotted, 1 pulled straight and stitched down */ loose: (p: number) => void; /** 0..1 of the embroidery */ sewn: (p: number) => void };
type P = [number, number];

/**
 * The hard problem itself: one gold thread, badly knotted. Two canvases. The upper one draws the
 * thread while it moves and is empty afterwards; the lower one only ever has stitches added to it,
 * so when the sewing stops there is nothing left to draw. A small round canvas follows the mouse
 * and shows the same stitches lit up.
 */
export default function Thread({ yarnRef }: { yarnRef: RefObject<Yarn | null> }) {
  const cloth = useRef<HTMLCanvasElement>(null), line = useRef<HTMLCanvasElement>(null), shine = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const a = cloth.current!, b = line.current!, c = shine.current!, box = a.parentElement!, ga = a.getContext("2d")!, gb = b.getContext("2d")!, gc = c.getContext("2d")!;
    let pat: Pattern, knot: P[], W = 0, H = 0, d = 1, done = 0, loose = 0, sewn = 0, lit: HTMLCanvasElement | null = null;
    const now: P[] = [];

    const rope = () => {
      // while it moves it can be drawn a little coarser
      const e2 = loose > 0 && loose < 1 ? Math.min(d, 1.15) : d, bw = Math.round(W * e2);
      if (b.width !== bw) { b.width = bw; b.height = Math.round(H * e2); }
      gb.setTransform(e2, 0, 0, e2, 0, 0); gb.clearRect(0, 0, W, H);
      const n = knot.length, seam = Math.max(0, (loose - 0.72) / 0.28), wide = Math.max(3.4, Math.min(5.4, W / 250));
      for (let i = 0; i < n; i++) {
        // the ends come free first and the middle of the knot last; slack runs along the thread as it goes
        const t = i / (n - 1), late = 0.46 * (1 - Math.abs(t - 0.5) * 2), q = Math.max(0, Math.min(1, (loose / 0.74 - late) / 0.54)), e = q * q * (3 - 2 * q), slack = Math.sin(e * Math.PI) * pat.knot.r * 0.2;
        now[i] = [knot[i][0] + (pat.path[i][0] - knot[i][0]) * e + Math.sin(t * 46 + e * 7) * slack, knot[i][1] + (pat.path[i][1] - knot[i][1]) * e + Math.cos(t * 39 + e * 6) * slack];
      }
      gb.lineCap = "round"; gb.lineJoin = "round";
      const from = Math.floor(seam * (n - 1)), part = (i: number, j: number) => { gb.beginPath(); gb.moveTo(...now[i]); for (let k = i + 1; k <= j; k++) gb.lineTo(...now[k]); };
      if (seam < 1) {
        gb.strokeStyle = "rgba(0, 14, 10, .4)"; gb.lineWidth = wide * 1.7; gb.save(); gb.translate(wide * 0.7, wide * 1.5); part(from, n - 1); gb.stroke(); gb.restore();
        // short lengths, each over the one before, so it passes over and under itself
        for (let i = from; i < n - 1; i += 6) {
          const j = Math.min(n - 1, i + 7);
          gb.lineCap = "butt"; gb.strokeStyle = "#4c2c08"; gb.lineWidth = wide * 1.55; part(i, j); gb.stroke();
          gb.lineCap = "round"; gb.strokeStyle = "#d59a37"; gb.lineWidth = wide; part(i, j); gb.stroke();
          gb.strokeStyle = "#ffe3a0"; gb.lineWidth = wide * 0.36; gb.save(); gb.translate(-wide * 0.16, -wide * 0.22); gb.setLineDash([wide * 0.9, wide * 0.8]); part(i, j); gb.stroke(); gb.restore();
        }
      }
      if (seam > 0) {
        // behind the needle it lies in running stitch
        for (const [col, w, off] of [["rgba(0, 14, 10, .5)", 1.3, 0.7], ["#a86f1e", 1, 0], ["#ffd98a", 0.45, -0.18]] as const) { gb.strokeStyle = col; gb.lineWidth = wide * w; gb.setLineDash(pat.dash.map((v) => v * 1.0)); gb.save(); gb.translate(wide * off * 0.4, wide * off); part(0, from); gb.stroke(); gb.restore(); }
        gb.setLineDash([]);
        if (seam < 1) {
          const [x, y] = now[from], [px, py] = now[Math.max(0, from - 3)], th = Math.atan2(y - py, x - px);
          gb.save(); gb.translate(x, y); gb.rotate(th); gb.fillStyle = "rgba(0, 14, 10, .4)"; gb.beginPath(); gb.ellipse(22, 7, 26, 2.2, 0, 0, 7); gb.fill();
          const m = gb.createLinearGradient(0, -3, 0, 3); m.addColorStop(0, "#fff"); m.addColorStop(0.5, "#c9cfd2"); m.addColorStop(1, "#6f7a7e"); gb.fillStyle = m; gb.beginPath(); gb.moveTo(-6, 0); gb.quadraticCurveTo(-4, -3.2, 6, -2.9); gb.lineTo(50, 0); gb.lineTo(6, 2.9); gb.quadraticCurveTo(-4, 3.2, -6, 0); gb.fill(); gb.restore();
        }
      }
    };
    const stitch = () => {
      const n = pat.stitches.length;
      if (sewn <= 0) { if (done) { ga.clearRect(0, 0, W, H); done = 0; } return; }
      let k = done; while (k < n && (sewn >= 1 || pat.stitches[k][6] <= sewn * 1.02)) k++;
      if (k > done) { sew(ga, pat.stitches, done, k); done = k; }
    };
    const size = () => {
      const w = box.clientWidth, h = box.clientHeight; if (!w || (w === W && Math.abs(h - H) < 90)) return;
      W = w; H = h; d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (w * h))); lit = null; done = 0;
      for (const cv of [a, b]) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = `${w}px`; cv.style.height = `${h}px`; }
      ga.setTransform(d, 0, 0, d, 0, 0); pat = pattern(w, h); knot = tangle(pat); rope(); stitch();
    };
    size();
    const ro = new ResizeObserver(size); ro.observe(box);
    yarnRef.current = { loose: (p) => { if (p !== loose) { loose = p; rope(); } }, sewn: (p) => { if (p < sewn && p > 0) return; sewn = p; stitch(); } };

    // a lamp under the pointer
    const R = 150; let raf = 0, x = 0, y = 0;
    const paint = () => {
      raf = 0;
      if (!lit) { lit = document.createElement("canvas"); lit.width = a.width; lit.height = a.height; const g = lit.getContext("2d")!; g.setTransform(d, 0, 0, d, 0, 0); sew(g, pat.stitches, 0, pat.stitches.length, true); }
      const s = c.width; gc.globalCompositeOperation = "copy"; gc.drawImage(lit, (x - R) * d, (y - R) * d, R * 2 * d, R * 2 * d, 0, 0, s, s);
      gc.globalCompositeOperation = "destination-in"; const g = gc.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, "#000"); g.addColorStop(0.35, "rgba(0,0,0,.75)"); g.addColorStop(1, "transparent"); gc.fillStyle = g; gc.fillRect(0, 0, s, s);
      c.style.transform = `translate3d(${x - R}px, ${y - R}px, 0)`; c.style.opacity = "1";
    };
    const move = (e: PointerEvent) => { if (sewn < 1) return; const r = box.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top; if (!raf) raf = requestAnimationFrame(paint); };
    const leave = () => { c.style.opacity = "0"; };
    const fine = matchMedia("(pointer: fine)").matches, stage = box.parentElement!;
    if (fine) { c.width = c.height = Math.round(R * 2 * d); stage.addEventListener("pointermove", move, { passive: true }); stage.addEventListener("pointerleave", leave); }
    return () => { ro.disconnect(); cancelAnimationFrame(raf); yarnRef.current = null; stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerleave", leave); };
  }, [yarnRef]);
  return <div className="wl-cloth" aria-hidden><canvas ref={cloth} /><canvas ref={shine} className="wl-shine" /><canvas ref={line} /></div>;
}
