"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LINES, ON_FOOT, STATIONS, where, type Line } from "@/data/metro";
import ICONS from "@/data/icons.json";
import MUMBAI from "@/data/mumbai.json";
import { sfx } from "@/lib/audio";
import { gate } from "@/lib/pace";
import { metroInk, type InkStop } from "@/lib/metroInk";
import { trace } from "@/lib/trace";
import CityField, { type Flood } from "./CityField";

gsap.registerPlugin(ScrollTrigger);

const LOGO = ICONS as unknown as Record<string, { p: string }>;
const PHONE = "(max-width: 760px)";
const watch = (cb: () => void) => { const mq = matchMedia(PHONE); mq.addEventListener("change", cb); return () => mq.removeEventListener("change", cb); };
const clamp = (n: number) => Math.max(0, Math.min(1, n)), ease = (n: number) => n * n * (3 - 2 * n);
const list = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

// where the drawn city sits under the map, in map units (tools/metro/mumbai.py)
const CITY = { x: -420, y: -330, w: 2412, h: 1400 };

/** A line's path: shifted sideways into its own lane so shared track runs in parallel, corners rounded. */
function track(line: Line, unit: number, gap: number, flip: boolean) {
  const raw = line.via.map(where).map(([x, y]) => (flip ? [y * unit, x * unit] : [x * unit, y * unit]));
  // drop the points that sit in the middle of a straight run
  const p = raw.filter((q, i) => { if (!i || i === raw.length - 1) return true; const a = raw[i - 1], b = raw[i + 1]; return Math.abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > 1; });
  const off = line.lane * gap * (flip ? -1 : 1), seg = p.slice(1).map((b, i) => { const a = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d; return { ux, uy, a: [a[0] - uy * off, a[1] + ux * off], b: [b[0] - uy * off, b[1] + ux * off] }; });
  const pts = [seg[0].a, ...seg.slice(1).map((s, i) => { const r = seg[i], k = r.ux * s.uy - r.uy * s.ux, t = ((s.a[0] - r.a[0]) * s.uy - (s.a[1] - r.a[1]) * s.ux) / k; return [r.a[0] + r.ux * t, r.a[1] + r.uy * t]; }), seg[seg.length - 1].b];
  const R = unit * 0.3; let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [x, y] = pts[i], [bx, by] = pts[i + 1], la = Math.hypot(x - ax, y - ay), lb = Math.hypot(bx - x, by - y), r = Math.min(R, la / 2, lb / 2);
    d += `L${(x - ((x - ax) / la) * r).toFixed(1)} ${(y - ((y - ay) / la) * r).toFixed(1)}Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + ((bx - x) / lb) * r).toFixed(1)} ${(y + ((by - y) / lb) * r).toFixed(1)}`;
  }
  const e = pts[pts.length - 1]; return `${d}L${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
}

/** A station's size on the map and where its name goes. */
function sign(s: (typeof STATIONS)[number], phone: boolean, U: number) {
  const [a, b] = s.at, x = (phone ? b : a) * U, y = (phone ? a : b) * U, n = s.lines.length, r = phone ? 10.5 + n * 0.9 : 17 + n * 2, k = (r * 1.12) / 24, right = phone ? (b <= 6 || s.key === "figma" ? 1 : -1) : 0;
  const t = phone && s.key === "blender" ? { x: 0, y: -r - 7, a: "middle" } : phone ? { x: right * (r + 6), y: 4.4, a: right > 0 ? "start" : "end" } : s.side === "up" ? { x: 0, y: -r - 12, a: "middle" } : s.side === "down" ? { x: 0, y: r + 26, a: "middle" } : s.side === "left" ? { x: -r - 9, y: 2, a: "end" } : { x: r + 11, y: 7, a: "start" };
  return { x, y, n, r, k, t };
}

/** Place names on the ground, and the Sea Link with its two masts leaning out over the bay. */
function Ground({ tall }: { tall: boolean }) {
  const { places, link } = MUMBAI[tall ? "tall" : "wide"] as { places: [string, number, number, number][]; link: number[][] }, high = tall ? 13 : 29;
  const mast = (at: number) => {
    const n = Math.round(at * (link.length - 1)), [x, y] = link[n], [ax, ay] = link[n - 1], [bx, by] = link[n + 1], d = Math.hypot(bx - ax, by - ay), s = tall ? -1 : 1, nx = ((by - ay) / d) * s, ny = (-(bx - ax) / d) * s, up = ny > 0 && !tall ? -1 : 1, top = [x + nx * high * up, y + ny * high * up];
    return `M${x} ${y}L${top[0].toFixed(1)} ${top[1].toFixed(1)}` + [1, 2, 3].flatMap((k) => [n - k, n + k]).filter((i) => link[i]).map((i) => `M${(x + (top[0] - x) * 0.96).toFixed(1)} ${(y + (top[1] - y) * 0.96).toFixed(1)}L${link[i][0]} ${link[i][1]}`).join("");
  };
  return (
    <g className="mt-ground" aria-hidden>
      <path className="mt-deck" d={`M${link.map((q) => q.join(" ")).join("L")}`} /><path className="mt-stay" d={mast(0.4) + mast(0.62)} />
      {places.map(([name, x, y, big]) => <text key={name} className={big ? "mt-sea" : ""} x={x} y={y} textAnchor="middle">{name}</text>)}
    </g>
  );
}

/**
 * Tools of the trade, as a metro map laid over Mumbai: the sea along the top, north to the right. On a big screen the camera starts
 * low beside the first train and rides with it while the track is laid; then it climbs, the other
 * lines run out across the city, and the map is yours. It plays by itself once you arrive, so a
 * quick scroll can't skip it: point at a station to see which projects
 * stop there, or at a line to ride just that one. On a phone the same map stands upright.
 */
export default function Metro() {
  const root = useRef<HTMLDivElement>(null), flood = useRef<Flood>({ up: 0, gone: 0 });
  const phone = useSyncExternalStore(watch, () => matchMedia(PHONE).matches, () => false);
  const [stop, setStop] = useState(""), [ride, setRide] = useState("");
  const U = phone ? 42 : 92;
  const paths = useMemo(() => LINES.map((l) => { const d = track(l, U, phone ? 4.6 : 9, phone); return { ...l, d, road: trace(d), stops: l.via.length }; }), [U, phone]);
  const station = STATIONS.find((s) => s.key === stop), lit = station ? station.lines : ride ? [ride] : null;

  const picked = useRef<string[] | null>(null);
  useEffect(() => { picked.current = lit; });

  useEffect(() => {
    const el = root.current!, svg = el.querySelector("svg")!, sec = el.closest("section")!, head = sec.querySelector<HTMLElement>(".stack-head");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dead = false, shown = false, raf = 0;
    const at = { p: 0 };
    // on a phone everything that moves is drawn on its own small sheet, and the map underneath stays put
    const pen = phone ? metroInk(el.querySelector<HTMLCanvasElement>(".mt-ink")!, 378, 716, paths, STATIONS.map((s): InkStop => { const { x, y, r, k, t } = sign(s, true, U); return { x, y, r, k, logo: LOGO[s.key]?.p, label: s.label, tx: t.x, ty: t.y, anchor: t.a }; })) : null;
    const due = gate(30, 30); let settled = 0;
    const ride = (now: number) => {
      raf = shown && !still ? requestAnimationFrame(ride) : 0; if (!pen || at.p < 1 || !due(now)) return;
      // the finished map has faded in over the drawing by now, so the drawing can go
      if (!settled) settled = now; if (settled > 0 && now - settled > 600) { pen.wipe(); settled = -1; }
      if (settled < 0) pen.trains(now / 1000, picked.current);
    };
    const run = new IntersectionObserver(([e]) => {
      shown = e.isIntersecting; el.classList.toggle("is-away", !shown);
      if (pen) { cancelAnimationFrame(raf); raf = shown && !still ? requestAnimationFrame(ride) : 0; } else if (shown && !still) svg.unpauseAnimations(); else svg.pauseAnimations();
    });
    run.observe(svg);
    const quit = () => { dead = true; run.disconnect(); cancelAnimationFrame(raf); };
    const lines = gsap.utils.toArray<SVGGElement>(".mt-g", el), stops = gsap.utils.toArray<SVGGElement>(".mt-st", el), { long, at: along } = paths[0].road;
    const cam = el.querySelector<HTMLElement>(".mt-cam")!, tilt = el.querySelector<HTMLElement>(".mt-tilt")!, lead = el.querySelector<SVGGElement>(".mt-lead");
    // how far along the first line each of its stations is
    const reach = stops.map((g) => {
      if (!STATIONS[Number(g.dataset.i)].lines.includes("forge")) return -1;
      const m = g.transform.baseVal.consolidate()!.matrix; let best = 0, near = 1e9;
      for (let k = 0; k <= 160; k++) { const q = along((long * k) / 160), d = Math.hypot(q.x - m.e, q.y - m.f); if (d < near) { near = d; best = k / 160; } }
      return best;
    });
    // each name sits on a small plate, cut to fit once the lettering has loaded
    const plates = () => stops.forEach((g) => {
      const t = g.querySelector<SVGTextElement>("text")!, b = t.getBBox(), px = phone ? 4.5 : 8, r = g.querySelector(".mt-plate")!; if (!b.width) return;
      for (const [k, v] of [["x", b.x - px], ["y", b.y - (phone ? 0 : 1)], ["width", b.width + px * 2], ["height", b.height + (phone ? 0 : 2)]] as const) r.setAttribute(k, v.toFixed(1));
    });
    plates(); void document.fonts.load('500 20px "Jost"').then(() => { if (!dead) plates(); });
    const frame = () => {
      if (pen) return pen.fit();
      const w = el.clientWidth, h = el.clientHeight, full = Math.max(1680, (930 * w) / h), s = w / full, x = 806 - full / 2, y = 366 - h / s / 2, city = el.querySelector<HTMLElement>(".mt-city")!;
      svg.setAttribute("viewBox", `${x} ${y} ${full} ${h / s}`);
      city.style.transform = `translate(${(CITY.x - x) * s}px, ${(CITY.y - y) * s}px) scale(${(CITY.w * s) / city.offsetWidth})`;
    };
    frame();
    // the map as it ends up, once; phones never touch it again
    if (phone) { lines.forEach((g) => g.style.setProperty("--off", "0")); stops.forEach((g) => { g.style.setProperty("--k", "1"); g.style.setProperty("--t", "1"); }); }
    const set = () => {
      flood.current.up = ease(clamp(phone ? at.p * 1.1 : (at.p - 0.12) / 0.7)); const p = at.p, go = clamp(p / 0.5), up = ease(clamp((p - 0.4) / 0.4)), rest = clamp((p - 0.44) / 0.42);
      if (pen) {
        el.classList.toggle("is-open", p > 0.94); if (p < 1) settled = 0; if (still) return;
        return pen.open(paths.map((_, i) => (i ? ease(clamp((rest * 1.5 - i * 0.045) / 0.95)) : go)), STATIONS.map((s, i) => (reach[i] >= 0 ? clamp((go - reach[i]) * 26 + (reach[i] > 0.96 ? 1 : 0.5)) : clamp((rest * 1.5 - (s.at[0] / 16) * 0.95) * 7))));
      }
      lines.forEach((g, n) => { const i = n % LINES.length, t = i ? ease(clamp((rest * 1.5 - i * 0.045) / 0.95)) : go; g.style.setProperty("--off", String(1 - t)); g.style.visibility = t > 0.001 ? "visible" : "hidden"; });
      stops.forEach((g, i) => { const r = reach[i], x = Number(g.dataset.x), t = r >= 0 ? clamp((go - r) * 26 + (r > 0.96 ? 1 : 0.5)) : clamp((rest * 1.5 - x * 0.95) * 7), k = t + Math.sin(t * Math.PI) * 0.35; g.style.setProperty("--k", k.toFixed(3)); g.style.setProperty("--t", t.toFixed(3)); });
      el.classList.toggle("is-open", p > 0.88);
      const w = el.clientWidth, h = el.clientHeight, tip = along(long * go), behind = along(long * Math.max(0, go - 0.004));
      // from riding beside the train to the whole map
      const full = Math.max(1680, (930 * w) / h), wide = 980 + (full - 980) * up, cx = tip.x + 60 + (806 - tip.x - 60) * up, cy = tip.y - 20 + (366 - tip.y + 20) * up, zoom = full / wide, s = w / full;
      // the map is drawn once at its final size; the camera only moves the finished picture about
      cam.style.transform = `translate3d(${((806 - cx) * s * zoom).toFixed(1)}px, ${((366 - cy) * s * zoom).toFixed(1)}px, 0) scale(${zoom.toFixed(4)})`;
      const lean = (1 - up) * 46; tilt.style.transform = lean > 0.05 ? `perspective(1100px) rotateX(${lean.toFixed(2)}deg) scale(${(1 + (1 - up) * 0.25).toFixed(3)})` : "none";
      el.style.setProperty("--haze", (1 - up).toFixed(3));
      if (lead) { lead.setAttribute("transform", `translate(${tip.x} ${tip.y}) rotate(${(Math.atan2(tip.y - behind.y, tip.x - behind.x) * 180) / Math.PI})`); lead.style.opacity = String(clamp((0.62 - p) * 10)); }
      if (head) head.style.opacity = String(clamp((p - 0.55) * 6));
    };
    if (still) { at.p = 1; set(); return quit; }
    set();
    // the section only gets its real height now, so everything below it is measured again
    const settle = setTimeout(() => ScrollTrigger.refresh(), 120);
    const tw = gsap.to(at, { p: 1, duration: phone ? 4.4 : 4.6, ease: "sine.inOut", paused: true, onUpdate: set });
    // a 120 Hz phone would otherwise ask for twice the drawing
    const half = gate(60, 60); if (pen) tw.eventCallback("onUpdate", () => { if (at.p >= 1 || at.p <= 0 || half(performance.now())) set(); });
    const st = ScrollTrigger.create({ trigger: phone ? svg : sec, start: phone ? "top 52%" : "top 30%", onEnter: () => tw.timeScale(1).play(), onLeaveBack: () => tw.timeScale(3).reverse() });
    // on a big screen it dries out behind you on the way to the book; on a phone you're still reading it then, so it stays lit
    const out = phone ? null : ScrollTrigger.create({ trigger: sec, start: "bottom 100%", end: "bottom 25%", onUpdate: (s) => { flood.current.gone = s.progress; } });
    const ro = new ResizeObserver(() => { frame(); if (!pen || at.p < 1) set(); }); ro.observe(el);
    return () => { clearTimeout(settle); st.kill(); out?.kill(); tw.kill(); ro.disconnect(); quit(); if (head) head.style.opacity = ""; };
  }, [phone, paths, U]);

  const dim = (lines: string[]) => (lit && !lines.some((l) => lit.includes(l)) ? " is-dim" : "");
  const name = (id: string) => LINES.find((l) => l.id === id)!.name, stops = STATIONS.filter((s) => s.lines.includes(ride));
  return (
    <div className="mt" data-lit={lit ? "" : undefined} ref={root}>
      <div className="mt-tilt">
        <div className="mt-cam">
        <CityField key={phone ? "tall" : "wide"} tall={phone} flood={flood} />
        <div className="mt-hush" />
        <svg viewBox={phone ? "0 0 378 716" : "0 0 1612 740"} role="img" aria-label="Metro map: each line is a project, each station a tool used in it" onPointerLeave={() => { setStop(""); setRide(""); }}>
          <Ground tall={phone} />
          <g className="mt-shade">{paths.map((l) => <g key={l.id} className="mt-g"><path className="mt-under" pathLength={1} d={l.d} stroke={l.color} /></g>)}</g>
          {paths.map((l) => (
            <g key={l.id} className={`mt-g${dim([l.id])}`} onPointerEnter={() => { setStop(""); setRide(l.id); }}>
              <path className="mt-hit" d={l.d} /><path className="mt-case" pathLength={1} d={l.d} /><path className="mt-line" pathLength={1} d={l.d} stroke={l.color} />
              {lit?.includes(l.id) && <path className="mt-flow" d={l.d} />}
            </g>
          ))}
          <circle className={`mt-end${dim(["flint"])}`} cx={(phone ? 4 : 3) * U} cy={(phone ? 3 : 4) * U} r={phone ? 4.5 : 8} />
          {!phone && <g className="mt-trains">
            {paths.map((l, i) => { const dur = 12 + l.via.length * 1.5; return (
              <g key={l.id} className={dim([l.id])}>{[0, 1, 2].map((c) => (
                <g key={c}><rect x={-9.5} y={-6.4} width={19} height={12.8} rx={4} fill="#fff2dc" stroke={l.color} strokeWidth={2.6} /><rect x={-5} y={-2.6} width={10} height={5.2} rx={1.6} fill={l.color} opacity={0.85} />
                  <animateMotion dur={`${dur}s`} begin={`${-i * 2.7 - c * 0.24 * (dur / 20)}s`} repeatCount="indefinite" rotate="auto" keyPoints="0;1;1;0;0" keyTimes="0;.47;.5;.97;1" calcMode="linear" path={l.d} /></g>))}
              </g>); })}
          </g>}
          {!phone && <g className="mt-lead">{[0, -23, -46].map((x) => <g key={x} transform={`translate(${x - 8} 0)`}><rect x={-10.5} y={-7.4} width={21} height={14.8} rx={4.6} fill="#fffaf0" stroke="#e8452c" strokeWidth={2.8} /><rect x={-6} y={-3} width={12} height={6} rx={2} fill="#e8452c" /></g>)}<circle cx={5} cy={0} r={2.2} fill="#ffd27a" /></g>}
          {STATIONS.map((s, i) => {
            const { x, y, n, r, k, t } = sign(s, phone, U);
            return (
              <g key={s.key} className={`mt-st${dim(s.lines)}${s.key === stop ? " is-on" : ""}`} data-x={s.at[0] / 16} data-i={i} transform={`translate(${x} ${y})`} tabIndex={0} role="button" aria-label={`${s.label}: ${list(s.lines.map(name))}`}
                onPointerEnter={() => { setStop(s.key); setRide(""); sfx.tick(); }} onFocus={() => setStop(s.key)} onClick={() => setStop(s.key)}>
                {n > 3 && <circle className="mt-ring" r={r} style={{ "--w": `${i * 0.7}s` } as CSSProperties} />}
                <g className="mt-pop"><circle r={r + (phone ? 9 : 6)} fill="transparent" /><circle className="mt-drop" r={r} cy={phone ? 2 : 4} /><circle className="mt-dot" r={r} /><path d={LOGO[s.key]?.p} transform={`scale(${k}) translate(-12 -12)`} /></g>
                <rect className="mt-plate" rx={phone ? 3.5 : 5} /><text x={t.x} y={t.y} textAnchor={t.a as "start"}>{s.label}</text>
              </g>
            );
          })}
        </svg>
        {phone && <canvas className="mt-ink" aria-hidden />}
        </div>
      </div>

      <div className="mt-key">
        <div className="mt-lines">
          {LINES.map((l) => <button type="button" key={l.id} className={lit && !lit.includes(l.id) ? "is-dim" : ""} style={{ "--c": l.color } as CSSProperties} onPointerEnter={(e) => { if (e.pointerType === "mouse") { setStop(""); setRide(l.id); } }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setRide(""); }} onClick={() => { sfx.click(); setStop(""); setRide((r) => (r === l.id && matchMedia("(hover: none)").matches ? "" : l.id)); }}><i />{l.name}</button>)}
        </div>
        <p className="mt-foot"><span>Change at Dadar for</span> {ON_FOOT.map((t) => t.label).join(", ")}</p>
      </div>
      <p className="mt-note" aria-live="polite">{station ? <><b>{station.label}</b> <span>{station.lines.length > 4 ? `${station.lines.length} lines change here` : list(station.lines.map(name))}</span></> : ride ? <><b>{name(ride)}</b> <span>{stops.length === 1 ? "one stop" : `${stops.length} stops`}</span></> : <span>{phone ? "Tap" : "Point at"} a station to see who stops there.</span>}</p>
    </div>
  );
}
