"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sfx } from "@/lib/audio";

gsap.registerPlugin(ScrollTrigger);

const ROLE = "AI Research & Development Intern at C-DAC, the Centre for Development of Advanced Computing under India's Ministry of Electronics & IT. Based at the Centre in NorthEast, IIT Guwahati Research Park, from May to July 2026, working on detecting AI-generated and manipulated media for the National Cyber Crime Reporting Portal.";
const TITLE = "Forensic Observation and Recognition Gateway for Emerging Generative Exploits";
const FORGE = "Designed and built F.O.R.G.E., an explainable multimodal deepfake-forensics platform for India's National Cyber Crime Reporting Portal: text, image, audio and video pipelines, FastAPI inference microservices, SHA-256 evidence integrity and SHAP / Grad-CAM explanations. 95%+ accuracy on a 60K+ cross-dataset.";
const CHIPS = ["PyTorch · FastAPI", "Sentence-BERT · EfficientNetB0", "CNN-BiLSTM · RetinaFace", "SHAP · Grad-CAM", "SHA-256 evidence integrity"];
const CURSORS: [string, string, string][] = [["ashish", "#d4ff3a", "#0c0b10"], ["agent · layout", "#2f3cff", "#f1ece1"], ["agent · copy", "#ff3d9a", "#f1ece1"], ["agent · code", "#ff5b1f", "#f1ece1"]];

/** Text that gets typed. The part still to come is there but unseen, so nothing on the page moves as it arrives. */
const Typed = ({ text, by }: { text: string; by: number }) => <span className="ab-t" data-text={text} style={{ "--by": CURSORS[by][1] } as React.CSSProperties}><span /><i /><span className="ab-rest">{text}</span></span>;

/**
 * Where I've worked, put up on a pin board while you watch. Four cursors do it together: one carries the
 * papers in and ties the thread, one writes, one wires in the parts, and I press publish. On a big screen
 * the scroll drives them; on a phone each paper gets on with it as it comes into view. Published, the dark
 * card grows until it is the whole screen, which is the ink the projects come out of.
 */
/** how each paper hangs, and the thread's runs from pin to pin: along the top, then down off the corner of the dark card */
const TILT: Record<string, number> = { ".ab-role": -1.1, ".ab-card": 0.8, ".ab-acc": -2.2, ".ab-set": 1.8 };
const RUNS = [["role", "card"], ["low", "set"], ["set", "acc"]];
const PIN: Record<string, string> = { role: ".ab-role .ab-pin", end: ".ab-role .ab-low", card: ".ab-card .ab-pin", low: ".ab-card .ab-low", set: ".ab-set .ab-pin", acc: ".ab-acc .ab-pin" };

