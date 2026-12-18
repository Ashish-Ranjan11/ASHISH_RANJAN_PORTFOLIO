"use client";
import { useEffect, useRef, useState } from "react";
import Hello from "./Hello";
import { level, onMute, toggleMute, isMuted, sfx, startAudio } from "@/lib/audio";

/** Custom cursor: a dot that follows exactly, and a ring that lags and morphs per target. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  useEffect(() => {
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      const t = (e.target as HTMLElement)?.closest?.("[data-cursor]") as HTMLElement | null;
      setLabel(document.body.dataset.cursor || t?.dataset.cursor || "");
    };
    const loop = () => {
      rx += (x - rx) * 0.16; ry += (y - ry) * 0.16;
      dot.current!.style.transform = `translate(${x}px,${y}px)`;
      ring.current!.style.transform = `translate(${rx}px,${ry}px)`;
      raf = requestAnimationFrame(loop);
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

/** LIGHT ↔ DARK: the same site, two moods. */
export function ThemeSwitch() {
  const [neon, setNeon] = useState(() => {
    let saved = false;
    try { saved = typeof window !== "undefined" && localStorage.getItem("theme") === "dark"; } catch {}
    return saved;
  });
  useEffect(() => { if (neon) document.documentElement.dataset.theme = "dark"; }, [neon]);
  const flip = () => {
    const next = !neon;
    setNeon(next);
    sfx.click(); sfx.whoosh();
    const wipe = document.createElement("div");
    wipe.className = `theme-wipe ${next ? "to-dark" : "to-light"}`;
    document.body.appendChild(wipe);
    setTimeout(() => { if (next) document.documentElement.dataset.theme = "dark"; else delete document.documentElement.dataset.theme; }, 380);
    setTimeout(() => wipe.remove(), 1000);
    try { localStorage.setItem("theme", next ? "dark" : "light"); } catch {}
  };
  return (
    <button className={`theme-switch ${neon ? "on" : ""}`} onClick={flip} onMouseEnter={() => sfx.hover()} role="switch" aria-checked={neon} aria-label="Switch to dark theme" data-cursor="open">
      <span className="ts-label mono">LIGHT</span>
      <span className="ts-track"><span className="ts-knob" /></span>
      <span className="ts-label mono neon">DARK</span>
    </button>
  );
}

export function HUD({ scene, progress }: { scene: { label: string; color?: string }; progress: number }) {
  const [m, setM] = useState(isMuted());
  const bars = useRef<HTMLSpanElement[]>([]);
  useEffect(() => onMute(setM), []);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const l = level();
      bars.current.forEach((b, i) => { if (b) b.style.transform = `scaleY(${m ? 0.15 : 0.2 + Math.min(1, l * (6 + i * 3) * (0.6 + Math.random() * 0.6))})`; });
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [m]);
  return (
    <div className="hud mono">
      <div className="hud-tl"><span className="hud-hello"><Hello /></span><span className="hud-name">ASHISH RANJAN</span></div>
      <button className="hud-tr" onClick={async () => { await startAudio(); toggleMute(); sfx.click(); }} aria-label={m ? "Turn sound on" : "Mute sound"}>
        <span className="eq">{[0, 1, 2, 3, 4].map((i) => <span key={i} ref={(e) => { if (e) bars.current[i] = e; }} />)}</span>
        {m ? "SOUND OFF" : "SOUND ON"}
      </button>
      <div className="hud-bl"><div className="bar"><div style={{ transform: `scaleX(${progress})` }} /></div></div>
      <div className="hud-br dim">27.18° N · 88.50° E</div>
    </div>
  );
}
