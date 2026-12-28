/** A calendar year of contributions: only the days that have any. */
/** The first year on tape. Each January adds another. */
export const FIRST = 2026;
export type Year = { upto: string; total: number; days: Record<string, number> };

/** Reads the graph GitHub serves on a public profile: a cell for each day, and a tooltip that says how many. */
export function readYear(html: string, year: number): Year | null {
  const day = new Map<string, string>(), days: Year["days"] = {}; let upto = "", total = 0;
  for (const [cell] of html.matchAll(/<td[^>]*data-date="[^"]+"[^>]*>/g)) {
    const date = /data-date="([\d-]+)"/.exec(cell)?.[1], id = /\bid="([^"]+)"/.exec(cell)?.[1];
    if (date?.startsWith(`${year}-`) && id) { day.set(id, date); if (date > upto) upto = date; }
  }
  for (const [, id, n] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*([\d,]+) contribution/g)) {
    const date = day.get(id), k = Number(n.replace(/,/g, "")); if (date) { days[date] = k; total += k; }
  }
  return day.size ? { upto, total, days } : null;
}

export type Day = { date: Date; n: number; level: number } | null;
const DAY = 864e5, sunday = (t: number) => t - new Date(t).getUTCDay() * DAY;

/** The weeks that go on the tape, from the first with anything in it. */
export function weeksOf(y: Year) {
  const today = new Date().setUTCHours(0, 0, 0, 0), end = Math.min(Date.parse(y.upto), today), opens = Date.parse(`${y.upto.slice(0, 4)}-01-01`);
  const from = sunday(Math.min(end, ...Object.keys(y.days).map((d) => Date.parse(d)))), top = Math.max(1, ...Object.values(y.days));
  const weeks: Day[][] = [];
  for (let w = from; w <= end; w += 7 * DAY) weeks.push(Array.from({ length: 7 }, (_, i) => {
    const t = w + i * DAY; if (t > end || t < opens) return null;
    const n = y.days[new Date(t).toISOString().slice(0, 10)] ?? 0;
    return { date: new Date(t), n, level: n ? Math.min(4, 1 + Math.floor(Math.sqrt(n / top) * 4)) : 0 };
  }));
  return weeks;
}
