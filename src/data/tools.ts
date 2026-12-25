import { PROJECTS, STACK } from "./projects";

/** The cabinet, drawer by drawer: each kind of work has its own coat of paint. */
export const KINDS: { name: string; paint: string; keys: string[] }[] = [
  { name: "Languages", paint: "#a3242e", keys: ["python", "cplusplus", "javascript", "typescript"] },
  { name: "Machine learning", paint: "#e8a227", keys: ["pytorch", "tensorflow", "huggingface", "scikitlearn", "opencv", "ultralytics"] },
  { name: "Agents and LLMs", paint: "#dd5a2b", keys: ["langchain", "langgraph", "googlegemini"] },
  { name: "Backend", paint: "#1f6f6b", keys: ["fastapi", "flask", "nodedotjs", "socketdotio", "jsonwebtokens"] },
  { name: "Data", paint: "#efe0bd", keys: ["postgresql", "mongodb", "sqlite", "sqlalchemy", "pandas", "numpy"] },
  { name: "Frontend and design", paint: "#e58c70", keys: ["react", "nextdotjs", "tailwindcss", "figma"] },
  { name: "Everyday", paint: "#87893f", keys: ["docker", "git", "linux", "googlecolab"] },
];

/** Where each one earned its place, checked against what the repositories import. */
const USED: Record<string, string[]> = {
  python: ["forge", "netraai", "atlas", "flint", "pulse"], javascript: ["forge", "aneye", "ashaconnect", "hackpath"], typescript: ["digidarshan"],
  pytorch: ["forge", "netraai", "atlas", "aneye"], tensorflow: ["forge"], huggingface: ["forge", "wematch"], scikitlearn: ["forge", "pulse"], opencv: ["forge", "aneye"],
  googlegemini: ["ashaconnect"], fastapi: ["forge", "netraai", "ashaconnect", "hackpath"], socketdotio: ["ashaconnect", "digidarshan"], jsonwebtokens: ["ashaconnect", "digidarshan"],
  postgresql: ["digidarshan", "hackpath"], sqlite: ["wematch"], sqlalchemy: ["ashaconnect", "digidarshan", "hackpath"], pandas: ["atlas", "pulse"], numpy: ["forge", "atlas", "pulse"],
  react: ["forge", "netraai", "aneye", "hackpath"], nextdotjs: ["digidarshan"], tailwindcss: ["ashaconnect", "digidarshan"], docker: ["forge", "digidarshan", "hackpath"],
};
const label = Object.fromEntries(STACK.map((s) => [s.key, s.label])), title = Object.fromEntries(PROJECTS.map((p) => [p.id, p.title]));

export const TOOLS = KINDS.flatMap((k) => k.keys.map((key) => ({ key, label: label[key], kind: k.name, paint: k.paint, used: (USED[key] ?? []).map((id) => title[id]) })));
