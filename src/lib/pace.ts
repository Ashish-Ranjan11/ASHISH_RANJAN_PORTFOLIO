/**
 * Keeps the heavy scenes honest. Everything that draws asks here how many pixels it may paint and
 * whether it is time for another frame: sixty a second at most, thirty when nobody is touching
 * anything. If frames still run long the whole site steps down a notch, and stays there.
 */
let level = 1, poked = 0, rolled = 0, thumb = false, watching = false;
const ears = new Set<() => void>();
if (typeof window !== "undefined") {
  try { level = Math.max(0.5, Math.min(1, Number(sessionStorage.getItem("pace")) || 1)); } catch { /* no storage */ }
  const poke = () => { poked = performance.now(); };
  // under a thumb the picture is already moving, and the phone needs the time for the scroll itself
  thumb = matchMedia("(pointer: coarse)").matches;
  if (thumb) window.addEventListener("scroll", () => { rolled = performance.now(); }, { passive: true });
  for (const e of thumb ? ["pointerdown"] : ["pointermove", "pointerdown", "wheel", "scroll", "keydown"]) window.addEventListener(e, poke, { passive: true });
}

/** Device pixels per CSS pixel for a canvas this size, within a budget given in millions of pixels. */
export const sharpness = (w: number, h: number, millions: number, most: number) => Math.max(0.55, Math.min(devicePixelRatio || 1, most * (0.5 + level / 2), Math.sqrt((millions * 1e6 * level) / Math.max(1, w * h))));
export const onPace = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
/** True once this device has shown it can't keep up, so the dearest effects can go plain. */
export const labouring = () => level < 0.7;
export const busy = () => performance.now() - poked < 1400;

/** True while a phone is being scrolled, or still coasting from a flick. */
export const rolling = () => thumb && performance.now() - rolled < 180;
/** A gate for one scene's loop: true when it should draw this time round. `roll` is its rate while a phone is scrolling;
 *  0 holds the picture until the page rests, which nobody notices and which gives the phone back to the scroll. */
export function gate(rest = 30, roll = 60) {
  let last = 0, gap = 0, slow = 0, seen = 0;
  return (now: number) => {
    // how long the browser really takes between frames, whatever we ask of it
    const took = now - seen; seen = now;
    if (last && took < 500) { gap += (took - gap) * 0.15; slow = gap > 23 ? slow + took : Math.max(0, slow - took * 2); }
    if (slow > 700 && level > 0.5 && watching) {
      level = Math.max(0.5, level * (gap > 45 ? 0.6 : 0.8)); slow = 0; gap = 16;
      try { sessionStorage.setItem("pace", level.toFixed(2)); } catch { /* fine */ }
      ears.forEach((f) => f());
    }
    const moving = thumb && now - rolled < 200;
    // even a held picture gets a frame now and then, so one that arrives mid-flick is never blank
    if (now - last < (moving ? (roll ? 1000 / roll : last ? 1500 : 0) : 1000 / (busy() && !thumb ? 60 : rest)) - 3) return false;
    last = now; return true;
  };
}
/** Waits for a gap in the scrolling, or `most` ms at the longest: for handing big pictures to the graphics card unnoticed. */
export const lull = (most = 350) => new Promise<void>((ok) => {
  const from = performance.now(), look = () => { const now = performance.now(); if (now - rolled > 140 || now - from > most) ok(); else setTimeout(look, 40); };
  setTimeout(look, 24);
});
/** Judging starts once the page has loaded; the first seconds are always rough. */
export const startWatching = () => { watching = true; };
