"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PROJECTS } from "@/data/projects";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

const N = PROJECTS.length;
const two = (n: number) => String(n).padStart(2, "0");

// a fixed scatter, so the cards always start from the same messy pile
function scatter(i: number) {
  const r = (k: number) => {
    const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return { x: (r(1) - 0.5) * 1.7, y: (r(2) - 0.5) * 1.5, z: -300 + r(3) * 500, rx: (r(4) - 0.5) * 120, ry: (r(5) - 0.5) * 160, rz: (r(6) - 0.5) * 90 };
}
const SCATTER = PROJECTS.map((_, i) => scatter(i));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Every project as a title card. They start as a loose pile flung across the screen and, as
 * you scroll, gather into a ring that keeps turning. Click a card to open its case file.
 */
export default function ProjectRing() {
  const root = useRef<HTMLElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!, rg = ring.current!;
    const cards = Array.from(rg.children) as HTMLElement[];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target = still ? 1 : 0, p = target, raf = 0;
    const draw = () => {
      const w = innerWidth, h = innerHeight, phone = w < 761;
      const R = phone ? 190 : Math.min(520, w * 0.32);
      const gather = ease(Math.min(1, p / 0.5));
      const spin = p * 220 - 40;
      cards.forEach((c, i) => {
        const s = SCATTER[i];
        // each card arrives a little after the one before
        const t = ease(Math.max(0, Math.min(1, gather * 1.4 - i * (0.4 / N))));
        const a = ((i / N) * 360 + spin) * (Math.PI / 180);
        const x = mix(s.x * w * 0.5, Math.sin(a) * R, t);
        const y = mix(s.y * h * 0.5, 0, t);
        const z = mix(s.z, Math.cos(a) * R, t);
        const ry = mix(s.ry, (a * 180) / Math.PI, t);
        c.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${mix(s.rx, 0, t).toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${mix(s.rz, 0, t).toFixed(2)}deg)`;
      });
    };
    const tick = () => {
      p += (target - p) * 0.1;
      if (Math.abs(target - p) < 0.0004) p = target;
      draw();
      raf = p === target ? 0 : requestAnimationFrame(tick);
    };
    const st = still ? null : ScrollTrigger.create({
      trigger: el, start: "top top", end: "bottom bottom",
      onUpdate: (s) => { target = s.progress; if (!raf) raf = requestAnimationFrame(tick); },
    });
    const onResize = () => draw();
    window.addEventListener("resize", onResize);
    draw();
    return () => { st?.kill(); cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); };
  }, []);

  return (
    <section className="pr" ref={root}>
      <div className="pr-stage">
        <div className="pr-head">
          <p>Everything I&apos;ve built</p>
          <p>{two(N)} case files · pick one</p>
        </div>
        <div className="pr-scene">
          <div className="pr-ring" ref={ring}>
            {PROJECTS.map((q, i) => (
              <a key={q.id} className="pr-card" href={`#case-${q.id}`} style={{ "--c": q.color, "--f": q.floor } as CSSProperties}
                onMouseEnter={() => sfx.hover()} onClick={() => sfx.open()} data-cursor="open">
                <span className="pr-face">
                  <span className="pr-idx">{two(i + 1)}</span>
                  <span className="pr-title">{q.title}</span>
                  <span className="pr-kick">{q.kicker}</span>
                </span>
                <span className="pr-back" aria-hidden><span>{two(i + 1)}</span></span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
