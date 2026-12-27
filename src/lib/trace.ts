/** A path flattened to short straight pieces, so asking for a point on it costs nothing. Knows M, L and Q. */
export function trace(d: string) {
  const pts: number[][] = [];
  for (const [, k, rest] of d.matchAll(/([MLQ])([^MLQ]*)/g)) {
    const n = rest.trim().split(/[\s,]+/).map(Number);
    if (k !== "Q") { pts.push(n); continue; }
    const [x, y] = pts[pts.length - 1];
    for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; pts.push([u * u * x + 2 * u * t * n[0] + t * t * n[2], u * u * y + 2 * u * t * n[1] + t * t * n[3]]); }
  }
  const run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const long = run[run.length - 1];
  const at = (s: number) => {
    s = Math.max(0, Math.min(long, s)); let i = 1; while (i < run.length - 1 && run[i] < s) i++;
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], t = (s - run[i - 1]) / (run[i] - run[i - 1] || 1);
    return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, turn: Math.atan2(by - ay, bx - ax) };
  };
  return { long, at };
}
export type Trace = ReturnType<typeof trace>;
