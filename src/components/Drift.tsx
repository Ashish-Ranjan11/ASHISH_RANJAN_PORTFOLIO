"use client";
import { useEffect } from "react";

/** The ending in layers: with a mouse, each part of it slides a little against the pointer, near things more than far ones (see --deep in the stylesheet). */
export default function Drift({ on }: { on: string }) {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(on);
    if (!el || matchMedia("(pointer: coarse), (prefers-reduced-motion: reduce)").matches) return;
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, seen = false;
    const step = () => { x += (tx - x) * 0.07; y += (ty - y) * 0.07; el.style.setProperty("--mx", x.toFixed(3)); el.style.setProperty("--my", y.toFixed(3)); raf = seen && Math.abs(tx - x) + Math.abs(ty - y) > 0.004 ? requestAnimationFrame(step) : 0; };
    const move = (e: PointerEvent) => { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; if (seen && !raf) raf = requestAnimationFrame(step); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(el);
    addEventListener("pointermove", move, { passive: true });
    return () => { io.disconnect(); cancelAnimationFrame(raf); removeEventListener("pointermove", move); };
  }, [on]);
  return null;
}
