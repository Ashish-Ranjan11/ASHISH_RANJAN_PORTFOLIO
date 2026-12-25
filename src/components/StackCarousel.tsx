"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";
import { TOOLS } from "@/data/tools";
import Scene from "./Scene";

gsap.registerPlugin(ScrollTrigger);

const Cabinet = dynamic(() => import("./Cabinet"), { ssr: false });

const PHONE = "(max-width: 760px)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** The tools section's moving part: scrolling steps back from the cabinet, then its drawers are yours. */
export default function StackCarousel({ active }: { active: boolean }) {
  const phone = useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches, () => false);
  const progress = useRef(0);
  const [i, setI] = useState(-1), [seen, setSeen] = useState(false);
  useEffect(() => {
    // draws only while it is on screen, and holds its last frame as it leaves
    const st = ScrollTrigger.create({ trigger: ".sec-stack", start: "top bottom", end: "bottom bottom", onUpdate: (s) => { const run = s.end - s.start, vh = window.innerHeight; progress.current = (s.progress * run - vh) / (run - vh); }, onToggle: (s) => setSeen(s.isActive) });
    return () => st.kill();
  }, []);
  const tool = TOOLS[i];
  return (
    <>
      <Scene flat={<ul className="stack-flat" aria-hidden>{TOOLS.map((s) => <li key={s.key}>{s.label}</li>)}</ul>}>
        <Cabinet active={active && seen} progress={progress} phone={phone} onOpen={setI} />
      </Scene>
      <div className="stack-note" aria-hidden>
        {tool ? <div key={tool.key}><b>{tool.label}</b><span><i style={{ background: tool.paint }} />{tool.used.length ? `in ${tool.used.join(", ")}` : tool.kind}</span></div> : <div><span>{TOOLS.length} drawers. Open one.</span></div>}
      </div>
      {/* the same list for screen readers, since the drawers are drawn in 3D */}
      <p className="sr-only">{TOOLS.map((s) => s.label).join(", ")}</p>
    </>
  );
}
