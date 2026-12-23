"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PROJECTS, type Project } from "@/data/projects";
import { sfx } from "@/lib/audio";
import { useMagnetic } from "@/lib/magnetic";
import type { SpiralView } from "./SpiralScene";

gsap.registerPlugin(ScrollTrigger);

const SpiralScene = dynamic(() => import("./SpiralScene"), { ssr: false });

const N = PROJECTS.length;
const two = (n: number) => String(n).padStart(2, "0");
const PHONE = "(max-width: 760px)";
const watch = (cb: () => void) => {
  const mq = matchMedia(PHONE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * Selected work as a helix of glass cards wound round a glass spine overgrown with flowers.
 * Scrolling turns the helix and lowers it, so each project swings round to the front. The
 * 3D lives in SpiralScene; this file owns the scroll, the words and the controls.
 */
export default function Spiral({ onOpen }: { onOpen: (p: Project) => void }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLDivElement>(null);
  const view = useRef<SpiralView>({ f: 0, color: PROJECTS[0].color });
  const [active, setActive] = useState(0);
  const [live, setLive] = useState(false);
  const phone = useSyncExternalStore(watch, () => matchMedia(PHONE).matches, () => false);
  const p = PROJECTS[active];
  useMagnetic(info, ".sp-open");

  useEffect(() => {
    const sec = section.current!, st = stage.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target = 0, raf = 0, shown = -1;
    const v = view.current;

    const tick = () => {
      v.f += (target - v.f) * (still ? 1 : 0.1);
      if (Math.abs(target - v.f) < 0.0005) v.f = target;
      const k = Math.max(0, Math.min(N - 1, Math.round(v.f)));
      if (k !== shown) {
        shown = k;
        setActive(k);
        v.color = PROJECTS[k].color;
        st.style.setProperty("--c", PROJECTS[k].color);
      }
      raf = v.f === target ? 0 : requestAnimationFrame(tick);
    };
    const trig = ScrollTrigger.create({
      trigger: sec,
      start: "top top",
      end: "bottom bottom",
      // rest with a project square to the camera, never half-turned
      snap: { snapTo: 1 / (N - 1), duration: { min: 0.25, max: 0.6 }, delay: 0.12, ease: "power2.inOut" },
      onUpdate: (s) => {
        target = s.progress * (N - 1);
        if (!raf) raf = requestAnimationFrame(tick);
      },
    });
    // only draw the scene while the section is on screen
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { rootMargin: "200px 0px" });
    io.observe(sec);
    tick();
    return () => { trig.kill(); io.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  // jump the page to the point where project i is at the front
  const goTo = (i: number) => {
    const sec = section.current!;
    const top = sec.getBoundingClientRect().top + window.scrollY;
    const run = sec.offsetHeight - window.innerHeight;
    window.dispatchEvent(new CustomEvent("go-to-y", { detail: top + (run * i) / (N - 1) }));
  };

  const openActive = () => { sfx.open(); onOpen(p); };
  const onPick = (i: number) => {
    if (i === Math.round(view.current.f)) { sfx.open(); onOpen(PROJECTS[i]); }
    else { sfx.click(); goTo(i); }
  };

  return (
    <section className="sec-work sp" ref={section} style={{ "--n": N } as CSSProperties}>
      <div className="sp-stage" ref={stage}>
        <div className="sp-glow" aria-hidden />
        <div className="sp-gl" aria-hidden>
          <SpiralScene view={view} onPick={onPick} live={live} phone={phone} />
        </div>

        <div className="sp-info" ref={info} aria-live="polite">
          <div className="sp-head"><span>Selected work</span><span>{two(active + 1)} / {two(N)}</span></div>
          <div className="sp-body" key={p.id}>
            <p className="sp-kicker">{p.kicker}</p>
            <h3 className="sp-title">{p.title}</h3>
            <p className="sp-tag">{p.tagline}</p>
            <dl className="sp-results">
              {p.results.slice(0, 3).map((r) => (
                <div key={r.k}><dd>{r.v}</dd><dt>{r.k}</dt></div>
              ))}
            </dl>
            <div className="sp-actions">
              <button type="button" className="sp-open" onClick={openActive} onMouseEnter={() => sfx.hover()}>
                Open case file <span aria-hidden>→</span>
              </button>
              <a className="sp-link" href={p.github} target="_blank" rel="noreferrer" onClick={() => sfx.click()}>GitHub ↗</a>
            </div>
          </div>
        </div>

        <nav className="sp-rail" aria-label="Projects">
          {PROJECTS.map((q, i) => (
            <button key={q.id} type="button" className={i === active ? "on" : ""} onClick={() => goTo(i)} aria-label={q.title} aria-current={i === active}>
              <span>{q.title}</span>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
