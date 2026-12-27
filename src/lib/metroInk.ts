import type { Trace } from "./trace";

export type InkLine = { id: string; color: string; d: string; road: Trace; stops: number };
export type InkStop = { x: number; y: number; r: number; k: number; logo?: string; label: string; tx: number; ty: number; anchor: string };

/**
 * The parts of the map that move, for phones. Animating the SVG itself repaints the whole map every
 * frame, which a phone can't keep up with, so the opening is drawn here and the finished SVG fades in
 * over it and never changes. After that only the trains are left, each wiping its own few pixels.
 */
export function metroInk(cv: HTMLCanvasElement, W: number, H: number, lines: InkLine[], stops: InkStop[]) {
  const g = cv.getContext("2d")!, roads = lines.map((l) => new Path2D(l.d)), marks = stops.map((s) => (s.logo ? new Path2D(s.logo) : null));
  let k = 1, dirty: number[][] = [];
  const fit = () => { const w = cv.offsetWidth; if (!w) return; const px = Math.round(w * Math.min(2, devicePixelRatio || 1)); if (cv.width !== px) { cv.width = px; cv.height = Math.round((px * H) / W); } k = px / W; };
  const wipe = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, 0, 0); dirty = []; };
  /** `drawn` is how much of each line is laid, `up` how far each station has popped. */
  const open = (drawn: number[], up: number[]) => {
    wipe(); g.lineCap = g.lineJoin = "round";
    const lay = (width: number, alpha: number, ink?: string) => { g.lineWidth = width; g.globalAlpha = alpha; roads.forEach((p, i) => { if (drawn[i] <= 0.001) return; const long = lines[i].road.long; g.setLineDash(drawn[i] < 1 ? [long * drawn[i], long * 2] : []); g.strokeStyle = ink ?? lines[i].color; g.stroke(p); }); };
    lay(13, 0.2);
    // each line over the one before, casing and all, the way the SVG stacks them
    roads.forEach((p, i) => { if (drawn[i] <= 0.001) return; const long = lines[i].road.long; g.globalAlpha = 1; g.setLineDash(drawn[i] < 1 ? [long * drawn[i], long * 2] : []); g.lineWidth = 7.4; g.strokeStyle = "#0f0a09"; g.stroke(p); g.lineWidth = 4.2; g.strokeStyle = lines[i].color; g.stroke(p); });
    g.setLineDash([]); g.font = '500 14.4px "Jost", "Bricolage", sans-serif';
    stops.forEach((s, i) => {
      const t = up[i]; if (t <= 0.01) return; const pop = t + Math.sin(t * Math.PI) * 0.35;
      g.save(); g.translate(s.x, s.y); g.save(); g.scale(pop, pop);
      g.fillStyle = "rgba(0,0,0,.5)"; g.beginPath(); g.arc(0, 2, s.r, 0, 7); g.fill();
      g.beginPath(); g.arc(0, 0, s.r, 0, 7); g.fillStyle = "#f9efda"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#0f0a09"; g.stroke();
      const m = marks[i]; if (m) { g.scale(s.k, s.k); g.translate(-12, -12); g.fillStyle = "#24160e"; g.fill(m); }
      g.restore(); g.globalAlpha = t; const w = g.measureText(s.label).width, x = s.tx - (s.anchor === "end" ? w : s.anchor === "middle" ? w / 2 : 0);
      g.fillStyle = "rgba(15,9,8,.84)"; g.beginPath(); g.roundRect(x - 4.5, s.ty - 15.4, w + 9, 20.8, 3.5); g.fill();
      g.fillStyle = "#fbf2df"; g.fillText(s.label, x, s.ty); g.restore();
    });
    g.globalAlpha = 1;
  };
  /** Trains at time `t`, only on the lines in `lit` when something is picked out. */
  const trains = (t: number, lit: string[] | null) => {
    for (const [x, y] of dirty) g.clearRect(x - 9, y - 9, 18, 18);
    dirty = [];
    lines.forEach((l, i) => {
      if (lit && !lit.includes(l.id)) return;
      const f = ((t + i * 2.7) / (12 + l.stops * 1.5)) % 1, go = f < 0.47 ? f / 0.47 : f < 0.5 ? 1 : f < 0.97 ? 1 - (f - 0.5) / 0.47 : 0, q = l.road.at(go * l.road.long);
      g.save(); g.translate(q.x, q.y); g.rotate(q.turn);
      g.beginPath(); g.roundRect(-5.9, -4, 11.8, 8, 2.5); g.fillStyle = "#fff2dc"; g.fill(); g.lineWidth = 1.6; g.strokeStyle = l.color; g.stroke();
      g.beginPath(); g.roundRect(-3.1, -1.6, 6.2, 3.2, 1); g.fillStyle = l.color; g.fill(); g.restore(); dirty.push([q.x, q.y]);
    });
  };
  return { fit, wipe, open, trains };
}
