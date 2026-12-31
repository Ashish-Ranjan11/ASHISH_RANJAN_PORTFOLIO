"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ShopScene, { TALL_NIGHT, WIDE_NIGHT } from "./ShopScene";
import FallingName from "./FallingName";
import Lights from "./Lights";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

const UPRIGHT = "(max-aspect-ratio: 9/10)";
const watch = (cb: () => void) => { const mq = matchMedia(UPRIGHT); mq.addEventListener("change", cb); return () => mq.removeEventListener("change", cb); };

/**
 * Closing time. The shop from the top of the page, rendered three times from the same spot: late
 * sun, after dark with the lamps on, and after dark without them. The page holds still here while
 * you scroll the sun down; then the lamps go out on their own, with the stutter an old bulb has,
 * the letters of my name drop on to the road, and the dark is left for visitors to light (see Lights). The switch still works, in case you want them on.
 */
export default function NightShop() {
  const root = useRef<HTMLDivElement>(null), lamp = useRef(1), sun = useRef(1), still = useRef(0), orbs = useRef(new Float32Array(28 * 4));
  const [on, setOn] = useState(true), [live, setLive] = useState(false), [near, setNear] = useState(false), [ready, setReady] = useState(false), [shut, setShut] = useState(false), [here, setHere] = useState(false);
  const upright = useSyncExternalStore(watch, () => matchMedia(UPRIGHT).matches, () => false);
  const frame = upright ? TALL_NIGHT : WIDE_NIGHT;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting));
    const soon = new IntersectionObserver(([e]) => { setNear(e.isIntersecting); }, { rootMargin: "170% 0px" });
    io.observe(root.current!); soon.observe(root.current!);
    return () => { io.disconnect(); soon.disconnect(); };
  }, []);

  const light = useCallback((next: boolean) => {
    setOn(next); sfx.knock(0.6, 2);
    gsap.killTweensOf(lamp);
    const tl = gsap.timeline();
    if (next) tl.to(lamp, { current: 0.7, duration: 0.05 }).to(lamp, { current: 0.08, duration: 0.09 }).to(lamp, { current: 0.85, duration: 0.05, delay: 0.07 }).to(lamp, { current: 0.4, duration: 0.07 }).to(lamp, { current: 1, duration: 0.55, ease: "power2.out" });
    else tl.to(lamp, { current: 0.3, duration: 0.05 }).to(lamp, { current: 0.8, duration: 0.07 }).to(lamp, { current: 0.15, duration: 0.06, delay: 0.05 }).to(lamp, { current: 0.45, duration: 0.05 }).to(lamp, { current: 0, duration: 0.6, ease: "power2.out" });
  }, []);
  const flip = () => light(!on);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { const id = requestAnimationFrame(() => { setShut(true); setHere(true); }); return () => cancelAnimationFrame(id); }
    const el = root.current!.parentElement!;
    // the sun has started down before the picture stops moving, and is gone well before half way, so the name isn't left to the last bit of scroll
    const DOWN = 0.4, half = () => (el.offsetHeight - innerHeight * 0.65) * (1 - DOWN);
    const set = ScrollTrigger.create({ trigger: el, start: "top 35%", end: "bottom bottom", onUpdate: (s) => { sun.current = 1 - Math.min(1, s.progress / DOWN); }, onRefresh: (s) => { sun.current = 1 - Math.min(1, s.progress / DOWN); } });
    const close = ScrollTrigger.create({ trigger: el, start: () => `bottom bottom+=${Math.round(half())}`, end: "max", invalidateOnRefresh: true, onEnter: () => { setShut(true); light(false); }, onLeaveBack: () => light(true) });
    // the message box is lowered in as soon as there's a shop front to hang it on
    const greet = ScrollTrigger.create({ trigger: el, start: "top 38%", onEnter: () => setHere(true), onLeaveBack: () => setHere(false) });
    return () => { set.kill(); close.kill(); greet.kill(); };
  }, [light]);

  const onReady = useCallback(() => setReady(true), []);

  return (
    <div className="ft-dusk"><div className={`ft-night${ready ? " is-ready" : ""}`} ref={root}>
      {near && <div className="ft-still" style={{ backgroundImage: `url(${shut && !on ? frame.dark : frame.day})` }} aria-hidden />}
      {near && <ShopScene key={frame.src} live={live} frame={frame} progress={still} onReady={onReady} lamp={lamp} sun={sun} orbs={orbs} />}
      <FallingName go={shut} />
      <Lights here={here} dark={shut && !on} orbs={orbs} dim={() => { if (on) light(false); setShut(true); }} />
      <div className="ft-switches">
        <button type="button" className="ft-again lg" onClick={flip} aria-pressed={on}><i className={`bulb${on ? " on" : ""}`} aria-hidden />{on ? "Lamps off" : "Lamps on"}</button>
        <button type="button" className="ft-again lg" onClick={() => { sfx.riser(); dispatchEvent(new Event("go-top")); }} onMouseEnter={() => sfx.hover()}>Back to the top</button>
      </div>
      {/* the lamps themselves work too */}
      {!upright && [[0.36, 0.373], [0.091, 0.247], [0.643, 0.398], [0.87, 0.289], [0.471, 0.365]].map(([x, y]) => (
        <button key={x} type="button" tabIndex={-1} aria-hidden className="ft-lamp" style={{ left: `calc(50% + ${x - 0.5} * max(104.7vw, 167.5vh))`, top: `calc(50% + ${y - 0.545} * max(65.4vw, 104.7vh))` }} onClick={flip} />
      ))}
    </div></div>
  );
}
