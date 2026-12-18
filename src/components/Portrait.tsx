"use client";
import { useEffect, useRef } from "react";

/**
 * The GitHub avatar rebuilt from ~5,000 coloured dots. Dot size follows brightness (halftone);
 * the cursor pushes dots away like a magnet, they spring back; hovering swells them into the photo,
 * and a scan line keeps sweeping through when idle.
 */
export default function Portrait({ src, size = 380 }: { src: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = size * dpr; cv.height = size * dpr; g.scale(dpr, dpr);
    const N = 76, step = size / N;
    let dots: { x: number; y: number; ox: number; oy: number; vx: number; vy: number; c: string; l: number }[] = [];
    let raf = 0, visible = false, hover = 0, hoverT = 0, mx = -999, my = -999, t = 0;
    const im = new Image();
    im.onload = () => {
      const o = document.createElement("canvas"); o.width = N; o.height = N;
      const og = o.getContext("2d")!;
      const s = Math.min(im.width, im.height);
      og.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, N, N);
      const d = og.getImageData(0, 0, N, N).data;
      dots = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const cx = (x + 0.5) * step, cy = (y + 0.5) * step;
        if ((cx - size / 2) ** 2 + (cy - size / 2) ** 2 > (size / 2 - 2) ** 2) continue;
        const i = (y * N + x) * 4;
        // lift shadows so the dark parts of the photo still read as dots
        const lift = (v: number) => Math.min(255, Math.round(255 * Math.pow(v / 255, 0.72) * 1.08));
        const r = lift(d[i]), gg = lift(d[i + 1]), b = lift(d[i + 2]);
        const l = (0.299 * r + 0.587 * gg + 0.114 * b) / 255;
        dots.push({ x: cx, y: cy, ox: cx, oy: cy, vx: 0, vy: 0, c: `rgb(${r},${gg},${b})`, l });
      }
    };
    im.src = src;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible || !dots.length) return;
      t += 1 / 60;
      hover += (hoverT - hover) * 0.08;
      g.clearRect(0, 0, size, size);
      const scan = ((t * 0.35) % 1.4) * size - 0.2 * size;
      for (const p of dots) {
        const dx = p.x - mx, dy = p.y - my, dd = dx * dx + dy * dy;
        if (dd < 6400) { const f = (1 - Math.sqrt(dd) / 80) * 2.4; const n = Math.sqrt(dd) + 0.01; p.vx += (dx / n) * f; p.vy += (dy / n) * f; }
        p.vx += (p.ox - p.x) * 0.06; p.vy += (p.oy - p.y) * 0.06; p.vx *= 0.82; p.vy *= 0.82;
        p.x += p.vx; p.y += p.vy;
        const sw = Math.max(0, 1 - Math.abs(p.oy - scan) / 26) * (1 - hover);
        const half = 0.5 + 0.45 * Math.sqrt(p.l);
        const r = step * 0.5 * (half + (1.25 - half) * hover + sw * 0.5);
        g.fillStyle = sw > 0.55 ? "#d4ff3a" : p.c;
        g.beginPath(); g.arc(p.x, p.y, r, 0, 6.283); g.fill();
      }
    };
    raf = requestAnimationFrame(frame);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(cv);
    const move = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); mx = ((e.clientX - b.left) / b.width) * size; my = ((e.clientY - b.top) / b.height) * size; };
    const enter = () => { hoverT = 1; };
    const leave = () => { hoverT = 0; mx = my = -999; };
    cv.addEventListener("pointermove", move); cv.addEventListener("pointerenter", enter); cv.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); io.disconnect(); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerenter", enter); cv.removeEventListener("pointerleave", leave); };
  }, [src, size]);
  return <canvas ref={ref} className="portrait" style={{ width: size, height: size }} aria-label="Ashish Ranjan's GitHub avatar, drawn in dots" role="img" />;
}
