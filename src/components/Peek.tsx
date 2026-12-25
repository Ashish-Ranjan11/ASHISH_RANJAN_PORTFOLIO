"use client";
import { useEffect, useRef } from "react";

const STILL = ["forge", "aneye", "atlas", "flint"];

/**
 * Behind the opening statement. Point at one of the coloured phrases and the paper gives way,
 * slowly, to a picture from that project, and the words turn light to sit on it. It only fades:
 * nothing plays, nothing covers the words. A tap does the same on a phone.
 */
export default function Peek() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = root.current!, host = box.closest("section")!;
    let bye = 0;
    const show = (id?: string) => {
      host.classList.toggle("lit", !!id);
      if (id) for (const im of Array.from(box.children) as HTMLElement[]) im.classList.toggle("on", im.dataset.id === id);
    };
    const find = (e: Event) => (e.target as HTMLElement).closest?.<HTMLElement>("[data-peek]")?.dataset.peek;
    const over = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; clearTimeout(bye); const id = find(e); if (id) show(id); else bye = window.setTimeout(show, 260); };
    const out = () => { clearTimeout(bye); show(); };
    const tap = (e: PointerEvent) => { if (e.pointerType === "mouse") return; clearTimeout(bye); const id = find(e); show(id); if (id) bye = window.setTimeout(show, 3600); };
    host.addEventListener("pointerover", over); host.addEventListener("pointerleave", out); host.addEventListener("pointerdown", tap, { passive: true });
    return () => { clearTimeout(bye); host.removeEventListener("pointerover", over); host.removeEventListener("pointerleave", out); host.removeEventListener("pointerdown", tap); };
  }, []);
  // eslint-disable-next-line @next/next/no-img-element
  return <div className="peek" ref={root} aria-hidden>{STILL.map((id) => <img key={id} data-id={id} src={`/films/bg-${id}.webp`} alt="" loading="lazy" />)}</div>;
}
