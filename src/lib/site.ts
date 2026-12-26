"use client";
import { useSyncExternalStore } from "react";

/**
 * The site's small memory: how many people have been here, the lights they left, and what they
 * wrote to me. The key below is the public kind and is meant to be in the page. All it can do is
 * call four functions; the tables themselves can't be read with it (see supabase/schema.sql).
 */
const URL = "https://bpkcuevptkbpzmtxxoxx.supabase.co/rest/v1/rpc/", KEY = "sb_publishable_BKGxV7rvYTTsj5tFgSdxCQ_O0f-VFv8";

export type Light = { x: number; y: number; country: string | null; at: number };
export type Site = { visitors: number; lights: number; recent: Light[] };
export type Place = { country: string; city: string };

async function call<T>(name: string, body: object = {}): Promise<T> {
  const r = await fetch(URL + name, { method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

let site: Site | null = null, place: Promise<Place> | null = null;
const ears = new Set<() => void>();
const heard = (s: Site) => { if (JSON.stringify(s) !== JSON.stringify(site)) { site = s; ears.forEach((f) => f()); } };
export const useSite = () => useSyncExternalStore((f) => { ears.add(f); return () => ears.delete(f); }, () => site, () => null);

export const here = () => (place ??= fetch("/api/here").then((r) => r.json()).catch(() => ({ country: "", city: "" })));

/** Count this person, once per browser. Local copies and robots only look. */
export async function arrive() {
  const watching = navigator.webdriver || /^(localhost|127\.|192\.168\.)/.test(location.hostname);
  try {
    if (watching) return heard(await call<Site>("site_state"));
    let id = localStorage.getItem("been-here");
    if (!id) localStorage.setItem("been-here", (id = crypto.randomUUID()));
    heard(await call<Site>("site_visit", { p_id: id, p_country: (await here()).country || null }));
  } catch { /* offline, or no storage: the page is fine without it */ }
}
export const refresh = () => call<Site>("site_state").then(heard).catch(() => {});

export const leaveLight = async (x: number, y: number) => call<boolean>("leave_light", { p_x: x, p_y: y, p_country: (await here()).country || null }).catch(() => false);
export const leaveMessage = async (m: { message: string; name?: string; reply?: string; from: "light" | "pitch" }) => call<boolean>("leave_message", { p_message: m.message, p_name: m.name || null, p_reply_to: m.reply || null, p_from: m.from, p_city: (await here()).city || null }).catch(() => false);

export const landName = (code: string | null) => { try { return code ? new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? "" : ""; } catch { return ""; } };
export const ago = (at: number) => {
  const m = Math.max(0, (Date.now() - at) / 6e4);
  if (m < 2) return "just now";
  if (m < 60) return `${Math.floor(m)} minutes ago`;
  if (m < 1440) { const h = Math.floor(m / 60); return h === 1 ? "an hour ago" : `${h} hours ago`; }
  const d = Math.floor(m / 1440); return d === 1 ? "yesterday" : d < 60 ? `${d} days ago` : `${Math.floor(d / 30)} months ago`;
};
