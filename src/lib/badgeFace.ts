import { CONTACT } from "@/data/projects";

/**
 * What the badge is made of. The front is one printed picture (tools/badge), shared by the WebGL card and the
 * phone's; the lanyard is drawn here because it has to repeat along the strap.
 */

export const FACE = {
  src: "/shop/badge.webp",
  text: "Ashish Ranjan, AI engineer. Ex-AI R&D Intern, C-DAC India (MeitY). CSE at SMIT, class of 2028. Let's collaborate.",
};

export const LINKS = [
  { key: "github", label: "GitHub", value: "@Ashish-Ranjan11", href: CONTACT.github },
  { key: "linkedin", label: "LinkedIn", value: "in/ashish-ranjan", href: CONTACT.linkedin },
  { key: "email", label: "Email", value: CONTACT.email, href: `mailto:${CONTACT.email}` },
  { key: "resume", label: "Resume", value: "View résumé", href: CONTACT.resume },
];

/** The bottom of the card is a button of its own: this far down (0 top, 1 bottom), a click writes to me. */
export const CTA_FROM = 0.88;

type Ctx = CanvasRenderingContext2D;

export function loadFace() {
  const fonts = document.fonts.load("800 60px Archivo").catch(() => undefined);
  const face = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async"; img.onload = () => resolve(img); img.onerror = reject; img.src = FACE.src;
  });
  return Promise.all([face, fonts]).then(([img]) => img);
}

/** One tile of lanyard: black webbing, the name in cream and a small red sun between. Runs top to bottom. */
export function drawStrap(g: Ctx, w: number, h: number) {
  g.fillStyle = "#17130f"; g.fillRect(0, 0, w, h);
  // the weave
  for (let y = 0; y < h; y += 4) { g.fillStyle = y % 8 ? "rgba(255,240,214,.055)" : "rgba(0,0,0,.3)"; g.fillRect(0, y, w, 2); }
  for (const x of [0.035, 0.945]) { g.fillStyle = "rgba(255,240,214,.16)"; for (let y = 0; y < h; y += 10) g.fillRect(w * x, y, w * 0.02, 6); }
  g.save(); g.translate(w / 2, 0); g.rotate(Math.PI / 2);
  g.font = `900 extra-condensed ${Math.round(w * 0.6)}px Archivo`; g.letterSpacing = `${(w * 0.012).toFixed(1)}px`; g.textBaseline = "middle";
  const name = "ASHISH RANJAN", tw = g.measureText(name).width, gap = w * 0.62, reps = Math.max(1, Math.round(h / (tw + gap)));
  // squeezed so a whole number fits, and the seam never shows
  g.scale(h / (reps * (tw + gap)), 1);
  for (let i = 0; i < reps; i++) { const x = i * (tw + gap); g.fillStyle = "#f0e7d1"; g.fillText(name, x + gap / 2, w * 0.03); g.fillStyle = "#dc3a22"; g.beginPath(); g.arc(x, 0, w * 0.15, 0, 7); g.arc(x + tw + gap, 0, w * 0.15, 0, 7); g.fill(); }
  g.restore();
}
