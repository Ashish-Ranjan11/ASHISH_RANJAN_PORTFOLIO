"use client";
import { useEffect, useRef } from "react";
import { CONTACT, PROJECTS } from "@/data/projects";
import { DEEP } from "@/data/deep";
import { sfx } from "@/lib/audio";
import Portrait from "./Portrait";

const RESUME = CONTACT.resume;

type Card = { k: string; title: string; sub: string; href: string; img?: string; color: string; ext?: boolean; kind: "id" | "work" };

const work = (p: (typeof PROJECTS)[number]): Card => ({ k: "CASE", title: p.title, sub: p.tagline, href: `#case-${p.id}`, img: DEEP[p.id]?.alt.src, color: p.color, kind: "work" });
const IDS: Card[] = [
  { k: "GITHUB", title: "@Ashish-Ranjan11", sub: "code & caffeine · all repositories", href: CONTACT.github, color: "#d4ff3a", ext: true, kind: "id" },
  { k: "LINKEDIN", title: "Ashish Ranjan", sub: "let's connect", href: CONTACT.linkedin, color: "#4da3ff", ext: true, kind: "id" },
  { k: "RESUME", title: "One page", sub: "view on Drive", href: RESUME, color: "#ff8fc4", ext: true, kind: "id" },
  { k: "EMAIL", title: "Write to me", sub: CONTACT.email, href: `mailto:${CONTACT.email}`, color: "#ffb454", kind: "id" },
];
// interleave: an identity card after every few projects
const CARDS: Card[] = PROJECTS.flatMap((p, i) => (i % 3 === 0 && IDS[i / 3] ? [IDS[i / 3], work(p)] : [work(p)])).concat(IDS.slice(3));

/** A tilted ring of cards orbiting the GitHub avatar. Drag to spin, hover to slow, click to open. */
export default function Orbit() {
  const stage = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const st = stage.current!, rg = ring.current!;
    const cards = Array.from(rg.children) as HTMLElement[];
    const n = cards.length;
    let rot = 0, vel = 0.09, target = 0.09, raf = 0, visible = false, drag = false, lastX = 0, moved = 0, lastTick = 0;
    const R = () => (window.innerWidth < 700 ? window.innerWidth * 0.4 : Math.min(520, Math.max(260, window.innerWidth * 0.33)));
    const layout = () => {
      const r = R();
      cards.forEach((c, i) => { c.dataset.base = String((i / n) * 360); c.style.setProperty("--r", `${r}px`); });
    };
    layout();
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      if (!drag) vel += (target - vel) * 0.04;
      rot += vel;
      rg.style.transform = `rotateX(-17deg) rotateY(${rot}deg)`;
      cards.forEach((c) => {
        const a = ((Number(c.dataset.base) + rot) * Math.PI) / 180;
        const z = Math.cos(a); // 1 = front
        c.style.opacity = String(0.25 + 0.75 * Math.max(0, (z + 1) / 2) ** 1.4);
        c.style.filter = z < -0.2 ? `blur(${(-z - 0.2) * 3}px)` : "none";
        c.style.zIndex = String(Math.round(z * 100) + 100);
      });
      const step = Math.floor(rot / (360 / n));
      if (step !== lastTick && Math.abs(vel) > 0.6) { lastTick = step; sfx.tick(); } else lastTick = step;
    };
    raf = requestAnimationFrame(frame);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: "100px" });
    io.observe(st);
    const down = (e: PointerEvent) => { if ((e.target as HTMLElement).closest(".orbit-core")) return; drag = true; moved = 0; lastX = e.clientX; st.setPointerCapture(e.pointerId); st.classList.add("grab"); };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
      vel = dx * 0.18; rot += dx * 0.18;
    };
    const up = () => { drag = false; st.classList.remove("grab"); target = vel >= 0 ? 0.09 : -0.09; };
    const enter = () => { target = Math.sign(target || 1) * 0.025; };
    const leave = () => { target = Math.sign(target || 1) * 0.09; };
    const click = (e: MouseEvent) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } };
    st.addEventListener("pointerdown", down);
    st.addEventListener("pointermove", move);
    st.addEventListener("pointerup", up);
    st.addEventListener("pointercancel", up);
    st.addEventListener("pointerenter", enter);
    st.addEventListener("pointerleave", leave);
    st.addEventListener("click", click, true);
    window.addEventListener("resize", layout);
    return () => {
      cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", layout);
      st.removeEventListener("pointerdown", down); st.removeEventListener("pointermove", move); st.removeEventListener("pointerup", up);
      st.removeEventListener("pointercancel", up); st.removeEventListener("pointerenter", enter); st.removeEventListener("pointerleave", leave);
      st.removeEventListener("click", click, true);
    };
  }, []);

  return (
    <div className="orbit" ref={stage} aria-label="Links and projects, orbiting">
      <div className="orbit-ring" ref={ring}>
        {CARDS.map((c, i) => (
          <a
            key={i}
            className={`orbit-card ${c.kind}`}
            href={c.href}
            target={c.ext ? "_blank" : undefined}
            rel={c.ext ? "noreferrer" : undefined}
            style={{ ["--c" as string]: c.color, ["--a" as string]: `${(i / CARDS.length) * 360}deg` }}
            onMouseEnter={() => sfx.hover()}
            onClick={() => (c.kind === "work" ? sfx.open() : sfx.click())}
            draggable={false}
            data-cursor="open"
          >
            {c.img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.img} alt="" draggable={false} />
            ) : (
              <span className="orbit-glyph display">{c.k === "EMAIL" ? "@" : c.k === "LINKEDIN" ? "in" : c.k === "GITHUB" ? "</>" : "CV"}</span>
            )}
            <span className="mono orbit-k">{c.k}{c.ext ? " ↗" : ""}</span>
            <b className="orbit-t">{c.title}</b>
            <span className="orbit-s">{c.sub}</span>
          </a>
        ))}
      </div>
      <a className="orbit-core" href={CONTACT.github} target="_blank" rel="noreferrer" onClick={() => sfx.click()} data-cursor="open" draggable={false}>
        <Portrait src="/me/avatar.jpg" size={360} />
        <svg viewBox="0 0 200 200" className="orbit-type" aria-hidden>
          <defs><path id="orbit-c" d="M100 100 m-92 0 a92 92 0 1 1 184 0 a92 92 0 1 1 -184 0" /></defs>
          <text><textPath href="#orbit-c">ASHISH RANJAN · CODE &amp; CAFFEINE · @ASHISH-RANJAN11 · CSE · SMIT · </textPath></text>
        </svg>
        <span className="mono orbit-handle">github.com/Ashish-Ranjan11 ↗</span>
      </a>
      <div className="mono orbit-hint">drag the ring · hover the portrait · click anything</div>
    </div>
  );
}
