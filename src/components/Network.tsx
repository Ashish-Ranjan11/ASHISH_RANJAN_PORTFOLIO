"use client";
import { useEffect, useRef } from "react";
import { gate } from "@/lib/pace";
import { SHAPE, TinyNet } from "@/lib/tinynet";

const PAPER = "#f6ead2", HUES = [[179, 32, 43], [29, 97, 86], [206, 128, 28]];
const NAMES = ["the builder", "the guide", "the host"];
type XY = { x: number; y: number };

/**
 * The drawing behind the introduction. It isn't decoration pretending to be a network: every line is
 * a trained weight and gets heavier when that weight matters. The pointer goes in at the top, the
 * answer comes out behind one of the three stories, and the note at the foot of the page says how
 * sure it is. On a phone there is no pointer, so it reads the middle of the screen instead.
 */
export default function Network({ guess }: { guess: React.RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, page = cv.parentElement!, g = cv.getContext("2d")!, net = new TinyNet();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(pointer: coarse)").matches;
    const notes = Array.from(page.querySelectorAll<SVGElement>(".st-note > svg"));
    const due = touch ? gate(14, 3) : gate(30, 20);
    let W = 0, H = 0, raf = 0, was = 0, phone = false, at: XY[][] = [], said = "", win = -1;
    const eye = { x: -0.7, y: 0 }, to = { x: -0.7, y: 0 }, show = SHAPE.map((n) => new Float32Array(n));

    const lay = () => {
      const box = page.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, touch ? 1 : 1.4);
      W = box.width; H = box.height; phone = W < 761;
      cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0);
      const last = SHAPE.length - 1, first = notes[0].getBoundingClientRect(), end = first.top + first.height / 2 - box.top;
      at = SHAPE.map((n, l) => Array.from({ length: n }, (_, i) => {
        if (l === last) { const r = notes[i].getBoundingClientRect(); return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top }; }
        // rows run the full width, each a little uneven, the way you'd draw them
        const wob = Math.sin(i * 12.9 + l * 4.1) * 0.5, y = end * (phone ? 0.05 + l * 0.235 : 0.045 + l * 0.262);
        return { x: W * ((i + 0.5 + wob * 0.42) / n), y: y + Math.cos(i * 7.7 + l * 2.3) * end * 0.034 };
      }));
    };

    const paint = (now: number) => {
      raf = still ? 0 : requestAnimationFrame(paint);
      if (!due(now)) return;
      const dt = Math.min(0.05, (now - was) / 1000); was = now;
      const box = page.getBoundingClientRect(), vh = innerHeight, t = now / 1000, last = SHAPE.length - 1;
      if (phone) {
        // whichever story is nearest the middle of the screen
        let best = 0, far = 1e9; at[last].forEach((p, i) => { const d = Math.abs(box.top + p.y - vh * 0.45); if (d < far) { far = d; best = i; } });
        to.x = (best - 1) * 0.68 + Math.sin(t * 0.8) * 0.1; to.y = Math.sin(t * 0.5) * 0.6;
      }
      const ease = 1 - Math.exp(-dt * 5);
      eye.x += (to.x + (phone ? 0 : Math.sin(t * 0.7) * 0.03) - eye.x) * ease; eye.y += (to.y + Math.cos(t * 0.6) * 0.05 - eye.y) * ease;
      const out = net.run(eye.x, eye.y);
      net.a.forEach((a, l) => a.forEach((v, i) => { show[l][i] += (v - show[l][i]) * ease; }));

      let top = 0; out.forEach((p, i) => { if (p > out[top]) top = i; });
      const sure = out[top], line = sure < 0.72 ? "Hmm. I'm not sure." : `${NAMES[top]}, ${Math.min(99, Math.round(sure * 100))}% sure`;
      if (line !== said && guess.current) { said = line; guess.current.textContent = line; }
      const w = sure < 0.72 ? -1 : top; if (w !== win) { win = w; page.dataset.win = String(w); }

      // it gets drawn as the page arrives, row by row
      const come = still ? 9 : Math.max(0, (vh * 0.95 - box.top) / vh) * (phone ? 2.4 : 3.1);
      const mix = [0, 1, 2].map((c) => HUES.reduce((s, h, i) => s + h[c] * show[last][i], 0) | 0).join();
      g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
      at[last].forEach((p, i) => {
        const r = (phone ? 190 : W * 0.2) * (0.8 + show[last][i] * 0.35), s = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r), a = Math.min(1, come * 0.4) * (0.05 + show[last][i] * 0.23);
        s.addColorStop(0, `rgba(${HUES[i]},${a})`); s.addColorStop(1, `rgba(${HUES[i]},0)`); g.fillStyle = s; g.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      });
      g.lineCap = "round";
      for (let l = 0; l < last; l++) {
        const k = Math.max(0, Math.min(1, come - l * 0.55)); if (!k) break;
        const from = at[l], next = at[l + 1], ws = net.w[l], n = from.length;
        const beads: { p: number; i: number; j: number }[] = [];
        for (let j = 0; j < next.length; j++) for (let i = 0; i < n; i++) {
          const pull = Math.min(1, Math.abs(ws[j * n + i] * show[l][i]) * (l === last - 1 ? 0.35 + show[last][j] * 0.5 : 0.8));
          const p = from[i], q = next[j], my = (q.y - p.y) * 0.5, strong = pull > 0.42;
          g.strokeStyle = strong ? `rgba(${mix},${0.07 + pull * 0.27})` : `rgba(70,42,24,${0.05 + pull * 0.17})`; g.lineWidth = 0.7 + pull * pull * 1.9;
          g.beginPath(); g.moveTo(p.x, p.y);
          if (k >= 1) g.bezierCurveTo(p.x, p.y + my, q.x, q.y - my, q.x, q.y);
          else { const s = 16; for (let z = 1; z <= s * k; z++) { const b = bez(p, q, my, z / s); g.lineTo(b.x, b.y); } }
          g.stroke();
          if (strong && k >= 1) beads.push({ p: pull, i, j });
        }
        // the answer travelling down: a bead on each of the heaviest lines, one row after another
        beads.sort((a, b) => b.p - a.p).slice(0, phone ? 5 : 9).forEach(({ p, i, j }, z) => {
          const f = (t * 0.42 - l * 0.24 + z * 0.021) % 1, q = f < 0 ? f + 1 : f; if (q > 0.55) return;
          const u = q / 0.55, b = bez(from[i], next[j], (next[j].y - from[i].y) * 0.5, u * u * (3 - 2 * u));
          g.fillStyle = `rgba(${mix},${Math.sin(u * Math.PI) * 0.85})`; g.beginPath(); g.arc(b.x, b.y, 1.6 + p * 2, 0, 7); g.fill();
        });
      }
      for (let l = 0; l < last; l++) {
        const k = Math.max(0, Math.min(1, (come - l * 0.55) * 1.6)); if (!k) break;
        at[l].forEach((p, i) => {
          const v = Math.min(1, Math.abs(show[l][i])), r = (phone ? 4 : 5.5) + v * 2.5;
          g.globalAlpha = k; g.fillStyle = PAPER; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill();
          g.fillStyle = `rgba(${mix},${v * v * 0.55})`; g.fill(); g.strokeStyle = "rgba(70,42,24,.4)"; g.lineWidth = 1.1; g.stroke(); g.globalAlpha = 1;
        });
      }
    };

    const move = (e: PointerEvent) => { if (phone) return; const r = page.getBoundingClientRect(); to.x = ((e.clientX - r.left) / r.width) * 2 - 1; to.y = ((e.clientY - r.top) / r.height) * 2 - 1; };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf); raf = 0; removeEventListener("pointermove", move);
      if (e.isIntersecting) { lay(); raf = requestAnimationFrame(paint); addEventListener("pointermove", move, { passive: true }); }
    });
    io.observe(cv);
    const ro = new ResizeObserver(() => { lay(); if (still) requestAnimationFrame(paint); }); ro.observe(page);
    document.fonts.ready.then(lay);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener("pointermove", move); };
  }, [guess]);
  return <canvas ref={ref} className="st-net" aria-hidden />;
}

function bez(p: XY, q: XY, m: number, u: number): XY {
  const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u;
  return { x: (a + b) * p.x + (c + d) * q.x, y: a * p.y + b * (p.y + m) + c * (q.y - m) + d * q.y };
}
