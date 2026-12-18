"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

/** Each role is set like a poster: the designer side of me gets to show, not tell. */
const POSTERS = [
  {
    no: "01", word: "ARGUE", org: "Reverbs", detail: "The Debating & Literary Club · SMIT", role: "Co-Lead",
    line: "Co-leading the campus debating and literary club: debates, Model UN and literary events, and the people who run them.",
    bg: "#f1ece1", ink: "#0c0b10", accent: "#ff3d9a",
  },
  {
    no: "02", word: "FRAME", org: "CINEMATES", detail: "SMIT", role: "Executive Director, Design",
    line: "Leading the club's visual design: identity, posters and visual storytelling for every screening and event.",
    bg: "#ff3d9a", ink: "#0c0b10", accent: "#f1ece1",
  },
  {
    no: "03", word: "PERSUADE", org: "Model UN · Debate", detail: "conferences & circuits", role: "Delegate & Speaker",
    line: "Research, rebuttal and diplomacy under a clock: the same muscle I use to defend a model's numbers.",
    bg: "#2f3cff", ink: "#f1ece1", accent: "#d4ff3a",
  },
];

/**
 * Beyond the code: a slit opens onto the stage (clip-path reveal),
 * then three role posters slide past horizontally as you scroll.
 */
export default function Beyond() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const track = root.current!.querySelector<HTMLElement>(".bp-track")!;
      let lastPoster = -1;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.7,
          onUpdate: (s) => { const k = Math.floor(Math.max(0, s.progress - 0.35) / 0.2); if (k !== lastPoster && k >= 0 && k < 3) { lastPoster = k; sfx.whoosh(); } },
        },
      });
      tl.fromTo(".bp-mask", { clipPath: "inset(30% 49.5% 30% 49.5%)" }, { clipPath: "inset(0% 49.5% 0% 49.5%)", duration: 0.35, ease: "power2.inOut" })
        .to(".bp-mask", { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: "expo.inOut" })
        .fromTo(".bp-word", { yPercent: 110 }, { yPercent: 0, stagger: 0.1, duration: 0.5, ease: "expo.out" }, "-=0.3")
        .to(track, { x: () => -(track.scrollWidth - innerWidth), duration: 3, ease: "none" }, "+=0.15")
        .to({}, { duration: 0.2 });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="beyond" ref={root} id="beyond">
      <div className="bp-stage">
        <div className="bp-mask">
          <div className="bp-track">
            <div className="bp-intro">
              <div className="mono bp-k">BEYOND THE CODE</div>
              <h2 className="display bp-title">
                <span className="bp-line"><span className="bp-word">I <span className="serif">design,</span></span></span>
                <span className="bp-line"><span className="bp-word">I <span className="cond">DEBATE,</span></span></span>
                <span className="bp-line"><span className="bp-word"><span className="serif">and</span> I LEAD.</span></span>
              </h2>
              <p className="serif bp-sub">The rooms outside the lab: where I learned to argue for an idea, and to make it look right.</p>
              <div className="mono bp-scroll">keep scrolling →</div>
            </div>
            {POSTERS.map((p) => (
              <article key={p.no} className="bp-poster" style={{ background: p.bg, color: p.ink, ["--acc" as string]: p.accent }} onMouseEnter={() => sfx.hover()}>
                <div className="bp-ptop mono"><span>{p.no} / 03</span><span>{p.detail}</span></div>
                <div className="bp-giant display">{p.word}</div>
                <div className="bp-pbottom">
                  <div>
                    <div className="display bp-org">{p.org}</div>
                    <div className="serif bp-role">{p.role}</div>
                  </div>
                  <p>{p.line}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
