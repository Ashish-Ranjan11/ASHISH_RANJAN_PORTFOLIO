"use client";
import Scene, { useCan3D } from "./Scene";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CHAPTERS } from "@/data/chapters";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

const BookScene = dynamic(() => import("./BookScene"), { ssr: false });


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
      trigger: root.current, start: "top top", end: "bottom 200%", // the last screenful belongs to the silk that rises over it
      onUpdate: (s) => {
        progress.current = s.progress;
        const k = Math.floor(s.progress * 8.15 - 0.55); // a rustle as each leaf goes over
        if (k !== turned) { turned = k; sfx.whoosh(); }
      },
    });
    // nothing to draw once the silk has closed over the table
    const under = ScrollTrigger.create({ trigger: root.current, start: "bottom bottom", onEnter: () => setLive(false), onLeaveBack: () => setLive(true) });
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting && !under.isActive && under.progress === 0));
    // the pages are printed a little before they are needed, not on the frame they appear
    const soon = new IntersectionObserver(([e]) => { setNear(e.isIntersecting); }, { rootMargin: "60% 0px 420% 0px" });
    io.observe(root.current!); soon.observe(root.current!);
    return () => { st.kill(); under.kill(); io.disconnect(); soon.disconnect(); };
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
