import { sfx } from "./audio";

/**
 * The small sounds of the page itself: a tick when a button goes down, a softer one as the pointer
 * comes on to it, and a ratchet, barely there, as the page is pulled. Listened for once, here, so
 * nothing on the page has to remember to make them.
 */
const HOT = "button, a[href], summary, input, textarea, [role=button]";
export function feel() {
  let over: Element | null = null, at = scrollY, last = 0;
  const down = (e: PointerEvent) => { if ((e.target as Element | null)?.closest?.(HOT)) sfx.tap(); };
  const on = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; const n = (e.target as Element | null)?.closest?.(HOT) ?? null; if (n && n !== over) sfx.hover(); over = n; };
  const roll = () => { const now = performance.now(); if (Math.abs(scrollY - at) < 170 || now - last < 48) return; at = scrollY; last = now; sfx.notch(); };
  addEventListener("pointerdown", down, { passive: true }); addEventListener("pointerover", on, { passive: true }); addEventListener("scroll", roll, { passive: true });
  return () => { removeEventListener("pointerdown", down); removeEventListener("pointerover", on); removeEventListener("scroll", roll); };
}
