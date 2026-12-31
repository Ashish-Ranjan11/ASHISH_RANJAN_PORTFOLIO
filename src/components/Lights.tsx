"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ago, landName, leaveLight, leaveMessage, refresh, useSite } from "@/lib/site";
import { sfx } from "@/lib/audio";

type Orb = { x: number; y: number; country: string | null; at: number };
const lit = (x: number, y: number): Orb => ({ x, y, country: null, at: Date.now() });
const KEY = "my-light", MOST = 28;
/** Somewhere dark: of a few guesses, the one furthest from the lights already up. */
const gap = (others: Orb[]) => {
  const tall = innerWidth < 760; let best = lit(0.5, 0.55), far = -1;
  for (let i = 0; i < 14; i++) {
    const x = 0.12 + Math.random() * 0.76, y = tall ? 0.44 + Math.random() * 0.32 : 0.2 + Math.random() * 0.42;
    if (!tall && x < 0.34 && y < 0.52) continue; // the card hangs here
    const d = Math.min(1, ...others.map((o) => Math.hypot(o.x - x, o.y - y)));
    if (d > far) { far = d; best = lit(x, y); }
  }
  return best;
};
const mine = (): Orb | null => { try { const l = JSON.parse(localStorage.getItem(KEY) ?? "null"); return l && typeof l.x === "number" && typeof l.y === "number" ? l : null; } catch { return null; } };

/**
 * With the lamps out, the shop is only as bright as the people who have been here. Anyone can put
 * one up by writing me a line. It finds a gap for itself and shows the corner it hangs in (ShopScene
 * does that part), and whoever comes next sees it. The line comes to me and is never shown here.
 * `orbs` hands the positions to the shader: x, y, strength, reach.
 */
