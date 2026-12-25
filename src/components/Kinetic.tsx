"use client";
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * The big headings are set by hand as you reach them: each letter swings up into its line off
 * the scroll, so it runs backwards too. Once set, the whole line leans with the speed of the
 * page and springs upright when it stops. Each heading gets its own way of arriving.
 */
const SET: [string, gsap.TweenVars, ScrollTrigger.Vars?][] = [
  [".ab-head h2", { yPercent: 118, rotation: (i: number) => (i % 2 ? 26 : -22), transformOrigin: "50% 100%" }],
  [".stack-title", { rotationX: -95, yPercent: 60, transformOrigin: "50% 50% -40px" }, { start: "top 96%", end: "top 52%" }],
  [".wl-h", { yPercent: (i: number) => (i % 2 ? -90 : 90), scaleY: 0.2 }],
  [".ftx-say", { yPercent: 130, scaleX: 0.3, rotation: (i: number) => ((i * 37) % 50) - 25, transformOrigin: "0% 100%" }],
];
const LEAN = ".st-p, .ab-head h2, .stack-title, .wl-h, .ftx-say";

export default function Kinetic() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false;
    const undo: (() => void)[] = [];
    // splitting before the serif has loaded would measure the wrong letters
    document.fonts.ready.then(() => {
      if (gone) return;
      for (const [sel, from, st] of SET) {
        const el = document.querySelector<HTMLElement>(sel);
        if (!el) continue;
        const split = new SplitText(el, { type: "words,chars", wordsClass: "kw", charsClass: "kc" });
        const tw = gsap.from(split.chars, { ...from, opacity: 0, ease: "back.out(1.5)", stagger: 0.045, duration: 0.6, scrollTrigger: { trigger: el, start: "top 94%", end: "top 46%", scrub: 0.7, ...st } });
        undo.push(() => { tw.scrollTrigger?.kill(); tw.kill(); split.revert(); });
      }
      // the lean is for a mouse wheel; on a phone it only costs frames
      if (matchMedia("(pointer: coarse)").matches) return;
      const els = gsap.utils.toArray<HTMLElement>(LEAN), lean = { v: 0 };
      const paint = () => { const s = Math.abs(lean.v) < 0.02 ? "" : `skewY(${lean.v.toFixed(2)}deg)`; els.forEach((e) => { e.style.transform = s; }); };
      const spring = gsap.quickTo(lean, "v", { duration: 0.7, ease: "power3.out", onUpdate: paint });
      const st = ScrollTrigger.create({ start: 0, end: "max", onUpdate: (s) => spring(gsap.utils.clamp(-5, 5, s.getVelocity() / -520)) });
      const rest = () => spring(0);
      ScrollTrigger.addEventListener("scrollEnd", rest);
      undo.push(() => { ScrollTrigger.removeEventListener("scrollEnd", rest); st.kill(); gsap.killTweensOf(lean); els.forEach((e) => { e.style.transform = ""; }); });
    });
    return () => { gone = true; undo.forEach((f) => f()); };
  }, []);
  return null;
}
