"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PROJECTS, type Project } from "@/data/projects";
import { AREAS } from "@/data/areas";
import { sfx } from "@/lib/audio";
import { warmFilms } from "@/lib/films";
import { press } from "@/lib/press";
import Scene from "./Scene";
import type { PressView } from "./PressScene";

const PressScene = dynamic(() => import("./PressScene"), { ssr: false });

const PHONE = "(max-width: 760px)";
const watch = (cb: () => void) => { const mq = matchMedia(PHONE); mq.addEventListener("change", cb); return () => mq.removeEventListener("change", cb); };
const cursor = (kind?: string) => { if (kind) document.body.setAttribute("data-cursor", kind); else document.body.removeAttribute("data-cursor"); };
/** in screens: how long the paper rests on the last row */
const TAIL = 0.22;
/** in milliseconds: the longest the paper waits for the ink to clear */
const INK = 2600;
const SHELVES: [string, string[]][] = [["All", PROJECTS.map((p) => p.id)], ...AREAS];
const dealt = (ids: string[]) => { let n = 0; return PROJECTS.map((p) => (ids.includes(p.id) ? n++ : -1)); };

/** A line that comes up out of the paper a letter at a time, out of focus and then in. */
const Rise = ({ text, from = 0 }: { text: string; from?: number }) => <>{Array.from(text).map((c, i) => <span key={i} className="pr-c" style={{ "--k": from + i } as CSSProperties}>{c}</span>)}</>;

/**
 * Selected work, coming off a printing press. The projects are sheets of paper with a film on each, two
 * abreast (one on a phone). Scrolling pulls the paper: it comes up flat from below, and at the
 * top it peels off, over and back down behind. The pills over it put away everything but one
 * kind of work. This file has the scroll and the pointer; PressScene draws it.
 */
