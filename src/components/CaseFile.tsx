"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { LANES, PROJECTS, SYSTEM_KEYS, type Project } from "@/data/projects";
import { DEEP, type Pipeline } from "@/data/deep";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

/** Overview: the same five-lane grammar for every project, feedback loops dashed. */
function Diagram({ p }: { p: Project }) {
  const W = 1100, LW = W / LANES.length, NW = LW - 30, NH = 58, RH = 86, TOP = 46;
  const rows = Math.max(...p.arch.nodes.map((n) => n.row)) + 1;
  const H = TOP + rows * RH + 16;
  const pos = (lane: number, row: number) => ({ x: lane * LW + 15, y: TOP + row * RH });
  const byId = Object.fromEntries(p.arch.nodes.map((n) => [n.id, n]));
  return (
    <svg className="cf-diagram" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${p.title} system architecture`}>
      <defs>
        <marker id={`ar-${p.id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill={p.color} />
        </marker>
      </defs>
      {LANES.map((l, i) => (
        <g key={l}>
          <rect x={i * LW + 4} y={0} width={LW - 8} height={H} rx={12} className={i % 2 ? "cf-lane alt" : "cf-lane"} />
          <text x={i * LW + 18} y={26} className="cf-lanelabel">{String(i + 1).padStart(2, "0")} · {l}</text>
        </g>
      ))}
      {p.arch.edges.map(([a, b, label, back], i) => {
        const A = byId[a], B = byId[b];
        const pa = pos(A.lane, A.row), pb = pos(B.lane, B.row);
        let d: string, mx: number, my: number;
        if (back) {
          const x1 = pa.x + NW / 2, y1 = pa.y + NH, x2 = pb.x + NW / 2, y2 = pb.y + NH, yy = Math.max(y1, y2) + 30;
          d = `M${x1} ${y1} C ${x1} ${yy}, ${x2} ${yy}, ${x2} ${y2}`; mx = (x1 + x2) / 2; my = yy - 2;
        } else if (A.lane === B.lane) {
          const x = pa.x + NW / 2, y1 = pa.y + (pb.y > pa.y ? NH : 0), y2 = pb.y + (pb.y > pa.y ? 0 : NH);
          d = `M${x} ${y1} L${x} ${y2}`; mx = x + 8; my = (y1 + y2) / 2;
        } else {
          const x1 = pa.x + NW, y1 = pa.y + NH / 2, x2 = pb.x, y2 = pb.y + NH / 2, k = (x2 - x1) * 0.5;
          d = `M${x1} ${y1} C ${x1 + k} ${y1}, ${x2 - k} ${y2}, ${x2} ${y2}`; mx = (x1 + x2) / 2; my = (y1 + y2) / 2 - 7;
        }
        return (
          <g key={i}>
            <path d={d} className={`cf-edge ${back ? "back" : ""}`} stroke={p.color} markerEnd={`url(#ar-${p.id})`} style={{ animationDelay: `${i * 0.06}s` }} />
            <circle r="3.2" className="cf-packet" fill={p.color}>
              <animateMotion dur={`${2.2 + (i % 4) * 0.35}s`} repeatCount="indefinite" path={d} begin={`${(i * 0.27) % 2}s`} />
            </circle>
            {label && <text x={mx} y={my} textAnchor="middle" className="cf-elabel">{label}</text>}
          </g>
        );
      })}
      {p.arch.nodes.map((n, i) => {
        const { x, y } = pos(n.lane, n.row);
        return (
          <g key={n.id} className="cf-node" style={{ animationDelay: `${0.1 + i * 0.05}s` }}>
            <rect x={x} y={y} width={NW} height={NH} rx={10} stroke={p.color} />
            <text x={x + 12} y={y + (n.sub ? 24 : 34)} className="cf-ntitle">{n.label}</text>
            {n.sub && <text x={x + 12} y={y + 43} className="cf-nsub">{n.sub}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/** One pipeline: a chain of stages with a light pulse running through it, stage by stage. */
function Chain({ pl, i, n }: { pl: Pipeline; i: number; n: number }) {
  const step = 0.42, period = pl.stages.length * step + 0.8;
  return (
    <div className="pl" style={{ ["--period" as string]: `${period}s` }}>
      <div className="pl-head cf-r">
        <span className="mono pl-idx">PIPELINE {String.fromCharCode(65 + i)} / {String.fromCharCode(64 + n)}</span>
        <h4 className="pl-name">{pl.name}</h4>
        <span className="serif pl-kind">{pl.kind}</span>
      </div>
      <ol className="pl-track">
        {pl.stages.map((s, k) => (
          <li key={k} className="pl-stage" style={{ ["--d" as string]: `${k * step}s`, ["--k" as string]: k }}>
            <span className="mono pl-k">{String(k + 1).padStart(2, "0")}</span>
            <b>{s.label}</b>
            {s.sub && <small className="mono">{s.sub}</small>}
          </li>
        ))}
      </ol>
      {pl.note && <p className="mono pl-note">{pl.note}</p>}
    </div>
  );
}

export function Links({ p, big = false }: { p: Project; big?: boolean }) {
  return (
    <div className={`cf-linkrow ${big ? "big" : ""}`}>
      <a href={p.github} target="_blank" rel="noreferrer" className="btn mono gh" onMouseEnter={() => sfx.hover()} onClick={() => sfx.click()} data-cursor="open">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0C17 4.7 18 5 18 5c.6 1.6.2 2.8.1 3.2.8.8 1.3 1.9 1.3 3.1 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.3v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3" /></svg>
        GitHub ↗
      </a>
      {p.live?.map((l) => (
        <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="btn mono live" onMouseEnter={() => sfx.hover()} onClick={() => sfx.click()} data-cursor="open">
          <span className="dot" /> {l.label} ↗
        </a>
      ))}
    </div>
  );
}

const CHAPTERS = ["Problem", "Approach", "Overview", "Pipelines", "Walkthrough", "Design", "Results"];
const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789%→·";

export default function CaseFile({ p, onClose, onNav, onClosing }: { p: Project | null; onClose: () => void; onNav?: (p: Project) => void; onClosing?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [chap, setChap] = useState(0);
  const shutRef = useRef<() => void>(() => {});
  // closing: wake the scene underneath first, then iris the file shut over it (no black frame)
  useEffect(() => {
    shutRef.current = () => {
      const el = ref.current; if (!el || el.dataset.shut) return;
      el.dataset.shut = "1"; sfx.close(); onClosing?.();
      gsap.to(el, { clipPath: "inset(50% 50% 50% 50% round 40px)", duration: 0.5, ease: "expo.in", delay: 0.06, onComplete: onClose });
    };
  }, [onClose, onClosing]);

  useEffect(() => {
    if (!p) return;
    const el = ref.current!, content = inner.current!;
    el.scrollTop = 0;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const lenis = touch ? null : new Lenis({ wrapper: el, content, lerp: 0.08, wheelMultiplier: 0.9 });
    const raf = (t: number) => lenis?.raf(t * 1000);
    gsap.ticker.add(raf);
    lenis?.on("scroll", () => { ScrollTrigger.update(); });

    const ctx = gsap.context(() => {
      gsap.fromTo(el, { clipPath: "inset(48% 48% 48% 48% round 40px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 0.9, ease: "expo.inOut" });
      gsap.fromTo(".cf-title .ch", { yPercent: 110, rotate: 6 }, { yPercent: 0, rotate: 0, stagger: 0.03, duration: 1, ease: "expo.out", delay: 0.45 });
      gsap.fromTo(".cf-hero .cf-in", { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.9, ease: "expo.out", delay: 0.55 });
      gsap.fromTo(".cf-shot", { clipPath: "inset(0 0 100% 0 round 16px)", scale: 1.08 }, { clipPath: "inset(0 0 0% 0 round 16px)", scale: 1, duration: 1.3, ease: "expo.inOut", delay: 0.5 });

      const st = { scroller: el };
      // parallax header image + giant drifting title behind everything
      gsap.to(".cf-shot img", { yPercent: 14, ease: "none", scrollTrigger: { ...st, trigger: ".cf-hero", start: "top top", end: "bottom top", scrub: true } });
      gsap.fromTo(".cf-ghost", { xPercent: 0 }, { xPercent: -45, ease: "none", scrollTrigger: { ...st, trigger: content, start: "top top", end: "bottom bottom", scrub: true } });
      gsap.to(".cf-progress i", { scaleY: 1, ease: "none", scrollTrigger: { ...st, trigger: content, start: "top top", end: "bottom bottom", scrub: true } });

      // section reveals
      ScrollTrigger.batch(".cf-r", {
        ...st, start: "top 88%",
        onEnter: (b) => gsap.fromTo(b, { y: 70, opacity: 0, filter: "blur(8px)" }, { y: 0, opacity: 1, filter: "blur(0px)", stagger: 0.07, duration: 1, ease: "expo.out", overwrite: true }),
      });
      gsap.utils.toArray<HTMLElement>(".cf-h").forEach((h) => {
        gsap.fromTo(h, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.1, ease: "expo.inOut", scrollTrigger: { ...st, trigger: h, start: "top 85%" } });
      });
      // diagrams and pipelines start animating only once on screen
      gsap.utils.toArray<HTMLElement>(".cf-diagram, .pl").forEach((d) => {
        ScrollTrigger.create({ ...st, trigger: d, start: "top 80%", onEnter: () => { d.classList.add("in"); sfx.tick(); } });
      });
      // chapter index
      gsap.utils.toArray<HTMLElement>("[data-chap]").forEach((s) => {
        const k = Number(s.dataset.chap);
        ScrollTrigger.create({ ...st, trigger: s, start: "top 55%", end: "bottom 55%", onToggle: (e) => { if (e.isActive) setChap(k); } });
      });
      // walkthrough: vertical scroll drives a horizontal track (sticky, no pin needed in a custom scroller)
      const walk = el.querySelector<HTMLElement>(".cf-walk");
      const track = el.querySelector<HTMLElement>(".cf-walktrack");
      if (walk && track) {
        gsap.to(track, {
          x: () => -(track.scrollWidth - window.innerWidth * 0.88), ease: "none",
          scrollTrigger: { ...st, trigger: walk, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
        });
        gsap.utils.toArray<HTMLElement>(".cf-walkcard img").forEach((im) => gsap.fromTo(im, { scale: 1.25 }, { scale: 1, ease: "none", scrollTrigger: { ...st, trigger: walk, start: "top top", end: "bottom bottom", scrub: true } }));
      }
      // numbers decode like a terminal
      gsap.utils.toArray<HTMLElement>(".cf-num").forEach((n) => {
        const final = n.dataset.v ?? n.textContent ?? "";
        ScrollTrigger.create({
          ...st, trigger: n, start: "top 90%", once: true,
          onEnter: () => {
            const o = { t: 0 };
            gsap.to(o, {
              t: 1, duration: 1.2, ease: "power2.out",
              onUpdate: () => {
                const keep = Math.floor(o.t * final.length);
                n.textContent = final.split("").map((c, j) => (j < keep || c === " " ? c : GLYPHS[(j * 7 + Math.floor(o.t * 40)) % GLYPHS.length])).join("");
              },
              onComplete: () => { n.textContent = final; },
            });
          },
        });
      });
      ScrollTrigger.refresh();
    }, el);

    // keyboard: Escape closes, Tab stays inside the file
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { shutRef.current(); return; }
      if (e.key !== "Tab") return;
      const stops = el.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      const first = stops[0], last = stops[stops.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    // Back button (or anything else) took the hash away: close
    const onHash = () => { if (!location.hash.startsWith("#case-")) shutRef.current(); };
    window.addEventListener("hashchange", onHash);

    // focus moves into the file, and back to whatever opened it when it goes
    const opener = document.activeElement as HTMLElement | null;
    el.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("hashchange", onHash);
      ctx.revert(); gsap.ticker.remove(raf); lenis?.destroy();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [p]);

  if (!p) return null;
  const d = DEEP[p.id];
  const i0 = PROJECTS.findIndex((x) => x.id === p.id);
  const next = PROJECTS[(i0 + 1) % PROJECTS.length];
  const shot = d?.gallery[0] ?? { src: p.image, note: p.imageNote };
  const walkShots = d ? d.gallery.slice(d.gallery.length > 1 ? 1 : 0) : [];
  const jump = (k: number) => { const t = ref.current?.querySelector<HTMLElement>(`[data-chap="${k}"]`); if (t && ref.current) ref.current.scrollTo({ top: t.offsetTop - 40, behavior: "smooth" }); sfx.tick(); };

  return (
    <div className="casefile" ref={ref} tabIndex={-1} data-lenis-prevent role="dialog" aria-modal="true" aria-label={`${p.title} case file`} style={{ ["--accent" as string]: p.color, outline: "none" }}>
      <div className="cf-ghost display" aria-hidden>{p.title} · {p.title} · {p.title}</div>
      <button className="cf-close mono" onClick={() => shutRef.current()} onMouseEnter={() => sfx.hover()} data-cursor="close">CLOSE ✕</button>
      <nav className="cf-index mono" aria-label="Case file sections">
        <div className="cf-progress"><i /></div>
        {CHAPTERS.map((c, k) => (
          <button key={c} className={k === chap ? "on" : ""} onClick={() => jump(k)} onMouseEnter={() => sfx.hover()}>
            <span>{String(k + 1).padStart(2, "0")}</span> {c}
          </button>
        ))}
      </nav>

      <div className="cf-inner" ref={inner}>
        <header className="cf-hero">
          <div className="cf-headtext">
            <div className="mono cf-in" style={{ color: p.color }}>CASE FILE · {String(i0 + 1).padStart(2, "0")} / {String(PROJECTS.length).padStart(2, "0")} · {p.kicker.toUpperCase()}</div>
            <h2 className="display cf-title" style={{ fontSize: `min(150px, ${(29 / (p.title.length * 0.8)).toFixed(2)}vw)` }}>
              <span className="serif cf-in">the case of</span>
              <span className="cf-split" aria-label={p.title}>{p.title.split("").map((c, k) => <span key={k} className="ch" aria-hidden>{c}</span>)}</span>
            </h2>
            <div className="cf-tag cf-in">{p.tagline}</div>
            <p className="cf-context cf-in">{p.context}</p>
            <div className="cf-in"><Links p={p} big /></div>
          </div>
          <figure className="cf-shot">
            <div className="cf-browser"><i /><i /><i /><span className="mono">{p.live?.[0]?.href.replace("https://", "") ?? p.github.replace("https://", "")}</span></div>
            <div className="cf-shotimg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shot.src} alt={`${p.title}: ${shot.note}`} />
            </div>
            <figcaption className="mono">{shot.note}</figcaption>
          </figure>
        </header>

        <section className="cf-grid" data-chap="0">
          <div className="glass cf-card cf-r">
            <h3 className="mono cf-h">01 · PROBLEM</h3>
            <p className="cf-big">{p.problem}</p>
          </div>
          <div className="glass cf-card cf-r" data-chap="1">
            <h3 className="mono cf-h">02 · APPROACH</h3>
            <ol className="cf-steps">{p.solution.map((s, k) => <li key={k}><span className="mono">{String(k + 1).padStart(2, "0")}</span>{s}</li>)}</ol>
          </div>
        </section>

        <section className="glass cf-card cf-wide cf-r" data-chap="2">
          <h3 className="mono cf-h">03 · SYSTEM OVERVIEW</h3>
          <p className="cf-lede">The whole system on one page. Dots are requests moving through it.</p>
          <Diagram p={p} />
        </section>

        {d && (
          <section className="cf-wide cf-pipes" data-chap="3">
            <h3 className="mono cf-h cf-sec">04 · PIPELINES</h3>
            <p className="cf-lede cf-r">
              <span className="display cf-pcount">{d.pipelines.length}</span> pipelines run inside {p.title}. Each one below is a separate path, stage by stage.
            </p>
            {d.pipelines.map((pl, k) => <Chain key={pl.name} pl={pl} i={k} n={d.pipelines.length} />)}
          </section>
        )}

        {d && (
          <section className="cf-walk" data-chap="4" style={{ height: `${70 + (d.walk.length + walkShots.length) * 42}vh` }}>
            <div className="cf-walkstick">
              <div className="cf-walklabel">
                <h3 className="mono">05 · WALKTHROUGH</h3>
                <div className="display cf-walktitle">Follow <span className="serif">{d.in}</span> through it.</div>
              </div>
              <div className="cf-walktrack">
                {d.walk.map((w, k) => {
                  const im = walkShots[k];
                  return (
                    <div key={k} className="cf-walkgroup">
                      <article className="cf-walkstep glass">
                        <span className="display cf-wn">{String(k + 1).padStart(2, "0")}</span>
                        <h4>{w.t}</h4>
                        <p>{w.b}</p>
                      </article>
                      {im && (
                        <figure className="cf-walkcard">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={im.src} alt={im.note} />
                          <figcaption className="mono">{im.note}</figcaption>
                        </figure>
                      )}
                    </div>
                  );
                })}
                <div className="cf-walkend display">→ <span className="serif">{d.end ?? "done"}</span></div>
              </div>
            </div>
          </section>
        )}

        <section className="cf-card cf-wide" data-chap="5">
          <h3 className="mono cf-h">06 · SYSTEM DESIGN</h3>
          <div className="cf-sys">
            {SYSTEM_KEYS.map((k) => (
              <div key={k} className="glass cf-sysitem cf-r"><b>{k}</b><p>{p.system[k]}</p></div>
            ))}
          </div>
        </section>

        <section className="cf-card cf-wide" data-chap="6">
          <h3 className="mono cf-h">07 · RESULTS</h3>
          <div className="cf-results">
            {p.results.map((r) => (<div key={r.k} className="cf-r"><div className="display cf-num" data-v={r.v}>{r.v}</div><div className="mono dim">{r.k}</div></div>))}
          </div>
          {p.note && <p className="mono dim cf-note">* {p.note}</p>}
          <div className="cf-stack cf-r">
            <div className="chips">{p.stack.map((s) => <span key={s} className="chip mono">{s}</span>)}</div>
            <Links p={p} />
          </div>
        </section>

        <button className="cf-next" onClick={() => { sfx.whoosh(); onNav?.(next); }} onMouseEnter={() => sfx.hover()} data-cursor="open" style={{ ["--next" as string]: next.color }}>
          <span className="mono">NEXT CASE · {String(((i0 + 1) % PROJECTS.length) + 1).padStart(2, "0")}</span>
          <span className="display">{next.title} →</span>
          <span className="serif">{next.tagline}</span>
        </button>
      </div>
    </div>
  );
}