export default function About() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current!, $ = <T extends Element = HTMLElement>(q: string) => el.querySelector<T>(q)!, stage = $(".ab-stage"), hands = [...el.querySelectorAll<HTMLElement>(".ab-cur")], ties = [...el.querySelectorAll<SVGGElement>(".ab-tie")];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = 0;
    const build = () => gsap.context(() => {
      const small = matchMedia("(max-width: 760px)").matches;
      /** a spot on something, in fractions of its size. Read from the layout, so whatever is moving at the time doesn't matter */
      const spot = (q: string, fx: number, fy: number) => { const box = $(q) as HTMLElement; let n: HTMLElement | null = box, x = box.offsetWidth * fx, y = box.offsetHeight * fy; while (n && n !== stage) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent as HTMLElement | null; } return [x, y]; };
      const at = (q: string, fx: number, fy: number) => { const [x, y] = spot(q, fx, fy); return { x: Math.min(x, stage.clientWidth - (small ? 142 : 168)), y }; };
      // stacked in one column, it leaves from the foot of the first paper, so it never crosses the words
      const scene = $(".ab-scene"), run = (i: number) => (small && i === 0 ? ["end", "card"] : RUNS[i]);
      // the thread hangs a little between one pin and the next
      ties.forEach((g, i) => { const [a, b] = run(i).map((k) => { const [x, y] = spot(PIN[k], 0.46, 0.56); return [x - scene.offsetLeft, y - scene.offsetTop]; }), len = Math.hypot(b[0] - a[0], b[1] - a[1]), d = `M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + len * (i === 2 ? 0.03 : 0.07)} ${b[0]} ${b[1]}`; g.querySelectorAll("path").forEach((n) => n.setAttribute("d", d)); const long = g.querySelector("path")!.getTotalLength(); g.style.setProperty("--long", `${Math.ceil(long)}`); });
      if (still) { el.classList.add("is-still"); return; }

      const play = (trigger: string) => gsap.timeline({ defaults: { ease: "power2.inOut" }, scrollTrigger: { trigger, start: "top 74%", toggleActions: "play none none reset" } });
      const main = small ? null : gsap.timeline({ defaults: { ease: "power2.inOut" }, scrollTrigger: { trigger: el, start: "top 30%", end: "bottom bottom", scrub: 0.4 } });
      const [me, layout, copy, code] = hands;
      const sound = (tl: gsap.core.Timeline, f: () => void, when: number) => tl.call(() => { if (!main || main.scrollTrigger!.direction >= 0) f(); }, undefined, when);
      const type = (tl: gsap.core.Timeline, q: string, when: number, duration: number) => {
        const box = $(`${q} .ab-t`), text = box.dataset.text!, [on, , rest] = [...box.children] as HTMLElement[], n = { k: 0 }; let was = 0;
        tl.to(n, { k: text.length, duration, ease: "none", onUpdate: () => { const k = Math.round(n.k); if (k === was) return; on.textContent = text.slice(0, k); rest.textContent = text.slice(k); box.classList.toggle("is-on", k > 0 && k < text.length); const now = performance.now(); if (k > was && now - last > 42) { sfx.key(); last = now; } was = k; } }, when);
        tl.fromTo(copy, { ...at(q, 0.03, 0.1) }, { ...at(q, 0.62, 0.86), duration, ease: "none", immediateRender: false }, when);
      };
      /** a paper is carried in by its corner, handles showing, and a pin goes through it */
      const hang = (tl: gsap.core.Timeline, q: string, by: HTMLElement, from: [number, number], when: number, grab: [number, number] = [0.92, 0.94]) => {
        const to = at(q, ...grab), k = small ? 0.3 : 1;
        tl.fromTo(q, { x: from[0] * k, y: from[1] * k, rotation: 6, autoAlpha: 0 }, { x: 0, y: 0, rotation: TILT[q], autoAlpha: 1, duration: 0.7, ease: "power3.out" }, when).fromTo(by, { x: to.x + from[0] * k, y: to.y + from[1] * k }, { ...to, duration: 0.7, ease: "power3.out", immediateRender: false }, when);
        if (el.querySelector(`${q} > .ab-grip`)) tl.fromTo(`${q} > .ab-grip`, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25 }, when + 0.85);
        tl.fromTo(`${q} .ab-pin, ${q} .ab-low`, { y: -46, scale: 1.7, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.2, ease: "power3.in" }, when + 0.6); sound(tl, sfx.paper, when + 0.1); sound(tl, sfx.pin, when + 0.78);
      };
      const tie = (tl: gsap.core.Timeline, i: number, when: number, duration: number) => { const long = Number(ties[i].style.getPropertyValue("--long")); tl.fromTo(ties[i], { "--off": long, autoAlpha: 0 }, { "--off": 0, autoAlpha: 1, duration, ease: "power1.inOut" }, when).fromTo(layout, { ...at(PIN[run(i)[0]], 0.5, 0.6) }, { ...at(PIN[run(i)[1]], 0.5, 0.6), duration, ease: "power1.inOut", immediateRender: false }, when); sound(tl, () => sfx.string(i), when + duration - 0.05); };
      const count = (tl: gsap.core.Timeline, q: string, to: number, end: string, when: number) => { const b = $(`${q} b`), n = { k: 0 }; tl.to(n, { k: to, duration: 0.6, ease: "power2.out", onUpdate: () => { b.textContent = Math.round(n.k) + end; } }, when); };
      const clip = (tl: gsap.core.Timeline, when: number) => { tl.fromTo(code, { ...at(".ab-chips", 0.04, 0.5) }, { ...at(".ab-chips", small ? 0.6 : 0.86, 0.7), duration: 0.65, ease: "none", immediateRender: false }, when); el.querySelectorAll(".ab-chip").forEach((c, i) => { tl.fromTo(c, { scale: 0 }, { scale: 1, duration: 0.3, ease: "back.out(2)" }, when + i * 0.12); sound(tl, sfx.tap, when + 0.05 + i * 0.12); }); };
      const press = (tl: gsap.core.Timeline, when: number) => { tl.to(".ab-publish", { scale: 0.88, duration: 0.09, yoyo: true, repeat: 1 }, when).fromTo(".ab-live", { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: 0.25 }, when + 0.15); sound(tl, () => { sfx.cursor(0); sfx.bell(4); }, when + 0.05); };

      if (!main) {
        // one paper at a time, each by whoever does that job
        const a = play(".ab-role"), b = play(".ab-card"), c = play(".ab-acc");
        const seen = (tl: gsap.core.Timeline, who: HTMLElement, from: number, to: number) => tl.fromTo(who, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12 }, from).to(who, { autoAlpha: 0, duration: 0.2 }, to);
        hang(a, ".ab-role", me, [120, 160], 0); seen(a, me, 0, 0.9); seen(a, copy, 0.8, 2.7); type(a, ".ab-role p", 0.9, 1.7);
        tie(b, 0, 0.1, 0.6); hang(b, ".ab-card", layout, [-160, 160], 0.5); seen(b, layout, 0.05, 1.4); seen(b, copy, 1.25, 3.2); type(b, ".ab-card p", 1.35, 1.7);
        hang(c, ".ab-acc", code, [-90, 90], 0, [0.6, 0.8]); hang(c, ".ab-set", code, [90, 90], 0.4, [0.5, 0.8]); count(c, ".ab-acc", 95, "%+", 0.5); count(c, ".ab-set", 60, "K+", 0.9); tie(c, 1, 1.1, 0.4); tie(c, 2, 1.5, 0.3); seen(c, code, 0, 2.7); clip(c, 1.7); press(c, 2.7);
        return;
      }
      const tl = main;
      hands.forEach((h, i) => tl.fromTo(h, { x: i % 2 ? stage.clientWidth + 40 : -190, y: stage.clientHeight * [0.8, 0.62, 0.3, 0.9][i] }, { ...at(".ab-stage", [0.3, 0.66, 0.42, 0.8][i], [0.7, 0.5, 0.3, 0.8][i]), autoAlpha: 1, duration: 0.6, ease: "power3.out" }, i * 0.06));
      hang(tl, ".ab-role", me, [-260, 420], 0.35);
      tl.to(copy, { ...at(".ab-role p", 0.03, 0.1), duration: 0.35 }, 0.85); type(tl, ".ab-role p", 1.2, 1.5);
      hang(tl, ".ab-card", layout, [420, 260], 1.5, [0.82, 0.96]);
      tl.to(layout, { ...at(PIN.role, 0.5, 0.6), duration: 0.35 }, 2.35); tie(tl, 0, 2.7, 0.55);
      tl.to(copy, { ...at(".ab-card p", 0.03, 0.1), duration: 0.35 }, 2.75); type(tl, ".ab-card p", 3.1, 1.6);
      hang(tl, ".ab-acc", code, [80, 320], 2.9, [0.62, 0.84]); count(tl, ".ab-acc", 95, "%+", 3.4);
      hang(tl, ".ab-set", code, [160, 320], 3.65, [0.62, 0.84]); count(tl, ".ab-set", 60, "K+", 4.15); tl.to(layout, { ...at(PIN.low, 0.5, 0.6), duration: 0.3 }, 3.9); tie(tl, 1, 4.25, 0.35); tie(tl, 2, 4.6, 0.3);
      tl.to(code, { ...at(".ab-chips", 0.04, 0.5), duration: 0.3 }, 4.5); clip(tl, 4.8);
      tl.to(me, { ...at(".ab-publish", 0.5, 0.6), duration: 0.6 }, 4.9); press(tl, 5.5);
      tl.to(hands, { autoAlpha: 0, duration: 0.25, stagger: 0.03 }, 5.9);
      // into the dark card, until there is nothing else
      const [x, y] = spot(".ab-card", 0.5, 0.5), card = $(".ab-card"), w = stage.clientWidth, h = stage.clientHeight, near = Math.max(w / card.offsetWidth, h / card.offsetHeight) * 1.16;
      tl.to(".ab-card > :not(.ab-pin):not(.ab-grip)", { autoAlpha: 0, duration: 0.45, ease: "power1.in" }, 6.1).fromTo(".ab-scene", { x: 0, y: 0, scale: 1 }, { x: () => (w / 2 - x) * near, y: () => (h / 2 - y) * near, scale: near, duration: 0.95, ease: "power2.in" }, 5.95).fromTo(".ab-flood", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.14, ease: "none" }, 6.78); sound(tl, sfx.whoosh, 6.1); tl.to({}, { duration: 0.05 });
    }, el);

    let ctx = build(), was = `${stage.clientWidth}`, id = 0;
    // set again once the type has arrived, and whenever the board changes width, because the pins move with it
    const again = () => { ctx.revert(); ctx = build(); ScrollTrigger.refresh(); };
    let off = false; void document.fonts.ready.then(() => { if (!off) again(); });
    const ro = new ResizeObserver(() => { const now = `${stage.clientWidth}`; if (now === was) return; was = now; clearTimeout(id); id = window.setTimeout(again, 160); }); ro.observe(stage);
    return () => { off = true; clearTimeout(id); ro.disconnect(); ctx.revert(); };
  }, []);

  const pin = <i className="ab-pin" />;
  return (
    <section ref={root} className="about ab" id="about" data-land="0.6">
      <div className="ab-stage"><div className="ab-scene">
        <div className="ab-head" aria-hidden>
          <span className="mono">Experience · built live by agents as you scroll</span>
          <p className="display ab-h">Where <span className="ab-it">I&apos;ve</span> <span className="ab-thin">worked</span></p>
        </div>
        <div className="ab-bar mono" aria-hidden><i /><i /><i /><span>/experience</span><span className="ab-live">● live</span><b className="ab-publish">publish</b></div>
        <div className="ab-board" aria-hidden>
          <div className="ab-role">
            <div className="mono ab-label">The role · May – Jul 2026</div>
            <h3 className="display">C-DAC India</h3>
            <div className="ab-full">Ministry of Electronics &amp; IT (MeitY)</div>
            <p><Typed text={ROLE} by={2} /></p>{pin}<i className="ab-pin ab-low" /><i className="ab-grip" />
          </div>
          <div className="ab-card">
            <div className="mono ab-label">What I built there</div>
            <h3 className="display">F.O.R.G.E.</h3>
            <div className="ab-full">{TITLE}</div>
            <p><Typed text={FORGE} by={2} /></p>{pin}<i className="ab-pin ab-low" /><i className="ab-grip" />
          </div>
          <div className="ab-note ab-acc"><b className="display">95%+</b><span>accuracy</span>{pin}</div>
          <div className="ab-note ab-set"><b className="display">60K+</b><span>media files</span>{pin}</div>
          <div className="ab-chips">{CHIPS.map((c) => <span key={c} className="ab-chip mono">{c}</span>)}</div>
        </div>
        <svg className="ab-ties" aria-hidden>{RUNS.map(([k]) => <g key={k} className="ab-tie"><path className="shade" /><path className="yarn" /><path className="twist" /></g>)}</svg></div>
        <div className="ab-flood" aria-hidden />
        {CURSORS.map(([name, col, ink]) => (
          <div key={name} className="ab-cur" aria-hidden>
            <svg width="26" height="26" viewBox="0 0 22 22"><path d="M2 2 19 9l-8 2-3 8Z" fill={col} stroke="#0c0b10" strokeWidth="1.4" strokeLinejoin="round" /></svg>
            <span className="mono" style={{ background: col, color: ink }}>{name}</span>
          </div>
        ))}
        <div className="sr-only"><h2>Where I&apos;ve worked</h2><h3>Ex-AI Research &amp; Development Intern, C-DAC India (MeitY), May to July 2026</h3><p>{ROLE}</p><h3>F.O.R.G.E.</h3><p>{TITLE}</p><p>{FORGE}</p></div>
      </div>
    </section>
  );
}
