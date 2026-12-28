import type { NextRequest } from "next/server";
import { FIRST, readYear } from "@/lib/tape";

/** One year of my contribution graph for the cassette in the footer, read off my public profile a few times a day. */
export const revalidate = 14400;
export async function GET(_: NextRequest, { params }: { params: Promise<{ year: string }> }) {
  const y = Number((await params).year), none = { status: 404, headers: { "cache-control": "no-store" } };
  if (!Number.isInteger(y) || y < FIRST || y > new Date().getUTCFullYear() + 1) return Response.json({ error: "no such year" }, none);
  const html = await fetch(`https://github.com/users/Ashish-Ranjan11/contributions?from=${y}-01-01&to=${y}-12-31`, { headers: { "user-agent": "ashish11.vercel.app" }, next: { revalidate } }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
  const year = readYear(html, y);
  return year ? Response.json(year) : Response.json({ error: "no graph" }, { ...none, status: 502 });
}
