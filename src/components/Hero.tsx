"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ShopScene, { TALL, WIDE } from "./ShopScene";
import { PROJECTS, type Project } from "@/data/projects";
import { sfx } from "@/lib/audio";
import { useSound } from "@/lib/useSound";

gsap.registerPlugin(ScrollTrigger);

const UPRIGHT = "(max-aspect-ratio: 9/10)";
const watch = (cb: () => void) => {
  const mq = matchMedia(UPRIGHT);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * Opening screen: a small old bookshop with my name painted over the door. The picture does the
 * talking, so there is one line of type and nothing else. The gramophone really plays. Scrolling
 * walks through the door, out onto the paper of the next section.
 */
/** Three records by the door, one per featured project, where the camera that rendered them saw them. */
const RECORDS = [
  { id: "forge", name: "FORGE", lab: "#e0a030", wide: [0.26, 0.847], tall: [0.226, 0.823] },
  { id: "netraai", name: "NetraAI", lab: "#b3261f", wide: [0.314, 0.847], tall: [0.354, 0.823] },
  { id: "atlas", name: "ATLAS", lab: "#1f6f6a", wide: [0.369, 0.846], tall: [0.481, 0.823] },
];

export default function Hero({ active, onOpen }: { active: boolean; onOpen: (p: Project) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const upright = useSyncExternalStore(watch, () => matchMedia(UPRIGHT).matches, () => false);
  const [ready, setReady] = useState(false);
  const { on, toggle } = useSound();
  const frame = upright ? TALL : WIDE;

  useEffect(() => {
    const words = root.current!.querySelector<HTMLElement>(".hero-words")!;
    const horn = root.current!.querySelector<HTMLElement>(".hero-horn")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const st = ScrollTrigger.create({
      trigger: ".sec-hero", start: "top top", end: "bottom bottom",
      onUpdate: (s) => {
        progress.current = still ? 0 : s.progress;
        const o = Math.max(0, 1 - s.progress * 4);
        words.style.opacity = horn.style.opacity = String(o);
        root.current!.classList.toggle("is-leaving", o < 0.9);
        horn.style.visibility = o > 0.05 ? "visible" : "hidden";
      },
    });
    return () => st.kill();
  }, []);

  const onReady = useCallback(() => setReady(true), []);

  return (
    <div className={`hero${active ? " is-in" : ""}${ready ? " is-ready" : ""}`} ref={root}>
      <h1 className="sr-only">Ashish Ranjan, AI Engineer &amp; Creative Designer</h1>
      <picture className="hero-still" aria-hidden>
        <source media={UPRIGHT} srcSet={TALL.src} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={WIDE.src} alt="" fetchPriority="high" />
      </picture>
      {(active || !ready) && <ShopScene key={frame.src} live={active} frame={frame} progress={progress} onReady={onReady} />}
      <button type="button" className={`hero-horn${on ? " on" : ""}`} onClick={toggle} aria-pressed={on} aria-label={on ? "Stop the record" : "Play the record"}>
        <span>{on ? "Stop the record" : "Play the record"}</span>
      </button>
      {RECORDS.map((r) => {
        const [u, v] = upright ? r.tall : r.wide, p = PROJECTS.find((x) => x.id === r.id)!;
        return (
          <button key={r.id} type="button" className="hero-rec" style={{ "--u": u, "--v": v, "--lab": r.lab } as CSSProperties} aria-label={`Open ${r.name}`} onMouseEnter={() => sfx.hover()} onClick={() => { sfx.open(); onOpen(p); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span aria-hidden><i /><img src={`/shop/rec-${r.id}.webp`} alt="" loading="lazy" /></span>
          </button>
        );
      })}
      <button type="button" className="hero-feat lg" style={(upright ? { "--u": 0.354, "--v": 0.765 } : { "--u": 0.182, "--v": 0.862 }) as CSSProperties} onMouseEnter={() => sfx.hover()} onClick={() => { sfx.click(); dispatchEvent(new CustomEvent("go-to", { detail: ".work-intro" })); }}>Featured work</button>
      <div className="hero-words">
        <p className="hero-quote">Engineered to think. <em>Designed to be felt.</em></p>
        <p className="hero-hint">Scroll<i aria-hidden /></p>
      </div>
    </div>
  );
}
