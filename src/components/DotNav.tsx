"use client";
import { useEffect, useRef, useState } from "react";
import { CONTACT } from "@/data/projects";
import { Octocat } from "./AppIcon";
import { sfx } from "@/lib/audio";
import { useSound } from "@/lib/useSound";

const PLACES: [string, string][] = [
  ["Home", ".sec-hero"], ["Introduction", ".statement"], ["Experience", ".about"], ["Selected work", ".work-intro"],
  ["Tools", ".sec-stack"], ["Beyond the code", ".beyond"], ["Get in touch", ".lb"], ["Leave a message", ".ft-dusk"],
];
const LINKS: [string, string][] = [
  ["Email", `mailto:${CONTACT.email}`], ["LinkedIn", CONTACT.linkedin], ["GitHub", CONTACT.github], ["Resume", CONTACT.resume],
];

/**
 * The menu is two dots on the left edge. They drift apart when you come near, and turn into a
 * pane of glass with the whole site on it when you press them.
 */
export default function DotNav() {
  const [open, setOpen] = useState(false);
  const [here, setHere] = useState(0);
  const box = useRef<HTMLElement>(null);
  const { on, toggle } = useSound();

  // note which section is under the middle of the screen while the menu is open
  useEffect(() => {
    if (!open) return;
    const find = () => {
      let k = 0;
      PLACES.forEach(([, sel], i) => { const el = document.querySelector(sel); if (el && el.getBoundingClientRect().top < innerHeight * 0.5) k = i; });
      setHere(k);
    };
    find();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("scroll", find, { passive: true }); addEventListener("keydown", key); addEventListener("pointerdown", away);
    return () => { removeEventListener("scroll", find); removeEventListener("keydown", key); removeEventListener("pointerdown", away); };
  }, [open]);

  const go = (sel: string) => { sfx.click(); setOpen(false); dispatchEvent(sel === ".sec-hero" ? new Event("go-top") : new CustomEvent("go-to", { detail: sel })); };

  return (
    <nav className={`dn${open ? " open" : ""}`} ref={box} aria-label="Main">
      <button type="button" className="dn-dots" aria-expanded={open} aria-controls="dn-panel" aria-label={open ? "Close menu" : "Open menu"} onClick={() => { sfx.click(); setOpen((v) => !v); }} onMouseEnter={() => sfx.hover()}>
        <i /><i />
      </button>
      <div className="dn-panel lg" id="dn-panel" inert={!open}>
        <ul className="dn-places">
          {PLACES.map(([label, sel], i) => (
            <li key={sel} style={{ "--k": i } as React.CSSProperties}>
              <button type="button" className={i === here ? "on" : ""} aria-current={i === here || undefined} onClick={() => go(sel)} onMouseEnter={() => sfx.hover()}>{label}</button>
            </li>
          ))}
        </ul>
        <div className="dn-foot">
          {LINKS.map(([label, href]) => <a key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" aria-label={label}>{label === "GitHub" ? <Octocat /> : label}</a>)}
          <button type="button" className="dn-sound" onClick={toggle} aria-pressed={on}><span className={`disc-s${on ? " on" : ""}`} aria-hidden />{on ? "Music on" : "Music off"}</button>
        </div>
      </div>
    </nav>
  );
}
