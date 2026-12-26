"use client";
import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Network from "./Network";

gsap.registerPlugin(ScrollTrigger);

const SAY = ["I'm", "Ashish.", "I"];
const FIX = "make things work and get people talking.".split(" ");

/** One stroke of the pen. pathLength keeps the drawing code the same for every length of line. */
const P = ({ d, red }: { d: string; red?: boolean }) => <path className={red ? "ink red" : "ink"} pathLength={1} d={d} />;

/** Three sides of the same person, each with the picture I'd draw on a napkin to explain it. */
const NOTES: { id: string; head: string; text: string; art: ReactNode }[] = [
  {
    id: "builder", head: "I make the boring parts run themselves.",
    text: "I set up workflows and automations, so people can spend their time on the work that needs them.",
    art: <>
      <P d="M14 62 C30 59 48 60 64 62 C66 76 66 90 64 102 C48 105 30 104 14 102 C12 88 12 75 14 62" /><P d="M25 76 C34 74 44 75 53 76" /><P d="M25 88 C32 87 38 87 44 88" />
      <P d="M66 78 C84 74 90 46 110 40" /><P d="M100 36 L111 40 L105 50" /><P d="M66 88 C84 94 90 120 110 126" /><P d="M104 116 L111 126 L99 130" />
      <P d="M114 22 C130 19 148 20 162 22 C164 34 164 46 162 58 C148 61 130 60 114 58 C112 46 112 34 114 22" /><P d="M127 40 C131 44 134 48 136 51 C140 42 145 35 151 30" />
      <P d="M114 108 C130 105 148 106 162 108 C164 120 164 132 162 144 C148 147 130 146 114 144 C112 132 112 120 114 108" /><P d="M127 126 C131 130 134 134 136 137 C140 128 145 121 151 116" />
      <P red d="M166 40 C196 46 210 66 208 86 C205 110 190 122 167 127" /><P red d="M177 116 L166 127 L180 133" /><P red d="M178 72 C183 77 189 81 195 84 C189 88 183 92 178 97 C177 88 177 80 178 72" />
    </>,
  },
  {
    id: "guide", head: "I like showing people the way.",
    text: "If someone's stuck, I'll sit with them until it makes sense.",
    art: <>
      <P d="M108 14 C113 13 116 14 119 15 C120 58 120 104 119 148 C115 149 111 149 108 148 C107 104 107 58 108 14" />
      <P red d="M96 26 C124 23 152 24 178 26 L196 42 L179 58 C152 60 124 60 96 58 C94 47 94 36 96 26" /><P red d="M114 42 C128 40 142 41 156 42" /><P red d="M147 33 L157 42 L147 51" />
      <P d="M132 70 C104 67 76 68 50 70 L33 85 L49 101 C76 104 104 103 131 101 C133 91 133 80 132 70" /><P d="M58 85 C78 83 96 84 114 85" />
      <P d="M44 149 C80 144 140 144 186 149" /><P d="M70 146 C68 138 65 133 61 129" /><P d="M75 146 C76 138 78 133 81 128" /><P d="M154 145 C153 138 150 134 147 131" /><P d="M159 145 C160 138 163 133 167 130" />
    </>,
  },
  {
    id: "host", head: "Hand me the mic.",
    text: "I love public speaking and hosting. Give me a room full of people and I'm happy.",
    art: <>
      <P d="M97 18 C109 9 125 14 130 27 C135 42 127 55 113 57 C98 58 88 47 89 34 C90 27 93 22 97 18" /><P d="M90 38 C103 41 118 37 130 28" /><P d="M96 20 C100 32 107 45 117 56" /><P d="M112 12 C114 25 121 38 130 43" />
      <P d="M97 54 C94 58 95 62 99 64 C108 67 120 65 127 60 C129 56 128 52 126 49" /><P d="M101 65 C103 82 105 98 107 113 C111 115 116 115 119 113 C121 97 122 80 123 63" />
      <P red d="M148 22 C154 31 154 43 149 52" /><P red d="M162 14 C171 28 171 46 163 60" /><P red d="M72 22 C66 31 66 43 71 52" /><P red d="M58 14 C49 28 49 46 57 60" />
      <P d="M22 150 C23 133 47 133 49 150" /><P d="M36 137 C27 136 27 121 36 121 C45 121 45 136 36 137" /><P d="M62 152 C63 136 87 136 89 152" /><P d="M76 139 C67 138 67 124 76 124 C85 124 85 138 76 139" />
      <P d="M136 152 C137 136 161 136 163 152" /><P d="M150 139 C141 138 141 124 150 124 C159 124 159 138 150 139" /><P d="M176 150 C177 133 201 133 203 150" /><P d="M190 137 C181 136 181 121 190 121 C199 121 199 136 190 137" />
    </>,
  },
];

