import ICONS from "@/data/icons.json";

const P = ICONS as unknown as Record<string, { p: string }>;
const PATHS = {
  email: P.gmail.p,
  github: P.github.p,
  linkedin: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452z",
  resume: "M5 1h9.5L20 6.5V23H5zM14 2.6V7h4.4zM8 10.5V12h9v-1.5zm0 3.75v1.5h9v-1.5zM8 18v1.5h6V18z",
};
export type App = keyof typeof PATHS;

/** GitHub's mark on its own, in the colour of the text around it. */
export const Octocat = () => <svg className="gh-mark" viewBox="0 0 24 24" aria-hidden><path d={PATHS.github} /></svg>;

/** A small app tile: the logo everyone already knows, on its own colour. */
export default function AppIcon({ app }: { app: App }) {
  return <span className={`app app-${app}`} aria-hidden><svg viewBox="0 0 24 24"><path fillRule="evenodd" d={PATHS[app]} /></svg></span>;
}
