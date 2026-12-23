"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { CONTACT } from "@/data/projects";
import { sfx } from "@/lib/audio";
import { useMagnetic } from "@/lib/magnetic";

const GlassSurface = dynamic(() => import("./rb/GlassSurface"), { ssr: false });

// One look for every piece of glass on the screen, so they read as the same material.
const GLASS = {
  refraction: 1.4,
  depth: 22,
  dispersion: 0.55,
  frost: 9,
  tint: "#ffffff",
  tintOpacity: 0.1,
  shine: 2.4,
  shadow: 0.55,
  adaptive: false,
} as const;

/**
 * Opening screen. A small portrait in a lens of glass, the name in plain, confident type,
 * and a glass dock for the two things people come here for. The colour behind is a still
 * wash painted on the hero itself, which is exactly what the glass reads and bends.
 */
export default function Hero({ active }: { active: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useMagnetic(root, ".hero-btn");

  useEffect(() => {
    const el = root.current!;
    el.classList.toggle("is-paused", !active);
    if (active) el.classList.add("is-in");
  }, [active]);

  const goWork = () => {
    sfx.click();
    window.dispatchEvent(new CustomEvent("go-to", { detail: ".work-intro" }));
  };

  return (
    <div className="hero" ref={root}>
      <div className="hero-center">
        <div className="hero-portrait hero-rise">
          <GlassSurface {...GLASS} width={132} height={132} borderRadius={66} backdrop={root} depth={18} aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/me/avatar.jpg" alt="" width={104} height={104} />
          </GlassSurface>
        </div>

        <h1 className="hero-name hero-rise">Ashish Ranjan</h1>
        <p className="hero-line hero-rise">AI Engineer &amp; Creative Designer</p>
        <p className="hero-quote hero-rise">&ldquo;Intelligence you can see through.&rdquo;</p>

        <div className="hero-actions hero-rise">
          <GlassSurface {...GLASS} width={300} height={60} borderRadius={30} backdrop={root} className="hero-dock">
            <button type="button" className="hero-btn primary" onClick={goWork} onMouseEnter={() => sfx.hover()} data-cursor="open">
              View work <span aria-hidden>↘</span>
            </button>
            <a href={CONTACT.resume} target="_blank" rel="noreferrer" className="hero-btn" onClick={() => sfx.click()} onMouseEnter={() => sfx.hover()} data-cursor="open">
              Resume <span aria-hidden>↗</span>
            </a>
          </GlassSurface>
        </div>
      </div>

      <div className="hero-scroll" aria-hidden>
        <span className="hero-scroll-line" />
      </div>
    </div>
  );
}
