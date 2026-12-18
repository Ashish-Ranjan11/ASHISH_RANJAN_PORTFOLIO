"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

/**
 * "Agentic build": as you scroll, four cursors assemble my Experience page from nothing.
 */
const CURSORS = [
  { id: "a1", name: "ashish", color: "#0c0b10" },
  { id: "a2", name: "agent · layout", color: "#2f3cff" },
  { id: "a3", name: "agent · copy", color: "#ff3d9a" },
  { id: "a4", name: "agent · code", color: "#ff5b1f" },
];

const HELLO = "Experience.";
const BIO =
  "AI Research & Development Intern at C-DAC, the Centre for Development of Advanced Computing under India's Ministry of Electronics & IT. Based at the Centre in NorthEast, IIT Guwahati Research Park, from May to July 2026, working on detecting AI-generated and manipulated media for the National Cyber Crime Reporting Portal.";
const EXP =
  "Designed and built F.O.R.G.E., an explainable multimodal deepfake-forensics platform for India's National Cyber Crime Reporting Portal: text, image, audio and video pipelines, FastAPI inference microservices, SHA-256 evidence integrity and SHAP / Grad-CAM explanations. 95%+ accuracy on a 60K+ cross-dataset.";

function Arrow({ color }: { color: string }) {
  return <svg width="22" height="22" viewBox="0 0 22 22"><path d="M2 2 L19 9 L11 11 L8 19 Z" fill={color} stroke="#f1ece1" strokeWidth="1.5" strokeLinejoin="round" /></svg>;
}

export default function About() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const typeInto = (sel: string, text: string) => {
        const el = root.current!.querySelector<HTMLElement>(sel)!;
        let last = 0, lastKey = 0;
        return {
          n: 0,
          onUpdate(this: gsap.core.Tween) {
            const k = Math.round((this.targets()[0] as { n: number }).n);
            if (k !== last) {
              el.textContent = text.slice(0, k);
              const now = performance.now();
              if (k > last && now - lastKey > 35) { sfx.key(); lastKey = now; }
              last = k;
            }
          },
        };
      };
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.6 },
      });
      // the browser window and the cursors arrive
      tl.fromTo(".ab-window", { y: 80, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 1 })
        .fromTo(".ab-cur", { left: (i) => ["-8%", "108%", "-8%", "108%"][i], top: (i) => ["92%", "86%", "12%", "8%"][i] }, { left: (i) => ["18%", "70%", "30%", "82%"][i], top: (i) => ["78%", "80%", "30%", "26%"][i], duration: 1, stagger: 0.12 }, "<0.3");
      // layout agent drops the monogram block
      tl.to("#a2", { left: "24%", top: "34%", duration: 0.8 }, "mono")
        .call(() => sfx.cursor(1), undefined, "mono+=0.8");
      // copy agent types the greeting
      const t1 = typeInto(".ab-hello", HELLO);
      tl.to("#a3", { left: "44%", top: "30%", duration: 0.6 }, "hello")
        .call(() => sfx.cursor(2), undefined, "hello+=0.6")
        .to(t1, { n: HELLO.length, duration: 1.4, ease: "none", onUpdate: t1.onUpdate }, "hello+=0.6")
        .to("#a3", { left: "66%", duration: 1.4, ease: "none" }, "hello+=0.6");
      // bio
      const t2 = typeInto(".ab-bio", BIO);
      tl.fromTo(".ab-bio-card", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6 }, "bio")
        .to("#a3", { left: "40%", top: "50%", duration: 0.5 }, "bio")
        .to(t2, { n: BIO.length, duration: 3, ease: "none", onUpdate: t2.onUpdate }, "bio+=0.4")
        .to("#a3", { left: "56%", top: "60%", duration: 3, ease: "none" }, "bio+=0.4");
      // layout agent drags in the experience card
      tl.to("#a2", { left: "100%", top: "70%", duration: 0.6 }, "exp")
        .fromTo(".ab-exp", { xPercent: 70, opacity: 0, rotate: 4 }, { xPercent: 0, opacity: 1, rotate: 0, duration: 1.2 }, "exp+=0.5")
        .to("#a2", { left: "78%", top: "64%", duration: 1.2 }, "exp+=0.5")
        .call(() => sfx.cursor(1), undefined, "exp+=1.7");
      const t3 = typeInto(".ab-exp-text", EXP);
      tl.to("#a4", { left: "80%", top: "72%", duration: 0.5 }, "exp2")
        .to(t3, { n: EXP.length, duration: 3, ease: "none", onUpdate: t3.onUpdate }, "exp2+=0.3")
        .to("#a4", { left: "92%", top: "86%", duration: 3, ease: "none" }, "exp2+=0.3");
      // chips pop in
      tl.fromTo(".ab-chip", { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, stagger: 0.15, duration: 0.5, ease: "back.out(2)" }, "chips")
        .to("#a1", { left: "30%", top: "88%", duration: 0.8 }, "chips");
      // ashish publishes
      tl.to("#a1", { left: "86%", top: "12%", duration: 0.9 }, "pub")
        .to(".ab-publish", { scale: 0.9, duration: 0.12, yoyo: true, repeat: 1 }, "pub+=0.9")
        .call(() => { sfx.cursor(0); sfx.bell(4); }, undefined, "pub+=0.95")
        .fromTo(".ab-live", { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.4 }, "pub+=1")
        .to(".ab-cur", { opacity: 0, duration: 0.6, stagger: 0.05 }, "pub+=1.6");
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="about" id="about">
      <div className="ab-stage">
        <div className="ab-head">
          <span className="mono dim">EXPERIENCE · BUILT LIVE BY AGENTS AS YOU SCROLL</span>
          <h2 className="display">WHERE <span className="serif">I&apos;ve</span> <span className="cond">WORKED</span></h2>
        </div>
        <div className="ab-window">
          <div className="ab-bar mono"><i /><i /><i /><span>ashishranjan.dev/experience</span><button className="ab-publish mono" tabIndex={-1}>publish</button><span className="ab-live mono">● live</span></div>
          <div className="ab-body">
            <div className="ab-top"><h3 className="ab-hello display" /></div>
            <div className="ab-bio-card"><div className="mono ab-label">THE ROLE · C-DAC INDIA (MeitY) · MAY – JUL 2026</div><p className="ab-bio" /></div>
            <div className="ab-exp">
              <div className="mono ab-label">WHAT I BUILT THERE</div>
              <h4 className="display">F.O.R.G.E.</h4>
              <div className="serif ab-org">Explainable multimodal deepfake forensics</div>
              <div className="mono dim ab-when">text · image · audio pipelines · video in development</div>
              <p className="ab-exp-text" />
            </div>
            <div className="ab-chips">
              <span className="ab-chip mono">95%+ accuracy · 60K+ media</span>
              <span className="ab-chip mono">PyTorch · FastAPI · SHAP · Grad-CAM</span>
              <span className="ab-chip mono">SHA-256 evidence integrity</span>
            </div>
          </div>
        </div>
        {CURSORS.map((c) => (
          <div key={c.id} id={c.id} className="ab-cur">
            <Arrow color={c.color} />
            <span className="tag mono" style={{ background: c.color }}>{c.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
