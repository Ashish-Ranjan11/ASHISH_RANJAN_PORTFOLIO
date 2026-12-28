"use client";
import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Octocat } from "./AppIcon";
import { LINKS } from "@/lib/badgeFace";
import BadgeLite from "./BadgeLite";

// three.js only ever loads on this path, and only once the badge is close to the viewport
const BadgeScene = dynamic(() => import("./BadgeScene"), { ssr: false });

const LITE = "(max-width: 760px), (pointer: coarse)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(LITE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const isLite = () => window.matchMedia(LITE).matches;

/** If WebGL can't start, fall back to the DOM badge rather than leaving a hole in the footer. */
class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <BadgeLite /> : this.props.children;
  }
}

function Desktop() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setNear(true); io.disconnect(); }
    }, { rootMargin: "220% 0px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  return (
    <div className="badge-desk" ref={ref}>
      {near && <Fallback><BadgeScene /></Fallback>}
      <p className="badge-hint" aria-hidden>Drag it. Tap for <Octocat /></p>
      {/* the canvas can't hold real links, so they're here for keyboards and screen readers */}
      <ul className="badge-sr">
        {LINKS.map((l) => (
          <li key={l.key}><a href={l.href} target={l.key === "email" ? undefined : "_blank"} rel="noopener noreferrer">{l.label}</a></li>
        ))}
      </ul>
    </div>
  );
}

/** A glass ID badge on a lanyard. WebGL on desktop, plain DOM on phones and touch screens. */
export default function Badge() {
  const lite = useSyncExternalStore(subscribe, isLite, () => true);
  return (
    <div className="badge" role="group" aria-label="Ashish Ranjan, ID badge">
      {lite ? <BadgeLite /> : <Desktop />}
    </div>
  );
}
