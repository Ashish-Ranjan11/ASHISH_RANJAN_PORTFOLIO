"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ago, landName, leaveLight, leaveMessage, refresh, useSite } from "@/lib/site";
import { sfx } from "@/lib/audio";

type Orb = { x: number; y: number; country: string | null; at: number };
const lit = (x: number, y: number): Orb => ({ x, y, country: null, at: Date.now() });
const KEY = "my-light", MOST = 28;
const mine = (): Orb | null => { try { const l = JSON.parse(localStorage.getItem(KEY) ?? "null"); return l && typeof l.x === "number" && typeof l.y === "number" ? l : null; } catch { return null; } };

/**
 * With the lamps out, the shop is only as bright as the people who have been here. Anyone can put
 * one light anywhere on the picture; it shows the corner it hangs in (ShopScene does that part), and
 * whoever comes next sees it. A note can go with it, which comes to me and is never shown here.
 * `orbs` hands the positions to the shader: x, y, strength, reach.
 */
export default function Lights({ dark, orbs }: { dark: boolean; orbs: React.RefObject<Float32Array> }) {
  const box = useRef<HTMLDivElement>(null), site = useSite();
  const [own, setOwn] = useState<Orb | null>(null), [step, setStep] = useState<"idle" | "place" | "write" | "done">("idle");
  const [note, setNote] = useState(""), [name, setName] = useState(""), [reply, setReply] = useState(""), [said, setSaid] = useState(""), [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!dark) return;
    const id = requestAnimationFrame(() => { const l = mine(); if (l) { setOwn((o) => o ?? l); setStep((s) => (s === "idle" ? "done" : s)); } });
    // other people's lights turn up while you watch
    refresh(); const again = setInterval(refresh, 8000);
    return () => { cancelAnimationFrame(id); clearInterval(again); };
  }, [dark]);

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

  const put = (e: React.MouseEvent) => {
    const r = box.current!.getBoundingClientRect(), hold = (n: number) => Math.max(0.05, Math.min(0.95, n));
    setOwn(lit(hold((e.clientX - r.left) / r.width), hold((e.clientY - r.top) / r.height)));
    setStep("write"); sfx.bell(4);
  };
  const finish = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    setBusy(true);
    const text = e ? note.trim() : "";
    const [kept, sent] = await Promise.all([leaveLight(own!.x, own!.y), text ? leaveMessage({ message: text, name, reply, from: "light" }) : true]);
    setBusy(false);
    if (text && !sent) { setSaid("That didn't go through. Try once more?"); return; }
    try { localStorage.setItem(KEY, JSON.stringify(own)); } catch { /* private window */ }
    setSaid(text ? "Got it, I'll read it soon." : kept ? "Thank you. Yours stays on." : "Thank you."); setStep("done"); sfx.bell(2); refresh();
  };

  return (
    <div className={`li${dark ? " is-dark" : ""} is-${step}`} ref={box}>
      {step === "place" && dark && <button type="button" className="li-sheet" aria-label="Put your light here" onClick={put} />}
      {all.map((l, i) => { const land = landName(l.country); return (
        <button type="button" key={`${l.x}-${l.y}`} className={`li-orb${l === own ? " is-own" : ""}`} tabIndex={dark ? 0 : -1}
          style={{ left: `${l.x * 100}%`, top: `${l.y * 100}%`, "--d": `${i * 0.07}s` } as CSSProperties} aria-label={`${l === own ? "Your light" : `A light from ${land || "someone"}`}, ${ago(l.at)}`}>
          {!(l === own && step === "write") && <span className={`li-tag lg${l.x > 0.7 ? " to-left" : l.x < 0.3 ? " to-right" : ""}${l.y < 0.24 ? " below" : ""}`}><b>{l === own ? "Yours" : land || "Someone"}</b><i>{ago(l.at)}</i></span>}
        </button>
      ); })}
      {step === "write" && own && dark && (
        <form className={`li-write lg${own.x > 0.55 ? " at-left" : ""}`} style={{ "--x": own.x, "--y": own.y } as CSSProperties} onSubmit={finish}>
          <label className="li-say" htmlFor="li-note">Say something?</label>
          <textarea id="li-note" value={note} maxLength={1000} rows={3} placeholder="Only I get to read this." onChange={(e) => { setNote(e.target.value); setSaid(""); }} />
          <div className="li-two">
            <input value={name} maxLength={80} autoComplete="name" placeholder="Your name" aria-label="Your name" onChange={(e) => setName(e.target.value)} />
            <input value={reply} maxLength={160} autoComplete="email" placeholder="Email or Insta" aria-label="Email or Instagram, if you'd like a reply" onChange={(e) => setReply(e.target.value)} />
          </div>
          {said && <p className="li-err" role="alert">{said}</p>}
          <div className="li-end"><button type="submit" className="li-go" disabled={busy || note.trim().length < 2}><i aria-hidden />{busy ? "Sending" : "Send"}</button><button type="button" className="li-no" disabled={busy} onClick={() => finish()}>Just the light</button></div>
        </form>
      )}
      {step !== "write" && (
        <div className="li-card lg" aria-live="polite">
          {step === "idle" && <><p>I&apos;m closing up. <br />Leave a light on for whoever comes next.</p><button type="button" className="li-go" onClick={() => { sfx.click(); setStep("place"); }}><i aria-hidden />Leave a light</button></>}
          {step === "place" && <><p>Tap anywhere in the dark.</p><button type="button" className="li-no" onClick={() => setStep("idle")}>Never mind</button></>}
          {step === "done" && <p>{said || "Yours is still on."}</p>}
          {site && step !== "place" && <small>{site.visitors.toLocaleString("en-IN")} {site.visitors === 1 ? "person has" : "people have"} been here, {site.lights} left a light.</small>}
        </div>
      )}
    </div>
  );
}
