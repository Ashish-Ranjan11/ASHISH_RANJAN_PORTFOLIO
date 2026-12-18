"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Loader from "@/components/Loader";
import { Cursor, HUD, ThemeSwitch } from "@/components/Chrome";
import { Statement, WorkIntro } from "@/components/Sections";
import Finale from "@/components/Finale";
import About from "@/components/About";
import Beyond from "@/components/Beyond";
import CaseFile, { Links } from "@/components/CaseFile";
import QuickContact from "@/components/QuickContact";
import { setIntensity, sfx } from "@/lib/audio";
import { PROJECTS, type Project } from "@/data/projects";

gsap.registerPlugin(ScrollTrigger);

const HeroScene = dynamic(() => import("@/components/HeroScene"), { ssr: false });
const Runway = dynamic(() => import("@/components/Runway"), { ssr: false });
const StackCarousel = dynamic(() => import("@/components/StackCarousel"), { ssr: false });

/** Is the element within (or near) the viewport? Used to pause WebGL scenes off-screen. */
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

export default function Home() {
  const [entered, setEntered] = useState(false);
  const [open, setOpen] = useState<Project | null>(null);
  const [closing, setClosing] = useState(false);
  const [scene, setScene] = useState<{ label: string; color?: string }>({ label: "INTRO" });
  const [prog, setProg] = useState(0);
  const lenis = useRef<Lenis | null>(null);
  const workP = useRef(0), heroP = useRef(0);
  const [chapter, setChapter] = useState(-1);
  const heroNear = useNear(".sec-hero");
  const inWork = useRef(false);
  const workNear = useNear(".sec-work");
  const stackNear = useNear(".sec-stack");

  useEffect(() => {
    // Phones/tablets keep native scrolling (smooth-scroll libraries fight iOS momentum and skip sections).
    const touch = window.matchMedia("(pointer: coarse)").matches;
    ScrollTrigger.config({ ignoreMobileResize: true });
    const l = touch ? null : new Lenis({ lerp: 0.075, wheelMultiplier: 0.85 });
    lenis.current = l;
    l?.stop();
    l?.on("scroll", (e: Lenis) => { ScrollTrigger.update(); sfx.wind(Math.abs(e.velocity) / 45); });
    const tick = (t: number) => l?.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    window.scrollTo(0, 0);
    const goTop = () => (l ? l.scrollTo(0, { duration: 3.2, easing: (t: number) => 1 - Math.pow(1 - t, 4) }) : window.scrollTo({ top: 0, behavior: "smooth" }));
    window.addEventListener("go-top", goTop);
    const goTo = (e: Event) => {
      const el = document.querySelector<HTMLElement>((e as CustomEvent<string>).detail);
      if (!el) return;
      if (l) l.scrollTo(el, { duration: 2.4 }); else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: "smooth" });
    };
    window.addEventListener("go-to", goTo);

    const hero = ScrollTrigger.create({ trigger: ".sec-hero", start: "top top", end: "bottom bottom", onUpdate: (s) => { heroP.current = s.progress; } });
    // the hello ticker and the contact panel belong to the opening screen only
    const heroEl = document.querySelector<HTMLElement>(".sec-hero")!;
    const onScroll = () => document.documentElement.classList.toggle("past-hero", window.scrollY > heroEl.offsetHeight - window.innerHeight * 0.6);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    const work = ScrollTrigger.create({ trigger: ".sec-work", start: "top top", end: "bottom bottom", onUpdate: (s) => { workP.current = s.progress; }, onToggle: (s) => { inWork.current = s.isActive; if (!s.isActive) setChapter(-1); } });
    const zones: [string, number, string][] = [[".sec-hero", 0.1, "INTRO"], [".statement", 0.3, "INTRODUCTION"], [".about", 0.55, "EXPERIENCE"], [".beyond", 0.45, "BEYOND THE CODE"], [".work-intro", 0.7, "SELECTED WORK"], [".sec-stack", 0.6, "STACK"], [".lb", 0.3, "CONTACT"], [".ft", 0.2, "FIN"]];
    const zs = zones.map(([sel, v, label]) => ScrollTrigger.create({ trigger: sel, start: "top 50%", end: "bottom 50%", onToggle: (s) => { if (s.isActive) { setIntensity(v); setScene({ label }); sfx.whoosh(); } } }));
    const page = ScrollTrigger.create({ start: 0, end: "max", onUpdate: (s) => setProg(s.progress) });
    return () => { window.removeEventListener("scroll", onScroll); [hero, work, page, ...zs].forEach((s) => s.kill()); gsap.ticker.remove(tick); window.removeEventListener("go-top", goTop); window.removeEventListener("go-to", goTo); l?.destroy(); };
  }, []);

  useEffect(() => {
    const run = entered && (!open || closing);
    document.documentElement.classList.toggle("locked", !run);
    if (!lenis.current) return;
    if (run) lenis.current.start(); else lenis.current.stop();
  }, [entered, open, closing]);

  const onChapter = useCallback((i: number) => {
    if (!inWork.current) return;
    const p = PROJECTS[i];
    setChapter(i);
    setScene({ label: `WORK · ${String(i + 1).padStart(2, "0")} ${p.title}`, color: p.color });
    setIntensity(0.65 + (i % 3) * 0.12);
    sfx.whoosh();
  }, []);
  const close = useCallback(() => { setOpen(null); setClosing(false); }, []);
  const onClosing = useCallback(() => setClosing(true), []);
  useEffect(() => {
    const fromHash = () => { const id = location.hash.replace("#case-", ""); const p = PROJECTS.find((x) => x.id === id); if (p) setOpen(p); };
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  return (
    <main className={entered ? "on" : ""}>
      <Cursor />
      <Loader onEnter={() => setEntered(true)} />
      {entered && <HUD scene={scene} progress={prog} />}
      {entered && <ThemeSwitch />}
      {entered && <QuickContact />}

      <section className="sec-hero">
        <div className="sticky hero-stage">
          <HeroScene active={entered && heroNear} scroll={heroP} />
          <div className="hero-ui mono">
            <span className="h-tl">SELECTED WORK 2024 — PRESENT</span>
            <span className="h-bl">CSE UNDERGRAD · SMIT &apos;28<br /><b>EX-AI R&amp;D INTERN · C-DAC INDIA (MeitY)</b></span>
            <span className="h-br serif">Code, debates <br />&amp; design.</span>
            <span className="h-hint">MOVE THROUGH THE NAME · SCROLL ↓</span>
          </div>
        </div>
      </section>

      <Statement />
      <About />
      <WorkIntro />

      <section className="sec-work">
        <div className="sticky">
          <Runway progress={workP} onOpen={setOpen} onChapter={onChapter} active={workNear && (!open || closing)} />
          {chapter >= 0 && (
            <div className="dock glass" key={chapter} style={{ ["--accent" as string]: PROJECTS[chapter].color }}>
              <div className="dock-meta">
                <span className="mono dim">{String(chapter + 1).padStart(2, "0")} / {String(PROJECTS.length).padStart(2, "0")} · {PROJECTS[chapter].kicker}</span>
                <b className="display">{PROJECTS[chapter].title}</b>
              </div>
              <div className="dock-btns">
                <button className="btn mono primary" onClick={() => { sfx.open(); setOpen(PROJECTS[chapter]); }} onMouseEnter={() => sfx.hover()} data-cursor="open">CASE FILE</button>
                <Links p={PROJECTS[chapter]} />
              </div>
            </div>
          )}
          <div className="work-hint mono">SCROLL TO GLIDE · CLICK A SCREEN FOR THE CASE FILE</div>
        </div>
      </section>

      <section className="sec-stack">
        <div className="sticky">
          <div className="stack-head">
            <div className="mono dim">STACK · WHAT I BUILD WITH</div>
            <h2 className="display outline">TOOLS <span className="serif">of the</span><br /><span className="cond">TRADE</span></h2>
          </div>
          <StackCarousel active={stackNear && (!open || closing)} />
          <div className="stack-hint mono dim">drag to spin · scroll to whip it</div>
        </div>
      </section>

      <Beyond />
      <Finale />
      <CaseFile key={open?.id ?? "none"} p={open} onClose={close} onClosing={onClosing} onNav={setOpen} />
    </main>
  );
}
