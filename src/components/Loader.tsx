"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { sfx, soundOn } from "@/lib/audio";

/**
 * Entrance. While things load (about 2 s), four words flash on four colours, and then the shop opens
 * by itself. The music starts with it where the browser allows that; most of them want a tap or a
 * key first, so otherwise it joins at the first one, wherever on the page that is.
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
  const root = useRef<HTMLDivElement>(null);
  const left = useRef(false);
  const enter = useRef(onEnter);
  useEffect(() => { enter.current = onEnter; }, [onEnter]);

  const go = useRef(() => {
    if (left.current) return;
    left.current = true; setTimeout(sfx.whoosh, 500);
    gsap.timeline({ onComplete: () => setGone(true) })
      .call(() => enter.current())
      .to(".ld2-word, .ld2-sub, .ld2-foot", { yPercent: -40, opacity: 0, duration: 0.45, ease: "power2.in" }, 0)
      .to(root.current, { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "expo.inOut" }, 0.15);
  });

  // sound: at once if the browser is willing, else at the first tap or key. The switch in the corner looks after itself
  useEffect(() => {
    const ask = new AudioContext(), id = setTimeout(() => { if (ask.state === "running") { off(); soundOn(); } void ask.close(); }, 250);
    for (const f of ["bed", "top"]) void fetch(`/audio/${f}.mp3`).catch(() => {});
    const join = (e: Event) => { off(); if (!(e.target as Element).closest?.(".snd, .dn-sound, .hero-horn, .ct-play")) soundOn(); };
    const off = () => { clearTimeout(id); document.removeEventListener("click", join, true); document.removeEventListener("keydown", join, true); };
    document.addEventListener("click", join, true); document.addEventListener("keydown", join, true);
    return off;
  }, []);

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
      const time = Math.min(1, elapsed / 1900);
      const v = Math.floor(100 * Math.min(real, time));
      setPct(v);
      setI(Math.min(WORDS.length - 1, Math.floor(time * WORDS.length)));
      if (v >= 100 && !left.current) {
        clearInterval(id); go.current();
      }
    }, 40);
    return () => clearInterval(id);
  }, []);

  if (gone) return null;
  const W = WORDS[i];
  return (
    <div className="loader ld2" ref={root} style={{ background: W.bg, color: W.fg }}>
      <div className="ld2-top mono"><span>Ashish Ranjan</span><span>Portfolio</span></div>
      <div className="ld2-mid">
        <div key={W.w} className="ld2-word display">{W.w}</div>
        <div key={W.s} className="ld2-sub serif">{W.s}</div>
      </div>
      <div className="ld2-foot mono">
        <span className="ld2-line"><i style={{ transform: `scaleX(${pct / 100})`, background: W.fg }} /></span>
        <span>{String(pct).padStart(3, "0")}</span>
      </div>
    </div>
  );
}
