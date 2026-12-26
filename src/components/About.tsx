"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sfx } from "@/lib/audio";
import { makeSheet, type Sheet } from "@/lib/develop";

gsap.registerPlugin(ScrollTrigger);

const ROLE = "AI Research & Development Intern";
const ORG = "C-DAC India, under the Ministry of Electronics & IT";
const BIO = "I worked out of the IIT Guwahati Research Park from May to July 2026, on one job: helping the National Cyber Crime Reporting Portal tell real photos, voices and text from generated ones.";
const BUILT = "I built all of it: the deep learning models, the FastAPI services behind them, and the screen an investigator sees. It never just says fake. Explainable AI points at the sentence, the patch of skin or the half second of sound that gave it away.";
const FACTS = [["95%+", "accuracy on a mixed set"], ["60K+", "files it was tested on"], ["XAI", "every verdict explains itself"]];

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
const LETTER = ["I hope this message", "finds you well. It is", "important to note that", "your account needs", "immediate attention."];

/**
 * The four kinds of evidence, one print each. `why` is what the explanation lays over it:
 * weights on the words, heat on the picture, the stretch of sound that is too even to be a person.
 */
const KINDS = [
  { name: "Text", by: "Sentence-BERT + SHAP", tell: "These words gave it away", art: LETTER.map((l, i) => <text key={l} x="9" y={27 + i * 18}>{l}</text>),
    why: <><rect x="6" y="15" width="104" height="17" opacity=".75" /><rect x="6" y="33" width="75" height="17" opacity=".62" /><rect x="6" y="51" width="106" height="17" opacity=".9" /><rect x="6" y="87" width="54" height="17" opacity=".25" /></> },
  { name: "Images", by: "EfficientNet + Grad-CAM", tell: "The light in each eye is different", art: <><Eye x={31} /><Eye x={89} square /><path d="M55 64c-1 11-3 17-6 23M50 88c-4 3-3 9 1 9M70 88c4 3 3 9-1 9M54 97c2-3 4-2 6 0 2-2 4-3 6 0" opacity=".7" /><path d="M42 114c7-4 12-5 18-3 6-2 11-1 18 3" opacity=".7" /></>,
    why: <circle cx="89" cy="58" r="35" className="heat" /> },
  { name: "Audio", by: "CNN + BiLSTM", tell: "Too smooth to be a person", art: <path d="M10 56v8M16 48v24M22 52v16M28 36v48M34 44v32M40 26v68M46 40v40M52 45v30M58 45v30M64 45v30M70 45v30M76 45v30M82 45v30M88 34v52M94 50v20M100 41v38M106 54v12" />,
    why: <rect x="48.5" y="34" width="37.5" height="52" opacity=".8" /> },
  { name: "Video", by: "RetinaFace, face by face", tell: "This one is still being built", art: <><path d="M8 24h104v72H8zM8 36h104M8 84h104" /><path d="M16 30h5M30 30h5M44 30h5M58 30h5M72 30h5M86 30h5M100 30h5M16 90h5M30 90h5M44 90h5M58 90h5M72 90h5M86 90h5M100 90h5" /><path d="M43 36v48M77 36v48" /><ellipse cx="25" cy="60" rx="8" ry="11" /><ellipse cx="60" cy="59" rx="8" ry="11" /><ellipse cx="94" cy="61" rx="8" ry="11" /></>,
    why: <path className="box" d="M49 51v-6h6M65 45h6v6M71 67v6h-6M55 73h-6v-6" /> },
];

const wrap = (g: CanvasRenderingContext2D, s: string, x: number, y: number, w: number, lh: number) => {
  let line = "";
  for (const word of s.split(" ")) { if (line && g.measureText(line + word).width > w) { g.fillText(line.trimEnd(), x, y); y += lh; line = ""; } line += word + " "; }
  g.fillText(line.trimEnd(), x, y); return y + lh;
};

