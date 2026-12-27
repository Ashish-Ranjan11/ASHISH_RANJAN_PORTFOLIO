"use client";
import { useEffect, useRef } from "react";
import { level, sfx } from "@/lib/audio";
import { useSound } from "@/lib/useSound";

const HUB = [[196, 178], [404, 178]] as const;
/** How far through the side it starts, and how long the side runs. */
const START = 0.24, SIDE = 45 * 60;
const pack = (left: number) => Math.sqrt(52 * 52 + left * (112 * 112 - 52 * 52));

/** One reel: a ring with holes round it, and the six teeth the deck's spindle turns. */
function Reel({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="ct-reel">
        <path className="ct-ring" fillRule="evenodd" d={`M-52 0a52 52 0 1 0 104 0a52 52 0 1 0 -104 0ZM-27 0a27 27 0 1 0 54 0a27 27 0 1 0 -54 0Z${Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return `M${(Math.cos(a) * 43 - 3.6).toFixed(2)} ${(Math.sin(a) * 43).toFixed(2)}a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z`; }).join("")}`} />
        <circle className="ct-lip" r={29} />
        {Array.from({ length: 6 }, (_, i) => <rect key={i} className="ct-tooth" x={-3.6} y={-28} width={7.2} height={10} rx={1.4} transform={`rotate(${i * 60})`} />)}
        <rect className="ct-clip" x={-7} y={-55} width={14} height={9} rx={2} />
      </g>
    </g>
  );
}

/**
 * A mixtape with a favourite written on the label. What it plays is the site's own music (83 BPM, C minor). Press it to play; drag either reel and
 * both wind, because they share the tape. The left pack shrinks as the right one grows.
 */
