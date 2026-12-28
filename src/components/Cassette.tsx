"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { level, sfx } from "@/lib/audio";
import { useSound } from "@/lib/useSound";
import { gate } from "@/lib/pace";
import { FIRST, weeksOf, type Year } from "@/lib/tape";
import saved from "@/data/tape.json";

/* Everything on the shell sits on one grid, 44 squares by 29, the way a contribution graph does. */
const COLS = 44, ROWS = 29, C = 600 / COLS, H = ROWS * C;
const HUB = [[11, 20], [33, 20]] as const, GRAPH = 4.95;
/** Paper, then what GitHub shows in green, in the shop's colours. */
const HEAT = ["rgba(255,236,206,.1)", "#ffdc9c", "#ffad4d", "#f8693a", "#e2321f"];
/** One week per beat of the music (83 a minute), and a second to wind back. */
const WEEK = 60 / 83, REWIND = 1.1;
const pack = (left: number) => Math.sqrt(3.5 * 3.5 + left * (5 * 5 - 3.5 * 3.5));
/** A tape that hasn't been recorded yet, or hasn't arrived. */
const blank = (y: number): Year => ({ upto: `${y}-12-31`, total: 0, days: {} });
const never = () => () => {};
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

/**
 * A year of my GitHub, recorded on a tape, with a new tape every January. The whole cassette is built from
 * the squares of the graph on it, and says what it has to say on its own label. Press play and it winds
 * back and runs the year: a week to a beat, a note for every week with work in it, and the counter
 * adding up. Drag along the graph to read a day, or turn a reel to wind.
 */
