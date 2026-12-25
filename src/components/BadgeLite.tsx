"use client";
import { useEffect, useRef, useState } from "react";
import { FACE, LINKS, STRAP_TEXT } from "@/lib/badgeFace";
import { sfx } from "@/lib/audio";

type Pt = { x: number; y: number; px: number; py: number };

const POINTS = 10; // strap points; the card's top and centre are two more
const STRAP_LEN = 130;
const STEP = 1000 / 60;
const FRAME_MIN = 0; // one draw per frame: at half that the swing visibly stutters
const GRAVITY = 0.5;
const DAMPING = 0.986;
const ITERATIONS = 8;
const CARD_INV_MASS = 0.2;
const CARD_W = 216;
const CARD_H = 346;

/**
 * The phone badge: the same card in HTML, hanging from an SVG strap. The strap is a small 2D
 * verlet rope; the card is a stiff stick off its end, so it swings and leans on its own.
 */
export default function BadgeLite() {
  const root = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const cardEl = useRef<HTMLDivElement>(null);
  const sheen = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  const flipRef = useRef(flipped);

  useEffect(() => {
    flipRef.current = flipped;
  }, [flipped]);

  useEffect(() => {
    const el = root.current!, line = path.current!, card = cardEl.current!, gloss = sheen.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seg = STRAP_LEN / (POINTS - 1);
    const count = POINTS + 2;
    const rest = (i: number) => (i < POINTS - 1 ? seg : i === POINTS - 1 ? 6 : CARD_H / 2);
    const inv = (i: number) => (i === 0 ? 0 : i >= POINTS ? CARD_INV_MASS : 1);

    let ax = el.clientWidth / 2;
    const ay = -12;
    const pts: Pt[] = [];
    const hang = (lift = 0, slack = 0) => {
      let y = ay - lift;
      for (let i = 0; i < count; i++) {
        if (i > 0) y += rest(i - 1) * (i < POINTS ? 1 - slack : 1);
        const x = ax + (i > 0 && i < POINTS ? Math.sin(i * 1.9) * slack * 26 : 0);
        pts[i] = { x, y, px: x, py: y };
      }
    };
    hang();

    let anchorX = ax, anchorY = ay, anchorVel = 0, dropping = false;
    let grab: { t: number; tx: number; ty: number; sx: number; sy: number; moved: number; at: number; id: number } | null = null;
    let time = 0;

    const draw = () => {
      let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 1; i < POINTS - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        d += `Q${a.x.toFixed(1)} ${a.y.toFixed(1)} ${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}`;
      }
      const top = pts[POINTS], mid = pts[POINTS + 1];
      d += `L${top.x.toFixed(1)} ${top.y.toFixed(1)}`;
      line.setAttribute("d", d);
      const lean = Math.atan2(mid.x - top.x, mid.y - top.y);
      card.style.transform = `translate3d(${(top.x - CARD_W / 2).toFixed(1)}px, ${top.y.toFixed(1)}px, 0) rotate(${(-lean).toFixed(4)}rad)`;
      // light slides across the face as it leans
      gloss.style.transform = `translate3d(${(lean * -220).toFixed(1)}px, 0, 0)`;
    };

    const step = () => {
      time += STEP / 1000;
      if (dropping) {
        anchorVel += GRAVITY * 1.3;
        anchorY = Math.min(ay, anchorY + anchorVel);
        anchorX += (ax - anchorX) * 0.1;
        if (anchorY >= ay) { anchorX = ax; dropping = false; }
      }
      const last = count - 1;
      for (let i = 1; i < count; i++) {
        const p = pts[i];
        let vx = (p.x - p.px) * DAMPING, vy = (p.y - p.py) * DAMPING;
        const v = Math.hypot(vx, vy);
        if (v > 40) { vx *= 40 / v; vy *= 40 / v; }
        p.px = p.x; p.py = p.y;
        p.x += vx;
        p.y += vy + GRAVITY;
        if (!grab && !still && i === last) p.x += Math.sin(time * 0.9) * 0.012 + Math.sin(time * 2.2) * 0.005;
      }
      for (let k = 0; k < ITERATIONS; k++) {
        pts[0].x = anchorX; pts[0].y = anchorY;
        for (let i = 0; i < last; i++) {
          const a = pts[i], b = pts[i + 1];
          const dx = b.x - a.x, dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const wa = inv(i), wb = inv(i + 1), sum = wa + wb;
          if (!sum) continue;
          const diff = (dist - rest(i)) / (dist * sum);
          a.x += dx * diff * wa; a.y += dy * diff * wa;
          b.x -= dx * diff * wb; b.y -= dy * diff * wb;
        }
        if (grab) {
          // pin the grabbed spot on the card to the finger; top and centre move together
          const top = pts[POINTS], mid = pts[POINTS + 1];
          const gx = top.x + (mid.x - top.x) * grab.t, gy = top.y + (mid.y - top.y) * grab.t;
          const ox = (grab.tx - gx) * 0.5, oy = (grab.ty - gy) * 0.5;
          top.x += ox; top.y += oy; mid.x += ox; mid.y += oy;
        }
      }
    };

    let raf = 0, last = 0, acc = 0, drawn = 0, running = false, visible = false, calm = 0;
    const frame = (now: number) => {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      acc += Math.min(100, now - (last || now));
      last = now;
      let n = 0;
      while (acc >= STEP && n < 6) { step(); acc -= STEP; n++; }
      if (n === 6) acc = 0;
      if (now - drawn >= FRAME_MIN) { drawn = now; draw(); }
      if (still && !grab) {
        // with reduced motion nothing sways, so stop once a released card has settled
        const m = pts[POINTS + 1];
        calm = Math.abs(m.x - m.px) + Math.abs(m.y - m.py) < 0.02 ? calm + 1 : 0;
        if (calm > 30) { running = false; draw(); }
      }
    };
    const wake = () => {
      if (running || !visible || document.hidden) return;
      running = true; last = 0; calm = 0;
      raf = requestAnimationFrame(frame);
    };
    const sleep = () => { running = false; cancelAnimationFrame(raf); };

    let started = still;
    if (still) { draw(); el.classList.add("is-in"); }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) { if (!still) { started = false; el.classList.remove("is-in"); } return sleep(); }
      if (!started && e.intersectionRatio > 0.55) {
        // first time in view: the badge falls in from above and swings to rest
        started = true;
        anchorX = ax + 24; anchorY = ay - 480; anchorVel = 0; dropping = true;
        const sx = anchorX, sy = anchorY;
        let y = sy;
        for (let i = 0; i < count; i++) {
          if (i > 0) y += rest(i - 1) * (i < POINTS ? 0.6 : 1);
          const x = sx + (i > 0 && i < POINTS ? Math.sin(i * 1.9) * 6 : 0);
          pts[i] = { x, y, px: x, py: y };
        }
        el.classList.add("is-in");
      }
      if (started && !still) wake();
    }, { threshold: [0, 0.55] });
    io.observe(el);
    const onVis = () => (document.hidden ? sleep() : wake());
    document.addEventListener("visibilitychange", onVis);

    const resize = () => {
      ax = el.clientWidth / 2;
      if (!dropping) anchorX = ax;
      if (still) { hang(); draw(); } else wake();
    };
    window.addEventListener("resize", resize);

    const local = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || !started) return;
      // links on the back stay plain links
      if ((e.target as Element).closest("a")) return;
      const p = local(e), top = pts[POINTS], mid = pts[POINTS + 1];
      const dx = mid.x - top.x, dy = mid.y - top.y;
      const t = Math.max(0, Math.min(2, ((p.x - top.x) * dx + (p.y - top.y) * dy) / (dx * dx + dy * dy)));
      grab = { t, tx: p.x, ty: p.y, sx: e.clientX, sy: e.clientY, moved: 0, at: performance.now(), id: e.pointerId };
      card.setPointerCapture(e.pointerId);
      card.classList.add("is-held");
      wake();
    };
    const move = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return;
      const p = local(e);
      grab.moved = Math.max(grab.moved, Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy));
      grab.tx = Math.max(CARD_W * 0.3, Math.min(el.clientWidth - CARD_W * 0.3, p.x));
      grab.ty = Math.max(40, Math.min(el.clientHeight - 40, p.y));
    };
    const up = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return;
      const tap = grab.moved < 8 && performance.now() - grab.at < 450;
      grab = null;
      card.classList.remove("is-held");
      if (tap) { sfx.click(); setFlipped(!flipRef.current); }
    };
    card.addEventListener("pointerdown", down);
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerup", up);
    card.addEventListener("pointercancel", up);

    return () => {
      sleep(); io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", resize);
      card.removeEventListener("pointerdown", down);
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerup", up);
      card.removeEventListener("pointercancel", up);
    };
  }, []);

  const flip = () => setFlipped((f) => !f);

  return (
    <div className="badge-lite" ref={root}>
      <svg className="badge-strap" aria-hidden>
        <defs>
          <path id="badge-strap-path" ref={path} />
        </defs>
        <use href="#badge-strap-path" className="badge-strap-edge" />
        <use href="#badge-strap-path" className="badge-strap-band" />
        <text className="badge-strap-print" dominantBaseline="central" fontSize="7">
          <textPath href="#badge-strap-path" startOffset="4">{STRAP_TEXT.repeat(6)}</textPath>
        </text>
      </svg>

      <div className="badge-card" ref={cardEl} onPointerEnter={() => sfx.hover()}>
        <span className="badge-clip" aria-hidden />
        <div className={`badge-flip${flipped ? " is-flipped" : ""}`}>
          <div className="badge-face badge-front" aria-hidden={flipped}>
            <div className="badge-sheen" ref={sheen} />
            <span className="badge-slot" />
            <div className="badge-row badge-mono">
              <span>Portfolio pass</span><span>No. 2026</span>
            </div>
            <div className="badge-id">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="badge-photo" src={FACE.avatar} alt="" width={96} height={96} loading="lazy" decoding="async" draggable={false} />
              <dl className="badge-facts">
                <div><dt>Role</dt><dd>AI engineer</dd></div>
                <div><dt>Based</dt><dd>East Sikkim</dd></div>
                <div><dt>Class of</dt><dd>2028</dd></div>
              </dl>
            </div>
            <p className="badge-name">{FACE.name[0]}<br />{FACE.name[1]}</p>
            <p className="badge-mono badge-role">{FACE.role}</p>
            <p className="badge-mono">{FACE.school}</p>
            <p className="badge-cta">{FACE.cta} →</p>
          </div>

          <div className="badge-face badge-back" aria-hidden={!flipped}>
            <span className="badge-slot" />
            <div className="badge-row badge-mono">
              <span>Elsewhere</span><span>tap to flip</span>
            </div>
            <ul className="badge-links">
              {LINKS.map((l) => (
                <li key={l.key}>
                  <a
                    href={l.href}
                    target={l.key === "email" ? undefined : "_blank"}
                    rel="noopener noreferrer"
                    tabIndex={flipped ? 0 : -1}
                    onClick={() => sfx.click()}
                  >
                    <span className="badge-mono">{l.label}</span>
                    <b>{l.value}</b>
                    <i aria-hidden>↗</i>
                  </a>
                </li>
              ))}
            </ul>
            <p className="badge-coords">{FACE.coords}</p>
            <p className="badge-mono">{FACE.place}</p>
          </div>
        </div>
      </div>

      <button type="button" className="badge-sr" onClick={flip}>
        {flipped ? "Show the front of the badge" : "Flip the badge to see links"}
      </button>
    </div>
  );
}
