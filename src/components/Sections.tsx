"use client";
import { PROJECTS } from "@/data/projects";
import InkField from "./InkField";
import Trail from "./Trail";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/** The way into the work: the title assembles, holds, then clears to the first project. */
export function WorkIntro() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.25, invalidateOnRefresh: true } });
      // it lies over the end of the darkroom, unseen until that has gone red; then the title runs in by itself
      gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 5%", toggleActions: "play none none reset", toggleClass: { targets: root.current!, className: "is-in" }, end: "+=9999999" } })
        .fromTo(".wi-a", { xPercent: -112 }, { xPercent: 0, duration: 0.75, ease: "power3.out" })
        .fromTo(".wi-b", { xPercent: 112 }, { xPercent: 0, duration: 0.75, ease: "power3.out" }, 0.06);
      tl.fromTo(".wi-marquee:not(.is-up)", { xPercent: 0 }, { xPercent: -45, duration: 2.4, ease: "none" }, 0)
        .fromTo(".wi-marquee.is-up", { xPercent: -45 }, { xPercent: 0, duration: 2.4, ease: "none" }, 0)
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
        <div className="mono wi-k">The things I&apos;ve built so far</div>
        <h2 className="display wi-title"><span className="wi-a">Selected</span><br /><span className="wi-b"><span className="serif">the</span> work</span></h2>
        <p className="wi-sub">Open any card for the full story.</p>
        {/* a phone is tall, so a second row runs the other way above the title */}
        <div className="wi-marquee is-up" aria-hidden>{[...PROJECTS].reverse().map((p) => p.title).join(", ")}</div>
        <div className="wi-marquee">{[...PROJECTS, ...PROJECTS.slice(0, 3)].map((p) => p.title).join(", ")}</div>
      </div>
    </section>
  );
}

