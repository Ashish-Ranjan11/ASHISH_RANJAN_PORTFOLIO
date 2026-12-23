import { CONTACT } from "@/data/projects";

/**
 * What goes on the badge, plus the 2D canvas drawing for its two faces and the lanyard print.
 * No three.js in here: the phone badge reads the same data and renders it as HTML.
 */

export const FACE = {
  name: ["Ashish", "Ranjan"],
  role: "Ex-AI R&D Intern · C-DAC India (MeitY)",
  school: "CSE · SMIT",
  cta: "let's collaborate",
  coords: "27.18° N · 88.50° E",
  place: "Majitar · East Sikkim · IN",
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
export const FACE_W = 360;
export const FACE_H = 595;
export const FACE_SCALE = 2;

// back face link rows, in logical px, shared by the drawing and the hit test
const ROW_TOP = 104;
const ROW_H = 76;

/** Which link row (if any) sits under a point on the back face, given its uv. */
export function linkAt(u: number, v: number) {
  const y = (1 - v) * FACE_H, x = u * FACE_W;
  if (x < 18 || x > FACE_W - 18) return null;
  const i = Math.floor((y - ROW_TOP) / ROW_H);
  return i >= 0 && i < LINKS.length ? LINKS[i] : null;
}

type Ctx = CanvasRenderingContext2D;

const CREAM = "#f1ece1";
const DIM = "rgba(241,236,225,.52)";
const FAINT = "rgba(241,236,225,.16)";
const LIME = "#d4ff3a";
const MONO = '"JetBrains Mono", ui-monospace, monospace';

export function loadFaceAssets() {
  const fonts = Promise.all([
    document.fonts.load('800 60px Archivo'),
    document.fonts.load('600 18px Archivo'),
    document.fonts.load('500 12px "JetBrains Mono"'),
    document.fonts.load('italic 400 30px "Instrument Serif"'),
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

/** Smoked glass with two soft colour blooms, the slot punched for the clip, and a hairline edge. */
function base(g: Ctx) {
  const w = FACE_W, h = FACE_H;
  g.clearRect(0, 0, w, h);
  g.save();
  rounded(g, 0.5, 0.5, w - 1, h - 1, 20);
  g.clip();

  const fill = g.createLinearGradient(0, 0, w * 0.4, h);
  fill.addColorStop(0, "rgba(28,26,36,.86)");
  fill.addColorStop(1, "rgba(8,7,12,.92)");
  g.fillStyle = fill;
  g.fillRect(0, 0, w, h);

  const bloom = (x: number, y: number, r: number, c: string) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
  };
  bloom(w * 0.92, h * 0.1, 220, "rgba(255,61,154,.20)");
  bloom(w * 0.05, h * 0.92, 260, "rgba(47,60,255,.24)");

  // a faint diagonal glare, like light sitting on the plastic
  const glare = g.createLinearGradient(0, 0, w, h * 0.55);
  glare.addColorStop(0.32, "rgba(255,255,255,0)");
  glare.addColorStop(0.4, "rgba(255,255,255,.06)");
  glare.addColorStop(0.5, "rgba(255,255,255,0)");
  g.fillStyle = glare;
  g.fillRect(0, 0, w, h);
  g.restore();

  rounded(g, 0.5, 0.5, w - 1, h - 1, 20);
  g.lineWidth = 1;
  g.strokeStyle = "rgba(255,255,255,.14)";
  g.stroke();

  rounded(g, w / 2 - 30, 18, 60, 11, 5.5);
  g.fillStyle = "rgba(0,0,0,.55)";
  g.fill();
  g.strokeStyle = "rgba(255,255,255,.2)";
  g.stroke();
}

function mono(g: Ctx, text: string, x: number, y: number, color = DIM, size = 10, align: CanvasTextAlign = "left") {
  setFont(g, `500 ${size}px ${MONO}`, "1.4px");
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(text.toUpperCase(), x, y);
  g.textAlign = "left";
}

export function drawFront(g: Ctx, avatar: HTMLImageElement | null) {
  const w = FACE_W;
  base(g);
  g.textBaseline = "alphabetic";

  mono(g, "Portfolio pass", 24, 62);
  mono(g, "NO. 2026", w - 24, 62, DIM, 10, "right");

  // photo
  const px = 24, py = 82, ps = 132;
  g.save();
  rounded(g, px, py, ps, ps, 16);
  g.clip();
  if (avatar) {
    const s = Math.min(avatar.naturalWidth, avatar.naturalHeight);
    g.drawImage(avatar, (avatar.naturalWidth - s) / 2, (avatar.naturalHeight - s) / 2, s, s, px, py, ps, ps);
  } else {
    g.fillStyle = "#1b1a22";
    g.fillRect(px, py, ps, ps);
  }
  g.restore();
  rounded(g, px + 0.5, py + 0.5, ps - 1, ps - 1, 16);
  g.strokeStyle = "rgba(255,255,255,.22)";
  g.stroke();

  // the little data column beside the photo
  const cx = px + ps + 20;
  const facts: [string, string][] = [["Status", "open to work"], ["Based", "East Sikkim"], ["Class of", "2028"]];
  facts.forEach(([k, v], i) => {
    const y = py + 16 + i * 44;
    mono(g, k, cx, y, "rgba(241,236,225,.4)", 9);
    setFont(g, `600 14px Archivo`);
    g.fillStyle = CREAM;
    const vx = i === 0 ? cx + 12 : cx;
    g.fillText(v, vx, y + 19);
    if (i === 0) {
      g.beginPath();
      g.arc(cx + 3.5, y + 14.5, 3.5, 0, Math.PI * 2);
      g.fillStyle = LIME;
      g.fill();
    }
  });

  // name
  setFont(g, `800 58px Archivo`, "-1.5px", "expanded");
  g.fillStyle = CREAM;
  g.fillText(FACE.name[0], 21, 292);
  g.fillText(FACE.name[1], 21, 346);

  mono(g, FACE.role, 24, 384, "rgba(241,236,225,.78)", 10.5);
  mono(g, FACE.school, 24, 404, DIM, 10.5);

  g.fillStyle = FAINT;
  g.fillRect(24, 468, w - 48, 1);

  setFont(g, `italic 400 31px "Instrument Serif"`);
  g.fillStyle = LIME;
  g.fillText(`${FACE.cta} →`, 23, 512);

  // a decorative barcode, seeded so it never changes between renders
  let seed = 7;
  let x = 24;
  g.fillStyle = "rgba(241,236,225,.55)";
  while (x < 150) {
    seed = (seed * 16807) % 2147483647;
    const bw = 1 + (seed % 3);
    g.fillRect(x, 548, bw, 22);
    x += bw + 1 + ((seed >> 4) % 3);
  }
  mono(g, FACE.coords, w - 24, 566, "rgba(241,236,225,.4)", 9, "right");
}

export function drawBack(g: Ctx) {
  const w = FACE_W;
  base(g);
  g.textBaseline = "alphabetic";

  mono(g, "Elsewhere", 24, 62);
  mono(g, "click to flip", w - 24, 62, "rgba(241,236,225,.36)", 9, "right");

  LINKS.forEach((l, i) => {
    const y = ROW_TOP + i * ROW_H;
    mono(g, l.label, 24, y + 26, "rgba(241,236,225,.42)", 9);
    setFont(g, `600 ${l.value.length > 20 ? 16 : 19}px Archivo`, "-0.2px");
    g.fillStyle = CREAM;
    g.fillText(l.value, 24, y + 52);
    setFont(g, `400 18px Archivo`);
    g.fillStyle = LIME;
    g.textAlign = "right";
    g.fillText("↗", w - 24, y + 50);
    g.textAlign = "left";
    g.fillStyle = FAINT;
    g.fillRect(24, y + ROW_H - 1, w - 48, 1);
  });

  setFont(g, `italic 400 26px "Instrument Serif"`);
  g.fillStyle = DIM;
  g.fillText("say hello, anytime.", 23, 470);

  setFont(g, `500 15px ${MONO}`, "0.5px");
  g.fillStyle = CREAM;
  g.fillText(FACE.coords, 24, 532);
  mono(g, FACE.place, 24, 556, "rgba(241,236,225,.4)", 9);
}

/** One tile of lanyard print; the strap repeats it along its length. Text runs top to bottom. */
export function drawStrap(g: Ctx, w: number, h: number) {
  g.fillStyle = "#121116";
  g.fillRect(0, 0, w, h);
  // woven edges
  g.fillStyle = "rgba(212,255,58,.85)";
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
