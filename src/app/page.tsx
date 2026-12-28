"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import DotNav from "@/components/DotNav";
import Glass from "@/components/Glass";
import Kinetic from "@/components/Kinetic";
import Liquid from "@/components/Liquid";
import Loader from "@/components/Loader";
import { Cursor, HUD } from "@/components/Chrome";
import Statement from "@/components/Statement";
import Finale from "@/components/Finale";
import About from "@/components/About";
import CaseFile from "@/components/CaseFile";
import { feel } from "@/lib/touch";
import Work from "@/components/Work";
import { setIntensity, sfx } from "@/lib/audio";
import { startWatching } from "@/lib/pace";
import { PROJECTS, type Project } from "@/data/projects";

gsap.registerPlugin(ScrollTrigger);

const Hero = dynamic(() => import("@/components/Hero"), { ssr: false });
const Metro = dynamic(() => import("@/components/Metro"), { ssr: false });

/** Is the element within (or near) the viewport? Used to pause animated scenes off-screen. */
function useNear(sel: string) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = document.querySelector(sel);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "60% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [sel]);
  return near;
}

/** The project named by a #case-<id> hash, if there is one. */
const caseInUrl = () => (location.hash.startsWith("#case-") ? PROJECTS.find((x) => x.id === location.hash.slice(6)) ?? null : null);

/** Page progress changes on every scroll frame, so it goes straight to the bar without React. */
function PageHUD() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const st = ScrollTrigger.create({ start: 0, end: "max", onUpdate: (s) => { bar.current!.style.transform = `scaleX(${s.progress.toFixed(4)})`; } });
    return () => st.kill();
  }, []);
  return <HUD bar={bar} />;
}

/** The heavy stages. On a phone each lets go of its pictures and canvases while it's out of sight. */
const STAGES = ".hero-stage, .st-page, .cw-cam, .pr-stage, .sec-stack > .sticky, .ftx-top, .ftx-mid, .ft-wash, .ft-night";
function useQuietStages() {
  useEffect(() => {
    if (!matchMedia("(pointer: coarse)").matches) return;
    gsap.ticker.fps(60);
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("far", !e.isIntersecting)), { rootMargin: "70% 0px" });
    document.querySelectorAll(STAGES).forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);
}

