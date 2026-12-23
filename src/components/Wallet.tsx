"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CONTACT } from "@/data/projects";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

type Card = { key: string; label: string; line: string; href: string; tone: string; ink: string; external?: boolean };

const CARDS: Card[] = [
  { key: "email", label: "Email", line: CONTACT.email, href: `mailto:${CONTACT.email}`, tone: "#d4ff3a", ink: "#0d0e08" },
  { key: "linkedin", label: "LinkedIn", line: "in/ashish-ranjan", href: CONTACT.linkedin, tone: "#3a63ff", ink: "#f4f2ee", external: true },
  { key: "github", label: "GitHub", line: "@Ashish-Ranjan11", href: CONTACT.github, tone: "#1c1c22", ink: "#f4f2ee", external: true },
  { key: "resume", label: "Resume", line: "one page · PDF", href: CONTACT.resume, tone: "#ff6b5e", ink: "#140806", external: true },
];

/**
 * Get in touch, as a wallet. Four cards sit tucked in a frosted pocket; as the section
 * scrolls they slide up out of it one after another and fan open. Each card is a real link.
 */
export default function Wallet() {
  const root = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".wl-card"));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = cards.length;
    const set = (p: number) => {
      cards.forEach((c, i) => {
        // each card gets its own slice of the scroll, overlapping the next a little
        const t = Math.max(0, Math.min(1, (p * 1.35 - i * 0.16) / 0.55));
        const e = 1 - Math.pow(1 - t, 3);
        const spread = i - (n - 1) / 2;
        c.style.setProperty("--up", e.toFixed(4));
        c.style.setProperty("--fan", (e * spread).toFixed(4));
      });
    };
    if (still) { set(1); return; }
    const st = ScrollTrigger.create({ trigger: el, start: "top 60%", end: "bottom bottom", scrub: 0.6, onUpdate: (s) => set(s.progress) });
    set(0);
    return () => st.kill();
  }, []);

  const copy = async () => {
    try { await navigator.clipboard.writeText(CONTACT.email); } catch {}
    setCopied(true); sfx.bell(2); setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section className="wl lb" ref={root} id="connect">
      <div className="wl-stage">
        <div className="wl-copy">
          <p className="wl-k">Get in touch</p>
          <h2 className="wl-h">Got a hard problem?<br /><span>Let&apos;s build it.</span></h2>
          <p className="wl-p">Internships, research collaborations, or a model that has to work outside a notebook. Pull a card.</p>
          <button type="button" className="wl-copy-btn" onClick={copy} onMouseEnter={() => sfx.hover()}>
            {copied ? "copied to clipboard ✓" : `${CONTACT.email} · copy`}
          </button>
        </div>

        <div className="wl-wallet">
          <div className="wl-back" aria-hidden />
          <ul className="wl-cards">
            {CARDS.map((c, i) => (
              <li key={c.key} className="wl-card" style={{ "--i": i, "--tone": c.tone, "--ink": c.ink } as CSSProperties}>
                <a href={c.href} target={c.external ? "_blank" : undefined} rel={c.external ? "noreferrer" : undefined}
                  onMouseEnter={() => sfx.hover()} onClick={() => sfx.click()} data-cursor="open">
                  <span className="wl-chip" aria-hidden />
                  <span className="wl-wave" aria-hidden>)))</span>
                  <span className="wl-label">{c.label}</span>
                  <span className="wl-line">{c.line}</span>
                  <span className="wl-go" aria-hidden>↗</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="wl-pocket" aria-hidden>
            <span className="wl-stitch" />
            <span className="wl-brand">ASHISH RANJAN</span>
          </div>
        </div>
      </div>
    </section>
  );
}
