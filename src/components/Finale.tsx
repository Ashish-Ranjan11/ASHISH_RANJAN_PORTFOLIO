"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CONTACT } from "@/data/projects";
import Badge from "./Badge";
import Sikkim from "./Sikkim";
import Onward from "./Onward";
import Pitch from "./Pitch";
import AppIcon, { type App } from "./AppIcon";
import NightShop from "./NightShop";
import Drift from "./Drift";
import Cassette from "./Cassette";
import InkField from "./InkField";
import Visitors from "./Visitors";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

const RESUME = CONTACT.resume;

function Clock() {
  const [t, setT] = useState("");
  useEffect(() => {
    const f = () => setT(new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    f(); const id = setInterval(f, 1000); return () => clearInterval(id);
  }, []);
  return <>{t}</>;
}

const go = (sel: string) => { sfx.click(); window.dispatchEvent(new CustomEvent("go-to", { detail: sel })); };

/**
 * Closing sequence.
 * 1 · The footer, on apricot paper, coming up over the metro map:
 *     the last word, the ID badge, the index, a year of commits on a cassette.
 * 2 · The shop again. The sun sets on it as you scroll, the lamps go out, the name falls.
 */
export default function Finale() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const html = document.documentElement;
      ScrollTrigger.create({ trigger: ".ft-bar", start: "top bottom", onEnter: () => html.classList.add("at-end"), onLeaveBack: () => html.classList.remove("at-end") });
      gsap.fromTo(".ft-lip", { scaleY: 1 }, { scaleY: 0, ease: "none", scrollTrigger: { trigger: ".ft", start: "top bottom", end: "top 4%", scrub: true } });
      // and the top-left name would print over the footer's own type
      ScrollTrigger.create({ trigger: ".ft", start: "top 70px", onEnter: () => html.classList.add("in-ft"), onLeaveBack: () => html.classList.remove("in-ft") });
    }, root);
    return () => { ctx.revert(); document.documentElement.classList.remove("at-end", "in-ft"); };
  }, []);

  return (
    <section ref={root} id="contact" className="finale">
      <footer className="ft">
        <i className="ft-lip" aria-hidden />
        <div className="ft-inner">
          <div className="ft-wash" aria-hidden><InkField paper="#fbd7a0" inks={["#ffb65e", "#f79a78", "#ffecc4"]} strength={0.95} /></div>
          <div className="ftx-top">
            <Pitch />
          </div>

          <div className="ftx-mid">
            <div className="ftx-badge">
              <Sikkim />
              <Badge />
            </div>
            <div className="ftx-side"><div className="ftx-index">
              <div className="ft-cols ftx-cols">
                <div><div className="mono ft-h">Index</div>
                  {[["Work", ".sec-work"], ["Experience", ".about"], ["Stack", ".sec-stack"], ["Leave a message", ".ft-dusk"]].map(([l, s]) => (
                    <button key={l} className="ft-a gb" onClick={() => go(s)} onMouseEnter={() => sfx.hover()}>{l}</button>
                  ))}
                </div>
                <div><div className="mono ft-h">Elsewhere</div>
                  {([["email", "Email", `mailto:${CONTACT.email}`], ["linkedin", "LinkedIn", CONTACT.linkedin], ["github", "GitHub", CONTACT.github], ["resume", "Resume", RESUME]] as [App, string, string][]).map(([app, name, href]) => (
                    <a key={app} className="ft-app gb" href={href} target={app === "email" ? undefined : "_blank"} rel="noreferrer" onMouseEnter={() => sfx.hover()}><AppIcon app={app} /><span>{name}</span></a>
                  ))}
                </div>
              </div>
              <div className="ftx-now">
                <div className="mono ft-h">Now</div>
                <div className="ftx-now-row">
                  <div className="ft-now"><span className="ft-dot" /> <Clock /> <span className="dim">IST</span></div>
                  <div className="ft-now mono">27.18° N · 88.53° E</div>
                  <Visitors />
                  <div className="ft-now">Open to research collaborations, internships and UI/UX design</div>
                </div>
              </div>
            </div>
            <Cassette /></div>
          </div>

          <div className="ft-bar mono">
            <span>© 2026 ASHISH RANJAN. ALL RIGHTS RESERVED.</span>
            <span>Rangpo, Sikkim, India</span>
          </div>
        </div>
        <Drift on=".ft-inner" />
        <NightShop />
        <Onward />
      </footer>
    </section>
  );
}