export default function Work({ onOpen }: { onOpen: (p: Project) => void }) {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), view = useRef<PressView>({ run: -9999, at: null, over: -1, slots: dealt(SHELVES[0][1]), lag: 0, lean: [0, 0], paper: null, up: false, mis: 1 });
  const [live, setLive] = useState(false), [kept, setKept] = useState(true), [shelf, setShelf] = useState(0);
  const phone = useSyncExternalStore(watch, () => matchMedia(PHONE).matches, () => false);
  const act = useRef<{ jump: (i: number) => void; deal: () => void }>({ jump: () => {}, deal: () => {} });

  useEffect(() => {
    const sec = section.current!, st = stage.current!, v = view.current, still = matchMedia("(prefers-reduced-motion: reduce)").matches, small = matchMedia(PHONE).matches;
    const LEAD = small ? 0.1 : 0.34, FROM = small ? -0.5 : 0;
    let top = 0, h = 1, m = press(1, 1), rows = 1, raf = 0, row = -1, dry = 0, from = -1;
    const measure = () => {
      h = st.clientHeight; m = press(st.clientWidth, h); rows = Math.ceil(v.slots.filter((s) => s >= 0).length / m.cols);
      st.style.setProperty("--head", `${m.head}px`);
      sec.style.height = `${Math.round(h * (1 + LEAD + TAIL) + ((rows - 1) * m.pitch) / m.rate)}px`;
    };
    measure();
    const place = () => { top = sec.getBoundingClientRect().top + scrollY; };
    // Nobody can see the first row until the ink has run off, so however fast the page is going the paper waits
    // for that. From wherever the scroll has got to by then, what is left of it covers all the rows.
    const pulled = () => {
      const y = scrollY - top, into = Math.max(0, Math.min(1, (y / h - FROM) / 0.32)), all = (rows - 1) * m.pitch, span = all / m.rate;
      if (from < 0 && (still || (dry && (v.mis < 0.2 || performance.now() > dry)))) from = Math.max(LEAD * h, Math.min(LEAD * h + span * 0.7, y));
      if (from >= 0 && y >= LEAD * h + span) from = LEAD * h; // past the last row it makes no difference, and the way back up is even again
      const at = from < 0 ? 0 : (y - from) / Math.max(1, LEAD * h + span - from);
      return Math.max(0, Math.min(1, at)) * all - (still ? 0 : Math.pow(1 - into, 3) * h * 0.9);
    };
    // the paper follows the page directly, read once a frame, so it never trails behind a thumb
    const follow = () => { raf = requestAnimationFrame(follow); v.run = pulled(); const now = Math.round(v.run / m.pitch); if (now !== row) { if (row >= 0 && now >= 0) sfx.paper(); row = now; } };
    const run = ScrollTrigger.create({ trigger: sec, start: small ? "top 80%" : "top 30%", end: "bottom 30%", onToggle: (s) => { setLive(s.isActive); cancelAnimationFrame(raf); if (s.isActive) { place(); follow(); } }, onRefresh: place });
    // on a big screen it lies under the end of the wall, out of sight until that has turned to clean paper
    const show = ScrollTrigger.create({ trigger: sec, start: small ? "top bottom" : "top 2px", end: "+=9999999", toggleClass: { targets: sec, className: "is-in" } });
    const rise = ScrollTrigger.create({ trigger: sec, start: small ? "top 72%" : "top 1px", end: "+=9999999", toggleClass: { targets: sec, className: "is-up" }, onToggle: (s) => { v.up = still || s.isActive; v.mis = s.isActive ? 1 : v.mis; dry = s.isActive ? performance.now() + INK : 0; if (!s.isActive) from = -1; if (s.isActive && !still) { sfx.drip(); setTimeout(sfx.paper, 420); setTimeout(sfx.drip, 1000); setTimeout(sfx.stamp, 1500); } } });
    const soon = still ? null : ScrollTrigger.create({ trigger: ".about", start: "top 90%", once: true, onEnter: () => { void warmFilms([0, 1, 2, 3]); } });
    const room = small ? new IntersectionObserver(([e]) => setKept(e.isIntersecting || e.boundingClientRect.top > 0), { rootMargin: "200% 0px 200% 0px" }) : null; room?.observe(sec);
    let was = st.clientWidth, tall = st.clientHeight; const ro = new ResizeObserver(() => { const w = st.clientWidth, now = st.clientHeight; if (Math.abs(w - was) < 2 && (small || Math.abs(now - tall) < 2)) return; was = w; tall = now; measure(); ScrollTrigger.refresh(); }); ro.observe(st);
    act.current = {
      jump: (i) => dispatchEvent(new CustomEvent("go-to-y", { detail: sec.getBoundingClientRect().top + scrollY + Math.max(from, LEAD * h) + (Math.floor(Math.max(0, v.slots[i]) / m.cols) / Math.max(1, rows - 1)) * (LEAD * h + ((rows - 1) * m.pitch) / m.rate - Math.max(from, LEAD * h)) })),
      // back to the first row, with the paper sliding there rather than jumping
      deal: () => { const old = v.run + v.lag; place(); if (scrollY > top + LEAD * h) window.scrollTo({ top: Math.round(top + LEAD * h), behavior: "instant" }); from = LEAD * h; measure(); ScrollTrigger.refresh(); place(); v.run = pulled(); v.lag = old - v.run; row = -1; },
    };
    ScrollTrigger.refresh();
    return () => { cancelAnimationFrame(raf); [run, show, rise, soon].forEach((t) => t?.kill()); room?.disconnect(); ro.disconnect(); };
  }, []);

  const pick = useCallback((k: number) => { setShelf(k); view.current.slots = dealt(SHELVES[k][1]); act.current.deal(); sfx.whoosh(); }, []);

  const point = (e: React.PointerEvent | React.MouseEvent) => { const r = stage.current!.getBoundingClientRect(); view.current.at = [e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY]; };
  const over = useRef(-1);
  const move = (e: React.PointerEvent) => {
    point(e); if (e.pointerType !== "mouse") return;
    const k = (e.target as Element).closest("button") ? -1 : view.current.over; if (k === over.current) return; over.current = k;
    if (k >= 0) { cursor("open"); sfx.hover(); } else cursor();
  };
  const leave = () => { view.current.at = null; over.current = -1; cursor(); };
  const open = (p: Project) => { leave(); sfx.tap(); sfx.open(); onOpen(p); };
  // the sheet under the finger is worked out here rather than taken from the last frame, which may be from before it landed
  const press1 = (e: React.MouseEvent) => {
    if ((e.target as Element).closest("button")) return;
    point(e); const st = stage.current!, v = view.current, m = press(st.clientWidth, st.clientHeight), on = v.paper ? v.paper(...v.at!) : v.at!, x = on[0], y = on[1] + m.head / 2; if (y > m.flat + m.roll * 0.6) return;
    const i = v.slots.findIndex((k) => { if (k < 0) return false; const at = v.run - Math.floor(k / m.cols) * m.pitch + m.rest, cx = m.cols === 2 ? ((k % 2 ? 1 : -1) * (m.col + m.gap)) / 2 : 0; return Math.abs(x - cx) < m.col / 2 && y < at + m.film / 2 && y > at - m.film / 2 - m.words - 12; });
    if (i >= 0) open(PROJECTS[i]);
  };

  return (
    <section className="sec-work pr" ref={section} data-land="0.14">
      <div className="pr-stage" ref={stage} onPointerMove={move} onPointerDown={point} onPointerLeave={leave} onClick={press1}>
        <div className="pr-gl" aria-hidden>
          <Scene flat={<ul className="pr-flat">{PROJECTS.map((p, i) => <li key={p.id} hidden={!SHELVES[shelf][1].includes(p.id)}><button type="button" tabIndex={-1} onClick={() => open(PROJECTS[i])}><video src={`/films/${p.id}.mp4`} poster={`/films/${p.id}.jpg`} muted loop playsInline preload="none" /><b>{p.title}</b><i>{p.hook}</i></button></li>)}</ul>}>
            {kept && <PressScene view={view} live={live} films={live} phone={phone} />}
          </Scene>
        </div>
        <div className="pr-head">
          <h2 aria-label="Selected work"><span aria-hidden><Rise text="Selected" /> <em><Rise text="work" from={8} /></em></span></h2>
          <div className="pr-pills" role="group" aria-label="Kinds of work">
            {SHELVES.map(([name, ids], k) => <button key={name} type="button" className={k === shelf ? "on" : ""} aria-pressed={k === shelf} style={{ "--k": k } as CSSProperties} onClick={() => pick(k)}>{name}<sup>{ids.length}</sup></button>)}
          </div>
        </div>
        <ul className="pr-list" aria-label="Projects">
          {PROJECTS.map((p, i) => SHELVES[shelf][1].includes(p.id) && <li key={p.id}><button type="button" onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) act.current.jump(i); }} onClick={(e) => { e.stopPropagation(); open(p); }}>{p.title}. {p.hook}</button></li>)}
        </ul>
      </div>
    </section>
  );
}
