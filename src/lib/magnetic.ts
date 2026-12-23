"use client";
import { useEffect, type RefObject } from "react";
import gsap from "gsap";

/**
 * Buttons inside `root` matching `selector` lean a few pixels towards the cursor and ease
 * back on leave. Writes to the standalone `translate` property so it stacks with whatever
 * the CSS already does with `transform` on hover. Mouse only, and off for reduced motion.
 */
export function useMagnetic(root: RefObject<HTMLElement | null>, selector: string, pull = 0.22) {
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const offs = Array.from(host.querySelectorAll<HTMLElement>(selector)).map((el) => {
      const pos = { x: 0, y: 0 };
      const paint = () => { el.style.translate = `${pos.x.toFixed(2)}px ${pos.y.toFixed(2)}px`; };
      const opts = { duration: 0.5, ease: "power3.out", onUpdate: paint };
      const toX = gsap.quickTo(pos, "x", opts), toY = gsap.quickTo(pos, "y", opts);

      const move = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const r = el.getBoundingClientRect();
        // cap it so wide pills don't wander off
        toX(gsap.utils.clamp(-10, 10, (e.clientX - (r.left + r.width / 2)) * pull));
        toY(gsap.utils.clamp(-7, 7, (e.clientY - (r.top + r.height / 2)) * pull));
      };
      const leave = () => { toX(0); toY(0); };

      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      return () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
        gsap.killTweensOf(pos);
        el.style.translate = "";
      };
    });
    return () => offs.forEach((off) => off());
  }, [root, selector, pull]);
}
