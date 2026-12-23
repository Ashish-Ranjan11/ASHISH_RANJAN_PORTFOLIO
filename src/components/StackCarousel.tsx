"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useSyncExternalStore } from "react";
import ICONS from "@/data/icons.json";
import { STACK } from "@/data/projects";

const icons = ICONS as Record<string, { t: string; p: string; h: string }>;

// three.js only comes down on desktop; phones never ask for the chunk
const StackCylinder = dynamic(() => import("./StackCylinder"), { ssr: false });

const PHONE = "(max-width: 760px), (pointer: coarse)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const isPhone = () => window.matchMedia(PHONE).matches;

function Chip({ item }: { item: (typeof STACK)[number] }) {
  const ic = icons[item.key];
  // very dark brand marks (Next.js, GitHub...) would vanish on the chip, so they take the text colour
  let fill = "currentColor";
  if (ic) {
    const n = parseInt(ic.h, 16);
    const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    if (lum >= 0.3) fill = "#" + ic.h;
  }
  return (
    <span className="stack-chip">
      {ic && <svg viewBox="0 0 24 24" aria-hidden><path d={ic.p} fill={fill} /></svg>}
      {item.label}
    </span>
  );
}

/** Phones get two drifting rows of chips instead of the WebGL cylinder. */
function Marquee() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const io = new IntersectionObserver(([e]) => el.classList.toggle("is-off", !e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const half = Math.ceil(STACK.length / 2);
  const rows = [STACK.slice(0, half), STACK.slice(half)];
  return (
    <div className="stack-marquee is-off" ref={ref} aria-label={STACK.map((s) => s.label).join(", ")}>
      {rows.map((row, r) => (
        <div key={r} className={`stack-row${r ? " rev" : ""}`} aria-hidden>
          {/* the track holds the row twice so a -50% shift loops without a seam */}
          <div className="stack-track">
            {row.concat(row).map((s, i) => <Chip key={i} item={s} />)}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function StackCarousel({ active = true }: { active?: boolean }) {
  const phone = useSyncExternalStore(subscribe, isPhone, () => true);
  return phone ? <Marquee /> : <StackCylinder active={active} />;
}
