"use client";
import { useEffect } from "react";
import gsap from "gsap";

const BTN = "button.lg, .hero-horn, .sp-open, .sp-sound, .sp-link, .cf-linkrow .btn, .cf-close, .cf-next";

/**
 * How the glass buttons feel. A light follows the finger across the pane, a press squashes it
 * wide and flat, a drag stretches it a little that way, and letting go springs it back.
 * It writes the standalone `scale` property, so it adds to whatever the button already does.
 */
export default function Glass() {
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let held: HTMLElement | null = null, sx = 0, sy = 0;
    const size = new WeakMap<HTMLElement, { x: number; y: number }>();
    const to = (el: HTMLElement, x: number, y: number, v: gsap.TweenVars) => {
      const s = size.get(el) ?? { x: 1, y: 1 }; size.set(el, s);
      gsap.to(s, { x, y, overwrite: true, onUpdate: () => { el.style.scale = `${s.x.toFixed(4)} ${s.y.toFixed(4)}`; }, onComplete: () => { if (x === 1 && y === 1) el.style.scale = ""; }, ...v });
    };
    const find = (n: EventTarget | null) => (n as HTMLElement | null)?.closest?.<HTMLElement>(BTN) ?? null;
    const light = (el: HTMLElement, e: PointerEvent) => { const r = el.getBoundingClientRect(); el.style.setProperty("--gx", `${e.clientX - r.left}px`); el.style.setProperty("--gy", `${e.clientY - r.top}px`); };
    const move = (e: PointerEvent) => {
      const el = held ?? find(e.target);
      if (!el) return;
      light(el, e);
      if (held && !calm) { const dx = Math.abs(e.clientX - sx), dy = Math.abs(e.clientY - sy); to(held, 1.04 + Math.min(0.1, dx / 500) - Math.min(0.05, dy / 900), 0.93 + Math.min(0.12, dy / 400), { duration: 0.25, ease: "power2.out" }); }
    };
    const down = (e: PointerEvent) => { const el = find(e.target); if (!el) return; held = el; sx = e.clientX; sy = e.clientY; light(el, e); el.classList.add("gl-on"); if (!calm) to(el, 1.05, 0.9, { duration: 0.14, ease: "power2.out" }); };
    const up = () => { if (!held) return; const el = held; held = null; el.classList.remove("gl-on"); if (!calm) to(el, 1, 1, { duration: 1.1, ease: "elastic.out(1.15, .38)" }); };
    addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", down, { passive: true });
    addEventListener("pointerup", up); addEventListener("pointercancel", up);
    document.documentElement.classList.add("gl");
    return () => { removeEventListener("pointermove", move); removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
  }, []);
  return null;
}