/** The words on the print. Drawn rather than laid out, so they can come up through the liquid. */
function write(g: CanvasRenderingContext2D, w: number, h: number) {
  const tall = w < 560, m = tall ? 22 : w * 0.058, soot = "#2b0c08", red = "#8e1d24";
  const bodoni = (px: number, it = false, text = false) => { g.font = `${it ? "italic " : ""}400 ${px}px "Bodoni${text ? " Text" : ""}", serif`; g.letterSpacing = text ? "0px" : `${-px * 0.02}px`; };
  const plain = (px: number, wt = 400) => { g.font = `${wt} ${px}px "Bricolage", sans-serif`; g.letterSpacing = "0px"; };
  g.textBaseline = "alphabetic"; g.strokeStyle = "rgba(43, 12, 8, .32)"; g.lineWidth = 1;
  g.strokeRect(9.5, 9.5, w - 19, h - 19);
  const k = tall ? Math.min(1, h / 500) : Math.min(w / 800, h / 500), body = tall ? 14.5 * k : 17.5 * k;
  let y = tall ? 48 * k : m + 32 * k;
  const col = tall ? w - m * 2 : (w - m * 2.7) / 2;
  g.fillStyle = soot; bodoni(tall ? 31 * k : 47 * k); y = wrap(g, ROLE, m, y, col, tall ? 31 * k : 46 * k);
  y += (tall ? -8 : -14) * k; g.fillStyle = red; bodoni(tall ? 16.5 * k : 20 * k, true, true); y = wrap(g, ORG, m, y + 4 * k, col, (tall ? 20 : 25) * k);
  g.fillStyle = soot; plain(body); y = wrap(g, BIO, m, y + (tall ? 5 : 12) * k, col, body * 1.45);
  let x = m, y2 = y + 16 * k;
  if (!tall) { x = m * 1.7 + col; y2 = m + 20 * k; g.beginPath(); g.moveTo(x - m * 0.35, m); g.lineTo(x - m * 0.35, h - m - 82 * k); g.stroke(); g.fillStyle = red; bodoni(20 * k, true, true); g.fillText("What I built there", x, y2); y2 += 50 * k; }
  g.fillStyle = soot; bodoni(tall ? 31 * k : 54 * k); g.fillText("F.O.R.G.E.", x, y2 + (tall ? 8 : 0)); y2 += (tall ? 30 : 32) * k;
  if (!tall) { g.fillStyle = red; bodoni(20 * k, true, true); y2 = wrap(g, "A deepfake detector that shows its evidence", x, y2, col, 25 * k) + 8 * k; g.fillStyle = soot; }
  plain(body); wrap(g, BUILT, x, y2, col, body * 1.45);
  const fy = h - (tall ? 50 * k : m + 34 * k), fw = (w - m * 2) / 3;
  g.beginPath(); g.moveTo(m, fy - (tall ? 26 : 46) * k); g.lineTo(w - m, fy - (tall ? 26 : 46) * k); g.stroke();
  FACTS.forEach(([a, b], i) => { g.fillStyle = red; bodoni((tall ? 20 : 33) * k, false, true); g.fillText(a, m + fw * i, fy); g.fillStyle = soot; plain((tall ? 11 : 14) * k); wrap(g, b, m + fw * i, fy + (tall ? 14 : 23) * k, fw - 10, 12 * k); });
}

/**
 * Where I've worked, told in the darkroom behind the shop, on one screen. The job comes up on a
 * sheet in the tray; next to it hang the kinds of evidence F.O.R.G.E. reads, each taking its turn
 * to show what gave it away. Point at one, or tap it, to hold it there. The sheet is still wet.
 */
