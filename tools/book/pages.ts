/*
 * Every printed surface of the book, drawn on a canvas and saved to public/shop/book by render.py.
 * The page used to draw these for itself while you scrolled, which a phone could feel.
 */
import { CHAPTERS, type Chapter } from "../../src/data/chapters";

const PW = 900, PH = Math.round((900 * 1.96) / 1.42), INK = "#3a1a14", WINE = "#b52a1a";
function rng(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/** Paper that has been around: foxed at the edges, darker into the gutter. */
function paper(g: CanvasRenderingContext2D, seed: number, gutter: "left" | "right") {
  const r = rng(seed);
  g.fillStyle = "#efe0ba"; g.fillRect(0, 0, PW, PH);
  for (let i = 0; i < 60; i++) {
    const x = r() * PW, y = r() * PH, s = 60 + r() * 260, d = g.createRadialGradient(x, y, 0, x, y, s);
    d.addColorStop(0, r() > 0.5 ? "rgba(196,150,84,.12)" : "rgba(255,246,218,.2)"); d.addColorStop(1, "rgba(200,150,90,0)");
    g.fillStyle = d; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.4 ? "rgba(120,76,34,.07)" : "rgba(255,250,232,.16)"; g.fillRect(r() * PW, r() * PH, 1 + r() * 9, 1); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(140,82,34,${0.05 + r() * 0.12})`; g.beginPath(); g.arc(r() * PW, r() * PH, 1 + r() * 6, 0, 7); g.fill(); }
  const e = g.createRadialGradient(PW / 2, PH / 2, PW * 0.52, PW / 2, PH / 2, PW * 0.98);
  e.addColorStop(0, "rgba(150,94,40,0)"); e.addColorStop(1, "rgba(132,78,30,.34)"); g.fillStyle = e; g.fillRect(0, 0, PW, PH);
  const k = gutter === "left" ? g.createLinearGradient(0, 0, 150, 0) : g.createLinearGradient(PW, 0, PW - 150, 0);
  k.addColorStop(0, "rgba(62,30,12,.62)"); k.addColorStop(0.4, "rgba(80,42,18,.18)"); k.addColorStop(1, "rgba(80,42,18,0)"); g.fillStyle = k; g.fillRect(0, 0, PW, PH);
}

const serif = (g: CanvasRenderingContext2D, px: number, italic = false, gap = 0) => { g.font = `${italic ? "italic " : ""}400 ${px}px "Bodoni${px < 90 ? " Text" : ""}", serif`; g.letterSpacing = `${gap}px`; };
function para(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lead: number) {
  let line = "";
  for (const w of text.split(" ")) {
    if (line && g.measureText(`${line} ${w}`).width > width) { g.fillText(line, x, y); y += lead; line = w; } else line = line ? `${line} ${w}` : w;
  }
  g.fillText(line, x, y);
  return y + lead;
}

type Draw = (g: CanvasRenderingContext2D) => void;
function page(draw: Draw, w = PW, h = PH) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  return c;
}
/** The left-hand page: a ruled frame and a caption, left open in the middle for the cut-out to stand in. */
const plate = (c: Chapter, seed: number): Draw => (g) => {
  paper(g, seed, "right");
  g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(74, 84, PW - 196, PH - 236); g.lineWidth = 1; g.strokeRect(84, 94, PW - 216, PH - 256);
  const cx = (PW - 48) / 2;
  // sun rays engraved behind whatever stands here
  g.save(); g.beginPath(); g.rect(86, 96, PW - 220, PH - 260); g.clip(); g.strokeStyle = "rgba(58,26,20,.34)";
  for (let i = 0; i < 90; i++) { const a = Math.PI + (i / 89) * Math.PI; g.lineWidth = i % 3 ? 1 : 2.6; g.beginPath(); g.moveTo(cx + Math.cos(a) * 250, PH * 0.66 + Math.sin(a) * 250); g.lineTo(cx + Math.cos(a) * 1200, PH * 0.66 + Math.sin(a) * 1200); g.stroke(); }
  for (let i = 0; i < 26; i++) { g.lineWidth = 1 + i * 0.08; g.beginPath(); g.moveTo(86, PH * 0.665 + i * i * 0.62); g.lineTo(PW - 120, PH * 0.665 + i * i * 0.62); g.stroke(); }
  g.restore();
  g.fillStyle = INK; g.textAlign = "center"; serif(g, 40, true); g.fillText(c.caption, cx, PH - 84);
};
/** Set the story with a dropped capital; the last word is left out, since it arrives by itself. */
const chapter = (c: Chapter, folio: number): Draw => (g) => {
  const x = 138, w = PW - 232;
  g.textAlign = "left"; g.fillStyle = INK; serif(g, 38, true); g.fillText(`Chapter ${c.no}`, x, 142);
  g.fillStyle = WINE; serif(g, 196, false, -9); g.fillText(c.word, x - 8, 326);
  g.fillStyle = INK; serif(g, 62, false, -1.5); g.fillText(c.org, x, 424); serif(g, 40, true); para(g, c.role, x, 476, w, 44);
  g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 514); g.lineTo(x + w, 514); g.stroke();
  g.fillStyle = WINE; serif(g, 222, false, 0); g.fillText(c.text[0], x - 6, 706); const cap = g.measureText(c.text[0]).width + 14;
  g.fillStyle = INK; serif(g, 49, false, -0.3);
  const words = c.text.slice(1).split(" "); let head = "", y = 586, n = 0, i = 0;
  while (i < words.length && n < 3) { const next = head ? `${head} ${words[i]}` : words[i]; if (g.measureText(next).width > w - cap) { g.fillText(head, x + cap, y); y += 59; head = ""; n++; } else { head = next; i++; } }
  para(g, words.slice(i).join(" "), x, y, w, 59);
  g.textAlign = "center"; serif(g, 36, true); g.fillText(String(folio), PW / 2 + 24, PH - 56);
};
const title: Draw = (g) => {
  const cx = PW / 2 + 30; g.textAlign = "center";
  g.fillStyle = WINE; serif(g, 178, false, -8); g.fillText("Beyond", cx, 330); g.fillText("the code", cx, 488);
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 90, 560); g.lineTo(cx + 90, 560); g.stroke();
  g.fillStyle = INK; serif(g, 52, true); ["How someone who builds machines", "learned to talk to people."].forEach((l, i) => g.fillText(l, cx, 646 + i * 60));
  serif(g, 52); ["It starts, as most good", "things do, with an"].forEach((l, i) => g.fillText(l, cx, 842 + i * 62));
  serif(g, 40, true); g.fillText("Ashish Ranjan", cx, PH - 120);
};
const last: Draw = (g) => {
  const cx = PW / 2 - 30; g.textAlign = "center"; g.fillStyle = WINE; serif(g, 170, true, -5); g.fillText("The end,", cx, 560);
  g.fillStyle = INK; serif(g, 56); ["until somebody", "opens it again."].forEach((l, i) => g.fillText(l, cx, 664 + i * 66));
};
const wordTex = (word: string, px = 150) => page((g) => { serif(g, px, true, -3); g.textAlign = "center"; g.fillStyle = WINE; g.fillText(word, 320, 150); }, 640, 210);
/** A goose feather, cut for writing. The nib is the bottom left corner. */
const quill: Draw = (g) => {
  g.translate(18, 494); g.rotate(-0.92);
  g.strokeStyle = "#d9c49a"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(4, 0); g.quadraticCurveTo(260, -26, 590, 20); g.stroke();
  g.fillStyle = "#1c120d"; g.beginPath(); g.moveTo(-10, 2); g.lineTo(34, -8); g.lineTo(34, 6); g.fill();
  const r = rng(12);
  for (let i = 0; i < 250; i++) { const q = i / 249, x = 170 + q * 420, y = -14 + q * q * 34, l = (q < 0.12 ? q * 8 : 1 - Math.pow(q, 6)) * (74 + r() * 14); for (const k of [-1, 1]) { g.strokeStyle = ["#fffaf0", "#f1e4cc", "#ddc9a6"][Math.floor(r() * 3)]; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.4, y + k * l * 0.34, x + l * 0.92, y + k * l * (k < 0 ? 0.62 : 0.44)); g.stroke(); } }
};
/** The insides of the covers: a sheet of film, laid flat. */
const lining = (gutter: "left" | "right"): Draw => (g) => {
  g.fillStyle = "#181416"; g.fillRect(0, 0, PW, PH); g.fillStyle = "#dea026";
  for (let y = 0; y < 7; y++) { const top = 14 + y * 176; for (let x = 0; x < 22; x++) for (const q of [0, 146]) g.fillRect(12 + x * 41, top + q, 22, 15); for (let x = 0; x < 6; x++) g.fillRect(14 + x * 148, top + 28, 134, 104); }
  const k = gutter === "left" ? g.createLinearGradient(0, 0, 190, 0) : g.createLinearGradient(PW, 0, PW - 190, 0); k.addColorStop(0, "rgba(20,6,2,.7)"); k.addColorStop(1, "rgba(20,6,2,0)"); g.fillStyle = k; g.fillRect(0, 0, PW, PH);
};
const NAVY = "#1f2740", RUST = "#d8412c";
const grain = (g: CanvasRenderingContext2D, w: number, h: number, seed: number) => { const r = rng(seed); for (let i = 0; i < (w * h) / 420; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.07)" : "rgba(60,30,10,.05)"; g.fillRect(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 1.6); } };

/**
 * The jacket. Someone talks into a microphone and a picture opens; the sea in it comes out over the audience.
 * print.py makes the picture (front and back side by side), this sets the type.
 */
const K = 1.35, RED = "#cc2f1c", INKY = "#181416", CREAM = "#ece2cb";
const flat = (g: CanvasRenderingContext2D, c: string, w: number, h: number) => { g.fillStyle = c; g.fillRect(0, 0, w, h); grain(g, w, h, 3); };
const board = (art: HTMLImageElement, front: boolean): Draw => (g) => {
  g.scale(K, K); g.textAlign = "left";
  g.drawImage(art, front ? 0 : art.width / 2, 0, art.width / 2, art.height, 0, 0, PW, PH);
  if (front) {
    // set on its own sheet first, so the ink can be rubbed off it in places
    const t = page((q) => {
      q.scale(K, K); q.fillStyle = "#dc3a22"; q.font = '900 extra-condensed 146px "Archivo"'; q.letterSpacing = "-2.5px";
      ["BEYOND", "THE CODE"].forEach((l, i) => { q.save(); q.translate(44, 1016 + i * 150); q.scale(1, 1.32); q.fillText(l, 0, 0); q.restore(); });
      q.globalCompositeOperation = "destination-out"; const r = rng(5);
      for (let i = 0; i < 26000; i++) { const x = r() * 720, y = 850 + r() * 380, n = Math.sin(x / 71) * Math.cos(y / 47) + Math.sin(x / 23 + y / 31) * 0.5; if (n + r() * 1.6 < 1.3) continue; q.globalAlpha = 0.5 + r() * 0.5; q.beginPath(); q.arc(x, y, 0.35 + r() * r() * 1.1, 0, 7); q.fill(); }
    }, PW * K, Math.floor(PH * K));
    g.drawImage(t, 0, 0, PW, PH);
    const mono = (l: string[], x: number, y: number, c: string, align: CanvasTextAlign = "left", px = 11.5, gap = 18) => { g.font = `700 ${px}px "Mono"`; g.letterSpacing = `${px * 0.24}px`; g.fillStyle = c; g.textAlign = align; l.forEach((q, i) => g.fillText(q, x, y + i * gap)); };
    const rule = (x: number, y: number, w: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, 1.4); };
    [["ACT I", "A MICROPHONE"], ["ACT II", "A CAMERA"], ["ACT III", "A PLACARD"]].forEach(([n, l], i) => { mono([n], 46, 52 + i * 62, RED); mono([l], 46, 70 + i * 62, INKY); if (i < 2) rule(46, 86 + i * 62, 22, INKY); });
    // what's written on the stage
    mono(["ARGUE", "LISTEN", "ANSWER", "FRAME", "CUT", "BEGIN AGAIN"], 46, 748, CREAM, "left", 12.5, 21);
    // edge print, the way stock is marked between the holes and on the frame line
    const film = (x: number, y: number, turn: number, t: string, px = 12) => { g.save(); g.translate(580 + x * 0.4977 - y * 0.0479, 345 + x * 0.0479 + y * 0.4977); g.rotate(0.096 + turn); g.font = `700 ${px}px "Mono"`; g.letterSpacing = "2.4px"; g.fillStyle = "#e6a92e"; g.textAlign = "left"; g.fillText(t, 0, 0); g.restore(); };
    film(-440, 566, 0, "SCENE 03   TAKE 11   SOMEBODY SPEAKS UP");
    film(-571, 470, -Math.PI / 2, "RANJAN SAFETY FILM  11", 8.5); film(-571, -90, -Math.PI / 2, "\u25B8 11A    RANGPO 737132", 8.5); film(588, 330, -Math.PI / 2, "RANJAN SAFETY FILM  12", 8.5); film(588, -230, -Math.PI / 2, "\u25B8 12A    27.18 N  88.53 E", 8.5);
    // and the note in the corner
    g.fillStyle = CREAM; g.textAlign = "left"; serif(g, 32, false, -0.2); ["Everything I do", "when the laptop", "is shut."].forEach((l, i) => g.fillText(l, 640, 1048 + i * 36)); rule(640, 1140, 24, CREAM);
    mono(["ASHISH RANJAN"], 640, 1166, CREAM); mono(["A STORY IN THREE CHAPTERS"], 46, 1204, CREAM, "left", 10.5); mono(["DEBATE / CINEMA / DIPLOMACY"], PW - 40, 1204, CREAM, "right", 10.5); rule(330, 1200, 210, "rgba(236,226,203,.5)");
  } else {
    g.textAlign = "center"; g.fillStyle = INKY; serif(g, 41, true, -0.4); ["Say it well enough", "and people see it."].forEach((l, i) => g.fillText(l, PW / 2, 402 + i * 47));
    g.font = '700 11.5px "Mono"'; g.letterSpacing = "2.8px"; g.fillStyle = CREAM; ["RANGPO, SIKKIM", "FIRST PRINTING"].forEach((l, i) => g.fillText(l, PW / 2, 622 + i * 19));
  }
  // the hinge, where a jacket folds
  const x = front ? 0 : PW, q = front ? 1 : -1, v = g.createLinearGradient(x, 0, x + q * 46, 0); v.addColorStop(0, "rgba(50,6,0,.36)"); v.addColorStop(0.45, "rgba(255,220,190,.07)"); v.addColorStop(0.62, "rgba(50,6,0,.22)"); v.addColorStop(1, "rgba(50,6,0,0)"); g.fillStyle = v; g.fillRect(front ? 0 : PW - 46, 0, 46, PH);
};

/* ---------- the spines on the shelf ---------- */

const SW = 160, SH = 1240;
type Face = "bodoni" | "italic" | "wide" | "tall" | "plain" | "hand";
const face = (g: CanvasRenderingContext2D, f: Face, px: number) => {
  if (f === "bodoni" || f === "italic") return serif(g, px, f === "italic", -px * 0.02);
  g.letterSpacing = f === "wide" ? `${px * 0.01}px` : "0px";
  g.font = f === "hand" ? `400 ${px}px "Pen"` : f === "plain" ? `700 ${px}px "Bricolage"` : `800 ${f === "tall" ? "extra-condensed" : "expanded"} ${px}px "Archivo"`;
};
/** One or two lines of type running down the spine between y0 and y1, as large as they'll go. */
const down = (g: CanvasRenderingContext2D, lines: string[], y0: number, y1: number, f: Face, col: string, most: number, end = false) => {
  g.save(); g.translate(SW / 2, end ? y1 : y0); g.rotate(Math.PI / 2); g.textBaseline = "middle"; g.textAlign = end ? "right" : "left"; g.fillStyle = col;
  let px = most; face(g, f, px); const w = Math.max(...lines.map((l) => g.measureText(l).width)); if (w > y1 - y0) { px *= (y1 - y0) / w; face(g, f, px); }
  lines.forEach((l, i) => g.fillText(l, 0, -(i - (lines.length - 1) / 2) * px * -0.98 + px * 0.04)); g.restore();
};
const disc = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
type Spine = { cloth: string; ink: string; by: string; draw: (g: CanvasRenderingContext2D) => void };

/** The books I'd hand you. Real titles, and jackets of our own. */
const MINE: Spine[] = [
  { cloth: "#f3e8d2", ink: NAVY, by: "García & Miralles", draw: (g) => { disc(g, 80, 118, 58, RUST); down(g, ["Ikigai"], 226, 800, "wide", NAVY, 142); } },
  { cloth: "#e2492f", ink: "#fff1d6", by: "A.P.J. Abdul Kalam", draw: (g) => { g.fillStyle = "#f6a63a"; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(0, 190 - i * 27); g.quadraticCurveTo(80, 70 - i * 27, SW, 190 - i * 27); g.lineTo(SW, 178 - i * 27); g.quadraticCurveTo(80, 58 - i * 27, 0, 178 - i * 27); g.fill(); } down(g, ["WINGS OF FIRE"], 224, 880, "wide", "#fff1d6", 104); } },
  { cloth: "#f4b53f", ink: NAVY, by: "Vex King", draw: (g) => { for (let i = 0; i < 9; i++) { g.strokeStyle = ["#e2492f", "#fff1d6", "#9c1f2e"][i % 3]; g.lineWidth = 11; g.beginPath(); for (let x = -5; x <= SW + 5; x += 5) g.lineTo(x, 24 + i * 19 + Math.sin(x / 19) * 9); g.stroke(); } down(g, ["Good Vibes,", "Good Life"], 226, 860, "plain", NAVY, 78); } },
  { cloth: "#f3c9a5", ink: "#7a1230", by: "A.P.J. Abdul Kalam", draw: (g) => { for (const [x, y, k, c] of [[46, 58, 40, "#d92f4b"], [120, 112, 46, "#fff1e4"], [40, 168, 32, "#f29b38"]] as [number, number, number, string][]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + x; disc(g, x + Math.cos(a) * k * 0.5, y + Math.sin(a) * k * 0.5, k * 0.46, c); } disc(g, x, y, k * 0.24, "#7a1230"); } down(g, ["You Are Born", "to Blossom"], 228, 850, "italic", "#7a1230", 84); } },
  { cloth: "#a9cbdc", ink: NAVY, by: "Ruskin Bond", draw: (g) => { g.fillStyle = "#f6ecd6"; for (const [x, y] of [[36, 46], [118, 74]]) { g.beginPath(); g.ellipse(x, y, 34, 11, 0, 0, 7); g.fill(); } g.fillStyle = "#c4472d"; g.beginPath(); g.moveTo(0, 200); g.lineTo(80, 116); g.lineTo(SW, 200); g.fill(); g.fillStyle = "#ffd36b"; g.fillRect(66, 160, 28, 30); g.fillStyle = "#7d2a1e"; g.fillRect(0, 196, SW, 9); down(g, ["The Room on the Roof"], 232, 880, "bodoni", NAVY, 96); } },
  { cloth: "#24478f", ink: "#fff6e6", by: "Ruskin Bond", draw: (g) => { const r = rng(3); g.strokeStyle = "#cfe0ff"; g.lineWidth = 5; g.lineCap = "round"; for (let i = 0; i < 30; i++) { const x = r() * SW, y = r() * 200; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y + 24); g.stroke(); } down(g, ["The Blue Umbrella"], 232, 880, "tall", "#fff6e6", 142); } },
  { cloth: "#5a2d1d", ink: "#f7dfb5", by: "Toshikazu Kawaguchi", draw: (g) => { g.strokeStyle = "#e9c48d"; for (const [r, w] of [[58, 9], [49, 3], [66, 2]]) { g.lineWidth = w; g.beginPath(); g.arc(80, 112, r, 0.3, 6.2); g.stroke(); } g.lineWidth = 6; g.beginPath(); g.moveTo(80, 82); g.lineTo(80, 114); g.lineTo(102, 126); g.stroke(); down(g, ["Before the Coffee", "Gets Cold"], 228, 850, "bodoni", "#f7dfb5", 80); } },
  { cloth: "#fbf4e6", ink: "#1f3f9a", by: "Sachin Tendulkar", draw: (g) => { g.fillStyle = "#c22a2a"; g.fillRect(0, 0, SW, 200); g.strokeStyle = "#fff1d6"; g.lineWidth = 6; g.lineCap = "round"; for (let i = 0; i < 11; i++) for (const q of [-1, 1]) { g.beginPath(); g.moveTo(80 + q * 8, 14 + i * 18); g.lineTo(80 + q * 34, 4 + i * 18); g.stroke(); } down(g, ["PLAYING IT MY WAY"], 228, 870, "tall", "#1f3f9a", 138); } },
  { cloth: "#23283f", ink: "#ffd98a", by: "Joseph Murphy", draw: (g) => { for (let i = 0; i < 8; i++) { g.strokeStyle = ["#ff8a4c", "#ffd98a"][i % 2]; g.lineWidth = 5; g.beginPath(); g.arc(80, 106, 8 + i * 12, 0, 7); g.stroke(); } down(g, ["The Power of Your", "Subconscious Mind"], 230, 880, "bodoni", "#fff1d6", 78); } },
  { cloth: "#8f1b2b", ink: "#ffe7c4", by: "Roxie Nafousi", draw: (g) => { g.fillStyle = "#ffd36b"; for (const [x, y, k] of [[80, 98, 74], [32, 180, 22], [130, 26, 20]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, r = i % 2 ? k * 0.17 : k; g.lineTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r); } g.fill(); } down(g, ["Manifest"], 226, 800, "italic", "#ffe7c4", 158); } },
  { cloth: "#ee7c4b", ink: NAVY, by: "Patrick King", draw: (g) => { for (let i = 0; i < 3; i++) { const y = 42 + i * 62; g.fillStyle = "#fff1d6"; g.beginPath(); g.moveTo(24, y); g.quadraticCurveTo(80, y - 42, 136, y); g.quadraticCurveTo(80, y + 42, 24, y); g.fill(); disc(g, 66 + i * 14, y, 16, NAVY); } down(g, ["Read People", "Like a Book"], 230, 860, "wide", NAVY, 74); } },
  { cloth: "#f7ead0", ink: "#1f2740", by: "Thibaut Meurisse", draw: (g) => { for (let i = 0; i < 5; i++) { g.fillStyle = ["#1f2740", "#9c1f2e", "#d8412c", "#f0a23a", "#f6d98a"][i]; g.beginPath(); g.moveTo(0, i * 40); for (let x = 0; x <= SW; x += 8) g.lineTo(x, i * 40 + Math.sin(x / 25 + i * 1.3) * 9 * (i ? 1 : 0)); g.lineTo(SW, 205); g.lineTo(0, 205); g.fill(); } down(g, ["Master Your", "Emotions"], 230, 850, "plain", "#1f2740", 82); } },
  { cloth: "#3b4a63", ink: "#fff1d6", by: "Renuka Gavrani", draw: (g) => { g.fillStyle = "#141a2c"; g.fillRect(0, 0, SW, 200); disc(g, 112, 56, 27, "#ffe6a8"); g.fillStyle = "#ffcf6b"; g.fillRect(34, 128, 26, 32); g.fillStyle = "#0c101c"; g.fillRect(0, 186, SW, 16); g.fillRect(45, 128, 3, 32); g.fillRect(34, 142, 26, 3); down(g, ["The Art of", "Being Alone"], 230, 850, "italic", "#fff1d6", 84); } },
];
/** And ten I made myself: one series, one layout, a sign for what each of them does. */
const EYE = (g: CanvasRenderingContext2D) => { g.beginPath(); g.moveTo(-54, 0); g.quadraticCurveTo(0, -58, 54, 0); g.quadraticCurveTo(0, 58, -54, 0); g.stroke(); disc(g, 0, 0, 17, "#f0b23c"); };
const WORK: [string, string, string, (g: CanvasRenderingContext2D) => void][] = [
  ["F.O.R.G.E.", "#de3e22", "#f6ecd6", (g) => { g.beginPath(); g.arc(-8, -8, 36, 0, 7); g.moveTo(19, 19); g.lineTo(48, 48); g.moveTo(-26, -8); g.lineTo(10, -8); g.stroke(); }],
  ["NetraAI", "#181416", "#f0b23c", EYE],
  ["ATLAS", "#1f3a63", "#f6ecd6", (g) => { g.beginPath(); g.arc(0, 0, 46, 0, 7); g.stroke(); for (const r of [18, 46]) { g.beginPath(); g.ellipse(0, 0, r, 46, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-46, 0); g.lineTo(46, 0); g.stroke(); }],
  ["FLINT", "#f0b23c", "#181416", (g) => { g.beginPath(); g.moveTo(12, -54); g.lineTo(-30, 8); g.lineTo(2, 8); g.lineTo(-12, 54); g.lineTo(32, -10); g.lineTo(0, -10); g.closePath(); g.stroke(); }],
  ["PULSE", "#f6ecd6", "#de3e22", (g) => { g.beginPath(); for (const [x, y] of [[-56, 0], [-28, 0], [-14, -44], [8, 44], [22, 0], [56, 0]]) g.lineTo(x, y); g.stroke(); }],
  ["ANEYE", "#7a1a24", "#f3c9a5", (g) => { for (const r of [48, 32, 15]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } }],
  ["Asha Connect", "#d9772f", "#181416", (g) => { for (const q of [-1, 1]) { g.beginPath(); g.arc(q * 19, 0, 32, 0, 7); g.stroke(); } }],
  ["Digi Darshan", "#f3dfb4", "#7a1a24", (g) => { g.beginPath(); g.moveTo(-40, 46); g.lineTo(-40, -2); g.quadraticCurveTo(-34, -34, 0, -52); g.quadraticCurveTo(34, -34, 40, -2); g.lineTo(40, 46); g.closePath(); g.moveTo(-14, 46); g.lineTo(-14, 12); g.arc(0, 12, 14, Math.PI, 0); g.lineTo(14, 46); g.stroke(); }],
  ["HackPath AI", "#33415c", "#f0b23c", (g) => { g.beginPath(); g.moveTo(-44, 44); g.lineTo(-44, 8); g.lineTo(0, 8); g.lineTo(0, -32); g.lineTo(40, -32); g.moveTo(22, -52); g.lineTo(44, -32); g.lineTo(22, -12); g.stroke(); }],
  ["WEMATCH", "#181416", "#de3e22", (g) => { for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 52, -34); g.lineTo(q * 10, 0); g.lineTo(q * 52, 34); g.stroke(); } }],
];
const work = ([name, cloth, ink, sign]: (typeof WORK)[number]) => (g: CanvasRenderingContext2D) => {
  g.fillStyle = cloth; g.fillRect(0, 0, SW, SH); g.fillStyle = ink; g.fillRect(0, 0, SW, 30); g.fillRect(0, SH - 30, SW, 30);
  g.save(); g.translate(80, 122); g.strokeStyle = ink; g.lineWidth = 8; g.lineCap = g.lineJoin = "round"; sign(g); g.restore(); down(g, [name], 232, 880, "wide", ink, 116); down(g, ["Ashish Ranjan"], 910, 1186, "plain", ink, 42, true);
};

/** And the ones that taught me how: [title, author, cloth, ink, second colour, pattern]. */
const STUDY: [string[], string, string, string, string, string][] = [
  [["Neural Networks and", "Learning Machines"], "Simon Haykin", "#1f2740", "#f6ecd6", "#de3e22", "net"],
  [["Deep Learning"], "Goodfellow, Bengio, Courville", "#f6ecd6", "#181416", "#de3e22", "layers"],
  [["Pattern Recognition and", "Machine Learning"], "Christopher Bishop", "#7a1a24", "#f3dfb4", "#f0b23c", "dots"],
  [["Hands-On", "Machine Learning"], "Aurélien Géron", "#f3dfb4", "#7a1a24", "#d9772f", "bars"],
  [["Artificial Intelligence:", "A Modern Approach"], "Russell & Norvig", "#b8452a", "#f6ecd6", "#181416", "grid"],
  [["Introduction to", "Algorithms"], "Cormen, Leiserson, Rivest, Stein", "#181416", "#f6ecd6", "#f0b23c", "tree"],
  [["Designing Data-Intensive", "Applications"], "Martin Kleppmann", "#a9b7bd", "#181416", "#de3e22", "stack"],
  [["Speech and Language", "Processing"], "Jurafsky & Martin", "#d9772f", "#181416", "#f6ecd6", "wave"],
  [["The Elements of", "Statistical Learning"], "Hastie, Tibshirani, Friedman", "#f0b23c", "#181416", "#7a1a24", "bell"],
  [["Reinforcement Learning"], "Sutton & Barto", "#33415c", "#f3dfb4", "#de3e22", "loop"],
  [["Computer Vision"], "Richard Szeliski", "#de3e22", "#f6ecd6", "#181416", "lens"],
  [["Digital Image", "Processing"], "Gonzalez & Woods", "#c9b394", "#181416", "#7a1a24", "pixels"],
  [["Introduction to", "Linear Algebra"], "Gilbert Strang", "#5a2d1d", "#f3dfb4", "#f0b23c", "vectors"],
  [["Clean Code"], "Robert C. Martin", "#f6ecd6", "#1f3a63", "#1f3a63", "braces"],
];
const pattern = (g: CanvasRenderingContext2D, k: string, c: string) => {
  const r = rng(k.length * 77 + 5), l = (...p: number[]) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }; g.fillStyle = g.strokeStyle = c; g.lineWidth = 5; g.lineCap = g.lineJoin = "round";
  if (k === "net") { const at = [[24, 80, 136], [50, 110], [80]].map((x, j) => x.map((q) => [q, 38 + j * 62])); at.slice(0, 2).forEach((a, j) => a.forEach(([x, y]) => at[j + 1].forEach(([u, v]) => { g.lineWidth = 3; l(x, y, u, v); }))); at.flat().forEach(([x, y]) => disc(g, x, y, 13, c)); }
  if (k === "layers") for (let i = 0; i < 6; i++) g.fillRect(24 + i * 9, 28 + i * 28, SW - 48 - i * 18, 16);
  if (k === "dots") for (let i = 0; i < 30; i++) disc(g, 14 + r() * 132, 20 + r() * 165, 4 + r() * 8, i % 3 ? c : "#f6ecd6");
  if (k === "bars") [60, 110, 84, 140, 168].forEach((h, i) => g.fillRect(16 + i * 27, 196 - h, 20, h));
  if (k === "grid") for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) g.fillRect(j * 32, 8 + i * 32, 32, 32);
  if (k === "tree") for (const [a, b, u, v] of [[80, 32, 42, 92], [80, 32, 118, 92], [42, 92, 22, 158], [42, 92, 62, 158], [118, 92, 98, 158], [118, 92, 138, 158]]) { l(a, b, u, v); disc(g, a, b, 13, c); disc(g, u, v, 12, c); }
  if (k === "stack") for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(80, 40 + i * 42, 50, 15, 0, 0, 7); if (i) g.stroke(); else g.fill(); if (i) { l(30, 40 + (i - 1) * 42, 30, 40 + i * 42); l(130, 40 + (i - 1) * 42, 130, 40 + i * 42); } }
  if (k === "wave") for (let i = 0; i < 9; i++) { const h = [20, 52, 34, 84, 58, 92, 40, 64, 24][i]; g.lineWidth = 9; l(16 + i * 16, 108 - h, 16 + i * 16, 108 + h); }
  if (k === "bell") { g.beginPath(); g.moveTo(0, 190); for (let x = 0; x <= SW; x += 4) g.lineTo(x, 190 - 150 * Math.exp(-(((x - 80) / 34) ** 2))); g.fill(); }
  if (k === "loop") { g.lineWidth = 9; g.beginPath(); g.arc(80, 108, 52, 0.5, 5.7); g.stroke(); g.beginPath(); g.moveTo(108, 84); g.lineTo(146, 90); g.lineTo(130, 52); g.fill(); }
  if (k === "lens") for (const q of [62, 40, 17]) { g.lineWidth = 8; g.beginPath(); g.arc(80, 106, q, 0, 7); if (q > 17) g.stroke(); else g.fill(); }
  if (k === "pixels") for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { g.globalAlpha = Math.max(0.08, 1 - Math.hypot(j - 2.5, i - 3) / 3.6); g.fillRect(8 + j * 24.5, 16 + i * 25, 22, 22); g.globalAlpha = 1; }
  if (k === "vectors") for (const [x, y] of [[138, 60], [60, 24], [146, 142]]) { g.lineWidth = 7; l(20, 184, x, y); const a = Math.atan2(y - 184, x - 20); l(x - 24 * Math.cos(a - 0.5), y - 24 * Math.sin(a - 0.5), x, y, x - 24 * Math.cos(a + 0.5), y - 24 * Math.sin(a + 0.5)); }
  if (k === "braces") { g.font = '800 170px "Archivo"'; g.textAlign = "center"; g.fillText("{ }", 80, 160); }
};
const COLS = MINE.length + WORK.length + STUDY.length;
/**
 * No publisher sets every spine the same way, so neither does this. A jacket is drawn sign first, then title;
 * "low" puts the sign at the foot, "type" drops it and lets the title have the whole spine.
 */
type Set = "high" | "low" | "type";
const set = (g: CanvasRenderingContext2D, how: Set, cloth: string, ink: string, by: string, seed: number, draw: () => void) => {
  g.fillStyle = cloth; g.fillRect(0, 0, SW, SH);
  const part = (y0: number, y1: number, to: number, k = 1) => { g.save(); g.translate(0, to); g.scale(1, k); g.beginPath(); g.rect(0, 0, SW, y1 - y0); g.clip(); g.translate(0, -y0); draw(); g.restore(); };
  if (how === "high") { draw(); down(g, [by], 910, 1200, "plain", ink, 40, true); return; }
  if (how === "low") { part(214, 906, 34); part(0, 206, SH - 206); down(g, [by], 760, 1006, "plain", ink, 38, true); return; }
  g.fillStyle = ink; if (seed % 2) { g.fillRect(0, 44, SW, 5); g.fillRect(0, 56, SW, 14); g.fillRect(0, SH - 70, SW, 14); g.fillRect(0, SH - 49, SW, 5); } else g.fillRect(0, SH - 330, SW, 4);
  part(214, 906, 96); down(g, [by], 930, 1140, "plain", ink, 40, true);
};
const HOW: Set[] = ["high", "low", "type", "high", "low", "high", "type", "high", "low", "high", "type", "low", "high", "high", "type", "low", "high", "low", "type", "high", "low", "high", "type", "low", "high", "type", "high"];
const shelf: Draw = (g) => {
  for (let c = 0; c < COLS; c++) {
    g.save(); g.beginPath(); g.rect(c * SW, 0, SW, SH); g.clip(); g.translate(c * SW, 0); const m = MINE[c], w = WORK[c - MINE.length], n = c - MINE.length - WORK.length, t = STUDY[n];
    if (m) set(g, HOW[c], m.cloth, m.ink, m.by, c, () => m.draw(g));
    else if (w) work(w)(g);
    else { const [title, by, cloth, ink, two, kind] = t; set(g, HOW[MINE.length + n], cloth, ink, by, n, () => { pattern(g, kind, two); down(g, title, 232, 896, title.length > 1 ? "plain" : n % 2 ? "bodoni" : "wide", ink, title.length > 1 ? 74 : 112); }); }
    grain(g, SW, SH, 30 + c); g.restore();
  }
};

const goldEdge: Draw = (g) => { const r = rng(8); g.fillStyle = "#e8cf98"; g.fillRect(0, 0, 64, 256); for (let y = 0; y < 256; y += 3) { g.fillStyle = r() > 0.5 ? "rgba(150,96,40,.55)" : "rgba(255,238,190,.6)"; g.fillRect(0, y, 64, 1 + r()); } };
const spineBack: Draw = (g) => {
  flat(g, RED, 128, 1500); g.fillStyle = INKY; g.fillRect(0, 0, 128, 214); disc(g, 64, 108, 40, CREAM);
  g.save(); g.translate(64, 262); g.rotate(Math.PI / 2); g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = CREAM; g.font = '900 extra-condensed 128px "Archivo"'; g.letterSpacing = "0px"; g.fillText("BEYOND THE CODE", 0, 7);
  g.textAlign = "right"; g.fillStyle = INKY; g.font = '700 27px "Mono"'; g.letterSpacing = "4px"; g.fillText("ASHISH RANJAN", 1190, 3); g.restore();
};

// one blank per side, so a page that hasn't been written on yet matches the one that has
const L = 5, R = 23;
export function print(im: HTMLImageElement): Record<string, HTMLCanvasElement> {
  const c = CHAPTERS, on = (seed: number, side: "left" | "right", d: Draw) => page((x) => { paper(x, seed, side); d(x); });
  const out: Record<string, HTMLCanvasElement> = {
    cover: page(board(im, true), PW * K, Math.floor(PH * K)), back: page(board(im, false), PW * K, Math.floor(PH * K)), spine: page(spineBack, 128, 1500), edges: page(goldEdge, 64, 256), feather: page(quill, 512, 512), shelf: page(shelf, SW * COLS, SH), endR: page(lining("right")), endL: page(lining("left")),
    left: page((x) => paper(x, L, "left")), right: page((x) => paper(x, R, "right")), title: on(L, "left", title), last: on(R, "right", last),
  };
  c.forEach((q, i) => { out[`text${i}`] = on(L, "left", chapter(q, 3 + i * 2)); out[`plate${i}`] = page(plate(q, [31, 61, 66][i])); });
  ["argument.", ...c.map((q) => q.leaps)].forEach((w, i) => { out[`word${i}`] = wordTex(w); });
  return out;
}
