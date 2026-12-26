import { CONTACT } from "@/data/projects";

/**
 * What goes on the badge, plus the 2D canvas drawing for its two faces and the lanyard print.
 * No three.js in here: the phone badge reads the same data and renders it as HTML.
 */

export const FACE = {
  name: ["Ashish", "Ranjan"],
  role: "AI engineer",
  was: "Ex-AI R&D Intern, C-DAC India (MeitY)",
  school: "CSE at SMIT, class of 2028",
  cta: "Let's collaborate",
  avatar: "/me/avatar.jpg",
};

export const LINKS = [
  { key: "github", label: "GitHub", value: "@Ashish-Ranjan11", href: CONTACT.github },
  { key: "linkedin", label: "LinkedIn", value: "in/ashish-ranjan", href: CONTACT.linkedin },
  { key: "email", label: "Email", value: CONTACT.email, href: `mailto:${CONTACT.email}` },
  { key: "resume", label: "Resume", value: "View résumé", href: CONTACT.resume },
];

export const STRAP_TEXT = "ASHISH RANJAN · ";

/** Logical size of a face in CSS-ish pixels; canvases are drawn at FACE_SCALE times this. */
export const FACE_W = 372;
export const FACE_H = 595;
export const FACE_SCALE = 2;

/** The bottom of the card is a button of its own: this far down (0 top, 1 bottom), a click writes to me. */
export const CTA_FROM = 0.84;

type Ctx = CanvasRenderingContext2D;

const CREAM = "#fff8ea";
const SOFT = "rgba(255,248,234,.82)";
const RADIUS = 42;

export function loadFaceAssets() {
  const fonts = Promise.all([
    document.fonts.load('800 60px Archivo'),
    document.fonts.load('400 60px "Bodoni"'),
    document.fonts.load('400 24px "Bodoni Text"'),
    document.fonts.load('500 14px "Bricolage"'),
  ]).catch(() => undefined);
  const avatar = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = FACE.avatar;
  });
  return Promise.all([fonts, avatar]).then(([, img]) => img);
}

