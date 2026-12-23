"use client";
import { PROJECTS } from "@/data/projects";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/** Kinetic statement: words light up as you scroll, with tiny live "media" pills inline. */
// ~word = serif italic · ^word = condensed · *word = pink
const LINES: (string | { pill: string })[][] = [
  ["I'M", "~Ashish", "RANJAN.", { pill: "wave" }],
  ["A", "^CSE", "UNDERGRAD", "AT", "~SMIT,"],
  ["IN", "THE", "~hills", { pill: "hills" }, "OF", "*EAST", "*SIKKIM."],
  ["I", "BUILD", "~models", "THAT", { pill: "heat" }],
  ["^SHOW", "THEIR", "~work,"],
  ["AND", "*SOFTWARE", "PEOPLE", "CAN", "~trust.", { pill: "arrow" }],
];
const cls = (w: string) => (w[0] === "~" ? "serif" : w[0] === "^" ? "cond" : w[0] === "*" ? "pink" : "");
const txt = (w: string) => (/^[~^*]/.test(w) ? w.slice(1) : w);

export function Statement() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(".st-w", { opacity: 0.12, filter: "blur(6px)" }, {
        opacity: 1, filter: "blur(0px)", stagger: 0.1, ease: "none",
        scrollTrigger: { trigger: root.current, start: "top 70%", end: "bottom 60%", scrub: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <section className="statement" ref={root}>
      <div className="mono dim st-k">INTRODUCTION</div>
      {LINES.map((l, i) => (
        <p key={i} className="display st-line">
          {l.map((w, j) => typeof w === "string"
            ? <span key={j} className={`st-w ${cls(w)}`}>{txt(w)} </span>
            : <span key={j} className={`st-w pill pill-${w.pill}`}>{w.pill === "arrow" ? "↘" : ""}</span>)}
        </p>
      ))}
    </section>
  );
}

/** The push into the work: the title assembles, then the camera dives through it. */
export function WorkIntro() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    // zoom straight through the counter of the O in WORK
    const origin = () => {
      const t = root.current!.querySelector<HTMLElement>(".wi-title")!, o = root.current!.querySelector<HTMLElement>(".wi-o")!;
      const tw = t.offsetWidth, th = t.offsetHeight;
      let x = o.offsetLeft + o.offsetWidth / 2, y = o.offsetTop + o.offsetHeight * 0.52;
      for (let e = o.offsetParent as HTMLElement | null; e && e !== t; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; }
      return `${(x / tw) * 100}% ${(y / th) * 100}%`;
    };
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true } });
      tl.fromTo(".wi-a", { xPercent: -120 }, { xPercent: 0, duration: 1, ease: "power3.out" })
        .fromTo(".wi-b", { xPercent: 120 }, { xPercent: 0, duration: 1, ease: "power3.out" }, "<")
        .fromTo(".wi-sub", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6 }, "-=0.4")
        .fromTo(".wi-marquee", { xPercent: 0 }, { xPercent: -45, duration: 2.4, ease: "none" }, 0)
        .to(".wi-title", { scale: 90, duration: 1.6, ease: "power3.in", transformOrigin: () => origin() }, "+=0.3")
        .to(".wi-sub, .wi-marquee, .wi-k", { opacity: 0, duration: 0.4 }, "<")
        .to(".wi-stage", { backgroundColor: "#05060f", duration: 0.6 }, "-=0.6");
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    // go-to links land here: the title has formed, the dive hasn't started
    <section className="work-intro" ref={root} data-land="0.42">
      <div className="wi-stage">
        <div className="mono wi-k">SELECTED WORK · 2024 — PRESENT · ({String(PROJECTS.length).padStart(2, "0")})</div>
        <h2 className="display wi-title"><span className="wi-a">SELECTED</span><br /><span className="wi-b"><span className="serif">the</span> W<span className="wi-o">O</span>RK</span></h2>
        <p className="serif wi-sub">Open any screen for the full case file: the problem, the pipelines and the results.</p>
        <div className="wi-marquee cond">{[...PROJECTS, ...PROJECTS.slice(0, 3)].map((p) => p.title.toUpperCase()).join(" ✦ ")} ✦</div>
      </div>
    </section>
  );
}

