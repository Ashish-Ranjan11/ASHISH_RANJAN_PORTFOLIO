"use client";
import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

const ROLE = "AI Research & Development Intern";
const ORG = "C-DAC India, Ministry of Electronics & IT", WHEN = "May to July 2026";
const TASK = "Built an AI platform that tells real media from generated media, for the National Cyber Crime Reporting Portal.";
const TITLE = "Forensic Observation and Recognition Gateway for Emerging Generative Exploits";
const BUILT = "Reads text, images, audio and video, and shows its reasons.";
const FACTS: [number, string, string][] = [[95, "%+", "detection accuracy"], [60, "K+", "media files in the dataset"]];

/** One engraved eye. The light in it is the tell: a camera puts the same window in both, a generator often doesn't. */
function Eye({ x, square }: { x: number; square?: boolean }) {
  return (
    <g transform={`translate(${x} 58) scale(${square ? -1 : 1} 1)`}>
      <path d="M-24 2C-15-12 13-13 24 1 13 12-13 13-24 2Z" /><path d="M-23-7C-13-19 12-20 25-7" opacity=".6" /><path d="M-26-19C-16-31 6-32 22-25" strokeWidth="3" />
      <circle r="10.4" cy="-.6" />{Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return <path key={i} strokeWidth=".9" d={`M${(Math.cos(a) * 5.6).toFixed(2)} ${(Math.sin(a) * 5.6 - 0.6).toFixed(2)}L${(Math.cos(a) * 9.4).toFixed(2)} ${(Math.sin(a) * 9.4 - 0.6).toFixed(2)}`} />; })}
      <circle r="4.6" cy="-.6" fill="#2b0c08" />{square ? <path d="M-7.6 1h5.6v5.4h-5.6z" fill="#fff4e6" stroke="none" /> : <circle cx="-3.4" cy="-4.4" r="2.9" fill="#fff4e6" stroke="none" />}
      <path d="M-15 17C-6 22 8 22 17 16M-10 22C-3 25 6 25 12 22" opacity=".4" strokeWidth="1.2" />
    </g>
  );
}
/* ---------- the plan of the wall ----------
 * Everything is placed in the wall's own units and scaled to the screen in one go, so the thread always
 * ends on its pins. The big wall is 1600 by 1000; the narrow one is 470 across and simply scrolled down. */
type Spot = [x: number, y: number, w: number, turn: number];
type XY = [number, number];
type Plan = { w: number; h: number; head: XY; role: Spot; forge: Spot; photo: Spot; facts: Spot[]; /** where the thread is tied, in the order it runs */ knots: XY[]; ties: [number, number][]; hub: number };

const WIDE: Plan = {
  w: 1600, h: 1000, head: [104, 92], role: [104, 300, 640, -0.8], forge: [904, 190, 436, 0.7], photo: [1376, 98, 156, 2.6], facts: [[900, 668, 292, -1], [1240, 690, 292, 1.2]],
  knots: [[716, 316], [926, 210], [1454, 112], [1046, 682], [1386, 704], [996, 566]], ties: [[0, 1], [1, 2], [5, 3], [3, 4]], hub: 1,
};
const NARROW: Plan = {
  w: 470, h: 1470, head: [24, 92], role: [24, 184, 422, -0.8], forge: [24, 846, 422, 0.7], photo: [0, 0, 0, 0], facts: [[24, 1244, 204, -1], [242, 1260, 204, 1.4]],
  knots: [[428, 194], [428, 862], [0, 0], [126, 1256], [344, 1274], [344, 1206]], ties: [[0, 1], [5, 4], [4, 3]], hub: 1,
};

/** Three agents and me, one job each, all of it where you can see it. */
const HANDS = [["ashish", "#1a1512"], ["agent · evidence", "#3d4b5c"], ["agent · thread", "#a8141f"], ["agent · numbers", "#7b5b34"]];

