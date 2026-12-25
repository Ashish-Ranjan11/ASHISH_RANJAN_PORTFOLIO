"use client";
import { useEffect, useRef } from "react";
import { level, sfx } from "@/lib/audio";
import { useSound } from "@/lib/useSound";

/**
 * A turntable for the site's own music (written in code, 83 BPM, C minor). Press the record or
 * the arm to play. Drag the record and it turns under your hand like a real one.
 */
export default function RecordPlayer() {
  const { on, toggle } = useSound();
  const disc = useRef<HTMLDivElement>(null), bars = useRef<HTMLDivElement>(null);
  const spin = useRef({ a: 0, v: 0, held: false, last: 0, moved: 0 });
  const seen = useRef(false);

  useEffect(() => {
    const el = disc.current!, s = spin.current;
    let raf = 0, was = 0;
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - was) / 1000 || 0.016); was = t;
      if (!s.held) { s.v += ((on ? 200 : 0) - s.v) * (1 - Math.exp(-dt * 1.8)); s.a += s.v * dt; }
      el.style.transform = `rotate(${s.a.toFixed(2)}deg)`;
      if (on) { const l = level(); [...bars.current!.children].forEach((b, i) => { (b as HTMLElement).style.transform = `scaleY(${(0.12 + Math.min(0.88, l * 9 * (0.55 + 0.45 * Math.sin(t / 130 + i * 1.7)))).toFixed(3)})`; }); }
      // stop asking for frames once it has run down
      raf = seen.current && (on || s.held || Math.abs(s.v) > 0.5) ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(tick); } };
    const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; if (e.isIntersecting) wake(); });
    io.observe(el);
    const angle = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI; };
    const down = (e: PointerEvent) => { s.held = true; s.last = angle(e); s.moved = 0; el.setPointerCapture(e.pointerId); wake(); };
    const move = (e: PointerEvent) => {
      if (!s.held) return;
      const a = angle(e), d = ((a - s.last + 540) % 360) - 180;
      s.last = a; s.a += d; s.v = d * 40; s.moved += Math.abs(d);
    };
    const up = () => { if (!s.held) return; s.held = false; if (s.moved < 4) toggle(); };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => { cancelAnimationFrame(raf); io.disconnect(); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, [on, toggle]);

  return (
    <div className={`rp${on ? " on" : ""}`}>
      <div className="rp-deck">
        <div className="rp-platter">
          <div className="rp-disc" ref={disc}><div className="rp-label"><b>Ashish<br />Ranjan</b><span>Side A</span></div></div>
          <div className="rp-shine" aria-hidden />
        </div>
        <button type="button" className="rp-arm" onClick={toggle} aria-label={on ? "Lift the needle" : "Drop the needle"}><i /><b /></button>
      </div>
      <div className="rp-info">
        <div><p className="rp-title">Come in, browse</p><p className="rp-sub">Written in code for this site</p></div>
        <div className="rp-bars" ref={bars} aria-hidden>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
        <button type="button" className="rp-play lg" onClick={() => { sfx.click(); toggle(); }} aria-pressed={on}>{on ? "Pause" : "Play"}</button>
      </div>
    </div>
  );
}
