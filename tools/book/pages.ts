/*
 * Every printed surface of the book, drawn on a canvas and saved to public/shop/book by render.py.
 * The page used to draw these for itself while you scrolled, which a phone could feel.
 */
import { CHAPTERS, type Chapter } from "../../src/data/chapters";

const PW = 900, PH = Math.round((900 * 1.96) / 1.42), INK = "#3a1a14", RED = "#8e1d24";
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
  g.fillStyle = RED; serif(g, 196, false, -9); g.fillText(c.word, x - 8, 326);
  g.fillStyle = INK; serif(g, 62, false, -1.5); g.fillText(c.org, x, 424); serif(g, 40, true); para(g, c.role, x, 476, w, 44);
  g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 514); g.lineTo(x + w, 514); g.stroke();
  g.fillStyle = RED; serif(g, 222, false, 0); g.fillText(c.text[0], x - 6, 706); const cap = g.measureText(c.text[0]).width + 14;
  g.fillStyle = INK; serif(g, 49, false, -0.3);
  const words = c.text.slice(1).split(" "); let head = "", y = 586, n = 0, i = 0;
  while (i < words.length && n < 3) { const next = head ? `${head} ${words[i]}` : words[i]; if (g.measureText(next).width > w - cap) { g.fillText(head, x + cap, y); y += 59; head = ""; n++; } else { head = next; i++; } }
  para(g, words.slice(i).join(" "), x, y, w, 59);
  g.textAlign = "center"; serif(g, 36, true); g.fillText(String(folio), PW / 2 + 24, PH - 56);
};
const title: Draw = (g) => {
  const cx = PW / 2 + 30; g.textAlign = "center";
  g.fillStyle = RED; serif(g, 178, false, -8); g.fillText("Beyond", cx, 330); g.fillText("the code", cx, 488);
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 90, 560); g.lineTo(cx + 90, 560); g.stroke();
  g.fillStyle = INK; serif(g, 52, true); ["How someone who builds machines", "learned to talk to people."].forEach((l, i) => g.fillText(l, cx, 646 + i * 60));
  serif(g, 52); ["It starts, as most good", "things do, with an"].forEach((l, i) => g.fillText(l, cx, 842 + i * 62));
  serif(g, 40, true); g.fillText("Ashish Ranjan", cx, PH - 120);
};
const last: Draw = (g) => {
  const cx = PW / 2 - 30; g.textAlign = "center"; g.fillStyle = RED; serif(g, 170, true, -5); g.fillText("The end,", cx, 560);
  g.fillStyle = INK; serif(g, 56); ["until somebody", "opens it again."].forEach((l, i) => g.fillText(l, cx, 664 + i * 66));
};
const wordTex = (word: string, px = 150) => page((g) => { serif(g, px, true, -3); g.textAlign = "center"; g.fillStyle = RED; g.fillText(word, 320, 150); }, 640, 210);
/** A goose feather, cut for writing. The nib is the bottom left corner. */
const quill: Draw = (g) => {
  g.translate(18, 494); g.rotate(-0.92);
  g.strokeStyle = "#d9c49a"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(4, 0); g.quadraticCurveTo(260, -26, 590, 20); g.stroke();
  g.fillStyle = "#1c120d"; g.beginPath(); g.moveTo(-10, 2); g.lineTo(34, -8); g.lineTo(34, 6); g.fill();
  const r = rng(12);
  for (let i = 0; i < 250; i++) { const q = i / 249, x = 170 + q * 420, y = -14 + q * q * 34, l = (q < 0.12 ? q * 8 : 1 - Math.pow(q, 6)) * (74 + r() * 14); for (const k of [-1, 1]) { g.strokeStyle = ["#fffaf0", "#f1e4cc", "#ddc9a6"][Math.floor(r() * 3)]; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.4, y + k * l * 0.34, x + l * 0.92, y + k * l * (k < 0 ? 0.62 : 0.44)); g.stroke(); } }
};
/** Combed marbled paper for the insides of the covers. */
const marble = (gutter: "left" | "right"): Draw => (g) => {
  const cols = ["#6b1820", "#7d2228", "#5a1219", "#b98a4e", "#6b1820", "#26453b", "#741d25", "#d9c08c"];
  g.fillStyle = cols[0]; g.fillRect(0, 0, PW, PH);
  // colour floated on in stripes, then drawn through with a comb and a slow swirl
  for (let i = -30; i < 230; i++) {
    g.strokeStyle = cols[((i % 8) + 8) % 8]; g.lineWidth = i % 8 === 3 || i % 8 === 7 ? 2.5 : 8; g.beginPath();
    for (let x = -10; x <= PW + 10; x += 5) {
      const comb = Math.pow(Math.abs(Math.sin((x / 58) * Math.PI)), 0.7) * 46, y = i * 6.4 + comb + Math.sin(x / 210 + i * 0.035) * 34 + Math.sin(i * 0.11 + x / 90) * 9;
      if (x < 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  const k = gutter === "left" ? g.createLinearGradient(0, 0, 190, 0) : g.createLinearGradient(PW, 0, PW - 190, 0);
  k.addColorStop(0, "rgba(20,6,2,.75)"); k.addColorStop(1, "rgba(20,6,2,0)"); g.fillStyle = k; g.fillRect(0, 0, PW, PH);
  g.fillStyle = "rgba(90,52,20,.22)"; g.fillRect(0, 0, PW, PH);
};
const board = (hide: CanvasImageSource, front: boolean): Draw => (g) => {
  const s = hide as HTMLImageElement; g.drawImage(s, s.width * 0.1, s.height * 0.14, s.width * 0.8, s.height * 0.72, 0, 0, PW, PH);
  g.globalCompositeOperation = "multiply"; g.fillStyle = "#9a3a3c"; g.fillRect(0, 0, PW, PH); g.globalCompositeOperation = "source-over";
  const gold = g.createLinearGradient(0, 0, PW, PH); ["#9c6a24", "#f6d98d", "#b9822f", "#ffe9ae", "#a06d26"].forEach((c, i) => gold.addColorStop(i / 4, c));
  g.strokeStyle = gold; g.fillStyle = gold;
  const leaf = (x: number, y: number, a: number, k: number) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(k * 0.42, -k * 0.5, 0, -k); g.quadraticCurveTo(-k * 0.42, -k * 0.5, 0, 0); g.fill(); g.restore(); };
  const flower = (x: number, y: number, k: number, n = 8) => { for (let i = 0; i < n; i++) leaf(x + Math.cos((i / n) * 6.283) * k * 0.16, y + Math.sin((i / n) * 6.283) * k * 0.16, (i / n) * 6.283 + 1.571, k); g.beginPath(); g.arc(x, y, k * 0.15, 0, 7); g.fill(); };
  // two rules with a running vine between them
  g.lineWidth = 6; g.strokeRect(40, 40, PW - 80, PH - 80); g.lineWidth = 2; g.strokeRect(54, 54, PW - 108, PH - 108); g.strokeRect(116, 116, PW - 232, PH - 232); g.lineWidth = 5; g.strokeRect(128, 128, PW - 256, PH - 256);
  const vine = (x0: number, y0: number, len: number, down: boolean) => {
    const at = (t: number): [number, number] => { const w = Math.sin((t * Math.PI * len) / 92) * 11; return down ? [x0 + w, y0 + t * len] : [x0 + t * len, y0 + w]; };
    g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i <= 160; i++) { const [x, y] = at(i / 160); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    const n = Math.round(len / 46); for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n), a = (down ? Math.PI : Math.PI / 2) + (i % 2 ? 0.95 : -0.95); leaf(x, y, a, 23); }
  };
  vine(112, 85, PW - 224, false); vine(112, PH - 85, PW - 224, false); vine(85, 112, PH - 224, true); vine(PW - 85, 112, PH - 224, true);
  for (const [x, y] of [[85, 85], [PW - 85, 85], [85, PH - 85], [PW - 85, PH - 85]]) flower(x, y, 24);
  g.textAlign = "center";
  // a cusped archway, the kind over every old Delhi door
  const arch = (w: number, top: number, foot: number) => {
    const cx = PW / 2, spring = top + w * 0.62, n = 9; g.beginPath(); g.moveTo(cx - w / 2, foot); g.lineTo(cx - w / 2, spring);
    const pt = (t: number): [number, number] => { const a = Math.PI * (1 - t); return [cx + (Math.cos(a) * w) / 2, spring - Math.pow(Math.sin(a), 0.86) * w * 0.55 - Math.pow(Math.max(0, 1 - Math.abs(t - 0.5) * 7), 2) * w * 0.07]; };
    for (let i = 0; i < n; i++) { const [x1, y1] = pt((i + 1) / n), [x0, y0] = pt(i / n), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = cx - mx, dy = spring - my, q = -Math.hypot(x1 - x0, y1 - y0) * 0.62 / Math.hypot(dx, dy); if (i === 0) g.lineTo(x0, y0); g.quadraticCurveTo(mx + dx * q, my + dy * q, x1, y1); }
    g.lineTo(cx + w / 2, foot); g.closePath();
  };
  g.lineWidth = 7; arch(560, 236, PH - 190); g.stroke(); g.lineWidth = 2; arch(524, 262, PH - 208); g.stroke();
  flower(PW / 2, 206, 34, 10); for (const k of [-1, 1]) { flower(PW / 2 + k * 236, 226, 30); for (let i = 0; i < 3; i++) leaf(PW / 2 + k * (180 - i * 34), 200 + i * 5, k * (1.2 - i * 0.2), 34); }
  if (front) { serif(g, 146, false, -5); g.fillText("Beyond", PW / 2, 690); serif(g, 146, true, -5); g.fillText("the code", PW / 2, 822); flower(PW / 2, 884, 19); serif(g, 50); g.fillText("Ashish Ranjan", PW / 2, 968); }
  else { flower(PW / 2, PH / 2 + 20, 92, 12); flower(PW / 2, PH / 2 + 20, 48, 8); }
};

