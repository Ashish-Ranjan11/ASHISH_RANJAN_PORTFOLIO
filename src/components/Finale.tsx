"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CONTACT, PROJECTS } from "@/data/projects";
import Orbit from "./Orbit";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

const RESUME = CONTACT.resume;
const GITHUB = "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12";

function Clock() {
  const [t, setT] = useState("");
  useEffect(() => {
    const f = () => setT(new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    f(); const id = setInterval(f, 1000); return () => clearInterval(id);
  }, []);
  return <>{t}</>;
}

const go = (sel: string) => { sfx.click(); window.dispatchEvent(new CustomEvent("go-to", { detail: sel })); };

/**
 * Closing sequence.
 * 1 · LET'S [colour field] BUILD: a moving colour field opens to fill the screen,
 *     and a frosted "get in touch" panel rises over it.
 * 2 · The footer: index, projects, contacts, local time, and the name cut by the edge.
 */
export default function Finale() {
  const root = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: ".lb", start: "top top", end: "bottom bottom", scrub: 0.7 } });
      tl.fromTo(".lb-l", { xPercent: -40, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.5 })
        .fromTo(".lb-r", { xPercent: 40, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.5 }, "<")
        .fromTo(".lb-media", { width: "34vw", height: "22vw", borderRadius: 18 }, { width: "34vw", height: "22vw", duration: 0.2 })
        .to(".lb-l", { xPercent: -220, opacity: 0, duration: 0.55, ease: "power2.in" }, "zoom")
        .to(".lb-r", { xPercent: 220, opacity: 0, duration: 0.55, ease: "power2.in" }, "zoom")
        .to(".lb-media", { width: "100vw", height: "100vh", borderRadius: 0, duration: 1, ease: "power2.inOut" }, "zoom+=0.25")
        .to(".lb-media", { filter: "brightness(.55) saturate(1.2)", duration: 0.6 }, "-=0.2")
        .fromTo(".lb-panel", { y: 80, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: "expo.out" }, "-=0.3")
        .to({}, { duration: 0.4 });
      gsap.fromTo(".ft-inner", { yPercent: -20 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: ".ft", start: "top bottom", end: "top top", scrub: true } });
      gsap.fromTo(".ft-letter", { yPercent: 105 }, { yPercent: 0, stagger: 0.05, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: ".ft-name", start: "top 98%", toggleActions: "play none none reverse" } });
    }, root);
    return () => ctx.revert();
  }, []);
  const copy = async () => {
    try { await navigator.clipboard.writeText(CONTACT.email); } catch {}
    setCopied(true); sfx.bell(2); setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section ref={root} id="contact" className="finale">
      <div className="lb">
        <div className="lb-stage">
          <div className="lb-media" aria-hidden>
            <div className="lb-blob b1" /><div className="lb-blob b2" /><div className="lb-blob b3" /><div className="lb-grain" />
          </div>
          <div className="lb-words display"><span className="lb-l serif">let&apos;s</span><span className="lb-r">BUILD</span></div>
          <div className="lb-panel">
            <div className="mono lb-k">GET IN TOUCH</div>
            <h3 className="display lb-h">Got a hard problem? <span className="serif">Let&apos;s build it together.</span></h3>
            <p className="lb-p">Internships, research collaborations, or a model that has to work outside a notebook: send me the problem and I&apos;ll reply with how I&apos;d approach it.</p>
            <div className="lb-links">
              <a href={`mailto:${CONTACT.email}`} className="lb-link" onMouseEnter={() => sfx.hover()} onClick={() => sfx.click()} data-cursor="open">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M3 6.5l9 6.5 9-6.5" /></svg><span>Email</span>
              </a>
              <a href={CONTACT.linkedin} target="_blank" rel="noreferrer" className="lb-link" onMouseEnter={() => sfx.hover()} onClick={() => sfx.click()} data-cursor="open">
                <svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="4" fill="currentColor" /><text x="12" y="17.5" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#0c0b10" fontFamily="Archivo, sans-serif">in</text></svg><span>LinkedIn</span>
              </a>
              <a href={CONTACT.github} target="_blank" rel="noreferrer" className="lb-link" onMouseEnter={() => sfx.hover()} onClick={() => sfx.click()} data-cursor="open">
                <svg viewBox="0 0 24 24"><path d={GITHUB} fill="currentColor" /></svg><span>GitHub</span>
              </a>
              <a href={RESUME} target="_blank" rel="noreferrer" className="lb-link primary" onMouseEnter={() => sfx.hover()} onClick={() => sfx.click()} data-cursor="open">
                <svg viewBox="0 0 24 24"><path d="M6 2h9l5 5v15H6z M15 2v5h5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M9 12h8M9 15.5h8M9 19h5" stroke="currentColor" strokeWidth="1.8" /></svg><span>Resume</span>
              </a>
            </div>
            <button className="mono lb-copy" onClick={copy} onMouseEnter={() => sfx.hover()}>{copied ? "copied ✓" : CONTACT.email + " · copy"}</button>
          </div>
        </div>
      </div>

      <footer className="ft">
        <div className="ft-inner">
          <div className="ft-top">
            <p className="serif ft-statement">Designing intelligent systems that learn, adapt and solve real problems, <span className="ft-dim">turning data into experiences that matter.</span></p>
            <a className="ft-cta display" href={`mailto:${CONTACT.email}`} onMouseEnter={() => sfx.hover()} onClick={() => sfx.click()} data-cursor="open">say hello <span>↗</span></a>
          </div>
          <Orbit />
          <div className="ft-cols">
            <div><div className="mono ft-h">Index</div>
              {[["Work", ".work-intro"], ["Experience", ".about"], ["Stack", ".sec-stack"], ["Beyond the code", ".beyond"], ["Contact", ".lb"]].map(([l, s]) => (
                <button key={l} className="ft-a" onClick={() => go(s)} onMouseEnter={() => sfx.hover()}>{l}</button>
              ))}
            </div>
            <div><div className="mono ft-h">Projects</div>
              {PROJECTS.map((p) => <a key={p.id} className="ft-a" href={`#case-${p.id}`} onMouseEnter={() => sfx.hover()} onClick={() => sfx.open()}>{p.title}</a>)}
            </div>
            <div><div className="mono ft-h">Elsewhere</div>
              <a className="ft-a" href={`mailto:${CONTACT.email}`}>Email</a>
              <a className="ft-a" href={CONTACT.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
              <a className="ft-a" href={CONTACT.github} target="_blank" rel="noreferrer">GitHub ↗</a>
              <a className="ft-a" href={RESUME} target="_blank" rel="noreferrer">Resume ↗</a>
            </div>
            <div><div className="mono ft-h">Now</div>
              <div className="ft-now"><span className="ft-dot" /> <Clock /> <span className="dim">IST</span></div>
              <div className="ft-now mono">27.18° N · 88.50° E</div>
              <div className="ft-now">Currently exploring LLM agents, RAG &amp; LangGraph</div>
            </div>
          </div>
          <div className="ft-bar mono">
            <span>© 2026 ASHISH RANJAN. ALL RIGHTS RESERVED.</span>
            <span>open to internships &amp; research collaborations</span>
            <button onClick={() => { sfx.riser(); window.dispatchEvent(new Event("go-top")); }} onMouseEnter={() => sfx.hover()}>back to top ↑</button>
          </div>
          <div className="ft-name display" aria-label="Ashish Ranjan">
            {"ASHISH RANJAN".split("").map((c, i) => <span key={i} className="ft-clip"><span className="ft-letter">{c === " " ? "\u00a0" : c}</span></span>)}
          </div>
        </div>
      </footer>
    </section>
  );
}
