"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PROJECTS, type Project } from "@/data/projects";
import { Octocat } from "./AppIcon";
import { sfx } from "@/lib/audio";
import { warmFilms } from "@/lib/films";
import { useMagnetic } from "@/lib/magnetic";
import Scene from "./Scene";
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

/** Where the helix is for a given scroll: it holds on a project, then turns to the next. */
const HOLD = 0.44;
const settle = (p: number) => {
  const x = p * N, i = Math.min(N - 1, Math.floor(x));
  if (i === N - 1) return i;
  const k = Math.max(0, (x - i - HOLD) / (1 - HOLD));
  return i + k * k * (3 - 2 * k);
};

/**
 * Selected work as a helix of glass cards, each playing a short film, wound round a stem of
 * flowers with a neural graph behind. Scrolling turns the helix; it waits on every project
 * before moving on, so a hard flick on a phone can't carry you past one unseen. The
 * 3D lives in SpiralScene; this file owns the scroll, the words and the controls.
 */
export default function Spiral({ onOpen }: { onOpen: (p: Project) => void }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLDivElement>(null);
  const view = useRef<SpiralView>({ f: 0, color: PROJECTS[0].color });
  const [active, setActive] = useState(0);
  const [live, setLive] = useState(false), [films, setFilms] = useState(false);
  const phone = useSyncExternalStore(watch, () => matchMedia(PHONE).matches, () => false);
  const p = PROJECTS[active];
  useMagnetic(info, ".sp-open");

  useEffect(() => {
    const sec = section.current!, st = stage.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target = 0, raf = 0, shown = -1;
    const v = view.current;

    const tick = () => {
      const step = (target - v.f) * 0.11;
      // never faster than about four projects a second, so each one is seen going by
      v.f = still ? target : v.f + Math.max(-0.07, Math.min(0.07, step));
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
      onUpdate: (s) => {
        target = settle(s.progress);
        if (!raf) raf = requestAnimationFrame(tick);
      },
    });
    // Draw only while there is something to see: from the moment the title starts to clear until
    // the stage lets go at the end, when the last frame is simply held. Two scenes never run at once.
    const on = ScrollTrigger.create({ trigger: ".work-intro", start: "38% top", endTrigger: sec, end: "bottom bottom", onToggle: (s) => setLive(s.isActive) });
    const roll = ScrollTrigger.create({ trigger: ".work-intro", start: "bottom 118%", endTrigger: sec, end: "bottom bottom", onToggle: (s) => setFilms(s.isActive) });
    // the first films come in while you're still reading about me
    const soon = still ? null : ScrollTrigger.create({ trigger: ".about", start: "top 90%", once: true, onEnter: () => { warmFilms([0, 1, 2]); } });
    tick();
    return () => { soon?.kill(); trig.kill(); on.kill(); roll.kill(); cancelAnimationFrame(raf); };
  }, []);

  // jump the page to the point where project i is at the front
  const goTo = (i: number) => {
    const sec = section.current!;
    const top = sec.getBoundingClientRect().top + window.scrollY;
    const run = sec.offsetHeight - window.innerHeight;
    window.dispatchEvent(new CustomEvent("go-to-y", { detail: top + (run * (i + HOLD * 0.5)) / N }));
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
          <Scene flat={<video key={p.id} className="sp-flat" src={`/films/${p.id}.mp4`} poster={`/films/${p.id}.jpg`} autoPlay muted loop playsInline />}>
            <SpiralScene view={view} onPick={onPick} live={live} films={films} phone={phone} />
          </Scene>
        </div>

        <div className="sp-info" ref={info} aria-live="polite">
          <div className="sp-head"><span>Selected work</span><span>{two(active + 1)} / {two(N)}</span></div>
          <div className="sp-body lg" key={p.id}>
            <p className="sp-kicker"><i />{p.kicker}</p>
            <h3 className="sp-title">{p.title}</h3>
            <p className="sp-tag">{p.hook}</p>
            <p className="sp-blurb">{p.blurb}</p>
            <dl className="sp-results">
              {p.results.slice(0, 3).map((r) => (
                <div key={r.k}><dd>{r.v}</dd><dt>{r.k}</dt></div>
              ))}
            </dl>
            <div className="sp-actions">
              <button type="button" className="sp-open" onClick={openActive} onMouseEnter={() => sfx.hover()}>
                Open case file <span aria-hidden>→</span>
              </button>
              <a className="sp-link" href={p.github} target="_blank" rel="noreferrer" aria-label={`${p.title} on GitHub`} onClick={() => sfx.click()}><Octocat /></a>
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