export default function Cassette() {
  const { on, toggle } = useSound();
  const now = useSyncExternalStore(never, () => new Date().getFullYear(), () => FIRST), [picked, setYear] = useState<number | null>(null), year = picked ?? now;
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const tape = useRef({ years: { [FIRST]: saved } as Record<number, Year>, asked: new Set<number>(), at: 1, turn: 0, back: 0, rest: 0, held: "" as "" | "graph" | "reel", last: 0, moved: 0, pick: null as [number, number] | null, pop: new Float32Array(54) });

  useEffect(() => {
    const el = box.current!, cv = canvas.current!, g = cv.getContext("2d")!, s = tape.current, due = gate(30, 6);
    let weeks = weeksOf(s.years[year] ?? blank(year)), left = 0, z = 1, raf = 0, was = 0, seen = false, dead = false, still: HTMLCanvasElement | null = null, k = 1, week = -1;
    const sums = () => { let n = 0; return weeks.map((w) => (n += w.reduce((a, d) => a + (d?.n ?? 0), 0))); };
    let sum = sums();
    const load = () => { weeks = weeksOf(s.years[year] ?? blank(year)); sum = sums(); z = Math.min(1.27, (COLS - 3.6) / Math.max(weeks.length, 32)); left = (COLS - Math.max(weeks.length, 32) * z) / 2; still = null; };
    load();

    const cell = (to: CanvasRenderingContext2D, x: number, y: number, grow = 0, size = 1) => { const w = C * size - 2.6 + grow * 2; to.beginPath(); to.roundRect(x * C + 1.3 - grow, y * C + 1.3 - grow, w, w, 2.8); to.fill(); };
    const foot = (x: number, y: number) => y >= 25 && Math.abs(x + 0.5 - COLS / 2) < 13 + (y - 25) * 0.5;
    /** The parts that never move, drawn once: shell, foot, paper, screws. */
    const base = () => {
      const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; const b = c.getContext("2d")!; b.scale(k, k);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if ((x === 0 || x === COLS - 1) && (y === 0 || y === ROWS - 1)) continue;
        if (y >= 1 && y < 15 && x >= 1 && x < COLS - 1) continue;
        const n = Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5) % 1, rim = x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1;
        const hole = y >= 26 && y < 28 && ([12, 13, 30, 31].includes(x) || x === 21 || x === 22) || (y === 26 && (x === 17 || x === 26));
        b.fillStyle = hole ? "rgba(18,7,3,.82)" : foot(x, y) ? `rgba(58,26,14,${0.62 + n * 0.16})` : `rgba(255,240,216,${(rim ? 0.6 : 0.17) + n * 0.11})`;
        cell(b, x, y);
      }
      b.fillStyle = "#150c09"; b.beginPath(); b.roundRect(C * 1.1, C * 4.4, C * (COLS - 2.2), C * 10.4, 6); b.fill();
      b.fillStyle = "#efe5ce"; b.beginPath(); b.roundRect(C * 1.1, C * 1.1, C * (COLS - 2.2), C * 3.1, 6); b.fill();
      b.fillStyle = "#dc3a22"; b.beginPath(); b.roundRect(C * 1.1, C * 1.1, C * 3.6, C * 3.1, 6); b.fill(); if (now === FIRST) { b.fillStyle = "#17130f"; b.beginPath(); b.roundRect(C * (COLS - 4.7), C * 1.1, C * 3.6, C * 3.1, 6); b.fill(); }
      b.textAlign = "center"; b.textBaseline = "middle"; b.font = '900 32px "Archivo", sans-serif'; b.fillStyle = "#fff2dc"; b.fillText("A", C * 2.9, C * 2.78); b.font = '900 25px "Archivo", sans-serif'; if (now === FIRST) b.fillText("90", C * (COLS - 2.9), C * 2.78);
      [[2, 27], [COLS - 3, 27], [2, 16], [COLS - 3, 16]].forEach(([x, y]) => { b.fillStyle = "#d8d4cb"; cell(b, x, y); b.fillStyle = "rgba(40,20,10,.7)"; b.fillRect(x * C + 4, (y + 0.5) * C - 0.9, C - 8, 1.8); });
      return c;
    };
    const draw = (t: number) => {
      const wide = cv.clientWidth; if (!wide) return;
      const px = Math.round(wide * Math.min(2, devicePixelRatio || 1)); if (cv.width !== px) { cv.width = px; cv.height = Math.round((px * H) / 600); still = null; } k = px / 600;
      still ??= base();
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(still, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
      const n = weeks.length, head = s.at * n, playing = s.at < 1;
      // the two reels, square by square
      HUB.forEach(([hx, hy], i) => {
        const r = pack(i ? s.at : 1 - s.at), a = s.turn * (i ? 1.1 : 1);
        for (let y = hy - 6; y < hy + 5; y++) for (let x = hx - 6; x < hx + 6; x++) {
          const dx = x + 0.5 - hx, dy = y + 0.5 - hy, d = Math.hypot(dx, dy); if (d > r + 0.2) continue;
          const th = Math.atan2(dy, dx) - a, clip = Math.cos(th) > 0.93;
          g.clearRect(x * C, y * C, C, C);
          g.fillStyle = d < 1 ? "rgba(18,7,3,.85)" : d < 1.9 ? (Math.cos(th * 3) > 0.1 ? "#fff8ea" : "rgba(18,7,3,.75)") : d < 3.3 ? (clip ? "#e2321f" : Math.cos(th * 6) > 0.55 ? "#cdbfa6" : "#f6ecd8") : `rgba(${46 + 26 * Math.max(0, Math.cos(th * 2))},24,16,.94)`;
          cell(g, x, y);
        }
      });
      // the counter in the window: everything up to the playhead
      g.clearRect(C * 18, C * 18, C * 8, C * 4); g.fillStyle = "#140b08"; g.beginPath(); g.roundRect(C * 18 + 1, C * 18 + 1, C * 8 - 2, C * 4 - 2, 5); g.fill();
      const count = playing ? (sum[Math.min(n - 1, Math.floor(head))] ?? 0) : sum[n - 1];
      g.font = '700 38px "JetBrains Mono", monospace'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(255,190,96,.12)"; g.fillText("888", C * 22, C * 20.1); g.fillStyle = "#ffc46a"; g.fillText(String(count).padStart(3, "0"), C * 22, C * 20.1);
      // the graph
      weeks.forEach((w, i) => {
        const past = i < head, pop = s.pop[i]; s.pop[i] *= 0.9;
        w.forEach((d, j) => { if (!d) return; g.globalAlpha = past ? 1 : 0.24; g.fillStyle = HEAT[d.level]; cell(g, left + i * z, GRAPH + (9.3 - 7 * z) / 2 + j * z, d.level ? pop * 2.8 : 0, z); });
      });
      // and the tape still to be recorded
      g.globalAlpha = 0.5; g.fillStyle = HEAT[0]; for (let i = weeks.length; left + (i + 1) * z < COLS - 1.4; i++) for (let j = 0; j < 7; j++) cell(g, left + i * z, GRAPH + (9.3 - 7 * z) / 2 + j * z, 0, z);
      g.globalAlpha = 1;
      if (playing) { const x = (left + head * z) * C, l = g.createLinearGradient(x - C * 3, 0, x, 0); l.addColorStop(0, "rgba(255,220,150,0)"); l.addColorStop(1, "rgba(255,220,150,.3)"); g.fillStyle = l; g.fillRect(x - C * 3, C * 4.5, C * 3, C * 10.2); g.fillStyle = "#fff4dc"; g.fillRect(x - 1, C * 4.4, 2, C * 10.4); }
      if (s.pick) { const [x, y] = s.pick; g.strokeStyle = "#fff8ea"; g.lineWidth = 2; g.beginPath(); g.roundRect((left + x * z) * C, (GRAPH + (9.3 - 7 * z) / 2 + y * z) * C, C * z, C * z, 3.6); g.stroke(); }
      // the thick end doubles as the level meter, lit from the middle out
      if (on) { const l = Math.min(1, level() * 9); for (let y = 25; y < ROWS - 1; y++) for (let x = 8; x < 36; x++) { const d = Math.abs(x + 0.5 - COLS / 2); if (d < 4 || !foot(x, y)) continue; const lit = l * 15 * (0.6 + 0.4 * Math.sin(t / 130 + y * 1.9)) - (d - 4); if (lit > 0) { g.globalAlpha = Math.min(1, lit) * 0.9; g.fillStyle = d > 11 ? "#f8693a" : "#ffc46a"; cell(g, x, y); } } g.globalAlpha = 1; }
      const [a, b] = words(); g.textAlign = "left"; g.font = '400 31px "Pen", cursive'; g.fillStyle = "#1d2a5c"; g.fillText(a, C * 5.6, C * 2.72); const w = g.measureText(a + " ").width; g.fillStyle = "#b52a1a"; g.fillText(b, C * 5.6 + w + 4, C * 2.72);
    };
    /** What the label says: the year, or whichever day or week is being read. Blue ink, then red. */
    const words = (): [string, string] => {
      const d = s.pick && weeks[s.pick[0]]?.[s.pick[1]]; if (d) return [`${d.n || "None"} on`, day.format(d.date)];
      if (s.at < 1) { const w = weeks[Math.min(weeks.length - 1, Math.floor(s.at * weeks.length))]; return [`${w.reduce((q, e) => q + (e?.n ?? 0), 0) || "None"}, week of`, day.format(w.find((q) => q)!.date)]; }
      return ["Contributions in", String(year)];
    };
    const reach = (ring: boolean) => { const i = Math.min(weeks.length - 1, Math.floor(s.at * weeks.length)); if (i !== week) { week = i; const n = weeks[i].reduce((q, d) => q + (d?.n ?? 0), 0); if (n && s.at < 1) { s.pop[i] = 1; if (ring) sfx.week(n); } } };
    const tick = (t: number) => {
      raf = 0; const dt = Math.min(0.05, (t - was) / 1000 || 0.016), go = due(t); if (go) {
        was = t;
        if (!s.held && on) {
          if (s.back > 0) { s.back -= dt; const e = Math.max(0, s.back / REWIND); s.at = Math.min(0.999, e * e * (3 - 2 * e)); s.turn += dt * 26 * (0.3 + e); if (s.back <= 0) { s.at = 0; week = -1; } }
          else if (s.at >= 1) { s.rest -= dt; if (s.rest <= 0) { s.back = REWIND; s.pick = null; } }
          else { s.at += dt / (WEEK * weeks.length); s.turn -= dt * 2.4; if (s.at >= 1) { s.at = 1; s.rest = 5; } }
          if (s.back <= 0) reach(true);
        }
        draw(t);
      }
      if (!go || (seen && (on || s.held || s.pop.some((p) => p > 0.02)))) raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(tick); } };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting; if (!seen) return; wake();
      if (!s.asked.has(year)) { s.asked.add(year); fetch(`/api/tape/${year}`).then((r) => (r.ok ? r.json() : null)).then((y: Year | null) => { if (!y) return; s.years[year] = y; if (dead) return; if (!y.total && picked === null && year > FIRST) setYear(year - 1); load(); wake(); }).catch(() => { /* the copy that shipped with the page will do */ }); }
    }, { rootMargin: "30% 0px" });
    io.observe(el); document.fonts.ready.then(() => { still = null; wake(); });

    const spot = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * COLS, ((e.clientY - r.top) / r.height) * ROWS]; };
    const over = (x: number, y: number) => y >= 4.4 && y < 14.8;
    const read = (x: number, y: number) => { const i = Math.floor((x - left) / z), j = Math.floor((y - GRAPH - (9.3 - 7 * z) / 2) / z); s.pick = i >= 0 && i < weeks.length && j >= 0 && j < 7 && weeks[i][j] ? [i, j] : null; };
    const angle = (x: number, y: number) => { const h = HUB[x < COLS / 2 ? 0 : 1]; return Math.atan2(y - h[1], x - h[0]); };
    const down = (e: PointerEvent) => { const [x, y] = spot(e); s.moved = 0; s.held = over(x, y) ? "graph" : "reel"; s.last = angle(x, y); if (s.held === "graph") read(x, y); else s.pick = null; el.setPointerCapture(e.pointerId); wake(); };
    const move = (e: PointerEvent) => {
      const [x, y] = spot(e);
      if (!s.held) { if (e.pointerType === "mouse" && !on) { if (over(x, y)) read(x, y); else s.pick = null; wake(); } return; }
      if (s.held === "graph") { s.moved += 9; read(x, y); return; }
      const a = angle(x, y), d = ((a - s.last + Math.PI * 3) % (Math.PI * 2)) - Math.PI; s.last = a; s.moved += Math.abs(d) * 57; s.back = 0;
      s.turn += d; s.at = Math.max(0, Math.min(1, s.at - d / (Math.PI * 7))); if (s.at >= 1) s.rest = 5; reach(true);
    };
    const free = () => { s.held = ""; wake(); };
    const out = () => { if (!s.held && s.pick && !on) { s.pick = null; wake(); } };
    // from the click that follows, which every phone counts as a real tap
    const tap = (e: MouseEvent) => { const r = el.getBoundingClientRect(); if (s.moved < 4 && !over(0, ((e.clientY - r.top) / r.height) * ROWS)) { sfx.click(); toggle(); } };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", free); el.addEventListener("pointercancel", free); el.addEventListener("pointerleave", out); el.addEventListener("click", tap);
    const ro = new ResizeObserver(() => { still = null; wake(); }); ro.observe(el);
    return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", free); el.removeEventListener("pointercancel", free); el.removeEventListener("pointerleave", out); el.removeEventListener("click", tap); };
  }, [on, toggle, year, now, picked]);

  const pick = (y: number) => { if (y === year) return; const s = tape.current; s.at = 1; s.rest = 0.6; s.back = 0; s.pick = null; sfx.click(); setYear(y); };

  return (
    <div className={`ct${on ? " on" : ""}`}>
      <div className="ct-shell">
        <div ref={box}><canvas ref={canvas} role="img" aria-label={`My GitHub contributions in ${year}, drawn as a cassette`} /></div>
        {now > FIRST && <div className="ct-years" role="group" aria-label="Year">{[now, now - 1].map((y) => <button key={y} type="button" aria-pressed={y === year} onClick={() => pick(y)}>{y}</button>)}</div>}
        <button type="button" className="ct-play" onClick={() => { sfx.click(); toggle(); }} aria-pressed={on} aria-label={on ? "Pause the tape" : "Play the tape"}><svg viewBox="0 0 24 24" aria-hidden><path d={on ? "M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" : "M8 5l11 7-11 7z"} /></svg></button>
      </div>
    </div>
  );
}
