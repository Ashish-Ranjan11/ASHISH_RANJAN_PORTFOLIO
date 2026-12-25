"use client";
import { useEffect, useRef } from "react";

/** Everything the liquid can get hold of: the big type and pictures from the shop to the footer. */
const WET = ".st-p, .ab-head h2, .wi-sub, .sp-title, .sp-tag, .stack-title, .bp-title, .bp-poster, .wl-h, .wl-card, .ftx-say, .rp-deck, .ft-a, .cf-title, .cf-shotimg";

/**
 * The same liquid that sits over the shop front, for the rest of the page. One displacement
 * filter is shared by the whole site and lent to whichever headline or picture is under the
 * pointer. How far it bends follows how fast you move, then it settles and lets go, so nothing
 * is being filtered while the page is at rest. On phones a tap or a quick scroll stirs it.
 */
export default function Liquid() {
  const push = useRef<SVGFEDisplacementMapElement>(null), noise = useRef<SVGFETurbulenceElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const touch = matchMedia("(pointer: coarse)").matches;
    let el: HTMLElement | null = null, amt = 0, want = 0, raf = 0, x = 0, y = 0, t = 0, top = scrollY;
    const drop = () => { if (el) el.style.filter = ""; el = null; };
    const tick = () => {
      want *= 0.94; amt += (want - amt) * 0.08; t += 0.012;
      if (amt < 0.4 && want < 0.4) { drop(); amt = 0; raf = 0; return; }
      push.current!.setAttribute("scale", amt.toFixed(1));
      noise.current!.setAttribute("baseFrequency", `${(0.008 + Math.sin(t) * 0.0016).toFixed(5)} ${(0.015 + Math.cos(t * 0.8) * 0.0025).toFixed(5)}`);
      raf = requestAnimationFrame(tick);
    };
    const stir = (target: HTMLElement | null, force: number) => {
      if (!target) return;
      if (target !== el) { drop(); el = target; el.style.filter = "url(#liquid)"; amt *= 0.4; }
      want = Math.min(22, Math.max(want, force));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const wet = (n: EventTarget | null) => (n as HTMLElement | null)?.closest?.<HTMLElement>(WET) ?? null;
    let moving = 0;
    const still = () => { moving = performance.now(); if (!touch && el) { want = 0; amt = 0; drop(); } };
    const move = (e: PointerEvent) => {
      const d = Math.hypot(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY;
      if (e.pointerType === "mouse" && performance.now() - moving > 140) stir(wet(e.target), d * 0.4);
    };
    const tap = (e: PointerEvent) => { if (e.pointerType !== "mouse") stir(wet(e.target), 18); };
    // a quick flick on a phone stirs whichever headline is passing the middle of the screen
    let calm = 0;
    const scroll = () => {
      const d = Math.abs(scrollY - top); top = scrollY;
      if (d < 26 || performance.now() < calm) return;
      calm = performance.now() + 220;
      const n = wet(document.elementFromPoint(innerWidth / 2, innerHeight * 0.4));
      if (n && !n.matches(".bp-poster, .st-p")) stir(n, Math.min(14, d * 0.25));
    };
    addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", tap, { passive: true });
    addEventListener("scroll", touch ? scroll : still, { passive: true });
    return () => { cancelAnimationFrame(raf); drop(); removeEventListener("pointermove", move); removeEventListener("pointerdown", tap); removeEventListener("scroll", scroll); removeEventListener("scroll", still); };
  }, []);

  return (
    <svg className="liquid-defs" aria-hidden width="0" height="0">
      <filter id="liquid" x="-8%" y="-12%" width="116%" height="124%" colorInterpolationFilters="sRGB">
        <feTurbulence ref={noise} type="fractalNoise" baseFrequency=".008 .015" numOctaves="1" seed="4" result="n" />
        <feDisplacementMap ref={push} in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
