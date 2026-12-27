"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sfx } from "@/lib/audio";
import { makeSheet, type Sheet } from "@/lib/develop";

gsap.registerPlugin(ScrollTrigger);

const ROLE = "AI Research & Development Intern";
const ORG = "C-DAC India, Ministry of Electronics & IT", WHEN = "May to July 2026";
const TASK = "Developed an AI-powered multimodal platform for deepfake detection and digital forensics, for the National Cyber Crime Reporting Portal.";
const WHERE = "Based at the IIT Guwahati Research Park.";
const TITLE = "Forensic Observation and Recognition Gateway for Emerging Generative Exploits";
const BUILT = "Designed and built end to end on deep learning: Sentence-BERT and stylometry for text, EfficientNetB0 for images, a CNN-BiLSTM over LFCC features for voice, and RetinaFace with temporal analysis for video. SHAP and Grad-CAM explain each finding in a PDF investigation report.";
const FACTS = [["95%+", "detection accuracy"], ["60K+", "media files evaluated"], ["XAI", "behind every verdict"]];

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
  { name: "Text", by: "Sentence-BERT + SHAP", tell: "Phrasing typical of a language model", art: LETTER.map((l, i) => <text key={l} x="9" y={27 + i * 18}>{l}</text>),
    why: <><rect x="6" y="15" width="104" height="17" opacity=".75" /><rect x="6" y="33" width="75" height="17" opacity=".62" /><rect x="6" y="51" width="106" height="17" opacity=".9" /><rect x="6" y="87" width="54" height="17" opacity=".25" /></> },
  { name: "Images", by: "EfficientNet + Grad-CAM", tell: "Reflections differ between the eyes", art: <><Eye x={31} /><Eye x={89} square /><path d="M55 64c-1 11-3 17-6 23M50 88c-4 3-3 9 1 9M70 88c4 3 3 9-1 9M54 97c2-3 4-2 6 0 2-2 4-3 6 0" opacity=".7" /><path d="M42 114c7-4 12-5 18-3 6-2 11-1 18 3" opacity=".7" /></>,
    why: <circle cx="89" cy="58" r="35" className="heat" /> },
  { name: "Audio", by: "CNN-BiLSTM on LFCCs", tell: "Pitch too even for a human voice", art: <path d="M10 56v8M16 48v24M22 52v16M28 36v48M34 44v32M40 26v68M46 40v40M52 45v30M58 45v30M64 45v30M70 45v30M76 45v30M82 45v30M88 34v52M94 50v20M100 41v38M106 54v12" />,
    why: <rect x="48.5" y="34" width="37.5" height="52" opacity=".8" /> },
  { name: "Video", by: "RetinaFace + temporal", tell: "Face shifts from frame to frame", art: <><path d="M8 24h104v72H8zM8 36h104M8 84h104" /><path d="M16 30h5M30 30h5M44 30h5M58 30h5M72 30h5M86 30h5M100 30h5M16 90h5M30 90h5M44 90h5M58 90h5M72 90h5M86 90h5M100 90h5" /><path d="M43 36v48M77 36v48" /><ellipse cx="25" cy="60" rx="8" ry="11" /><ellipse cx="61" cy="59" rx="6.6" ry="11.6" transform="rotate(13 61 59)" /><ellipse cx="94" cy="61" rx="8" ry="11" /></>,
    why: <path className="box" d="M49 51v-6h6M65 45h6v6M71 67v6h-6M55 73h-6v-6" /> },
];

const wrap = (g: CanvasRenderingContext2D, s: string, x: number, y: number, w: number, lh: number) => {
  let line = "";
  for (const word of s.split(" ")) { if (line && g.measureText(line + word).width > w) { g.fillText(line.trimEnd(), x, y); y += lh; line = ""; } line += word + " "; }
  g.fillText(line.trimEnd(), x, y); return y + lh;
};

