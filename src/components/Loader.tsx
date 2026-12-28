"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { sfx, soundOn } from "@/lib/audio";

/**
 * Entrance. While things load (about 2 s), four words flash on four colours. Then it waits for one
 * tap, because no browser lets a page make a sound before that, and the site is meant to be heard.
 * Anybody who starts scrolling instead is let in as well, and the music joins at their first tap.
 */
const WORDS = [
  { w: "Builder", bg: "#6b1820", fg: "#f6ead2", s: "of things that run themselves" },
  { w: "Guide", bg: "#d8953a", fg: "#1c120d", s: "when you're stuck on something" },
  { w: "Host", bg: "#12453b", fg: "#ffc65c", s: "if there's a mic going" },
  { w: "Ashish", bg: "#f6ead2", fg: "#8e1d24", s: "all three, most days" },
];

export default function Loader({ onEnter }: { onEnter: () => void }) {
  const [pct, setPct] = useState(0);
  const [i, setI] = useState(0);
  const [gone, setGone] = useState(false);
  const [ready, setReady] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const left = useRef(false);
  const enter = useRef(onEnter);
  useEffect(() => { enter.current = onEnter; }, [onEnter]);

  useEffect(() => {
    // Fetch the landing picture behind the words, so it is there when they lift.
    const tall = matchMedia("(max-aspect-ratio: 9/10)").matches;
    let picOk = false;
    const pic = new Image();
    pic.onload = pic.onerror = () => { picOk = true; };
    pic.src = tall ? "/shop/tall.webp" : "/shop/wide.webp";
    let fontsOk = false;
    document.fonts.ready.then(() => { fontsOk = true; });
    const t0 = performance.now();
    const id = setInterval(() => {
      const elapsed = performance.now() - t0;
      // don't hold the page hostage to a slow connection
      const real = (fontsOk && picOk) || elapsed > 4500 ? 1 : 0.6;
      const time = Math.min(1, elapsed / 2200);
      const v = Math.floor(100 * Math.min(real, time));
      setPct(v);
      setI(Math.min(WORDS.length - 1, Math.floor(time * WORDS.length)));
      if (v >= 100 && !left.current) {
        clearInterval(id); setReady(true);
        // the music is fetched while you read the button, so it is there the moment you press it
        for (const f of ["bed", "top"]) void fetch(`/audio/${f}.mp3`).catch(() => {});
      }
    }, 40);
    return () => clearInterval(id);
  }, []);

  const go = useRef((loud: boolean) => {
    if (left.current) return;
    left.current = true;
    if (loud) { soundOn(); setTimeout(sfx.whoosh, 700); }
    gsap.timeline({ onComplete: () => setGone(true) })
      .call(() => enter.current())
      .to(".ld2-word, .ld2-sub, .ld2-foot, .ld2-in", { yPercent: -40, opacity: 0, duration: 0.45, ease: "power2.in" }, 0)
      .to(root.current, { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "expo.inOut" }, 0.15);
  });
  useEffect(() => {
    if (!ready) return;
    const el = root.current!, drop: (() => void)[] = [];
    const slip = () => {
      go.current(false);
      const join = (e: Event) => { document.removeEventListener("click", join, true); if (!(e.target as Element).closest?.(".snd, .dn-sound, .hero-horn, .ct-play")) soundOn(); };
      document.addEventListener("click", join, true);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { if (!(e.target as Element).closest?.("button")) { e.preventDefault(); go.current(true); } } };
    let y0 = 0; const down = (e: TouchEvent) => { y0 = e.touches[0].clientY; }, move = (e: TouchEvent) => { if (Math.abs(e.touches[0].clientY - y0) > 40) slip(); };
    el.addEventListener("wheel", slip, { passive: true, once: true }); el.addEventListener("touchstart", down, { passive: true }); el.addEventListener("touchmove", move, { passive: true }); addEventListener("keydown", key);
    drop.push(() => { el.removeEventListener("wheel", slip); el.removeEventListener("touchstart", down); el.removeEventListener("touchmove", move); removeEventListener("keydown", key); });
    return () => drop.forEach((f) => f());
  }, [ready]);

  if (gone) return null;
  const W = WORDS[i];
  return (
    <div className={`loader ld2${ready ? " is-ready" : ""}`} ref={root} style={{ background: W.bg, color: W.fg }} onClick={() => { if (ready) go.current(true); }}>
      <div className="ld2-top mono"><span>Ashish Ranjan</span><span>Portfolio</span></div>
      <div className="ld2-mid">
        <div key={W.w} className="ld2-word display">{W.w}</div>
        <div key={W.s} className="ld2-sub serif">{W.s}</div>
      </div>
      <div className="ld2-in" inert={!ready}>
        <button type="button" className="ld2-go"><svg viewBox="0 0 28 20" aria-hidden><path d="M3 8v4M8.5 4v12M14 1.5v17M19.5 5v10M25 8v4" /></svg>Enter</button>
      </div>
      <div className="ld2-foot mono">
        <span className="ld2-line"><i style={{ transform: `scaleX(${pct / 100})`, background: W.fg }} /></span>
        <span>{String(pct).padStart(3, "0")}</span>
      </div>
    </div>
  );
}
