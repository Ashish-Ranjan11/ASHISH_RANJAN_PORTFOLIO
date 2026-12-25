"use client";
import { PROJECTS } from "@/data/projects";
import InkField from "./InkField";
import Peek from "./Peek";
import Trail from "./Trail";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/** Said once, plainly. Words come up out of the paper as you read down. *word is emphasised. */
const SAY = "I'm Ashish. I teach machines to look closely, at *forged pictures, at *tired eyes, at the *sky between satellites, and then I make them *show their work, because the person at the other end has to trust it.";
/** The project behind each emphasised phrase, in order. */
const PEEK = ["forge", "aneye", "atlas", "flint"];

export function Statement() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(".st-w", { opacity: 0.13 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: root.current, start: "top 62%", end: "bottom 78%", scrub: true } });
    }, root);
    return () => ctx.revert();
  }, []);
  // a star marks the start of an emphasised phrase that runs to the next comma
  const words = SAY.split(" ").reduce<{ w: string; em: boolean; open: boolean; k: number }[]>((out, raw) => {
    const last = out.at(-1), em = raw.startsWith("*") || !!last?.open, w = raw.replace("*", "");
    return [...out, { w, em, open: em && !/[,.]$/.test(w), k: (last?.k ?? -1) + (raw.startsWith("*") ? 1 : 0) }];
  }, []);
  return (
    <section className="statement" ref={root}>
      <InkField paper="#f6ead2" inks={["#8e1d24", "#d8953a", "#1d6156"]} strength={0.62} />
      <Peek />
      <p className="st-p">{words.map(({ w, em, k }, i) => <span key={i}><span className="st-w">{em ? <em data-peek={PEEK[k]}>{w}</em> : w}</span> </span>)}</p>
    </section>
  );
}

/** The way into the work: the title assembles, holds, then clears to the first project. */
export function WorkIntro() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true } });
      tl.fromTo(".wi-a", { xPercent: -120 }, { xPercent: 0, duration: 1, ease: "power3.out" })
        .fromTo(".wi-b", { xPercent: 120 }, { xPercent: 0, duration: 1, ease: "power3.out" }, "<")
        .fromTo(".wi-sub", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6 }, "-=0.4")
        .fromTo(".wi-marquee", { xPercent: 0 }, { xPercent: -45, duration: 2.4, ease: "none" }, 0)
        // the title lifts off and the first project comes up through the colour behind it
        .to(".wi-a, .wi-b", { yPercent: -34, opacity: 0, duration: 0.7, ease: "power2.in", stagger: 0.1 }, "+=0.35")
        .to(".wi-sub, .wi-marquee, .wi-k", { opacity: 0, duration: 0.5 }, "<")
        .to(".wi-stage", { opacity: 0, duration: 1, ease: "power1.inOut" }, "-=0.08");
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    // go-to links land here: the title has formed, the dive hasn't started
    <section className="work-intro" ref={root} data-land="0.42">
      <div className="wi-stage">
        <InkField paper="#5b131b" inks={["#a3242e", "#d8953a", "#2c070c"]} strength={0.85} />
        <Trail />
        <div className="mono wi-k">{PROJECTS.length} projects, 2024 to now</div>
        <h2 className="display wi-title"><span className="wi-a">Selected</span><br /><span className="wi-b"><span className="serif">the</span> work</span></h2>
        <p className="wi-sub">Each one starts with somebody&apos;s problem. Open a card for the whole story.</p>
        <div className="wi-marquee">{[...PROJECTS, ...PROJECTS.slice(0, 3)].map((p) => p.title).join(", ")}</div>
      </div>
    </section>
  );
}

