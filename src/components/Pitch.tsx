"use client";
import { useEffect, useRef, useState } from "react";
import { CONTACT } from "@/data/projects";
import { sfx } from "@/lib/audio";
import { leaveMessage } from "@/lib/site";

/** What people might write. The line types these out by itself until somebody takes over. */
const LIKE = ["a model that won't behave", "an event that needs a host", "a workflow eating my evenings", "an agent that gets lost", "a hackathon idea at 2 am"];

/**
 * The last question on the page, with room for an answer. Finish the sentence, say where I can
 * write back, and it lands in my inbox table. Nothing opens and nobody leaves the page.
 */
export default function Pitch() {
  const [text, setText] = useState(""), [ghost, setGhost] = useState(""), [busy, setBusy] = useState(false), [reply, setReply] = useState(""), [state, setState] = useState<"" | "ask" | "sending" | "sent" | "failed">("");
  const root = useRef<HTMLFormElement>(null), field = useRef<HTMLInputElement>(null), back = useRef<HTMLInputElement>(null);
  const idle = !text && !busy;

  useEffect(() => {
    if (!idle) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let k = 0, n = 0, back = false, id = 0, seen = false;
    const step = () => {
      const line = LIKE[k];
      if (still) { setGhost(line); return; }
      n += back ? -1 : 1; setGhost(line.slice(0, n));
      let wait = back ? 22 : 52 + Math.random() * 50;
      if (n === line.length) { back = true; wait = 1900; } else if (n === 0) { back = false; k = (k + 1) % LIKE.length; wait = 420; }
      id = window.setTimeout(step, wait);
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { seen = true; step(); } else if (!e.isIntersecting) { seen = false; clearTimeout(id); } });
    io.observe(root.current!);
    return () => { clearTimeout(id); io.disconnect(); };
  }, [idle]);

  useEffect(() => { if (state === "ask") back.current?.focus(); }, [state]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const what = text.trim().replace(/[.\s]+$/, "");
    if (!what) { field.current?.focus(); return; }
    if (!state) { sfx.click(); setState("ask"); return; }
    if (state === "sending" || state === "sent" || reply.trim().length < 3) return;
    setState("sending");
    const ok = await leaveMessage({ message: `I'm working on ${what}`, reply, from: "pitch" });
    setState(ok ? "sent" : "failed"); if (ok) sfx.bell(3);
  };

  return (
    <form className="pt" ref={root} onSubmit={send}>
      <p className="ftx-k mono">Before you go, finish this for me</p>
      <h2 className="pt-say"><label htmlFor="pt-line">I&apos;m working on</label></h2>
      <div className={`pt-line${busy ? " is-busy" : ""}`}>
        <input id="pt-line" ref={field} value={text} maxLength={90} autoComplete="off" enterKeyHint="next" onChange={(e) => { setText(e.target.value); if (state === "sent" || state === "failed") setState(""); }} onFocus={() => setBusy(true)} onBlur={() => setBusy(false)} />
        {idle && <span className="pt-ghost" aria-hidden>{ghost}<i /></span>}
      </div>
      <div className="pt-foot">
        {state && state !== "sent" && <input className="pt-back lg" ref={back} value={reply} maxLength={160} autoComplete="email" enterKeyHint="send" placeholder="Where do I write back?" aria-label="Your email, or any handle I can reach you on" onChange={(e) => setReply(e.target.value)} />}
        {state !== "sent" && <button type="submit" className="pt-go lg gem" disabled={state === "sending" || (!!state && reply.trim().length < 3)} onMouseEnter={() => sfx.hover()}>{state === "sending" ? "Sending" : state ? "Send" : "Tell me more"}</button>}
        {(state === "sent" || state === "failed") && <p aria-live="polite">{state === "sent" ? "That's with me now. I'll write back soon." : `That didn't go through. ${CONTACT.email} always works.`}</p>}
      </div>
    </form>
  );
}
