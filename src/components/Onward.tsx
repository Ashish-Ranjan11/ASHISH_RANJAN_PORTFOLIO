"use client";
import { useEffect, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sfx } from "@/lib/audio";

/**
 * The ID badge and the copyright line look like the bottom of the page, and they aren't. This stays
 * in view from the badge until the shop front and its message box have arrived.
 */
export default function Onward() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const st = ScrollTrigger.create({ trigger: ".ftx-mid", start: "top 62%", endTrigger: ".ft-dusk", end: "top 30%", onToggle: (s) => setOn(s.isActive) });
    return () => st.kill();
  }, []);
  return (
    <button type="button" className={`onward lg gem clear${on ? " is-on" : ""}`} tabIndex={on ? 0 : -1} aria-hidden={!on} onMouseEnter={() => sfx.hover()}
      onClick={() => { sfx.click(); dispatchEvent(new CustomEvent("go-to", { detail: ".ft-dusk" })); }}>
      <span>Scroll down<b>, leave me a message</b></span><i aria-hidden><svg viewBox="0 0 24 24"><path d="M12 4v15M5.5 12.5 12 19l6.5-6.5" /></svg></i>
    </button>
  );
}
