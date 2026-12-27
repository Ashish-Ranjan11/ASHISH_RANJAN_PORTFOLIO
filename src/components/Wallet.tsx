"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CONTACT } from "@/data/projects";
import { sfx } from "@/lib/audio";
import AppIcon, { type App } from "./AppIcon";
import Thread, { type Yarn } from "./Thread";

gsap.registerPlugin(ScrollTrigger);

// silk from React Bits behind the wallet, dyed bottle green so the leather and the gold stand out
const Silk = dynamic(() => import("./rb/Silk"), { ssr: false });

type Card = { key: App; label: string; line: string; href: string; finish: string; external?: boolean };

const CARDS: Card[] = [
  { key: "email", label: "Email", line: CONTACT.email, href: `mailto:${CONTACT.email}`, finish: "email" },
  { key: "linkedin", label: "LinkedIn", line: "in/ashish-ranjan", href: CONTACT.linkedin, finish: "linkedin", external: true },
  { key: "github", label: "GitHub", line: "@Ashish-Ranjan11", href: CONTACT.github, finish: "github", external: true },
  { key: "resume", label: "Resume", line: "one page · PDF", href: CONTACT.resume, finish: "resume", external: true },
];

// a little overshoot, like a card snapping out of a tight pocket
const backOut = (t: number) => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

/** petals that blew in from the shop front and came down on the silk: x, y, size, turn, seconds */
const PETALS = [[27, 31, 18, 130, 9], [70, 86, 16, 80, 8], [78, 60, 13, 250, 8]];

/**
 * Get in touch, as a wallet. Green silk rises over the reading table like something poured, and
 * closes over it. What it's about is lying there: a badly knotted gold thread. It comes undone,
 * runs across the cloth and sews it full of leaves, flowers and a swallow, while the wallet tips
 * up where the knot was and four pieces of stationery spring out and fan open. With a mouse the wallet
 * leans towards the pointer and each card catches the light. Every card is a real link.
 */