export default function About() {
  const root = useRef<HTMLElement>(null);
  const [lit, setLit] = useState(-1);
  const held = useRef(false);

  useEffect(() => {
    const el = root.current!, cv = el.querySelector<HTMLCanvasElement>(".dk-paper")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, look = { dev: 0, wet: 1 };
    let sheet: Sheet | null = null, off = false, turn = 0, k = 0;
    const paint = () => sheet?.set(look.dev, look.wet, performance.now() / 1000);

    // quick on purpose: the job should be readable about when the page settles
    const develop = gsap.timeline({ paused: true, onUpdate: paint })
      .fromTo(".dk-sheet", { yPercent: 40, rotationX: 48, scale: 0.8, opacity: 0 }, { yPercent: 0, rotationX: 0, scale: 1, opacity: 1, duration: 0.95, ease: "power3.out" }, 0)
      .to(look, { dev: 1, duration: 1.35, ease: "sine.out" }, 0.2)
      .to(look, { wet: 0, duration: 1.3, ease: "power2.inOut" }, 0.75)
      .fromTo(".dk-kind", { y: -46, opacity: 0, rotation: (i) => (i % 2 ? 16 : -14) }, { y: 0, opacity: 1, rotation: (i) => [-2.2, 1.6, 2.4, -1.4][i], duration: 1.4, ease: "elastic.out(1, .55)", stagger: 0.09 }, 0.35);
    // the explanations go round by themselves until someone takes over
    const explain = (go: boolean) => { clearInterval(turn); if (go) turn = window.setInterval(() => { if (!held.current) setLit(k++ % KINDS.length); }, 2300); };

    const undo: (() => void)[] = [];
    Promise.all(['40px "Bodoni"', '20px "Bodoni Text"', 'italic 20px "Bodoni Text"', '16px "Bricolage"'].map((f) => document.fonts.load(f))).then(() => {
      if (off) return;
      sheet = makeSheet(cv, write); if (still) { look.dev = 1; look.wet = 0; } sheet?.redraw(); paint();
      let was = cv.offsetWidth;
      const ro = new ResizeObserver(() => { if (Math.abs(cv.offsetWidth - was) > 1) { was = cv.offsetWidth; sheet?.redraw(); } }); ro.observe(cv); undo.push(() => ro.disconnect());
    });
    if (still) develop.progress(1);
    const st = [
      ScrollTrigger.create({ trigger: el, start: "top 62%", onEnter: () => { develop.timeScale(1).play(); }, onLeaveBack: () => develop.timeScale(2.5).reverse() }),
      ScrollTrigger.create({ trigger: el, start: "top 30%", end: "bottom 60%", onToggle: (s) => explain(s.isActive) }),
    ];
    // a finger in the tray
    let last = 0;
    const dip = (e: PointerEvent) => { const now = performance.now(); if (still || look.dev < 1 || look.wet > 0 || (e.type === "pointermove" && now - last < 170)) return; last = now; const b = cv.getBoundingClientRect(); sheet?.touch((e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height); };
    cv.addEventListener("pointermove", dip, { passive: true }); cv.addEventListener("pointerdown", dip, { passive: true });
    // the camera walks along the bench; the lamp is off at the door and the next room is already red
    const room = el.querySelector<HTMLElement>(".dk-room")!;
    const tw = [
      gsap.fromTo(room, { xPercent: 0 }, { xPercent: () => -100 * (1 - innerWidth / room.offsetWidth), ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.3, invalidateOnRefresh: true } }),
      gsap.fromTo(".dk-dark", { opacity: 1 }, { opacity: 0, ease: "none", scrollTrigger: { trigger: el, start: "top 88%", end: "top 30%", scrub: 0.2 } }),
      gsap.fromTo(".dk-out", { opacity: 0 }, { opacity: 1, ease: "none", scrollTrigger: { trigger: el, start: "bottom 128%", end: "bottom 98%", scrub: 0.2 } }),
    ];
    return () => {
      off = true; clearInterval(turn); undo.forEach((f) => f()); st.forEach((s) => s.kill()); tw.forEach((t) => { t.scrollTrigger?.kill(); t.kill(); }); develop.kill(); sheet?.end();
      cv.removeEventListener("pointermove", dip); cv.removeEventListener("pointerdown", dip);
    };
  }, []);

  const hold = (i: number) => { held.current = true; setLit(i); sfx.hover(); };
  return (
    <section ref={root} className="about dk" id="about" data-land="0.3">
      <div className="dk-stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="dk-room" src="/shop/darkroom.webp" alt="" loading="lazy" decoding="async" />
        <i className="dk-glow" aria-hidden />
        <h2 className="dk-h display">Where I&apos;ve <span className="serif">worked</span></h2>
        <div className="dk-sheet">
          <canvas className="dk-paper" aria-hidden />
          <div className="sr-only">
            <h3>{ROLE}</h3><p>{ORG}</p><p>{BIO}</p>
            <h3>F.O.R.G.E.</h3><p>A deepfake detector that shows its evidence. {BUILT}</p>
            <ul>{FACTS.map(([a, b]) => <li key={a}>{a} {b}</li>)}</ul>
          </div>
        </div>
        <ul className="dk-line" aria-label="What F.O.R.G.E. reads" onPointerLeave={() => { held.current = false; }}>
          {KINDS.map((k, i) => (
            <li className={`dk-kind${lit === i ? " lit" : ""}`} key={k.name} onPointerEnter={() => hold(i)} onClick={() => hold(i)}>
              <i className="dk-peg" aria-hidden />
              <svg viewBox="0 0 120 120" aria-hidden><g className="why">{k.why}</g>{k.art}</svg>
              <b>{k.name}</b><span className="dk-cap"><span>{k.by}</span><em>{k.tell}</em></span>
            </li>
          ))}
        </ul>
        <svg width="0" height="0" aria-hidden><radialGradient id="dk-heat"><stop offset="0" stopColor="#ffe27a" /><stop offset=".3" stopColor="#ff9a2e" stopOpacity=".95" /><stop offset=".62" stopColor="#e0281e" stopOpacity=".7" /><stop offset="1" stopColor="#8e1d24" stopOpacity="0" /></radialGradient></svg>
        <i className="dk-dark" aria-hidden /><i className="dk-out" aria-hidden />
      </div>
    </section>
  );
}