export default function Cassette() {
  const { on, toggle } = useSound();
  const box = useRef<HTMLDivElement>(null), bars = useRef<HTMLDivElement>(null);
  const tape = useRef({ at: START, a: 0, b: 40, v: 0, held: false, last: 0, moved: 0, hub: 0 });

  useEffect(() => {
    const el = box.current!, s = tape.current, reels = [...el.querySelectorAll<SVGGElement>(".ct-reel")], packs = [...el.querySelectorAll<SVGCircleElement>(".ct-pack")];
    let raf = 0, was = 0, seen = false;
    const lay = () => {
      const r = [pack(1 - s.at), pack(s.at)];
      reels[0].style.transform = `rotate(${s.a.toFixed(2)}deg)`; reels[1].style.transform = `rotate(${s.b.toFixed(2)}deg)`;
      packs.forEach((p, i) => p.setAttribute("r", r[i].toFixed(1)));
    };
    // v is tape speed: the fuller a reel is, the slower it has to turn
    const wind = (d: number) => { const l = pack(1 - s.at), r = pack(s.at); s.a -= (d * 60) / l; s.b -= (d * 60) / r; s.at = Math.min(0.94, Math.max(0.06, s.at + d / 60000)); };
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - was) / 1000 || 0.016); was = t;
      if (!s.held) { s.v += ((on ? 118 : 0) - s.v) * (1 - Math.exp(-dt * 3)); wind(s.v * dt); if (on) s.at = Math.min(0.94, s.at + dt / SIDE); }
      lay();
      if (on) { const l = level(); [...bars.current!.children].forEach((b, i) => { (b as HTMLElement).style.transform = `scaleY(${(0.12 + Math.min(0.88, l * 9 * (0.55 + 0.45 * Math.sin(t / 130 + i * 1.7)))).toFixed(3)})`; }); }
      raf = seen && (on || s.held || Math.abs(s.v) > 0.5) ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(tick); } };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }); io.observe(el);
    const spot = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 600, ((e.clientY - r.top) / r.height) * 380]; };
    const angle = (e: PointerEvent) => { const [x, y] = spot(e), h = HUB[s.hub]; return (Math.atan2(y - h[1], x - h[0]) * 180) / Math.PI; };
    const down = (e: PointerEvent) => { const [x] = spot(e); s.hub = x < 300 ? 0 : 1; s.held = true; s.last = angle(e); s.moved = 0; el.setPointerCapture(e.pointerId); wake(); };
    const move = (e: PointerEvent) => {
      if (!s.held) return; const a = angle(e), d = ((a - s.last + 540) % 360) - 180; s.last = a; s.moved += Math.abs(d);
      const run = (-d * pack(s.hub ? s.at : 1 - s.at)) / 60; wind(run); s.v = run * 30;
    };
    const up = () => { s.held = false; };
    // from the click that follows, which every phone counts as a real tap
    const tap = () => { if (s.moved < 4) { sfx.click(); toggle(); } };
    const off = () => { s.held = false; };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", off); el.addEventListener("click", tap);
    lay();
    return () => { cancelAnimationFrame(raf); io.disconnect(); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", off); el.removeEventListener("click", tap); };
  }, [on, toggle]);

  return (
    <div className={`ct${on ? " on" : ""}`}>
      <div className="ct-shell" ref={box}>
        <svg viewBox="0 0 600 380" aria-hidden>
          <defs>
            <radialGradient id="ct-tape"><stop offset=".45" stopColor="#3a2318" /><stop offset=".8" stopColor="#1c100b" /><stop offset="1" stopColor="#2d1a12" /></radialGradient>
            <linearGradient id="ct-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fffaf0" /><stop offset=".5" stopColor="#cfc6b6" /><stop offset="1" stopColor="#f3ecdf" /></linearGradient>
            <linearGradient id="ct-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4f5f6" /><stop offset=".5" stopColor="#7d8188" /><stop offset="1" stopColor="#d7dade" /></linearGradient>
            <linearGradient id="ct-glare" x1="0" y1="0" x2="1" y2=".7"><stop offset=".1" stopColor="#fff" stopOpacity=".34" /><stop offset=".26" stopColor="#fff" stopOpacity=".05" /><stop offset=".4" stopColor="#fff" stopOpacity="0" /><stop offset=".62" stopColor="#fff" stopOpacity=".13" /><stop offset=".7" stopColor="#fff" stopOpacity="0" /></linearGradient>
            <pattern id="ct-knurl" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0h5M0 0v5" stroke="#fff6e6" strokeOpacity=".22" strokeWidth="1" /></pattern>
            <clipPath id="ct-in"><rect x="14" y="14" width="572" height="352" rx="14" /></clipPath>
          </defs>
          {/* inside: the tape on its way round, then the two packs */}
          <g clipPath="url(#ct-in)">
            <path d="M92 150L44 318L128 352H472L556 318L508 150" fill="none" stroke="#24140d" strokeWidth="4" />
            {HUB.map(([x, y], i) => <g key={x}><circle className="ct-pack" cx={x} cy={y} r={pack(i ? START : 1 - START)} fill="url(#ct-tape)" /></g>)}
            {[[44, 318], [556, 318]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="19" fill="#f1eadc" fillOpacity=".9" /><circle cx={x} cy={y} r="7" fill="url(#ct-steel)" /></g>)}
          </g>
          <Reel x={HUB[0][0]} y={HUB[0][1]} /><Reel x={HUB[1][0]} y={HUB[1][1]} />
          {/* the window between them, with a scale to read the tape by */}
          <g className="ct-line"><rect x="262" y="150" width="76" height="56" rx="5" />{Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${272 + i * 9.4} 206v${i % 3 ? -7 : -13}`} />)}</g>
          {/* the label */}
          <rect x="40" y="26" width="520" height="54" rx="6" fill="#ece2cb" /><rect x="40" y="26" width="56" height="54" rx="6" fill="#dc3a22" /><rect x="504" y="26" width="56" height="54" rx="6" fill="#17130f" />
          <text className="ct-big" x="68" y="67" textAnchor="middle" fill="#fff2dc">A</text><text className="ct-big" x="532" y="66" textAnchor="middle" fill="#ece2cb" fontSize="33">90</text>
          <path d="M112 53H488M112 71H488" stroke="#17130f" strokeOpacity=".28" strokeWidth="1" />
          <text className="ct-hand" x="114" y="52" textLength="368" lengthAdjust="spacingAndGlyphs">What Makes You Beautiful</text><text className="ct-hand is-by" x="482" y="72" textAnchor="end">One Direction</text>
          {/* printed on the shell */}
          <text className="ct-print" x="300" y="138" textAnchor="middle">RANJAN</text>
          <text className="ct-mono" x="300" y="230" textAnchor="middle">TYPE I</text><text className="ct-mono" x="300" y="246" textAnchor="middle">2 x 45 MIN</text>
          {/* the thick end, where the heads go in */}
          <path className="ct-foot" d="M118 366L134 290H466L482 366Z" /><path d="M118 366L134 290H466L482 366Z" fill="url(#ct-knurl)" />
          {[[172, 336, 11], [428, 336, 11], [236, 342, 8], [364, 342, 8]].map(([x, y, r]) => <circle key={x} className="ct-hole" cx={x} cy={y} r={r} />)}<rect className="ct-hole" x="282" y="330" width="36" height="22" rx="3" />
          <g className="ct-line"><rect x="3" y="3" width="594" height="374" rx="20" /><rect x="14" y="14" width="572" height="352" rx="13" opacity=".5" /><path d="M14 268H128M472 268H586M100 92V262M500 92V262" opacity=".4" /></g>
          {[[26, 26], [574, 26], [26, 354], [574, 354], [300, 306]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><circle r="8.5" fill="url(#ct-steel)" /><path d="M-4.6 0H4.6M0-4.6V4.6" stroke="#33363b" strokeWidth="1.8" transform={`rotate(${20 + i * 31})`} /></g>)}
          <rect x="3" y="3" width="594" height="374" rx="20" fill="url(#ct-glare)" />
        </svg>
      </div>
      <div className="ct-info">
        <p className="ct-title">Slow evening</p>
        <div className="ct-bars" ref={bars} aria-hidden>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
        <button type="button" className="ct-play lg" onClick={() => { sfx.click(); toggle(); }} aria-pressed={on}>{on ? "Pause" : "Play"}</button>
      </div>
    </div>
  );
}
