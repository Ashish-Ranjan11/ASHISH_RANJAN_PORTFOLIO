"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ShopScene, { TALL, WIDE } from "./ShopScene";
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
 * walks through the door and out onto the paper of the next section.
 */
export default function Hero({ active }: { active: boolean }) {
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
      <div className="hero-words">
        <p className="hero-quote">Engineered to think. <em>Designed to be felt.</em></p>
        <p className="hero-hint">Come in<i aria-hidden /></p>
      </div>
    </div>
  );
}