const goldEdge: Draw = (g) => { const r = rng(8); g.fillStyle = "#e8cf98"; g.fillRect(0, 0, 64, 256); for (let y = 0; y < 256; y += 3) { g.fillStyle = r() > 0.5 ? "rgba(150,96,40,.55)" : "rgba(255,238,190,.6)"; g.fillRect(0, y, 64, 1 + r()); } };
const spineBack = (hide: CanvasImageSource): Draw => (g) => {
  const s = hide as HTMLImageElement; g.drawImage(s, s.width * 0.2, s.height * 0.2, s.width * 0.1, s.height * 0.6, 0, 0, 128, 1500); g.globalCompositeOperation = "multiply"; g.fillStyle = "#c23a44"; g.fillRect(0, 0, 128, 1500); g.globalCompositeOperation = "source-over";
    const v = g.createLinearGradient(0, 0, 128, 0); [["rgba(0,0,0,.6)", 0], ["rgba(255,220,180,.2)", 0.42], ["rgba(0,0,0,.62)", 1]].forEach(([c, p]) => v.addColorStop(p as number, c as string)); g.fillStyle = v; g.fillRect(0, 0, 128, 1500);
    g.fillStyle = "#f0cd7c"; for (const y of [90, 106, 330, 346, 1150, 1166, 1390, 1406]) g.fillRect(0, y, 128, 6);
    g.save(); g.translate(64, 750); g.rotate(Math.PI / 2); g.textAlign = "center"; g.textBaseline = "middle"; serif(g, 104, false, -2); g.fillText("Beyond the code", 0, 6); g.restore();
};


// one blank per side, so a page that hasn't been written on yet matches the one that has
const L = 5, R = 23;
export function print(im: CanvasImageSource): Record<string, HTMLCanvasElement> {
  const c = CHAPTERS, on = (seed: number, side: "left" | "right", d: Draw) => page((x) => { paper(x, seed, side); d(x); });
  const out: Record<string, HTMLCanvasElement> = {
    cover: page(board(im, true)), back: page(board(im, false)), spine: page(spineBack(im), 128, 1500), edges: page(goldEdge, 64, 256), feather: page(quill, 512, 512), endR: page(marble("right")), endL: page(marble("left")),
    left: page((x) => paper(x, L, "left")), right: page((x) => paper(x, R, "right")), title: on(L, "left", title), last: on(R, "right", last),
  };
  c.forEach((q, i) => { out[`text${i}`] = on(L, "left", chapter(q, 3 + i * 2)); out[`plate${i}`] = page(plate(q, [31, 61, 66][i])); });
  ["argument.", ...c.map((q) => q.leaps)].forEach((w, i) => { out[`word${i}`] = wordTex(w); });
  return out;
}
