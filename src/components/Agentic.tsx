"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

const CURSORS = [
  { id: "c1", name: "ashish", color: "#0c0b10" },
  { id: "c2", name: "gemini-live", color: "#2f3cff" },
  { id: "c3", name: "langgraph", color: "#ff3d9a" },
  { id: "c4", name: "fastapi", color: "#ff5b1f" },
];
const NODES = [
  { id: "n1", t: "speech in", s: "hindi · hinglish · nepali", x: 6, y: 48 },
  { id: "n2", t: "live agent", s: "native audio · tool calls", x: 28, y: 36 },
  { id: "n3", t: "action gateway", s: "allow-list · name resolution", x: 50, y: 52 },
  { id: "n4", t: "health API", s: "JWT · RBAC · audit", x: 74, y: 38 },
];
const CODE = `@gateway.tool(allowed=True)
async def schedule_checkup(name: str, when: str):
    person = await resolve(name)   # asks back if ambiguous
    if person is None:
        return clarify("which Sita Devi?")
    return await api.appointments.create(person, when)`;

function Arrow({ color }: { color: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22"><path d="M2 2 L19 9 L11 11 L8 19 Z" fill={color} stroke="#050507" strokeWidth="1.5" strokeLinejoin="round" /></svg>
  );
}

export default function Agentic() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const code = root.current!.querySelector<HTMLElement>(".ag-code pre")!;
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.8 },
      });
      // cursors arrive
      tl.fromTo(".ag-cur", { left: (i) => ["-10%", "110%", "-10%", "110%"][i], top: (i) => ["90%", "80%", "10%", "5%"][i], opacity: 0 }, { left: (i) => ["10%", "35%", "60%", "80%"][i], top: (i) => ["70%", "72%", "68%", "70%"][i], opacity: 1, duration: 1, stagger: 0.15 });
      // each cursor drags a node out of the tray into place
      NODES.forEach((n, i) => {
        const cur = `#c${i + 1}`;
        tl.to(cur, { left: `${12 + i * 19}%`, top: "86%", duration: 0.6 }, `n${i}`)
          .fromTo(`#${n.id}`, { left: `${10 + i * 19}%`, top: "80%", scale: 0.8, opacity: 0.4 }, { left: `${n.x}%`, top: `${n.y}%`, scale: 1, opacity: 1, duration: 1 }, `n${i}+=0.6`)
          .to(cur, { left: `${n.x + 8}%`, top: `${n.y + 12}%`, duration: 1 }, `n${i}+=0.6`)
          .call(() => sfx.knock(0.4, i), undefined, `n${i}+=1.6`);
        if (i > 0) tl.fromTo(`#w${i}`, { strokeDashoffset: 400 }, { strokeDashoffset: 0, duration: 0.8 }, `n${i}+=1.4`);
      });
      // langgraph cursor types the tool
      tl.to("#c3", { left: "18%", top: "64%", duration: 0.6 }, "code")
        .fromTo(".ag-code", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6 }, "code")
        .to({ n: 0 }, { n: CODE.length, duration: 3, ease: "none", onUpdate() { code.textContent = CODE.slice(0, Math.round(this.targets()[0].n)); } }, "code+=0.4")
        .to("#c3", { left: "46%", top: "86%", duration: 3, ease: "none" }, "code+=0.4");
      // ashish deploys
      tl.to("#c1", { left: "86%", top: "58%", duration: 0.8 }, "ship")
        .to(".ag-deploy", { scale: 0.92, duration: 0.15, yoyo: true, repeat: 1 }, "ship+=0.8")
        .call(() => sfx.bell(4), undefined, "ship+=0.9")
        .fromTo(".ag-ok", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5 }, "ship+=1")
        .to(".ag-cur", { left: (i) => ["30%", "45%", "60%", "75%"][i], top: "92%", duration: 1, stagger: 0.08 }, "ship+=1.5")
        .to(".ag-cur .tag", { opacity: 0.3, duration: 0.4 }, "ship+=2.3");
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="agentic" id="agentic">
      <div className="ag-stage">
        <div className="ag-head">
          <span className="mono dim">INTERLUDE · AGENTS AT WORK</span>
          <h2 className="display outline">AGENTIC<br /><span className="serif">build</span></h2>
          <p className="mono dim">Voice agents that call real tools, behind real permissions. Scroll to watch one get wired together.</p>
        </div>
        <svg className="ag-wires" viewBox="0 0 100 100" preserveAspectRatio="none">
          {NODES.slice(1).map((n, i) => {
            const a = NODES[i];
            return <path key={n.id} id={`w${i + 1}`} d={`M${a.x + 16} ${a.y + 6} C ${a.x + 24} ${a.y + 6}, ${n.x - 6} ${n.y + 6}, ${n.x} ${n.y + 6}`} pathLength={400} strokeDasharray="400" vectorEffect="non-scaling-stroke" />;
          })}
        </svg>
        {NODES.map((n) => (
          <div key={n.id} id={n.id} className="ag-node glass"><b>{n.t}</b><span className="mono">{n.s}</span></div>
        ))}
        <div className="ag-code glass"><div className="mono dim">gateway/tools.py · illustrative</div><pre className="mono" /></div>
        <button className="ag-deploy glass mono" tabIndex={-1}>▶ run agent</button>
        <div className="ag-ok mono">✓ 201 · appointment created for the resolved record</div>
        {CURSORS.map((c) => (
          <div key={c.id} id={c.id} className="ag-cur">
            <Arrow color={c.color} />
            <span className="tag mono" style={{ background: c.color, color: "#f1ece1" }}>{c.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
