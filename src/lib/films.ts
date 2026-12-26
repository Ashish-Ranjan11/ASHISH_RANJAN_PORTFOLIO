import { PROJECTS } from "@/data/projects";

/**
 * The project films, fetched ahead of time. A phone gets a smaller cut, and each file is pulled in
 * whole before its card comes round, so pressing play is instant instead of a wait on the network.
 */
const got = new Map<number, Promise<string>>();
let small: boolean | null = null;

export function filmUrl(i: number): Promise<string> {
  small ??= matchMedia("(pointer: coarse), (max-width: 760px)").matches;
  const url = `/films/${small ? "m/" : ""}${PROJECTS[i].id}.mp4`;
  let p = got.get(i);
  if (!p) got.set(i, (p = fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => URL.createObjectURL(b)).catch(() => { got.delete(i); return url; })));
  return p;
}

/** Fetch these one after another, so the first is never held up by the rest. */
export async function warmFilms(list: number[]) {
  for (const i of list) if (i >= 0 && i < PROJECTS.length) await filmUrl(i);
}