/**
 * The first page after the shop: my own introduction, still being corrected. One word gets struck
 * out and the right ones go in by hand, then three quick drawings cover the rest of me. On a
 * big screen the page holds still while the pen moves; on a phone each piece draws as you reach it.
 */
export default function Statement() {
  const root = useRef<HTMLElement>(null), guess = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current!, $ = (s: string, from: Element = el) => Array.from(from.querySelectorAll(s));
    const mm = gsap.matchMedia(el);
    const hide = () => {
      gsap.set($(".ink"), { strokeDashoffset: 1, opacity: 0 });
      gsap.set($(".st-fix span"), { clipPath: "inset(-20% 108% -20% -5%)" });
    };
    const draw = (tl: gsap.core.Timeline, paths: Element[], at: number | string, each: number, gap: number) =>
      tl.to(paths, { strokeDashoffset: 0, duration: each, stagger: gap, ease: "power1.inOut" }, at).to(paths, { opacity: 1, duration: 0.01, stagger: gap }, at);
    const headline = (tl: gsap.core.Timeline) => {
      tl.fromTo($(".st-w"), { opacity: 0, y: "0.35em" }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.09, ease: "power2.out" }, 0);
      draw(tl, $(".st-out .ink"), ">-0.05", 0.5, 0.2);
      tl.to($(".st-out"), { opacity: 0.5, duration: 0.3 }, "<0.3");
      tl.to($(".st-fix span"), { clipPath: "inset(-20% -5% -20% -5%)", duration: 0.28, stagger: 0.2, ease: "none" }, ">");
    };
    const note = (tl: gsap.core.Timeline, n: Element, at: number | string) => {
      draw(tl, $(".ink", n), at, 0.3, 0.07);
      tl.fromTo($("h3, p", n), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.08, ease: "power2.out" }, "<0.2");
    };

    mm.add("(min-width: 761px) and (prefers-reduced-motion: no-preference)", () => {
      hide();
      // the opening line starts while the page is still sliding up, so it never arrives empty
      const a = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 58%", end: "top -45%", scrub: 0.25 } });
      headline(a);
      const b = gsap.timeline({ scrollTrigger: { trigger: el, start: "top -38%", end: "bottom 112%", scrub: 0.25 } });
      b.fromTo($(".st-guess"), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.2);
      $(".st-note").forEach((n, i) => note(b, n, i * 0.95));
    });
    mm.add("(max-width: 760px) and (prefers-reduced-motion: no-preference)", () => {
      hide();
      headline(gsap.timeline({ scrollTrigger: { trigger: $(".st-say")[0], start: "top 74%" } }).timeScale(1.1));
      $(".st-note").forEach((n) => note(gsap.timeline({ scrollTrigger: { trigger: n, start: "top 76%" } }), n, 0));
    });
    return () => mm.revert();
  }, []);

  return (
    <section className="statement" ref={root}>
      <div className="st-page">
        <Network guess={guess} />
        <h2 className="st-say">
          {SAY.map((w) => <span key={w}><span className="st-w">{w}</span> </span>)}
          <span className="st-w"><s className="st-out">write code
            <svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden><P red d="M4 46 C60 34 120 52 180 40 C220 33 262 45 296 36" /><P red d="M292 50 C230 42 170 60 110 48 C70 41 34 55 8 56" /></svg>
          </s></span>{" "}
          <ins className="st-fix">{FIX.map((w) => <span key={w}>{w} </span>)}</ins>
        </h2>
        <div className="st-notes">
          {NOTES.map((n) => (
            <article className="st-note" key={n.id}>
              <svg viewBox="0 0 224 164" aria-hidden>{n.art}</svg>
              <h3>{n.head}</h3>
              <p>{n.text}</p>
            </article>
          ))}
        </div>
        <div className="st-foot">
          <p className="st-guess">This page is guessing which side of me you&apos;re reading: <b ref={guess}>one second</b></p>
        </div>
      </div>
    </section>
  );
}
