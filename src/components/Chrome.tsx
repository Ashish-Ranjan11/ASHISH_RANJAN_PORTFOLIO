"use client";
import { useEffect, useRef, useState } from "react";
import Hello from "./Hello";
import { useSound } from "@/lib/useSound";

/** Custom cursor: a dot that follows exactly, and a ring that lags and morphs per target. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  useEffect(() => {
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY; if (!raf) raf = requestAnimationFrame(loop);
      const t = (e.target as HTMLElement)?.closest?.("[data-cursor]") as HTMLElement | null;
      setLabel(document.body.dataset.cursor || t?.dataset.cursor || "");
    };
    const loop = () => {
      rx += (x - rx) * 0.16; ry += (y - ry) * 0.16;
      dot.current!.style.transform = `translate(${x}px,${y}px)`;
      ring.current!.style.transform = `translate(${rx}px,${ry}px)`;
      raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.2 ? requestAnimationFrame(loop) : 0;
    };
    const clear = () => setLabel(document.body.dataset.cursor || "");
    window.addEventListener("pointermove", move);
    window.addEventListener("wheel", clear, { passive: true });
    window.addEventListener("pointerdown", clear);
    loop();
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("wheel", clear); window.removeEventListener("pointerdown", clear); cancelAnimationFrame(raf); };
  }, []);
  const text: Record<string, string> = { open: "OPEN", reveal: "MELT", close: "CLOSE", enter: "ENTER", drag: "DRAG", play: "KNOCK" };
  return (
    <>
      <div ref={ring} className={`cur-ring ${label ? "big" : ""}`}><span className="mono">{text[label] || ""}</span></div>
      <div ref={dot} className="cur-dot" />
    </>
  );
}

/** Sound on or off, in the same corner all the way down the page. The bars dance while it plays. */
function Sound() {
  const { on, toggle } = useSound();
  return <button type="button" className={`snd${on ? " on" : ""}`} onClick={toggle} aria-pressed={on} aria-label={on ? "Turn the sound off" : "Turn the sound on"}><i /><i /><i /><i /></button>;
}

/** Name in the corner, and a hairline along the bottom for how far down the page you are. */
export function HUD({ bar }: { bar: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div className="hud">
      <div className="hud-tl"><span className="hud-hello"><Hello /></span><span className="hud-name">Ashish Ranjan</span></div>
      <Sound />
      <div className="hud-bl"><div className="bar"><div ref={bar} style={{ transform: "scaleX(0)" }} /></div></div>
    </div>
  );
}
