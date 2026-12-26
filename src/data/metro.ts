import { PROJECTS, STACK } from "./projects";

/**
 * The tools as a metro map. Every project is a line (this site has one too, for the design tools) and every tool a station, so the busy
 * interchanges are the ones I lean on most. Which line stops where was checked against what the
 * repositories import. Coordinates are map squares; lines only ever turn by 45 degrees.
 */
type XY = [number, number];
export type Station = { key: string; label: string; at: XY; side: "up" | "down" | "right" | "left"; lines: string[] };
export type Line = { id: string; name: string; color: string; lane: number; via: (string | XY)[] };

const AT: Record<string, [number, number, Station["side"]]> = {
  python: [1, 3, "up"], numpy: [2, 2, "left"], pandas: [3, 1, "up"], scikitlearn: [4, 2, "down"], tensorflow: [5, 2, "up"], pytorch: [6, 3, "down"],
  huggingface: [7, 2, "up"], sqlite: [9, 1, "up"], opencv: [8, 3, "up"], javascript: [9, 4, "up"], fastapi: [10, 5, "down"],
  typescript: [4, 7, "down"], nextdotjs: [5.5, 7, "down"], tailwindcss: [7, 7, "down"], googlegemini: [8, 6, "right"],
  socketdotio: [11, 6, "down"], jsonwebtokens: [12, 6, "up"], sqlalchemy: [13, 6, "down"], postgresql: [14, 5, "down"], react: [15, 4, "up"], docker: [16, 3, "up"],
  figma: [1, 7, "down"], blender: [1, 6, "left"], threedotjs: [2, 5, "down"], gsap: [3, 5, "up"],
};

export const LINES: Line[] = [
  { id: "forge", name: "", color: "#c8262c", lane: 0, via: ["python", "numpy", [3, 2], "scikitlearn", "tensorflow", "pytorch", "huggingface", "opencv", "javascript", "fastapi", [11, 4], "react", "docker"] },
  { id: "netraai", name: "", color: "#0f7a5f", lane: 1, via: ["python", "pytorch", [8, 5], "fastapi", [11, 4], "react"] },
  { id: "atlas", name: "", color: "#e29a1f", lane: -1, via: ["python", "numpy", "pandas", [5, 1], [6, 2], "pytorch"] },
  { id: "flint", name: "", color: "#7a4a24", lane: 0, via: ["python", [2, 4], [3, 4]] },
  { id: "pulse", name: "", color: "#1f7fb8", lane: 1, via: ["python", "numpy", "pandas", "scikitlearn"] },
  { id: "aneye", name: "", color: "#d8518b", lane: -1, via: ["pytorch", "opencv", "javascript", "react"] },
  { id: "ashaconnect", name: "", color: "#ec6a2a", lane: 1, via: ["tailwindcss", "googlegemini", [9, 5], "javascript", "fastapi", "socketdotio", "jsonwebtokens", "sqlalchemy"] },
  { id: "digidarshan", name: "", color: "#6a3fa0", lane: 0, via: ["typescript", "nextdotjs", "tailwindcss", [10, 7], "socketdotio", "jsonwebtokens", "sqlalchemy", "postgresql", [15, 5], [16, 4], "docker"] },
  { id: "hackpath", name: "", color: "#8b9f22", lane: -1, via: ["javascript", "fastapi", [12, 5], "sqlalchemy", "postgresql", "react", "docker"] },
  { id: "site", name: "This website", color: "#12a0a8", lane: -1, via: ["figma", "blender", "threedotjs", "gsap", [4, 6], "typescript", "nextdotjs"] },
  { id: "wematch", name: "", color: "#2f4154", lane: 0, via: ["huggingface", [8, 1], "sqlite"] },
].map((l) => ({ ...l, name: PROJECTS.find((p) => p.id === l.id)?.title ?? l.name } as Line));

const label = Object.fromEntries(STACK.map((s) => [s.key, s.label]));
export const STATIONS: Station[] = Object.entries(AT).map(([key, [x, y, side]]) => ({ key, label: label[key], at: [x, y], side, lines: LINES.filter((l) => l.via.includes(key)).map((l) => l.id) }));
/** Tools I use that don't belong to any one line: the walking routes. */
export const ON_FOOT = STACK.filter((s) => !AT[s.key]);
export const where = (p: string | XY): XY => (typeof p === "string" ? [AT[p][0], AT[p][1]] : p);
