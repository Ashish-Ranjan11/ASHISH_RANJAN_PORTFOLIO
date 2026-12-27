"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { PROJECTS } from "@/data/projects";

const STEP = 96, POOL = 12;

/**
 * Stills from the projects, dealt out behind the pointer. Each comes up small under it, slides
 * on a little the way you were going, then thins out and lets go. A finger dragged down the
 * screen deals them too. The project scene is pinned over this
 * section and takes the pointer, so it listens on the window.
 */
export default function Trail() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = root.current!, stage = box.parentElement!, host = stage.closest("section")!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = Array.from(box.children) as HTMLElement[];
    const thumb = matchMedia("(pointer: coarse)").matches; let n = 0, pic = 0, lx = -1, ly = -1;
    const deal = (x: number, y: number) => {
      // only while the title is up: not on the way in, and not once the title clears
      const h = host.getBoundingClientRect(), at = -h.top / (h.height - innerHeight); if (at < -0.15 || at > 0.62) { lx = -1; return; }
      if (lx < 0) { lx = x; ly = y; return; }
      const dx = x - lx, dy = y - ly, d = Math.hypot(dx, dy); if (d < STEP) return;
      lx = x; ly = y;
      const c = cards[n++ % POOL], im = c.querySelector("img")!, r = stage.getBoundingClientRect(), p = PROJECTS[pic++ % PROJECTS.length];
      im.src = `/films/${p.id}.jpg`; c.style.zIndex = String(n);
      const ux = dx / d, uy = dy / d;
      gsap.killTweensOf([c, im]);
      // under a thumb: the same deal, opening out of a small pane, without the blur a phone can't redraw while it scrolls
      if (thumb) {
        gsap.timeline().fromTo(c, { x: x - r.left - ux * 60, y: y - r.top - uy * 60, xPercent: -50, yPercent: -50, scale: 0.35, rotation: ux * -14, opacity: 0, clipPath: "inset(38% 38% 38% 38% round 28px)" }, { x: x - r.left + ux * 26, y: y - r.top + uy * 26, scale: 1, rotation: ux * 5, opacity: 1, clipPath: "inset(0% 0% 0% 0% round 22px)", duration: 0.6, ease: "expo.out" })
          .to(c, { y: `+=${70 + uy * 40}`, scale: 0.72, opacity: 0, duration: 0.6, ease: "power2.in" }, 0.55);
        return;
      }
      gsap.timeline()
        .fromTo(c, { x: x - r.left - ux * 60, y: y - r.top - uy * 60, xPercent: -50, yPercent: -50, scale: 0.35, rotation: ux * -14, opacity: 0, filter: "blur(10px)", clipPath: "inset(38% 38% 38% 38% round 28px)" }, { x: x - r.left + ux * 26, y: y - r.top + uy * 26, scale: 1, rotation: ux * 5, opacity: 1, filter: "blur(0px)", clipPath: "inset(0% 0% 0% 0% round 22px)", duration: 0.75, ease: "expo.out" })
        .fromTo(im, { scale: 1.7 }, { scale: 1.06, duration: 1.1, ease: "expo.out" }, 0)
        .to(c, { y: `+=${70 + uy * 40}`, scale: 0.72, rotation: `+=${ux * 7}`, opacity: 0, filter: "blur(14px)", duration: 0.85, ease: "power2.in" }, 0.62);
    };
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") deal(e.clientX, e.clientY); };
    const touch = (e: TouchEvent) => deal(e.touches[0].clientX, e.touches[0].clientY);
    const lift = () => { lx = -1; };
    addEventListener("pointermove", move, { passive: true }); 
    addEventListener("touchmove", touch, { passive: true }); addEventListener("touchstart", lift, { passive: true });
    return () => { gsap.killTweensOf(cards); removeEventListener("pointermove", move); removeEventListener("touchmove", touch); removeEventListener("touchstart", lift); };
  }, []);
  // eslint-disable-next-line @next/next/no-img-element
  return <div className="trail" ref={root} aria-hidden>{Array.from({ length: POOL }, (_, i) => <figure key={i}><img src={`/films/${PROJECTS[i % PROJECTS.length].id}.jpg`} alt="" loading="lazy" /></figure>)}</div>;
}