/** The case file. Drawn rather than laid out, so the ink can bring it up. */
function write(g: CanvasRenderingContext2D, w: number, h: number) {
  const tall = w < 560, m = tall ? 22 : w * 0.056, soot = "#2b0c08", red = "#8e1d24";
  const bodoni = (px: number, it = false, text = false) => { g.font = `${it ? "italic " : ""}400 ${px}px "Bodoni${text ? " Text" : ""}", serif`; g.letterSpacing = text ? "0px" : `${-px * 0.02}px`; };
  const plain = (px: number, wt = 400) => { g.font = `${wt} ${px}px "Bricolage", sans-serif`; g.letterSpacing = "0px"; };
  const rule = (y: number, a = 0.32) => { g.strokeStyle = `rgba(43, 12, 8, ${a})`; g.beginPath(); g.moveTo(m, y); g.lineTo(w - m, y); g.stroke(); };
  const label = (t: string, x: number, y: number, px: number) => { g.fillStyle = red; bodoni(px, true, true); g.fillText(t, x, y); g.fillStyle = soot; };
  g.textBaseline = "alphabetic"; g.lineWidth = 1; g.strokeStyle = "rgba(43, 12, 8, .32)"; g.strokeRect(9.5, 9.5, w - 19, h - 19);
  const k = tall ? Math.min(1, h / 500) : Math.min(w / 800, h / 480);
  g.fillStyle = soot;
  if (tall) {
    let y = 38 * k; label(ORG, m, y, 14 * k); rule(y + 11 * k); y += 46 * k;
    bodoni(31 * k); y = wrap(g, ROLE, m, y, (w - m * 2) * 0.86, 31 * k);
    plain(14.2 * k); y = wrap(g, `${TASK} ${WHERE}`, m, y - 6 * k, w - m * 2, 20 * k) + 19 * k;
    bodoni(30 * k); g.fillText("F.O.R.G.E.", m, y); g.fillStyle = red; bodoni(14.6 * k, true, true); y = wrap(g, TITLE, m, y + 21 * k, w - m * 2, 17.5 * k); g.fillStyle = soot; plain(13.8 * k); wrap(g, BUILT, m, y + 5 * k, w - m * 2, 19 * k);
  } else {
    let y = m + 6 * k; label(ORG, m, y, 19 * k); g.textAlign = "right"; label(WHEN, w - m, y, 19 * k); g.textAlign = "left"; rule(y + 15 * k);
    bodoni(Math.min(56 * k, ((w - m * 2) / 13.6))); y += 74 * k; g.fillText(ROLE, m - 2, y); y += 42 * k;
    const a = (w - m * 2) * 0.44, x = m + a + m * 0.75, b = w - m - x;
    label("Assignment", m, y, 18 * k); bodoni(21.5 * k, false, true); const e = wrap(g, TASK, m, y + 32 * k, a, 28.5 * k); plain(15.5 * k); g.globalAlpha = 0.8; wrap(g, WHERE, m, e + 2 * k, a, 22 * k); g.globalAlpha = 1;
    label("System", x, y, 18 * k); bodoni(47 * k); g.fillText("F.O.R.G.E.", x - 1, y + 47 * k); g.fillStyle = red; bodoni(17.5 * k, true, true); const t = wrap(g, TITLE, x, y + 74 * k, b, 21.5 * k); g.fillStyle = soot; plain(15.6 * k); wrap(g, BUILT, x, t + 8 * k, b, 22 * k);
    g.strokeStyle = "rgba(43, 12, 8, .32)"; g.beginPath(); g.moveTo(x - m * 0.38, y - 14 * k); g.lineTo(x - m * 0.38, h - m - 72 * k); g.stroke();
  }
  const fy = h - (tall ? 40 * k : m + 20 * k), fw = tall ? (w - m * 2) / 3 : (w - m * 2) * 0.235;
  rule(fy - (tall ? 28 : 42) * k);
  FACTS.forEach(([a, b], i) => { const x = m + fw * i; g.fillStyle = red; bodoni((tall ? 20 : 32) * k, false, true); g.fillText(a, x, fy); g.fillStyle = soot; plain((tall ? 10.6 : 13.6) * k); wrap(g, b, x, fy + (tall ? 14 : 21) * k, fw - 8, 12 * k); });
}

/**
 * Everyone at work on the case. Four models read a print each, I sign it off, and behind each model
 * comes the method that finds the evidence. The last two are on the case file itself.
 */
const HANDS = [["Sentence-BERT", "#1d6156"], ["EfficientNet", "#a8285a"], ["CNN-BiLSTM", "#b3601a"], ["RetinaFace", "#3f4a78"], ["Ashish", "#1c120d"],
  ["Stylometry", "#2f7d5b"], ["Grad-CAM", "#c2413a"], ["LFCC", "#8a5a12"], ["Temporal", "#5a4a94"], ["SHAP", "#8e1d24"], ["Report", "#37546b"]];