function rounded(g: Ctx, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function setFont(g: Ctx, font: string, spacing = "0px", stretch: CanvasFontStretch = "normal") {
  g.font = font;
  g.letterSpacing = spacing;
  g.fontStretch = stretch;
}

/** Light caught in the rim: bright where it comes in at the top left and leaves at the bottom right. */
function rim(g: Ctx, x: number, y: number, w: number, h: number, r: number, width: number, strength = 1) {
  const c = g.createConicGradient(-Math.PI * 0.75, x + w / 2, y + h / 2);
  for (const [at, a] of [[0, 1], [0.1, 0.42], [0.24, 0.14], [0.4, 0.3], [0.5, 0.85], [0.6, 0.3], [0.76, 0.14], [0.9, 0.42], [1, 1]]) c.addColorStop(at, `rgba(255,253,244,${a * strength})`);
  rounded(g, x + width / 2, y + width / 2, w - width, h - width, r - width / 2);
  g.lineWidth = width;
  g.strokeStyle = c;
  g.stroke();
}

/** Clear glass. The page shows through it (the blur is a pane behind the canvas); this is only the light on it. */
function base(g: Ctx) {
  const w = FACE_W, h = FACE_H;
  g.clearRect(0, 0, w, h);
  g.save();
  rounded(g, 0, 0, w, h, RADIUS);
  g.clip();

  const fill = g.createLinearGradient(0, 0, w * 0.7, h);
  fill.addColorStop(0, "rgba(255,250,238,.26)");
  fill.addColorStop(0.4, "rgba(255,250,238,.07)");
  fill.addColorStop(1, "rgba(255,250,238,.15)");
  g.fillStyle = fill;
  g.fillRect(0, 0, w, h);

  // the edge is thicker, so it glows inwards a little
  g.shadowColor = "rgba(255,252,240,.75)";
  g.shadowBlur = 34;
  g.lineWidth = 10;
  g.strokeStyle = "rgba(255,252,240,.5)";
  rounded(g, -6, -6, w + 12, h + 12, RADIUS + 6);
  g.stroke();
  g.shadowBlur = 0;

  const glare = g.createLinearGradient(0, 0, w, h * 0.62);
  glare.addColorStop(0.26, "rgba(255,255,255,0)");
  glare.addColorStop(0.36, "rgba(255,255,255,.13)");
  glare.addColorStop(0.44, "rgba(255,255,255,.03)");
  glare.addColorStop(0.47, "rgba(255,255,255,.09)");
  glare.addColorStop(0.5, "rgba(255,255,255,0)");
  g.fillStyle = glare;
  g.fillRect(0, 0, w, h);
  g.restore();
  rim(g, 0, 0, w, h, RADIUS, 2.6);

  // the slot for the clip
  rounded(g, w / 2 - 34, 19, 68, 13, 6.5);
  g.fillStyle = "rgba(20,6,2,.42)";
  g.fill();
  rim(g, w / 2 - 34, 19, 68, 13, 6.5, 1.2, 0.7);
}

function line(g: Ctx, text: string, x: number, y: number, size: number, color = CREAM, align: CanvasTextAlign = "left") {
  setFont(g, `500 ${size}px "Bricolage", sans-serif`);
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(text, x, y);
  g.textAlign = "left";
}

export function drawFront(g: Ctx, avatar: HTMLImageElement | null) {
  const w = FACE_W, x = 24, wide = w - x * 2;
  base(g);
  g.textBaseline = "alphabetic";

  // photo, set into the glass
  const py = 52, ph = 214;
  g.save();
  rounded(g, x, py, wide, ph, 25);
  g.clip();
  g.fillStyle = "#2c57a8";
  g.fillRect(x, py, wide, ph);
  if (avatar) {
    const s = avatar.naturalWidth, cut = (s * ph) / wide;
    g.drawImage(avatar, 0, (avatar.naturalHeight - cut) * 0.82, s, cut, x, py, wide, ph);
  }
  g.restore();
  rim(g, x, py, wide, ph, 25, 1.8, 0.85);

  // a hair of shade keeps the type readable when a bright fold swings behind it
  g.shadowColor = "rgba(40,12,2,.5)";
  g.shadowBlur = 14;
  g.shadowOffsetY = 1;
  setFont(g, `400 73px "Bodoni", serif`, "-1.9px");
  g.fillStyle = CREAM;
  g.fillText(FACE.name[0], x - 2, 336);
  g.fillText(FACE.name[1], x - 2, 397);
  line(g, FACE.role, x, 436, 19);
  line(g, FACE.was, x, 460, 14.5, SOFT);
  line(g, FACE.school, x, 481, 14.5, SOFT);
  g.shadowColor = "transparent";
  g.shadowBlur = 0;
  g.shadowOffsetY = 0;

  // the glass button
  const by = 510, bh = 58;
  const body = g.createLinearGradient(0, by, 0, by + bh);
  body.addColorStop(0, "rgba(255,252,240,.42)");
  body.addColorStop(0.5, "rgba(255,252,240,.16)");
  body.addColorStop(1, "rgba(255,252,240,.3)");
  rounded(g, x, by, wide, bh, bh / 2);
  g.fillStyle = body;
  g.fill();
  rim(g, x, by, wide, bh, bh / 2, 1.8);
  line(g, FACE.cta, w / 2, by + 36, 19.5, CREAM, "center");
}

/** One tile of lanyard print; the strap repeats it along its length. Text runs top to bottom. */
export function drawStrap(g: Ctx, w: number, h: number) {
  g.fillStyle = "#12312a";
  g.fillRect(0, 0, w, h);
  // woven edges
  g.fillStyle = "rgba(255,198,92,.9)";
  g.fillRect(0, 0, w * 0.06, h);
  g.fillRect(w * 0.94, 0, w * 0.06, h);
  g.save();
  g.translate(w / 2, 0);
  g.rotate(Math.PI / 2);
  setFont(g, `800 ${Math.round(w * 0.42)}px Archivo`, `${(w * 0.04).toFixed(1)}px`, "expanded");
  g.fillStyle = CREAM;
  g.textBaseline = "middle";
  const text = STRAP_TEXT;
  const tw = g.measureText(text).width;
  // squeeze the tile so a whole number of repeats fits exactly, so the seam never shows
  const reps = Math.max(1, Math.round(h / tw));
  g.scale(h / (reps * tw), 1);
  for (let i = 0; i < reps; i++) g.fillText(text, i * tw, 0);
  g.restore();
}
