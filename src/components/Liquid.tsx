"use client";
import { useEffect, useRef } from "react";

/** Everything the liquid can get hold of: the big type and pictures from the shop to the footer. */
const WET = ".st-p, .dk-h, .wi-sub, .sp-title, .sp-tag, .stack-title, .bp-title, .bp-poster, .wl-h, .wl-card, .ftx-say, .ct-shell, .ft-a, .cf-title, .cf-shotimg";

/**
 * The same liquid that sits over the shop front, for the rest of the page. One displacement
 * filter is shared by the whole site and lent to whichever headline or picture is under the
 * pointer. How far it bends follows how fast you move, then it settles and lets go, so nothing
 * is being filtered while the page is at rest. On phones a tap stirs it, and so does a flick:
 * as the page slows down, a swell runs through the headline nearest the middle, letter by letter. That
 * is plain movement, which a phone does for nothing; the filter would stop the scroll to redraw the type.
 */
export default function Liquid() {
  const push = useRef<SVGFEDisplacementMapElement>(null), noise = useRef<SVGFETurbulenceElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const touch = matchMedia("(pointer: coarse)").matches;
    let el: HTMLElement | null = null, amt = 0, want = 0, raf = 0, x = 0, y = 0, t = 0;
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
    const swell = (target: HTMLElement | null, force: number) => {
      if (!target || target.getAnimations({ subtree: true }).some((a) => a.id === "swell")) return;
      const set = target.querySelectorAll<HTMLElement>(".kc, .wl-c"), bits = set.length ? Array.from(set) : [target], k = force / 20;
      bits.forEach((b, i) => {
        const up = `0 ${(-0.13 * k).toFixed(3)}em`, down = `0 ${(0.07 * k).toFixed(3)}em`;
        b.animate([{ translate: "0 0", scale: "1 1" }, { translate: up, scale: `${1 - 0.05 * k} ${1 + 0.1 * k}`, offset: 0.25 }, { translate: down, scale: `${1 + 0.05 * k} ${1 - 0.07 * k}`, offset: 0.55 }, { translate: `0 ${(-0.02 * k).toFixed(3)}em`, scale: "1 1.01", offset: 0.8 }, { translate: "0 0", scale: "1 1" }], { duration: 950, delay: i * 26, easing: "ease-in-out", id: "swell" });
      });
    };
    const wet = (n: EventTarget | null) => (n as HTMLElement | null)?.closest?.<HTMLElement>(WET) ?? null;
    let moving = 0;
    const still = () => { moving = performance.now(); if (!touch && el) { want = 0; amt = 0; drop(); } };
    const move = (e: PointerEvent) => {
      const d = Math.hypot(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY;
      if (e.pointerType === "mouse" && performance.now() - moving > 140) stir(wet(e.target), d * 0.4);
    };
    const tap = (e: PointerEvent) => { if (e.pointerType !== "mouse") swell(wet(e.target), 20); };
    // the liquid is let in as a flick runs out, not at full speed, where nobody could see it and it would cost frames
    let top = scrollY, when = 0, fast = 0, rest: ReturnType<typeof setTimeout>;
    const near = () => {
      let best: HTMLElement | null = null, gap = innerHeight * 0.42;
      document.querySelectorAll<HTMLElement>(WET).forEach((n) => { if (n.matches(".bp-poster, .wl-card, .ct-shell, .ft-a, .cf-title, .cf-shotimg")) return; const r = n.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - innerHeight * 0.45); if (r.height && d < gap) { gap = d; best = n; } });
      return best;
    };
    const slosh = () => { const f = fast; fast = 0; if (f > 0.9) swell(near(), Math.min(20, 9 + f * 4)); };
    const flick = () => {
      const now = performance.now(), v = Math.abs(scrollY - top) / Math.max(8, now - when); top = scrollY; when = now;
      fast = Math.max(fast, Math.min(4, v)); clearTimeout(rest);
      if (v < 0.35 && fast > 0.9) slosh(); else rest = setTimeout(slosh, 70);
    };
    addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", tap, { passive: true });
    addEventListener("scroll", touch ? flick : still, { passive: true });
    return () => { cancelAnimationFrame(raf); drop(); removeEventListener("pointermove", move); removeEventListener("pointerdown", tap); removeEventListener("scroll", still); removeEventListener("scroll", flick); clearTimeout(rest); };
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
