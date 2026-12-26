import type { NextRequest } from "next/server";

/** Roughly where a visitor is, as the host sees it. Nothing is kept here. */
export function GET(req: NextRequest) {
  let city = ""; try { city = decodeURIComponent(req.headers.get("x-vercel-ip-city") ?? ""); } catch { /* odd bytes */ }
  return Response.json({ country: req.headers.get("x-vercel-ip-country") ?? "", city }, { headers: { "cache-control": "private, no-store" } });
}
