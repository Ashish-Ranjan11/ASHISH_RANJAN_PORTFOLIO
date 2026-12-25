"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import ShopScene, { TALL_NIGHT, WIDE_NIGHT } from "./ShopScene";
import FallingName from "./FallingName";
import { sfx } from "@/lib/audio";

const UPRIGHT = "(max-aspect-ratio: 9/10)";
const watch = (cb: () => void) => { const mq = matchMedia(UPRIGHT); mq.addEventListener("change", cb); return () => mq.removeEventListener("change", cb); };

/**
 * Closing time. The shop from the top of the page, after dark, lit twice when it was rendered:
 * once by the moon alone and once with the lamps on. The switch goes between the two, with the
 * stutter an old bulb has, so the light falls where it really would.
 */
export default function NightShop() {
  const root = useRef<HTMLDivElement>(null), lamp = useRef(1), still = useRef(0);
  const [on, setOn] = useState(true), [live, setLive] = useState(false), [near, setNear] = useState(false), [ready, setReady] = useState(false);
  const upright = useSyncExternalStore(watch, () => matchMedia(UPRIGHT).matches, () => false);
  const frame = upright ? TALL_NIGHT : WIDE_NIGHT;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting));
    const soon = new IntersectionObserver(([e]) => { setNear(e.isIntersecting); }, { rootMargin: "100% 0px" });
    io.observe(root.current!); soon.observe(root.current!);
    return () => { io.disconnect(); soon.disconnect(); };
  }, []);

  const flip = () => {
    const next = !on;
    setOn(next); sfx.knock(0.6, 2);
    const tl = gsap.timeline({ overwrite: true });
    gsap.killTweensOf(lamp);
    if (next) tl.to(lamp, { current: 0.7, duration: 0.05 }).to(lamp, { current: 0.08, duration: 0.09 }).to(lamp, { current: 0.85, duration: 0.05, delay: 0.07 }).to(lamp, { current: 0.4, duration: 0.07 }).to(lamp, { current: 1, duration: 0.55, ease: "power2.out" });
    else tl.to(lamp, { current: 0.22, duration: 0.07 }).to(lamp, { current: 0, duration: 0.5, ease: "power2.out" });
  };
  const onReady = useCallback(() => setReady(true), []);

  return (
    <div className={`ft-night${ready ? " is-ready" : ""}`} ref={root}>
      {near && <ShopScene key={frame.src} live={live} frame={frame} progress={still} onReady={onReady} lamp={lamp} />}
      <FallingName />
      <div className="ft-switches">
        <button type="button" className="ft-again lg" onClick={flip} aria-pressed={on}><i className={`bulb${on ? " on" : ""}`} aria-hidden />{on ? "Lamps off" : "Lamps on"}</button>
        <button type="button" className="ft-again lg" onClick={() => { sfx.riser(); dispatchEvent(new Event("go-top")); }} onMouseEnter={() => sfx.hover()}>Come back in</button>
      </div>
      {/* the lamps themselves work too */}
      {!upright && [[0.333, 0.44], [0.013, 0.29], [0.67, 0.47], [0.94, 0.34], [0.466, 0.43]].map(([x, y]) => (
        <button key={x} type="button" tabIndex={-1} aria-hidden className="ft-lamp" style={{ left: `${x * 100}%`, top: `${y * 100}%` }} onClick={flip} />
      ))}
    </div>
  );
}