export default function Home() {
  const [entered, setEntered] = useState(false);
  const [open, setOpen] = useState<Project | null>(null);
  const [closing, setClosing] = useState(false);
  const lenis = useRef<Lenis | null>(null);
  const heroNear = useNear(".sec-hero");
  useQuietStages();
  useEffect(() => (entered ? feel() : undefined), [entered]);

  useEffect(() => {
    // Phones/tablets keep native scrolling (smooth-scroll libraries fight iOS momentum and skip sections).
    const touch = window.matchMedia("(pointer: coarse)").matches;
    ScrollTrigger.config({ ignoreMobileResize: true });
    const l = touch ? null : new Lenis({ lerp: 0.13, wheelMultiplier: 0.9 });
    lenis.current = l;
    l?.stop();
    l?.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => l?.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    window.scrollTo(0, 0);
    const goTop = () => (l ? l.scrollTo(0, { duration: 3.2, easing: (t: number) => 1 - Math.pow(1 - t, 4) }) : window.scrollTo({ top: 0, behavior: "smooth" }));
    window.addEventListener("go-top", goTop);
    // Where a go-to lands: the section's top, or part of the way into a long scrubbed
    // section that says so with data-land (the work intro, where the title has formed by then).
    const landing = (el: HTMLElement) =>
      el.getBoundingClientRect().top + window.scrollY + Number(el.dataset.land ?? 0) * Math.max(0, el.offsetHeight - window.innerHeight);
    // Native smooth scrolling picks its end point once, up front. On phones the page can still
    // shift under it, so wait for it to stop and correct the last few hundred pixels if needed.
    let watch = 0;
    const glide = (el: HTMLElement) => {
      cancelAnimationFrame(watch);
      let lastY = -1, still = 0, tries = 0;
      const check = () => {
        const y = window.scrollY;
        still = Math.abs(y - lastY) < 1 ? still + 1 : 0;
        lastY = y;
        if (still < 10) { watch = requestAnimationFrame(check); return; }
        const t = landing(el);
        if (Math.abs(t - y) > 4 && ++tries < 3) {
          still = 0;
          window.scrollTo({ top: t, behavior: "smooth" });
          watch = requestAnimationFrame(check);
        }
      };
      window.scrollTo({ top: landing(el), behavior: "smooth" });
      watch = requestAnimationFrame(check);
    };
    const stopGlide = () => cancelAnimationFrame(watch);
    window.addEventListener("touchstart", stopGlide, { passive: true });
    const goTo = (e: Event) => {
      const el = document.querySelector<HTMLElement>((e as CustomEvent<string>).detail);
      if (!el) return;
      if (l) l.scrollTo(landing(el), { duration: 2.4 }); else glide(el);
    };
    window.addEventListener("go-to", goTo);
    // a plain scroll position, for jumps inside a section (the project sheets)
    const goToY = (e: Event) => {
      const y = (e as CustomEvent<number>).detail;
      if (l) l.scrollTo(y, { duration: 1.2 }); else window.scrollTo({ top: y, behavior: "smooth" });
    };
    window.addEventListener("go-to-y", goToY);

    // the hello ticker and the contact panel belong to the opening screen only
    const past = ScrollTrigger.create({ trigger: ".sec-hero", start: "bottom 60%", end: "+=9999999", toggleClass: { targets: document.documentElement, className: "past-hero" } });
    // how busy the music gets in each section
    const zones: [string, number][] = [[".sec-hero", 0.1], [".statement", 0.3], [".about", 0.55], [".sec-work", 0.7], [".sec-stack", 0.6], [".ft", 0.2]];
    // the name in the corner turns to ink over the light sections
    // and on the wall and the press, where papers pass under that corner, it steps aside altogether
    const hand = matchMedia("(max-width: 760px)").matches, press: [string, string, string] = [".sec-work", hand ? "top 40px" : "top 2px", "bottom 40px"];
    const mark = (className: string, over: [string, string, string][]) => {
      // two sections can hand the class to each other in the same scroll, so ask them all rather than trust the last one
      const all: ScrollTrigger[] = [], set = () => document.documentElement.classList.toggle(className, all.some((s) => s.isActive));
      for (const [trigger, start, end] of over) all.push(ScrollTrigger.create({ trigger, start, end, onToggle: set }));
      set(); return all;
    };
    const light = [...mark("on-light", [[".statement", "top 40px", "bottom 40px"], [".about", "top 40px", hand ? "bottom 40px" : "bottom bottom"], press, [".ft-inner", "top 40px", "bottom 40px"]]), ...mark("on-wall", [[".about", hand ? "top -4%" : "top -30%", hand ? "bottom 40px" : "bottom bottom"], press])];
    const zs = zones.map(([sel, v]) => ScrollTrigger.create({ trigger: sel, start: "top 50%", end: "bottom 50%", onToggle: (s) => { if (s.isActive) { setIntensity(v); sfx.whoosh(); } } }));
    return () => {
      [past, ...zs, ...light].forEach((s) => s.kill()); gsap.ticker.remove(tick);
      window.removeEventListener("go-top", goTop); window.removeEventListener("go-to", goTo); window.removeEventListener("go-to-y", goToY);
      window.removeEventListener("touchstart", stopGlide); cancelAnimationFrame(watch);
      l?.destroy();
    };
  }, []);

  useEffect(() => {
    const run = entered && (!open || closing);
    document.documentElement.classList.toggle("locked", !run);
    if (!lenis.current) return;
    if (run) lenis.current.start(); else lenis.current.stop();
  }, [entered, open, closing]);

  // Case files live at #case-<id>. Every way of opening one leaves exactly one history entry
  // with that hash, so Back closes it, and closing removes the entry again.
  const show = useCallback((p: Project) => {
    const url = `#case-${p.id}`;
    if (location.hash !== url) {
      if (caseInUrl()) history.replaceState(null, "", url); // next case: swap, don't stack up entries
      else history.pushState(null, "", url);
    }
    setOpen(p);
  }, []);
  const close = useCallback(() => {
    if (caseInUrl()) history.back();
    setOpen(null);
    setClosing(false);
  }, []);
  const onClosing = useCallback(() => setClosing(true), []);
  useEffect(() => {
    // links elsewhere on the page (the footer list) just set the hash; Back and Forward land here too
    const fromHash = () => { const p = caseInUrl(); if (p) setOpen(p); };
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);
  const enter = useCallback(() => {
    setEntered(true);
    setTimeout(startWatching, 2500);
    // a shared link straight to a case file: open it as the loader lifts, with a clean entry
    // underneath so Back closes it instead of leaving the site
    const p = caseInUrl();
    if (!p) return;
    history.replaceState(null, "", location.pathname + location.search);
    show(p);
  }, [show]);

  return (
    <main className={entered ? "on" : ""}>
      <Cursor />
      <Liquid />
      <Kinetic />
      <Glass />
      <Loader onEnter={enter} />
      {entered && <><PageHUD /><DotNav /></>}

      <section className="sec-hero">
        <div className="sticky hero-stage">
          <Hero active={entered && heroNear} onOpen={show} />
        </div>
      </section>

      <Statement />
      <About />
      <Work onOpen={show} />

      <section className="sec-stack">
        <div className="sticky">
          <div className="stack-head">
            <div className="stack-k">What I build with</div>
            <h2 className="stack-title display">Tools <span className="serif">of the trade</span></h2>
          </div>
          <Metro />
        </div>
      </section>

      <Finale />
      <CaseFile key={open?.id ?? "none"} p={open} onClose={close} onClosing={onClosing} onNav={show} />
    </main>
  );
}