export default function Lights({ here, dark, orbs, dim }: { /** the shop front has arrived */ here: boolean; dark: boolean; orbs: React.RefObject<Float32Array>; /** put the lamps out, so a new light can be seen */ dim: () => void }) {
  const box = useRef<HTMLDivElement>(null), site = useSite();
  const [own, setOwn] = useState<Orb | null>(null), [step, setStep] = useState<"idle" | "write" | "done">("idle"), [asked, setAsked] = useState(false);
  const [note, setNote] = useState(""), [reply, setReply] = useState(""), [said, setSaid] = useState(""), [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!here) return;
    const id = requestAnimationFrame(() => { const l = mine(); if (l) { setOwn((o) => o ?? l); if (!asked) setStep("done"); } });
    // other people's lights turn up while you watch
    refresh(); const again = setInterval(refresh, 8000);
    return () => { cancelAnimationFrame(id); clearInterval(again); };
  }, [here, asked]);

  // the same light coming back from the database isn't drawn twice
  const all = [...(own ? [own] : []), ...(site?.recent ?? []).filter((l) => !own || Math.hypot(l.x - own.x, l.y - own.y) > 0.004)].slice(0, MOST);
  const drawn = useRef(all);
  useEffect(() => { drawn.current = all; });

  // each one comes up in turn, then breathes a little
  useEffect(() => {
    const buf = orbs.current!, now = new Float32Array(MOST);
    let raf = 0;
    const tick = (t: number) => {
      let left = false;
      for (let i = 0; i < MOST; i++) {
        const l = drawn.current[i], want = dark && l ? 1 : 0;
        now[i] += (want - now[i]) * 0.05; if (want || now[i] > 0.002) left = true;
        if (l) { buf[i * 4] = l.x; buf[i * 4 + 1] = 1 - l.y; buf[i * 4 + 3] = 1.1; }
        buf[i * 4 + 2] = now[i] * (0.9 + 0.1 * Math.sin(t / 900 + i * 2.1));
      }
      raf = dark || left ? requestAnimationFrame(tick) : 0;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dark, orbs]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = note.trim();
    if (busy || !text) return;
    setBusy(true);
    const light = own ?? gap(all);
    const sent = await leaveMessage({ message: text, reply: reply.trim() || undefined, from: "light" });
    setBusy(false);
    if (!sent) { setSaid("That didn't go through. Try once more?"); return; }
    if (!own) void leaveLight(light.x, light.y).then(refresh);
    try { localStorage.setItem(KEY, JSON.stringify(light)); } catch { /* private window */ }
    dim(); carry(light, () => { setOwn(light); sfx.bell(2); });
    setNote(""); setReply(""); setSaid("Got it. That new light up there is yours."); setStep("done");
  };
  /** The light goes from the button to the gap it has found in the shop, on a curve, by hand as it were. */
  const carry = (to: Orb, then: () => void) => {
    const from = box.current!.querySelector(".li-go"), a = from?.getBoundingClientRect(), b = box.current!.getBoundingClientRect();
    if (!a || matchMedia("(prefers-reduced-motion: reduce)").matches) { then(); return; }
    const orb = document.createElement("i"); orb.className = "li-fly"; box.current!.append(orb);
    const x = a.left - b.left + a.width / 2, y = a.top - b.top + a.height / 2, X = to.x * b.width, Y = to.y * b.height;
    gsap.timeline({ onComplete: () => { orb.remove(); then(); } }).set(orb, { x, y, scale: 0.3 }).to(orb, { scale: 1.7, duration: 0.35, ease: "back.out(3)" }).to(orb, { x: X, duration: 1.5, ease: "power1.inOut" }, 0.25).to(orb, { y: Math.min(y, Y) - 90, duration: 0.75, ease: "power2.out" }, 0.25).to(orb, { y: Y, duration: 0.75, ease: "power2.in" }, 1).to(orb, { scale: 1, duration: 0.4 }, 1.4);
  };
  const open = () => { setAsked(true); setSaid(""); sfx.bell(1); sfx.dust(); setStep("write"); };

  return (
    <div className={`li${here ? " is-here" : ""}${dark ? " is-dark" : ""} is-${step}`} ref={box}>
      <div className="li-orbs">
      {all.map((l, i) => { const land = landName(l.country); return (
        <button type="button" key={`${l.x}-${l.y}`} className={`li-orb${l === own ? " is-own" : ""}`} tabIndex={dark ? 0 : -1}
          style={{ left: `${l.x * 100}%`, top: `${l.y * 100}%`, "--d": `${i * 0.07}s` } as CSSProperties} aria-label={`${l === own ? "Your light" : `A light from ${land || "someone"}`}, ${ago(l.at)}`}>
          <span className={`li-tag lg${l.x > 0.7 ? " to-left" : l.x < 0.3 ? " to-right" : ""}${l.y < 0.24 ? " below" : ""}`}><b>{l === own ? "Yours" : land || "Someone"}</b><i>{ago(l.at)}</i></span>
        </button>
      ); })}
      </div>
      <div className="li-hang"><div className="li-card lg" aria-live="polite">
        {step === "write" ? (
          <form className="li-write" onSubmit={send}>
            <label htmlFor="li-note">Leave me a message</label>
            <p className="li-sub">It goes up in the shop as a light.</p>
            <textarea id="li-note" autoFocus={asked && matchMedia("(pointer: fine)").matches} value={note} maxLength={1000} rows={4} placeholder="Say anything. Only I read these." onChange={(e) => { setNote(e.target.value); setSaid(""); }}
              onKeyDown={(e) => { if (e.key === "Escape") setStep(own ? "done" : "idle"); if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form!.requestSubmit(); }} />
            <input className="li-back" value={reply} maxLength={160} autoComplete="email" placeholder="Where do I write back? (optional)" aria-label="Your email, or any handle I can reach you on" onChange={(e) => setReply(e.target.value)} />
            {said && <p className="li-err" role="alert">{said}</p>}
            <div className="li-end"><button type="submit" className="li-go" disabled={busy || !note.trim()}><i aria-hidden />{busy ? "Sending" : "Send"}</button><button type="button" className="li-no" onClick={() => setStep(own ? "done" : "idle")}>Close</button></div>
          </form>
        ) : (
          <>
            {step === "idle" ? (
              <button type="button" className="li-lamp" onClick={open} onMouseEnter={() => sfx.hover()}><i aria-hidden /><b>Leave a light</b></button>
            ) : <><p>{said || "Yours is still on."}</p><button type="button" className="li-no" onClick={open}>Write again</button></>}
            {site && <small>{site.visitors.toLocaleString("en-IN")} {site.visitors === 1 ? "person has" : "people have"} been here, {site.lights} left a light.</small>}
          </>
        )}
      </div></div>
    </div>
  );
}
