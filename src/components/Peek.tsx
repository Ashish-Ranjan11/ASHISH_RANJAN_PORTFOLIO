"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";

/**
 * A pane of glass that follows the pointer and shows the film behind a phrase. Any element
 * with data-peek="<project id>" opens it. It swings with the speed of the hand, and wipes away
 * when the pointer leaves the words. A tap does the same on a phone.
 */
export default function Peek() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!, film = el.querySelector("video")!;
    const o = { duration: 0.6, ease: "power3.out" };
    const toX = gsap.quickTo(el, "x", o), toY = gsap.quickTo(el, "y", o), turn = gsap.quickTo(el, "rotation", { duration: 0.8, ease: "power3.out" });
    gsap.set(el, { xPercent: -50, yPercent: -50 });
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let now = "", px = 0, bye = 0, still = 0;
    const hide = () => { if (!now) return; now = ""; gsap.to(el, { clipPath: "inset(0% 0% 100% 0% round 26px)", opacity: 0, duration: 0.55, ease: "power3.inOut", overwrite: "auto", onComplete: () => film.pause() }); };
    const show = (id: string, x: number, y: number) => {
      if (id === now) return;
      if (!now) { gsap.set(el, { x, y }); toX(x, x); toY(y, y); }
      now = id; film.poster = `/films/${id}.jpg`; film.src = `/films/${id}.mp4#t=2`; if (!calm) film.play().catch(() => {});
      gsap.fromTo(el, { clipPath: "inset(100% 0% 0% 0% round 26px)", opacity: 1 }, { clipPath: "inset(0% 0% 0% 0% round 26px)", duration: 0.8, ease: "expo.out", overwrite: "auto" });
      gsap.fromTo(film, { scale: 1.5 }, { scale: 1.04, duration: 1.2, ease: "expo.out", overwrite: true });
    };
    // beside the words rather than on top of them, and never off the screen
    const at = (x: number, y: number) => { const w = el.offsetWidth / 2 + 14, h = el.offsetHeight / 2 + 14; return [gsap.utils.clamp(w, innerWidth - w, x + (x > innerWidth * 0.55 ? -w - 30 : w + 30)), gsap.utils.clamp(h, innerHeight - h, y + (y > innerHeight / 2 ? -h * 0.8 : h * 0.8))]; };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const id = (e.target as HTMLElement).closest?.<HTMLElement>("[data-peek]")?.dataset.peek, [x, y] = at(e.clientX, e.clientY);
      if (id) show(id, x, y); else hide();
      if (now) { toX(x); toY(y); turn(gsap.utils.clamp(-14, 14, (e.clientX - px) * 0.7)); }
      px = e.clientX; clearTimeout(still); still = window.setTimeout(() => turn(0), 90);
    };
    const tap = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      const id = (e.target as HTMLElement).closest?.<HTMLElement>("[data-peek]")?.dataset.peek; clearTimeout(bye);
      if (!id) { hide(); return; }
      const y = e.clientY + (e.clientY > innerHeight / 2 ? -1 : 1) * (el.offsetHeight / 2 + 50); show(id, innerWidth / 2, y); toX(innerWidth / 2); toY(y); bye = window.setTimeout(hide, 3200);
    };
    addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", tap, { passive: true }); addEventListener("scroll", hide, { passive: true });
    return () => { clearTimeout(bye); clearTimeout(still); gsap.killTweensOf([el, film]); removeEventListener("pointermove", move); removeEventListener("pointerdown", tap); removeEventListener("scroll", hide); };
  }, []);
  return <div className="peek" ref={root} aria-hidden><video muted loop playsInline preload="none" /></div>;
}
