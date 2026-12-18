# Ashish Ranjan · AI Engineer

Personal site: scroll-driven, 3D, with live-generated music and sound effects.

**Sections**
- **Opening:** a counter runs to 100 while the name decodes; entering splits the screen open along a slit.
- **Hero:** *Ashish* / **RANJAN** in ~50k particles that scatter around the cursor and re-form, in front of a tilted cylinder of project screens; scrolling streams it all into depth.
- **Introduction:** kinetic type about who I am.
- **About · Experience:** agent cursors build my about page live as you scroll (Ex-AI R&D Intern, C-DAC India · MeitY).
- **Selected work:** a 3D runway flythrough. Every project is a chapter of the page laid out in space, connected by a path; the card at the end of each chapter opens a full case file (problem, solution, architecture, system design, results, stack) and turns to particles as you pass through it.
- **Stack:** tilted cylindrical logo carousel.
- **Contact.**

**Music:** an original score is generated live in the browser. To use your own track, put a file you have the rights to in `public/audio/` and set its path in `src/lib/config.ts`.

**Built with:** Next.js · React Three Fiber · three.js (custom GLSL) · GSAP ScrollTrigger · Lenis · Tone.js. Type: Archivo (variable width), Instrument Serif, Bricolage Grotesque, JetBrains Mono.

```bash
npm install
npm run dev                 # http://localhost:3000
npm run build && npm start  # production (smoothest)
```

Deep-link a case file: `/#case-forge`, `#case-netraai`, `#case-ashaconnect`, `#case-atlas`, `#case-pulse`, `#case-wematch`, `#case-digidarshan`. Project content lives in `src/data/projects.ts`.