const NARROWLY = "(max-width: 760px), (max-aspect-ratio: 9/10)";
const watch = (cb: () => void) => { const mq = matchMedia(NARROWLY); mq.addEventListener("change", cb); return () => mq.removeEventListener("change", cb); };
const n = (v: number) => `calc(${v} * var(--p))`;
const spot = ([x, y, w, turn]: Spot): CSSProperties => ({ left: n(x), top: n(y), width: w ? n(w) : undefined, rotate: `${turn}deg` });

/** Small sounds for small jobs. A flick through the section would set them all off at once, so they queue for a gap. */
let spoke = 0;
const say = (f: () => void) => { const t = performance.now(); if (t - spoke < 55) return; spoke = t; f(); };

/**
 * Where I've worked, as the wall a case gets solved on. It is morning and the light comes in through a
 * window. The job goes up, then the thing I built there, then what it came to, and one red thread runs
 * through all of it. Four cursors do the work while you scroll, and at the end the camera goes into the
 * red of a pin and out on to clean paper, which is what the projects are printed on.
 */
export default function About() {
  const root = useRef<HTMLElement>(null);
  const narrow = useSyncExternalStore(watch, () => matchMedia(NARROWLY).matches, () => false), plan = narrow ? NARROW : WIDE;

  useEffect(() => {
    const el = root.current!, one = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!, all = <T extends Element = HTMLElement>(s: string) => Array.from(el.querySelectorAll<T>(s));
    const board = one(".cw-board"), cam = one(".cw-cam"), hands = all(".cw-hand"), pins = all(".cw-pin"), facts = all(".cw-fact"), sums = all(".cw-sum");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* the thread: three strokes on one line, which hangs loose while it is being pulled and rings when it goes tight */
    const ends = (i: number): [XY, XY] => [plan.knots[plan.ties[i][0]], plan.knots[plan.ties[i][1]]];
    const ties = all<SVGGElement>(".cw-tie").map((g, i) => {
      const [a, b] = ends(i), len = Math.hypot(b[0] - a[0], b[1] - a[1]), lines = Array.from(g.querySelectorAll("path"));
      const t = { p: 0, sag: 0.16, draw: () => {
        const x = a[0] + (b[0] - a[0]) * t.p, y = a[1] + (b[1] - a[1]) * t.p, d = t.p < 0.004 ? "" : `M${a[0]} ${a[1]}Q${((a[0] + x) / 2).toFixed(1)} ${((a[1] + y) / 2 + len * t.sag * t.p * 2).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
        lines.forEach((l) => l.setAttribute("d", d));
      } };
      return t;
    });
    const ring = (i: number, hard: number) => { const t = ties[i]; gsap.killTweensOf(t, "sag"); gsap.fromTo(t, { sag: hard }, { sag: 0.014, duration: 1.5, ease: "elastic.out(1.2, .16)", onUpdate: t.draw }); say(() => sfx.string(i * 2)); };
    const tight = ties.map(() => false);
    const pulled = (i: number) => () => {
      const t = ties[i], full = t.p > 0.995;
      if (full && !tight[i]) { tight[i] = true; ring(i, 0.1); } else if (!full && tight[i]) { tight[i] = false; gsap.killTweensOf(t, "sag"); t.sag = 0.16; }
      if (!full) t.draw();
    };
    if (still) { ties.forEach((t) => { t.p = 1; t.sag = 0.014; t.draw(); }); return; }

    /* ---------- what each of them can do ---------- */
    const P = () => board.offsetWidth / plan.w; // a unit of the wall, in pixels
    const at = (x: number, y: number) => ({ x: () => x * P(), y: () => y * P() });
    /** only on the way down: running it backwards is silent */
    const cue = (tl: gsap.core.Timeline, f: () => void, t: number) => { tl.call(() => { if ((tl.scrollTrigger?.direction ?? 1) > 0) say(f); }, undefined, t); };
    /** carry something in by its corner, and let it swing when it is let go */
    const carry = (tl: gsap.core.Timeline, who: number, what: Element, [x, y, w]: Spot, from: XY, t: number, d = 0.6, tall = 0.6) => {
      const hx = x + w * 0.74, hy = y + w * tall;
      tl.fromTo(hands[who], { ...at(hx + from[0], hy + from[1]), autoAlpha: 1 }, { ...at(hx, hy), duration: d, ease: "power2.out", immediateRender: false }, t)
        .fromTo(what, { ...at(from[0], from[1]), rotation: from[0] > 0 ? 9 : -8, autoAlpha: 0 }, { x: 0, y: 0, autoAlpha: 1, duration: d, ease: "power2.out" }, t).to(what, { rotation: 0, duration: d * 0.9, ease: "elastic.out(1, .5)" }, t + d * 0.7);
      cue(tl, sfx.paper, t + d * 0.12);
    };
    const pin = (tl: gsap.core.Timeline, who: number, k: number, t: number) => {
      const [x, y] = plan.knots[k];
      tl.to(hands[who], { ...at(x + 5, y + 5), autoAlpha: 1, duration: 0.2, ease: "power2.inOut" }, t - 0.19)
        .fromTo(pins[k], { scale: 2.4, y: () => -34 * P(), autoAlpha: 0 }, { scale: 1, y: 0, autoAlpha: 1, duration: 0.12, ease: "power3.in" }, t);
      cue(tl, sfx.pin, t + 0.1);
    };
    const pull = (tl: gsap.core.Timeline, i: number, t: number, d = 0.5) => {
      const [a, b] = ends(i);
      tl.to(hands[2], { ...at(a[0], a[1]), autoAlpha: 1, duration: 0.2, ease: "power2.inOut" }, t - 0.2)
        .fromTo(ties[i], { p: 0 }, { p: 1, duration: d, ease: "sine.inOut", onUpdate: pulled(i) }, t).to(hands[2], { ...at(b[0], b[1]), duration: d, ease: "sine.inOut" }, t);
    };
    /** worked out in front of you, ticking up to the answer */
    const count = (tl: gsap.core.Timeline, i: number, t: number, d = 0.7) => {
      const goal = FACTS[i][0], [x, y, w] = plan.facts[i], o = { v: 0 }; let was = 0;
      tl.to(hands[3], { ...at(x + w * 0.62, y + w * 0.42), autoAlpha: 1, duration: 0.22, ease: "power2.inOut" }, t - 0.2)
        .fromTo(o, { v: 0 }, { v: goal, duration: d, ease: "power2.out", onUpdate: () => { const v = Math.round(o.v); if (v === was) return; if (v > was) say(sfx.key); was = v; sums[i].textContent = String(v); } }, t);
    };
    const sign = (tl: gsap.core.Timeline, t: number, d: number) => {
      let last = 0;
      tl.fromTo(".cw-sign", { clipPath: "inset(-30% 100% -30% -5%)" }, { clipPath: "inset(-30% -6% -30% -5%)", duration: d, ease: "power1.inOut", onUpdate(this: gsap.core.Tween) { if (this.ratio - last > 0.12) say(sfx.pen); last = this.ratio; } }, t);
    };

    const ctx = gsap.context(() => {
      gsap.set(hands, { autoAlpha: 0 }); ties.forEach((t) => t.draw());
      const role = one(".cw-role"), forge = one(".cw-forge"), photo = one(".cw-photo");

      if (narrow) {
        // on a phone nothing is tied to the scroll: each group goes up by itself when you get to it, and stays
        const group = (y: number, make: (tl: gsap.core.Timeline) => void) => { const tl = gsap.timeline({ scrollTrigger: { trigger: board, start: () => `top+=${Math.round(y * P())} 72%`, once: true } }); make(tl); };
        const off = (tl: gsap.core.Timeline, who: number, t: number) => tl.to(hands[who], { autoAlpha: 0, duration: 0.25 }, t);
        group(plan.role[1], (tl) => { carry(tl, 0, role, plan.role, [-300, 60], 0, 0.7); pin(tl, 0, 0, 0.95); sign(tl, 1.3, 0.8); off(tl, 0, 2.2); });
        group(plan.forge[1] + 30, (tl) => { carry(tl, 1, forge, plan.forge, [280, 60], 0, 0.6, 0.4); pin(tl, 1, 1, 0.8); off(tl, 1, 1.2); pull(tl, 0, 1.1, 0.6); });
        group(plan.facts[0][1] + 30, (tl) => {
          [1, 0].forEach((i, k) => { carry(tl, 1, facts[i], plan.facts[i], [i ? 220 : -220, 30], k * 0.45, 0.5); pin(tl, 1, 3 + i, k * 0.45 + 0.66); count(tl, i, 0.9 + k * 0.7, 0.65); });
          pin(tl, 2, 5, 1.0); off(tl, 1, 1.4); off(tl, 3, 2.5); pull(tl, 1, 1.2, 0.5); pull(tl, 2, 1.95, 0.4); off(tl, 2, 2.6);
        });
        return;
      }

      /** where the camera looks, and how far it stands back */
      const look = (x: number, y: number, z: number) => ({ x: () => (plan.w / 2 - x) * P() * z, y: () => (plan.h / 2 - y) * P() * z, scale: z });
      const tl = gsap.timeline({ defaults: { ease: "power2.out" }, scrollTrigger: { trigger: el, start: "top 45%", end: "bottom bottom", scrub: 0.45, invalidateOnRefresh: true } });
      tl.fromTo(cam, look(640, 440, 0.76), { ...look(800, 500, 0.625), duration: 3, ease: "sine.inOut" }, 0.4);
      carry(tl, 0, role, plan.role, [-140, 520], 0.1, 0.75, 0.5); pin(tl, 0, 0, 1);
      carry(tl, 1, forge, plan.forge, [460, 200], 1.05, 0.7, 0.5); pin(tl, 1, 1, 1.9); pull(tl, 0, 2.1, 0.5);
      carry(tl, 1, photo, plan.photo, [320, -120], 2.15, 0.5, 0.7); pin(tl, 1, 2, 2.85); pull(tl, 1, 2.95, 0.4);
      carry(tl, 1, facts[0], plan.facts[0], [-60, 460], 3.05, 0.5, 0.3); pin(tl, 1, 3, 3.7); count(tl, 0, 3.4);
      carry(tl, 1, facts[1], plan.facts[1], [260, 400], 3.85, 0.5, 0.3); pin(tl, 1, 4, 4.5); count(tl, 1, 4.2); pin(tl, 2, 5, 3.72); pull(tl, 2, 3.95, 0.5); pull(tl, 3, 4.7, 0.4);
      const [sx, sy] = [plan.role[0] + 330, plan.role[1] + 470];
      tl.to(hands[0], { ...at(sx, sy), duration: 0.45, ease: "power2.inOut" }, 3.9).to(hands[0], { ...at(sx + 250, sy - 24), duration: 0.65, ease: "power1.inOut" }, 4.4); sign(tl, 4.4, 0.65); cue(tl, () => sfx.bell(3), 5.15);
      tl.to(hands, { autoAlpha: 0, duration: 0.3 }, 5.9)
        // into the pin that holds it together: a ring of its red, and ink behind that
        .to(cam, { ...look(...plan.knots[plan.hub], 1.4), duration: 0.9, ease: "power2.in" }, 6)
        .fromTo(".cw-ink", { scale: 0 }, { scale: 1, duration: 0.75, ease: "power2.in" }, 6.15);
      cue(tl, sfx.whoosh, 6.25); tl.to({}, { duration: 0.1 });
    }, el);

    // with a mouse: the thread rings when you brush it, and paper swings from its pin
    const undo: (() => void)[] = [], hear = (n: Element, f: (e: PointerEvent) => void) => { const g = f as EventListener; n.addEventListener("pointerenter", g); undo.push(() => n.removeEventListener("pointerenter", g)); };
    if (!narrow) {
      all(".cw-hit").forEach((h, i) => hear(h, () => { if (tight[i]) ring(i, 0.07 * (Math.random() > 0.5 ? 1 : -1)); }));
      all(".cw-in").forEach((c) => hear(c, (e) => { const r = c.getBoundingClientRect(), s = e.clientX < r.left + r.width / 2 ? 1 : -1; gsap.fromTo(c, { rotation: 2 * s }, { rotation: 0, duration: 1.5, ease: "elastic.out(1, .28)", overwrite: true }); say(sfx.hover); }));
    }
    return () => { undo.forEach((f) => f()); ctx.revert(); ties.forEach((t) => gsap.killTweensOf(t)); };
  }, [narrow, plan]);

  return (
    <section ref={root} className="about cw" id="about" data-land="0.5">
      <div className="cw-stage">
        <div className="cw-cam">
          <i className="cw-wall" aria-hidden />
          <div className="cw-board" style={{ height: n(plan.h) }}>
            <h2 className="cw-h display" style={{ left: n(plan.head[0]), top: n(plan.head[1]) }}>Where I&apos;ve <span className="serif">worked</span></h2>

            <div aria-hidden>
              <div className="cw-at" style={spot(plan.role)}><div className="cw-role"><div className="cw-in">
                <p className="cw-org"><span>{ORG}</span><span>{WHEN}</span></p>
                <h3>{ROLE}</h3>
                <p>{TASK}</p>
                <span className="cw-sign">Ashish Ranjan</span>
              </div></div></div>
              <div className="cw-at" style={spot(plan.forge)}><div className="cw-forge"><div className="cw-in">
                <h3>F.O.R.G.E.</h3><p className="cw-title">{TITLE}</p><p>{BUILT}</p>
              </div></div></div>
              <div className="cw-at" style={spot(plan.photo)}><div className="cw-photo"><div className="cw-in">
                <svg viewBox="0 18 120 104"><circle cx="89" cy="58" r="35" fill="url(#cw-heat)" stroke="none" /><Eye x={31} /><Eye x={89} square /><path d="M55 64c-1 11-3 17-6 23M50 88c-4 3-3 9 1 9M70 88c4 3 3 9-1 9M54 97c2-3 4-2 6 0 2-2 4-3 6 0" opacity=".7" /><path d="M42 114c7-4 12-5 18-3 6-2 11-1 18 3" opacity=".7" /><radialGradient id="cw-heat"><stop offset="0" stopColor="#c2202b" stopOpacity=".72" /><stop offset="1" stopColor="#c2202b" stopOpacity="0" /></radialGradient></svg>
              </div></div></div>
              {FACTS.map(([v, unit, what], i) => <div className="cw-at" key={what} style={spot(plan.facts[i])}><div className="cw-fact"><div className="cw-in"><b><span className="cw-sum">{v}</span>{unit}</b><p>{what}</p></div></div></div>)}

              <svg className="cw-ties" viewBox={`0 0 ${plan.w} ${plan.h}`}>
                {plan.ties.map((_, i) => <g className="cw-tie" key={i}><path className="shade" /><path className="yarn" /><path className="twist" /><path className="cw-hit" /></g>)}
              </svg>
              {plan.knots.map(([x, y], i) => <span className="cw-at" key={i} style={{ left: n(x), top: n(y), display: x ? undefined : "none" }}><i className="cw-pin" /></span>)}
              {HANDS.map(([name, col]) => (
                <div className="cw-hand" key={name}>
                  <svg viewBox="0 0 22 22"><path d="M2 2 19 9l-8 2-3 8Z" fill={col} stroke="#fff8ea" strokeWidth="1.5" strokeLinejoin="round" /></svg><span style={{ background: col }}>{name}</span>
                </div>
              ))}
            </div>

            <div className="sr-only">
              <h3>{ROLE}</h3><p>{ORG}, {WHEN}</p><p>{TASK}</p>
              <h3>F.O.R.G.E.</h3><p>{TITLE}</p><p>{BUILT}</p>
              <ul>{FACTS.map(([v, unit, what]) => <li key={what}>{v}{unit} {what}</li>)}</ul>
            </div>
          </div>
        </div>
        <i className="cw-ink" aria-hidden />
      </div>
    </section>
  );
}
