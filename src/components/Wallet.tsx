"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CONTACT } from "@/data/projects";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

// silk from React Bits behind the wallet, dyed the brown of the leather
const Silk = dynamic(() => import("./rb/Silk"), { ssr: false });

type Card = { key: string; label: string; line: string; href: string; finish: string; external?: boolean };

const CARDS: Card[] = [
  { key: "email", label: "Email", line: CONTACT.email, href: `mailto:${CONTACT.email}`, finish: "email" },
  { key: "linkedin", label: "LinkedIn", line: "in/ashish-ranjan", href: CONTACT.linkedin, finish: "linkedin", external: true },
  { key: "github", label: "GitHub", line: "@Ashish-Ranjan11", href: CONTACT.github, finish: "github", external: true },
  { key: "resume", label: "Resume", line: "one page · PDF", href: CONTACT.resume, finish: "resume", external: true },
];

// a little overshoot, like a card snapping out of a tight pocket
const backOut = (t: number) => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

/**
 * Get in touch, as a wallet. Four cards, each its own stock, sit in a stitched leather pocket; as the
 * section scrolls they spring out one after another and fan open. With a mouse each card
 * tilts towards the pointer and its foil catches the light. Every card is a real link.
 */
export default function Wallet() {
  const root = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".wl-card"));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = cards.length, small = matchMedia("(max-width: 900px)"), touch = matchMedia("(pointer: coarse)").matches;
    const set = (p: number) => {
      cards.forEach((c, i) => {
        const t = Math.max(0, Math.min(1, (p * 1.4 - i * 0.17) / 0.5));
        const e = t <= 0 ? 0 : backOut(t);
        const fan = Math.min(1, e) * (i - (n - 1) / 2), [dx, di, up, deg] = small.matches ? [36, 12, 98, 9] : [108, 15, 142, 7];
        c.style.transform = `translate3d(${(fan * dx).toFixed(2)}px, ${(-i * di - e * up).toFixed(2)}px, 0) rotate(${(fan * deg).toFixed(3)}deg)`;
        // the foil drifts as the cards rise; phones keep a still sheen, since moving it repaints every card
        if (!touch) c.style.setProperty("--sheen", (p * 100 + i * 18).toFixed(1));
      });
    };
    if (still) set(1);
    const st = still ? null : ScrollTrigger.create({ trigger: el, start: "top 24%", end: "bottom bottom", scrub: 0.5, onUpdate: (s) => set(s.progress) });
    if (!still) set(0);

    // pointer tilt, mouse only
    const offs: (() => void)[] = [];
    if (matchMedia("(pointer: fine)").matches && !still) {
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

    // on a phone the silk behind is drawn once and left; the cards need the time more
    let rest = 0;
    const io = new IntersectionObserver(([e]) => { clearTimeout(rest); setLive(e.isIntersecting); if (touch && e.isIntersecting) rest = window.setTimeout(() => setLive(false), 900); }, { rootMargin: "100px 0px" });
    io.observe(el);
    return () => { st?.kill(); clearTimeout(rest); io.disconnect(); offs.forEach((f) => f()); };
  }, []);

  const copy = async () => {
    try { await navigator.clipboard.writeText(CONTACT.email); } catch {}
    setCopied(true); sfx.bell(2); setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section className="wl lb" ref={root} id="connect">
      <div className="wl-stage">
        <div className="wl-silk" aria-hidden>
          <Silk color="#3a1c10" sheenColor="#ffb066" speed={2.2} scale={1.1} sheen={0.55} depth={0.6} glow={0.25} noiseIntensity={1} paused={!live} dpr={1} />
        </div>

        <div className="wl-copy">
          <p className="wl-k mono">Get in touch</p>
          <h2 className="wl-h display">Got a hard<br />problem? <span className="serif">Tell me about it.</span></h2>
          <p className="wl-p">Hiring an intern, running a lab, or stuck with a model that only works in your notebook? Pull a card.</p>
          <button type="button" className="wl-copy-btn lg" onClick={copy} onMouseEnter={() => sfx.hover()}>
            {copied ? "copied to clipboard ✓" : `${CONTACT.email} · copy`}
          </button>
        </div>

        <div className="wl-wallet">
          <div className="wl-back" aria-hidden />
          <ul className="wl-cards">
            {CARDS.map((c, i) => (
              <li key={c.key} className={`wl-card f-${c.finish}`} style={{ "--i": i } as CSSProperties}>
                <a href={c.href} target={c.external ? "_blank" : undefined} rel={c.external ? "noreferrer" : undefined}
                  onMouseEnter={() => sfx.hover()} onClick={() => sfx.click()} data-cursor="open">
                  <span className="wl-foil" aria-hidden />
                  <span className="wl-chip" aria-hidden />
                  <span className="wl-wave" aria-hidden>
                    <svg viewBox="0 0 24 24"><path d="M8.5 7.5a6 6 0 0 1 0 9M12 5a9.5 9.5 0 0 1 0 14M15.5 2.5a13 13 0 0 1 0 19" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                  </span>
                  <span className="wl-label">{c.label}</span>
                  <span className="wl-line">{c.line}</span>
                  <span className="wl-go" aria-hidden>↗</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="wl-pocket" aria-hidden>
            <span className="wl-brand">Ashish Ranjan</span>
          </div>
        </div>
      </div>
    </section>
  );
}
