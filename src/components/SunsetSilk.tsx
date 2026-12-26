"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
const Silk = dynamic(() => import("./rb/Silk"), { ssr: false });

/** cloth, and the light on it, from late afternoon to just before the sun goes */
const SKY: [number, string, string][] = [
  [0, "#b0621c", "#ffd27f"], [0.45, "#a4491a", "#ffb060"], [1, "#8c2f1b", "#ff8a4c"],
];
const STEPS = 48;
const sky = (p: number) => {
  const i = Math.max(1, SKY.findIndex(([at]) => at >= p)), [a, c0, s0] = SKY[i - 1], [b, c1, s1] = SKY[i];
  const mix = gsap.utils.interpolate([c0, s0], [c1, s1]) as (t: number) => string[];
  return mix((p - a) / (b - a)).slice();
};

/** The footer's backdrop: one length of silk that stays behind the page while the sun goes down on it. */
export default function SunsetSilk() {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0), [near, setNear] = useState(false), [live, setLive] = useState(false), [small, setSmall] = useState(false);
  useEffect(() => {
    const el = root.current!;
    const st = ScrollTrigger.create({ trigger: el, start: "top 60%", end: "bottom 85%", onUpdate: (s) => setStep(Math.round(s.progress * STEPS)), onRefresh: (s) => setStep(Math.round(s.progress * STEPS)) });
    const a = new IntersectionObserver(([e]) => { setSmall(matchMedia("(pointer: coarse)").matches); setNear(e.isIntersecting); }, { rootMargin: "50% 0px" });
    const b = new IntersectionObserver(([e]) => setLive(e.isIntersecting));
    a.observe(el); b.observe(el);
    return () => { st.kill(); a.disconnect(); b.disconnect(); };
  }, []);
  const [color, light] = sky(step / STEPS);
  return (
    <div className="ft-silk" ref={root} style={{ background: color }} aria-hidden>
      <div>{near && <Silk color={color} sheenColor={light} speed={1.7} scale={1.25} sheen={0.42} depth={0.24} glow={0.2} noiseIntensity={0.5} intro={false} paused={!live} dpr={small ? 0.45 : 0.5} />}</div>
    </div>
  );
}
