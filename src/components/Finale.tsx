"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CONTACT, PROJECTS } from "@/data/projects";
import Badge from "./Badge";
import FallingName from "./FallingName";
import ProjectRing from "./ProjectRing";
import Wallet from "./Wallet";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

const RESUME = CONTACT.resume;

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
 * 1 · Get in touch: contact cards sliding out of a glass wallet.
 * 2 · The footer: the ID badge, the index, every project gathering into a ring,
 *     and the name as letters that fall and pile up.
 */
export default function Finale() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const html = document.documentElement;
      ScrollTrigger.create({ trigger: ".ft-bar", start: "top bottom", onEnter: () => html.classList.add("at-end"), onLeaveBack: () => html.classList.remove("at-end") });
      // and the top-left name would print over the footer's own type
      ScrollTrigger.create({ trigger: ".ft", start: "top 70px", onEnter: () => html.classList.add("in-ft"), onLeaveBack: () => html.classList.remove("in-ft") });
    }, root);
    return () => { ctx.revert(); document.documentElement.classList.remove("at-end", "in-ft"); };
  }, []);

  return (
    <section ref={root} id="contact" className="finale">
      <Wallet />
      <ProjectRing />

      <footer className="ft">
        <div className="ft-inner">
          <div className="ftx-top">
            <p className="ft-statement">Designing intelligent systems that learn, adapt and solve real problems, <span className="ft-dim">turning data into experiences that matter.</span></p>
          </div>

          <div className="ftx-mid">
            <div className="ftx-badge">
              <Badge />
            </div>
            <div className="ftx-index">
              <div className="ft-cols ftx-cols">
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
              </div>
              <div className="ftx-now">
                <div className="mono ft-h">Now</div>
                <div className="ftx-now-row">
                  <div className="ft-now"><span className="ft-dot" /> <Clock /> <span className="dim">IST</span></div>
                  <div className="ft-now mono">27.18° N · 88.50° E</div>
                  <div className="ft-now">Currently exploring LLM agents, RAG &amp; LangGraph</div>
                </div>
              </div>
            </div>
          </div>

          <div className="ft-bar mono">
            <span>© 2026 ASHISH RANJAN. ALL RIGHTS RESERVED.</span>
            <span>open to internships &amp; research collaborations</span>
            <button onClick={() => { sfx.riser(); window.dispatchEvent(new Event("go-top")); }} onMouseEnter={() => sfx.hover()}>back to top ↑</button>
          </div>
          <FallingName />
        </div>
      </footer>
    </section>
  );
}
