"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { STACK } from "@/data/projects";
import Scene from "./Scene";

gsap.registerPlugin(ScrollTrigger);

const ToolSphere = dynamic(() => import("./ToolSphere"), { ssr: false });

const PHONE = "(max-width: 760px)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** The stack section's moving part: scroll progress through the section drives the sphere. */
export default function StackCarousel({ active }: { active: boolean }) {
  const phone = useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches, () => false);
  const progress = useRef(0);
  useEffect(() => {
    const head = document.querySelector<HTMLElement>(".sec-stack .stack-head"), hint = document.querySelector<HTMLElement>(".sec-stack .stack-hint");
    const st = ScrollTrigger.create({
      trigger: ".sec-stack", start: "top top", end: "bottom bottom",
      onUpdate: (s) => {
        progress.current = s.progress;
        // the title steps back while the tiles file onto their shelves
        const o = String(1 - Math.max(0, Math.min(1, (s.progress - 0.58) / 0.12)));
        if (head) head.style.opacity = o;
        if (hint) hint.style.opacity = o;
      },
    });
    return () => st.kill();
  }, []);
  return (
    <>
      <Scene flat={<ul className="stack-flat" aria-hidden>{STACK.map((s) => <li key={s.label}>{s.label}</li>)}</ul>}>
        <ToolSphere active={active} progress={progress} phone={phone} />
      </Scene>
      {/* the same list for screen readers, since the tiles are drawn in WebGL */}
      <p className="sr-only">{STACK.map((s) => s.label).join(", ")}</p>
    </>
  );
}
