"use client";
import { useEffect, useRef } from "react";
import Matter from "matter-js";

const NAME = "ASHISH RANJAN";

/**
 * The name at the very bottom of the page, as letters that drop in and pile up with real
 * physics once the lights are out. With a mouse you can pick them up and throw them; on a phone
 * a tap knocks them about. The simulation sleeps once everything has settled.
 */
export default function FallingName({ go }: { go: boolean }) {
  const box = useRef<HTMLDivElement>(null), drop = useRef<(() => void) | null>(null);
  useEffect(() => { if (go) drop.current?.(); }, [go]);

  useEffect(() => {
    const el = box.current!;
    const letters = Array.from(el.querySelectorAll<HTMLElement>(".fn-l"));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(pointer: fine)").matches;
    const { Engine, Bodies, Body, Composite, Mouse, MouseConstraint, Events } = Matter;
    let engine: Matter.Engine | null = null, raf = 0, was = 0, seen = false, visible = false;
    let bodies: Matter.Body[] = [];

    const build = () => {
      const W = el.clientWidth, H = el.clientHeight;
      engine = Engine.create({ enableSleeping: true, gravity: { x: 0, y: 2.4 } });
      const wall = { isStatic: true, restitution: 0.2 };
      Composite.add(engine.world, [
        Bodies.rectangle(W / 2, H + 50, W * 3, 100, wall),
        Bodies.rectangle(-50, H / 2 - 400, 100, H * 4, wall),
        Bodies.rectangle(W + 50, H / 2 - 400, 100, H * 4, wall),
      ]);
      // lay the letters out as a line of type first, then drop them from above that line
      let x = W * 0.03;
      const total = letters.reduce((s, l) => s + l.offsetWidth, 0);
      const gap = (W * 0.94 - total) / Math.max(1, letters.length - 1);
      bodies = letters.map((l, i) => {
        const w = l.offsetWidth, h = l.offsetHeight * 0.74;
        const b = Bodies.rectangle(x + w / 2, -h * 0.5 - ((i * 5) % letters.length) * 13 - Math.random() * 24, w * 0.92, h, {
          restitution: 0.28, friction: 0.5, density: 0.002, chamfer: { radius: Math.min(12, w * 0.1) },
          angle: (Math.random() - 0.5) * 0.6,
        });
        x += w + gap;
        Body.setVelocity(b, { x: 0, y: 11 });
        return b;
      });
      Composite.add(engine.world, bodies);
      if (fine) {
        const mouse = Mouse.create(el);
        // the default wheel handler would block page scrolling over the footer
        const m = mouse as Matter.Mouse & { mousewheel?: EventListener; element: HTMLElement };
        if (m.mousewheel) m.element.removeEventListener("wheel", m.mousewheel);
        const mc = MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.18, render: { visible: false } } });
        Composite.add(engine.world, mc);
        Events.on(mc, "startdrag", () => el.classList.add("is-grab"));
        Events.on(mc, "enddrag", () => el.classList.remove("is-grab"));
      }
    };

    const sync = () => {
      bodies.forEach((b, i) => {
        const l = letters[i];
        l.style.transform = `translate(${(b.position.x - l.offsetWidth / 2).toFixed(1)}px, ${(b.position.y - l.offsetHeight * 0.6).toFixed(1)}px) rotate(${b.angle.toFixed(3)}rad)`;
      });
    };
    const frame = (now: number) => {
      // keep to real time on a slow phone, or the letters drift down like feathers
      const n = Math.max(1, Math.min(4, Math.round((now - (was || now)) / 16.7))); was = now;
      for (let i = 0; i < n; i++) Engine.update(engine!, 1000 / 60);
      sync();
      const asleep = bodies.every((b) => b.isSleeping);
      raf = visible && !(asleep && !el.classList.contains("is-grab")) ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (raf || !engine || !visible) return; was = 0; raf = requestAnimationFrame(frame); };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      wake();
    }, { threshold: 0.35 });
    io.observe(el);
    drop.current = () => {
      if (seen) return;
      seen = true; el.classList.add("is-live");
      if (still) return; // reduced motion: the name just stays set as type
      build(); wake();
    };

    // pick-ups wake the world; a tap on a phone gives the nearest letters a shove
    const poke = (e: PointerEvent) => {
      if (!engine) return;
      const r = el.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      if (e.pointerType !== "mouse") {
        bodies.forEach((b) => {
          const dx = b.position.x - px, dy = b.position.y - py, d = Math.hypot(dx, dy);
          if (d < 220) {
            Matter.Sleeping.set(b, false);
            Body.applyForce(b, b.position, { x: (dx / (d + 1)) * 0.08 * b.mass, y: -0.12 * b.mass });
          }
        });
      } else bodies.forEach((b) => Matter.Sleeping.set(b, false));
      wake();
    };
    el.addEventListener("pointerdown", poke);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", poke);
      if (engine) { Composite.clear(engine.world, false); Engine.clear(engine); }
    };
  }, []);

  return (
    <div className="fn" ref={box} aria-label="Ashish Ranjan">
      {NAME.split("").map((c, i) => (c === " " ? null : <span key={i} className={`fn-l t${i % 5}`} aria-hidden>{c}</span>))}
    </div>
  );
}