/** F.O.R.G.E.'s own line, a word at a time as each part of it happens. */
const MOTTO = ["Detect.", "Explain.", "Authenticate."];

/**
 * Where I've worked, told as a case in the darkroom behind the shop, on one screen. Ink lands on a
 * sheet and spreads until it reads as the job. Four pieces of evidence drop on to the line, each
 * model takes one, marks what gives it away and stamps it, and I sign the file. The job is
 * readable within the first second or so; the rest carries on beside it.
 */
export default function About() {
  const root = useRef<HTMLElement>(null);
  const [lit, setLit] = useState(-1), [seen, setSeen] = useState(0), [act, setAct] = useState(0);

  useEffect(() => {
    const el = root.current!, stage = el.querySelector<HTMLElement>(".dk-stage")!, cv = el.querySelector<HTMLCanvasElement>(".dk-paper")!;
    const file = el.querySelector<HTMLElement>(".dk-sheet")!, kinds = Array.from(el.querySelectorAll<HTMLElement>(".dk-kind")), hands = Array.from(el.querySelectorAll<HTMLElement>(".dk-hand")), sign = el.querySelector<HTMLElement>(".dk-sign")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, look = { dev: 0, wet: 0.8 };
    let sheet: Sheet | null = null, off = false, tl: gsap.core.Timeline | null = null;
    const paint = () => sheet?.set(look.dev, look.wet, performance.now() / 1000);

    /** a point on something, in the stage's own pixels and ignoring whatever is animating it */
    const on = (e: HTMLElement, fx: number, fy: number) => {
      let x = e.offsetWidth * fx, y = e.offsetHeight * fy;
      for (let n: HTMLElement | null = e; n && n !== stage; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; }
      return { x, y };
    };
    const open = () => {
      tl?.kill();
      const small = innerWidth < 760, W = stage.clientWidth, H = stage.clientHeight, me = hands[4];
      look.dev = 0; look.wet = 0.8; setSeen(0); setAct(0);
      tl = gsap.timeline({ onUpdate: () => { if (tl!.time() < 3.4) paint(); } });
      tl.fromTo(file, { yPercent: 40, rotationX: 48, scale: 0.8, opacity: 0 }, { yPercent: 0, rotationX: 0, scale: 1, opacity: 1, duration: 0.9, ease: "power3.out" }, 0)
        // I put the first drop down, and it runs from there
        .fromTo(me, { ...on(file, 0.02, 1.05), opacity: 0 }, { ...on(file, 0.17, 0.2), opacity: 1, duration: 0.6, ease: "power3.out" }, 0.05)
        .to(look, { dev: 1, duration: 2.3, ease: "power1.out" }, 0.42)
        .to(look, { wet: 0, duration: 1.5, ease: "power1.inOut" }, 1.2)
        .to(me, { ...on(file, 0.93, small ? 0.94 : 0.8), duration: 1.5, ease: "power2.inOut" }, 1)
        .fromTo(kinds, { y: -46, opacity: 0, rotation: (i) => (i % 2 ? 16 : -14) }, { y: 0, opacity: 1, rotation: (i) => [-2.2, 1.6, 2.4, -1.4][i], duration: 1.3, ease: "elastic.out(1, .55)", stagger: 0.12 }, 0.7)
        .fromTo(sign, { clipPath: "inset(-30% 100% -30% 0%)" }, { clipPath: "inset(-30% 0% -30% 0%)", duration: 0.95, ease: "power1.inOut" }, 5.15)
        .call(() => setAct(1), undefined, 1.75);
      hands.slice(0, 4).forEach((c, i) => {
        const go = (fx: number, fy: number) => on(kinds[i], fx, fy), t = 1.7 + i * 0.32;
        tl!.fromTo(c, { x: i % 2 ? W + 40 : W * 0.55, y: i < 2 ? -60 : H + 40, opacity: 1 }, { ...go(0.16, 0.16), duration: 0.8, ease: "power3.out" }, t)
          // reads it line by line
          .to(c, { ...go(0.8, 0.24), duration: 0.4, ease: "sine.inOut" }, t + 0.8).to(c, { ...go(0.18, 0.4), duration: 0.34, ease: "sine.inOut" }, t + 1.2).to(c, { ...go([0.6, 0.72, 0.56, 0.5][i], [0.34, 0.4, 0.4, 0.42][i]), duration: 0.36, ease: "sine.inOut" }, t + 1.54)
          .call(() => { setSeen((s) => s | (1 << i)); sfx.cursor(i); }, undefined, t + 1.95)
          .to(c, { ...go(small ? 0.5 : 0.4, small ? 0.62 : 0.965), duration: 0.6, ease: "power2.inOut" }, t + 2.35);
        if (small) tl!.to(c, { opacity: 0, duration: 0.4 }, t + 2.9);
        // the second pair of hands gets there as the model finishes reading, and the mark goes on
        const d = hands[5 + i];
        tl!.fromTo(d, { x: i % 2 ? W + 60 : W * 0.46, y: i < 2 ? H * 0.5 : H + 50, opacity: 1 }, { ...go(0.2, 0.3), duration: 0.75, ease: "power3.out" }, t + 1.2)
          .to(d, { ...go(small ? 0.3 : 0.5, small ? 0.28 : 0.53), duration: 0.6, ease: "power2.inOut" }, t + 2.1);
        if (small) tl!.to(d, { opacity: 0, duration: 0.4 }, t + 3.1);
      });
      // and two more on the file: one behind the verdicts, one typing up the report
      const [shap, report] = hands.slice(9);
      tl.fromTo(shap, { x: W * 0.3, y: H + 40, opacity: 1 }, { ...on(file, small ? 0.62 : 0.24, 0.84), duration: 0.8, ease: "power3.out" }, 2.1)
        .to(shap, { ...on(file, small ? 0.8 : 0.555, small ? 0.9 : 0.785), duration: 0.7, ease: "sine.inOut" }, 3)
        .fromTo(report, { x: -90, y: H * 0.7, opacity: 1 }, { ...on(file, small ? 0.1 : 0.5, 0.56), duration: 0.8, ease: "power3.out" }, 2.4)
        .to(report, { ...on(file, small ? 0.6 : 0.8, small ? 0.62 : 0.6), duration: 0.5, ease: "sine.inOut" }, 3.3).to(report, { ...on(file, small ? 0.1 : 0.5, small ? 0.7 : 0.69), duration: 0.4, ease: "sine.inOut" }, 3.8)
        .to(report, { ...on(file, small ? 0.5 : 0.17, small ? 0.76 : 0.72), duration: 0.8, ease: "power2.inOut" }, 4.3);
      if (small) tl.to([shap, report], { opacity: 0, duration: 0.4 }, 5.3);
      const a = on(sign, 0, 0.55), b = on(sign, 1, 0.6);
      tl.call(() => setAct(2), undefined, 3.65).call(() => setAct(3), undefined, small ? 5 : 5.15);
      if (small) tl.to(me, { opacity: 0, duration: 0.4 }, 2.6);
      else tl.to(me, { ...a, duration: 0.5, ease: "power2.inOut" }, 4.6).to(me, { ...b, duration: 0.95, ease: "power1.inOut" }, 5.15).to(me, { x: b.x + 14, y: b.y + 12, duration: 0.4 }).call(() => sfx.bell(3), undefined, 6.1);
    };
    const shut = () => { tl?.kill(); tl = gsap.timeline().to([file, ...kinds, ...hands], { opacity: 0, duration: 0.3 }); };

    const undo: (() => void)[] = [];
    Promise.all(['40px "Bodoni"', '20px "Bodoni Text"', 'italic 20px "Bodoni Text"', '16px "Bricolage"'].map((f) => document.fonts.load(f))).then(() => {
      if (off) return;
      sheet = makeSheet(cv, write); if (still) { look.dev = 1; look.wet = 0; } sheet?.redraw(); paint();
      let was = stage.clientWidth;
      const ro = new ResizeObserver(() => {
        if (Math.abs(stage.clientWidth - was) < 2) return;
        // the arrows were sent to places that have moved, so go straight to the end
        was = stage.clientWidth; if (tl && tl.progress() > 0) tl.progress(1); hands.forEach((c) => { c.style.opacity = "0"; }); sheet?.redraw();
      });
      ro.observe(stage); undo.push(() => ro.disconnect());
    });
    if (still) { gsap.set(hands, { opacity: 0 }); queueMicrotask(() => { setSeen(15); setAct(3); }); }
    const st = still ? null : ScrollTrigger.create({ trigger: el, start: "top 62%", onEnter: open, onLeaveBack: shut });
    // a finger in the tray
    let last = 0;
    const dip = (e: PointerEvent) => { const now = performance.now(); if (still || look.dev < 1 || look.wet > 0 || (e.type === "pointermove" && now - last < 170)) return; last = now; const b = cv.getBoundingClientRect(); sheet?.touch((e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height); };
    cv.addEventListener("pointermove", dip, { passive: true }); cv.addEventListener("pointerdown", dip, { passive: true });
    // the camera walks along the bench; the lamp is off at the door and the next room is already red
    const room = el.querySelector<HTMLElement>(".dk-room")!;
    const tw = [
      gsap.fromTo(room, { xPercent: 0 }, { xPercent: () => -100 * (1 - innerWidth / room.offsetWidth), ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.3, invalidateOnRefresh: true } }),
      gsap.fromTo(".dk-dark", { opacity: 1 }, { opacity: 0, ease: "none", scrollTrigger: { trigger: el, start: "top 88%", end: "top 30%", scrub: 0.2 } }),
      gsap.fromTo(".dk-out", { opacity: 0 }, { opacity: 1, ease: "none", scrollTrigger: { trigger: el, start: "bottom 138%", end: "bottom 108%", scrub: 0.2 } }),
    ];
    return () => {
      off = true; undo.forEach((f) => f()); st?.kill(); tl?.kill(); tw.forEach((t) => { t.scrollTrigger?.kill(); t.kill(); }); sheet?.end();
      cv.removeEventListener("pointermove", dip); cv.removeEventListener("pointerdown", dip);
    };
  }, []);

  return (
    <section ref={root} className="about dk" id="about" data-land="0.14">
      <div className="dk-stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="dk-room" src="/shop/darkroom.webp" alt="" loading="lazy" decoding="async" />
        <i className="dk-glow" aria-hidden />
        <h2 className="dk-h display">Where I&apos;ve <span className="serif">worked</span></h2>
        <p className="dk-say">{act === 0 ? <span aria-hidden>Evidence received.</span> : MOTTO.slice(0, act).map((w) => <span key={w}>{w} </span>)}</p>
        <div className="dk-sheet">
          <canvas className="dk-paper" aria-hidden />
          <span className="dk-sign" aria-hidden>Ashish Ranjan</span>
          <div className="sr-only">
            <h3>{ROLE}</h3><p>{ORG}, {WHEN}</p><p>{TASK} {WHERE}</p>
            <h3>F.O.R.G.E.</h3><p>{TITLE}</p><p>{BUILT}</p>
            <ul>{FACTS.map(([a, b]) => <li key={a}>{a} {b}</li>)}</ul>
          </div>
        </div>
        <ul className="dk-line" aria-label="The evidence F.O.R.G.E. examines" onPointerLeave={() => setLit(-1)}>
          {KINDS.map((k, i) => (
            <li className={`dk-kind${lit === i ? " lit" : ""}${(seen >> i) & 1 ? " seen" : ""}`} key={k.name} onPointerEnter={() => { setLit(i); sfx.hover(); }}>
              <i className="dk-peg" aria-hidden />
              <svg viewBox="0 0 120 120" aria-hidden><g className="why">{k.why}</g>{k.art}</svg>
              <em className="dk-stamp" aria-hidden>Generated</em>
              <b>{k.name}<small aria-hidden>Exhibit {"ABCD"[i]}</small></b><span className="dk-cap"><span>{k.by}</span><em>{k.tell}</em></span>
            </li>
          ))}
        </ul>
        {HANDS.map(([name, col]) => (
          <div className="dk-hand" key={name} aria-hidden>
            <svg width="22" height="22" viewBox="0 0 22 22"><path d="M2 2 19 9l-8 2-3 8Z" fill={col} stroke="#ffe9d2" strokeWidth="1.5" strokeLinejoin="round" /></svg><span style={{ background: col }}>{name}</span>
          </div>
        ))}
        <svg width="0" height="0" aria-hidden><radialGradient id="dk-heat"><stop offset="0" stopColor="#ffe27a" /><stop offset=".3" stopColor="#ff9a2e" stopOpacity=".95" /><stop offset=".62" stopColor="#e0281e" stopOpacity=".7" /><stop offset="1" stopColor="#8e1d24" stopOpacity="0" /></radialGradient></svg>
        <i className="dk-dark" aria-hidden /><i className="dk-out" aria-hidden />
      </div>
    </section>
  );
}
