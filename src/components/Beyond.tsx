"use client";
import Scene, { useCan3D } from "./Scene";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

const BookScene = dynamic(() => import("./BookScene"), { ssr: false });

export type Chapter = { no: string; word: string; org: string; role: string; cutout: string; caption: string; /** the story, up to its last word */ text: string; /** that last word, which jumps to the next chapter */ leaps: string };

const CHAPTERS: Chapter[] = [
  {
    no: "one", word: "Argue", org: "Reverbs", role: "Co-Lead, the Debating & Literary Club of SMIT", cutout: "/shop/pop-mic.webp", caption: "In which everybody disagrees",
    text: "I co-lead Reverbs, the debating and literary club at SMIT. Most evenings there end in an argument, which is the whole idea. It taught me to have my reasons ready before anyone asks for them. Some things, though, are easier to explain with a", leaps: "picture.",
  },
  {
    no: "two", word: "Frame", org: "CINEMATES", role: "Executive Director, Design, SMIT", cutout: "/shop/pop-film.webp", caption: "In which the lights go down",
    text: "At CINEMATES I look after design: the posters, the look of the club, whatever goes on the wall before a screening. A poster has about two seconds to make you stop walking. Then it has to win over a complete", leaps: "stranger.",
  },
  {
    no: "three", word: "Persuade", org: "Model UN & debate", role: "Delegate and speaker", cutout: "/shop/pop-gavel.webp", caption: "In which somebody has to agree",
    text: "Model UN hands you a country and tells you to defend it, whether you agree with it or not. So you learn the other side's case first, then stand up and talk. I test my own models the same way, by arguing against them. Right, back on the", leaps: "shelf.",
  },
];

const PHONE = "(max-aspect-ratio: 9/10)";
const watch = (cb: () => void) => { const mq = matchMedia(PHONE); mq.addEventListener("change", cb); return () => mq.removeEventListener("change", cb); };

/** Life outside the lab, told as one story in three chapters, in a book off the shop's own shelf. */
export default function Beyond() {
  const root = useRef<HTMLElement>(null), progress = useRef(0);
  const [live, setLive] = useState(false), [near, setNear] = useState(false);
  const phone = useSyncExternalStore(watch, () => matchMedia(PHONE).matches, () => false);

  const can3D = useCan3D();

  useEffect(() => {
    if (!can3D) return;
    let turned = 0;
    const st = ScrollTrigger.create({
      trigger: root.current, start: "top top", end: "bottom bottom",
      onUpdate: (s) => {
        progress.current = s.progress;
        const k = Math.floor(s.progress * 8.15 - 0.55); // a rustle as each leaf goes over
        if (k !== turned) { turned = k; sfx.whoosh(); }
      },
    });
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting));
    // the pages are printed a little before they are needed, not on the frame they appear
    const soon = new IntersectionObserver(([e]) => { setNear(e.isIntersecting); }, { rootMargin: "260% 0px" });
    io.observe(root.current!); soon.observe(root.current!);
    return () => { st.kill(); io.disconnect(); soon.disconnect(); };
  }, [can3D]);

  // no 3D: the same story, simply printed
  const story = CHAPTERS.map((c) => <article key={c.no}><h3>{c.org}</h3><p>{c.role}</p><p>{c.text} {c.leaps}</p></article>);
  const flat = <div className="bk-flat"><h2>Beyond the code</h2>{story}</div>;
  if (!can3D) return <section className="beyond" id="beyond">{flat}</section>;

  return (
    <section className="beyond bk" ref={root} id="beyond">
      <div className="bk-stage" aria-hidden>{near && <Scene flat={flat}><BookScene live={live} phone={phone} progress={progress} chapters={CHAPTERS} /></Scene>}</div>
      <div className="sr-only">
        <h2>Beyond the code</h2>
        {story}
      </div>
    </section>
  );
}