export default function Wallet() {
  const root = useRef<HTMLElement>(null);
  const pour = useRef({ top: 0.9, slop: 0.012 });
  const yarn = useRef<Yarn | null>(null);
  const [copied, setCopied] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".wl-card"));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = cards.length, small = matchMedia("(max-width: 900px)"), touch = matchMedia("(pointer: coarse)").matches;
    const wallet = el.querySelector<HTMLElement>(".wl-tilt")!;
    const set = (p: number) => {
      const up = 1 - Math.pow(1 - Math.min(1, p * 2.6), 3);
      wallet.style.transform = `translate3d(0, ${((1 - up) * 90).toFixed(1)}px, 0) rotateX(${((1 - up) * 46).toFixed(2)}deg)`;
      cards.forEach((c, i) => {
        const t = Math.max(0, Math.min(1, (p * 1.4 - i * 0.17) / 0.5));
        const e = t <= 0 ? 0 : backOut(t);
        const fan = Math.min(1, e) * (i - (n - 1) / 2), [dx, di, up, deg] = small.matches ? [45, 9, 98, 9] : [146, 15, 142, 7];
        c.style.transform = `translate3d(${(fan * dx).toFixed(2)}px, ${(-i * di - e * up).toFixed(2)}px, 0) rotate(${(fan * deg).toFixed(3)}deg)`;
        // the foil drifts as the cards rise; phones keep a still sheen, since moving it repaints every card
        if (!touch) c.style.setProperty("--sheen", (p * 100 + i * 18).toFixed(1));
      });
    };
    // it plays by itself once the silk has closed over the table, so a flick of the thumb can't skip it
    const letters = Array.from(el.querySelectorAll<HTMLElement>(".wl-c")), at = { p: 0, loose: 0, sewn: 0 };
    const rise = gsap.timeline({ paused: true })
      .from(letters, { yPercent: 95, rotation: (k) => (k % 2 ? 14 : -12), scaleY: 1.7, opacity: 0, duration: 1.25, ease: "elastic.out(1, .62)", stagger: 0.035 }, 0)
      // someone finds the end and pulls
      .to(at, { loose: 1, duration: 3.1, ease: "sine.inOut", onUpdate: () => yarn.current?.loose(at.loose) }, 0.55)
      .to(at, { p: 1, duration: 2.8, ease: "sine.out", onUpdate: () => set(at.p) }, 1.65)
      .to(at, { sewn: 1, duration: 3.4, ease: "none", onUpdate: () => yarn.current?.sewn(at.sewn) }, 2.1)
      .from(el.querySelectorAll(".wl-left, .wl-right"), { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.14 }, 2.5);
    set(0);
    if (still) { rise.progress(1); yarn.current?.loose(1); yarn.current?.sewn(1); }
    const st = still ? null : ScrollTrigger.create({ trigger: el, start: "top 24%", onEnter: () => { rise.timeScale(1).play(); sfx.whoosh(); }, onLeaveBack: () => rise.timeScale(3.4).reverse() });
    // the faster it's pulled up, the more it slops
    const splash = still ? null : ScrollTrigger.create({ trigger: el, start: "top 126%", end: "top top", onUpdate: (s) => { const v = Math.min(1, Math.abs(s.getVelocity()) / 2600); gsap.to(pour.current, { slop: 0.012 + v * 0.05, duration: 0.25, overwrite: true, onComplete: () => { gsap.to(pour.current, { slop: 0.012, duration: 1.8, ease: "sine.out", overwrite: true }); } }); } });

    // pointer tilt, mouse only
    const offs: (() => void)[] = [];
    if (matchMedia("(pointer: fine)").matches && !still) {
      const lean = el.querySelector<HTMLElement>(".wl-lean")!, stage = el.querySelector<HTMLElement>(".wl-stage")!;
      const look = (ev: PointerEvent) => { lean.style.transform = `rotateY(${((ev.clientX / innerWidth - 0.5) * 13).toFixed(2)}deg) rotateX(${((0.5 - ev.clientY / innerHeight) * 9).toFixed(2)}deg)`; };
      stage.addEventListener("pointermove", look, { passive: true });
      offs.push(() => stage.removeEventListener("pointermove", look));
      cards.forEach((c) => {
        const a = c.querySelector<HTMLElement>("a")!;
        const move = (ev: PointerEvent) => {
          const r = a.getBoundingClientRect();
          const x = (ev.clientX - r.left) / r.width - 0.5, y = (ev.clientY - r.top) / r.height - 0.5;
          a.style.setProperty("--rx", (-y * 14).toFixed(2) + "deg");
          a.style.setProperty("--ry", (x * 18).toFixed(2) + "deg");
          a.style.setProperty("--mx", ((x + 0.5) * 100).toFixed(1) + "%");
          a.style.setProperty("--my", ((y + 0.5) * 100).toFixed(1) + "%");
        };
        const leave = () => { a.style.setProperty("--rx", "0deg"); a.style.setProperty("--ry", "0deg"); };
        a.addEventListener("pointermove", move);
        a.addEventListener("pointerleave", leave);
        offs.push(() => { a.removeEventListener("pointermove", move); a.removeEventListener("pointerleave", leave); });
      });
    }

    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { rootMargin: "40% 0px" });
    io.observe(el);
    return () => { st?.kill(); splash?.kill(); rise.kill(); io.disconnect(); offs.forEach((f) => f()); };
  }, []);

  const copy = async () => {
    try { await navigator.clipboard.writeText(CONTACT.email); } catch {}
    setCopied(true); sfx.bell(2); setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section className={`wl lb${live ? "" : " is-away"}`} ref={root} id="connect">
      <div className="wl-stage">
        <div className="wl-silk" aria-hidden>
          <Silk color="#0f4a3e" sheenColor="#7fd9ad" speed={1.8} scale={1.2} sheen={0.4} depth={0.42} glow={0.2} noiseIntensity={0.5} paused={!live} dpr={0.5} intro={false} pour={pour} />
        </div>
        {PETALS.map(([x, y, size, r, t], i) => <i key={i} className="wl-petal" aria-hidden style={{ "--x": `${x}%`, "--y": `${y}%`, "--s": `${size}px`, "--r": `${r}deg`, "--t": `${t}s`, "--d": `${-i * 1.7}s` } as CSSProperties} />)}
        <h2 className="wl-h display" aria-label="Bring me your knots.">{["Bring", "me", "your", "knots."].map((w, i) => <span key={w} aria-hidden>{i > 0 && " "}<span className="wl-w">{[...w].map((c, k) => <span className="wl-c" key={k}>{c}</span>)}</span></span>)}</h2>
        <Thread yarnRef={yarn} />

        <div className="wl-left">
          <p className="wl-lead">Tell me about it.</p>
          <p className="wl-p">Hiring an intern, running a lab, or stuck with a model that only works in your notebook? Pull a card.</p>
        </div>
        <div className="wl-right">
          <button type="button" className="wl-copy-btn lg" onClick={copy} onMouseEnter={() => sfx.hover()}>
            {copied ? "copied to clipboard ✓" : `${CONTACT.email} · copy`}
          </button>
        </div>

        <div className="wl-wallet"><div className="wl-tilt"><div className="wl-lean">
          <div className="wl-back" aria-hidden />
          <ul className="wl-cards">
            {CARDS.map((c, i) => (
              <li key={c.key} className={`wl-card f-${c.finish}`} style={{ "--i": i } as CSSProperties}>
                <a href={c.href} target={c.external ? "_blank" : undefined} rel={c.external ? "noreferrer" : undefined}
                  onMouseEnter={() => sfx.hover()} onClick={() => sfx.click()} data-cursor="open">
                  <span className="wl-foil" aria-hidden />
                  <span className="wl-label">{c.label}</span>
                  <span className="wl-line">{c.line}</span>
                  <span className="wl-go"><AppIcon app={c.key} /></span>
                </a>
              </li>
            ))}
          </ul>
          <div className="wl-pocket" aria-hidden>
            <span className="wl-brand">Ashish Ranjan</span>
          </div>
        </div></div></div>
      </div>
    </section>
  );
}
