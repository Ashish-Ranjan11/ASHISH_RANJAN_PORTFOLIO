"use client";
import { useEffect, useState } from "react";
import gsap from "gsap";
import { labouring, onPace } from "@/lib/pace";

const BTN = "button.lg, .hero-horn, .sp-open, .sp-sound, .sp-link, .cf-linkrow .btn, .cf-close, .cf-next";

/**
 * How the glass buttons feel. A light follows the finger across the pane, a press squashes it
 * wide and flat, a drag stretches it a little that way, and letting go springs it back.
 * It writes the standalone `scale` property, so it adds to whatever the button already does.
 */
/**
 * How a slab with rounded sides bends what is behind it: nothing in the middle, more and more
 * towards the rim, always pulled inwards. Red is sideways, green is up and down.
 */
function bevel(w: number, h: number, r: number, rim: number) {
  const c = document.createElement("canvas"), k = 0.5; c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext("2d")!, im = g.createImageData(c.width, c.height);
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
    const x = (i + 0.5) / k - w / 2, y = (j + 0.5) / k - h / 2, qx = Math.abs(x) - w / 2 + r, qy = Math.abs(y) - h / 2 + r, mx = Math.max(qx, 0), my = Math.max(qy, 0), out = Math.hypot(mx, my);
    const depth = -(out + Math.min(Math.max(qx, qy), 0) - r), t = Math.max(0, 1 - depth / rim), m = t * t * t;
    const nx = out > 0 ? (mx / out) * Math.sign(x) : qx > qy ? Math.sign(x) : 0, ny = out > 0 ? (my / out) * Math.sign(y) : qx > qy ? 0 : Math.sign(y), o = (j * c.width + i) * 4;
    im.data[o] = 128 - nx * m * 127; im.data[o + 1] = 128 - ny * m * 127; im.data[o + 2] = 128; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c.toDataURL();
}
const PANES: [string, number, number, number, number, number][] = [["gx-pill", 230, 48, 24, 17, 30]];

export default function Glass() {
  // only Chromium can bend a backdrop through a filter; elsewhere the glass is blur, tint and rim
  const [maps, setMaps] = useState<string[]>([]);
  useEffect(() => {
    if (!/Chrom(e|ium)\//.test(navigator.userAgent) || matchMedia("(pointer: coarse)").matches) return;
    const id = setTimeout(() => { setMaps(PANES.map(([, w, h, r, rim]) => bevel(w, h, r, rim))); document.documentElement.classList.add("gx"); }, 60);
    return () => { clearTimeout(id); document.documentElement.classList.remove("gx"); };
  }, []);
  // on a phone there is no pointer to turn the light, so the scroll does it: when the page comes
  // to rest the bright lip slides round the rim. Nothing is touched while it is still moving
  useEffect(() => {
    if (!matchMedia("(pointer: coarse)").matches) return;
    const seen = new Set<HTMLElement>(), root = document.documentElement; let rest: ReturnType<typeof setTimeout>;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) seen.add(e.target as HTMLElement); else seen.delete(e.target as HTMLElement); }));
    const find = () => { seen.forEach((n) => { if (!n.isConnected) seen.delete(n); }); document.querySelectorAll<HTMLElement>(".lg").forEach((n) => io.observe(n)); };
    const turn = () => { clearTimeout(rest); rest = setTimeout(() => { const a = `${(315 + scrollY * 0.16) | 0}deg`; seen.forEach((n) => n.style.setProperty("--ga", a)); }, 90); };
    const plain = () => root.classList.toggle("thin-glass", labouring());
    // panes come and go with their sections (the project card is a new one each time)
    const id = setInterval(find, 1500), off = onPace(plain); find(); plain(); addEventListener("scroll", turn, { passive: true });
    return () => { clearInterval(id); clearTimeout(rest); off(); io.disconnect(); removeEventListener("scroll", turn); root.classList.remove("thin-glass"); };
  }, []);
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
      // the bright lip of a pane turns to face the pointer
      const pane = (e.target as HTMLElement | null)?.closest?.<HTMLElement>(".lg");
      if (pane) { const r = pane.getBoundingClientRect(); pane.style.setProperty("--ga", `${((Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI + 90).toFixed(0)}deg`); }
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
  return maps.length ? (
    <svg className="liquid-defs" aria-hidden width="0" height="0">
      {PANES.map(([id, , , , , pull], i) => (
        <filter key={id} id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage href={maps[i]} preserveAspectRatio="none" result="m" />
          <feDisplacementMap in="SourceGraphic" in2="m" scale={pull} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      ))}
    </svg>
  ) : null;
}
