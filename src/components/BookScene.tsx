"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import LiquidPass, { type LiquidState } from "./LiquidPass";
import type { Chapter } from "./Beyond";

/**
 * An old storybook, taken down from the shop. It is lit and shadowed for real. Each leaf bends
 * as it turns, the words are written in by a quill, each chapter's picture stands up off the
 * page as a paper cut-out, and the last word of a chapter jumps across to start the next one.
 * When the story ends the book goes back on the shelf. All of it follows the scroll.
 */
const W = 1.42, H = 1.96, SEG = 26, PW = 900, PH = Math.round((PW * H) / W);
const INK = "#3a1a14", RED = "#8e1d24";

/* ---------- the pages ---------- */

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

const serif = (g: CanvasRenderingContext2D, px: number, italic = false, gap = 0) => { g.font = `${italic ? "italic " : ""}400 ${px}px "Instrument Serif", serif`; g.letterSpacing = `${gap}px`; };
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
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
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

/* ---------- a leaf ---------- */

function leafGeo() {
  const g = new THREE.PlaneGeometry(W, H, SEG, 1); g.translate(W / 2, 0, 0); return g;
}
/** Walk the page out from the spine: the edge lags the turn, which is what makes it look like paper. */
function bend(g: THREE.BufferGeometry, t: number, stiff: number, lift: number, loose: number) {
  const p = g.attributes.position as THREE.BufferAttribute, n = SEG + 1, d = W / SEG;
  const turn = Math.PI * t, sway = Math.sin(turn);
  let x = 0, z = lift;
  for (let i = 0; i < n; i++) {
    const u = i / SEG;
    // lying flat, a page still rises out of the gutter before it settles
    const rest = loose * (1 - stiff) * 0.34 * Math.exp(-u * 7) * Math.cos(turn);
    const a = turn - sway * (1 - stiff) * (u * 1.25 - 0.28) + rest;
    p.setXYZ(i, x, H / 2, z); p.setXYZ(i + n, x, -H / 2, z);
    x += Math.cos(a) * d; z += Math.sin(a) * d;
  }
  p.needsUpdate = true; g.computeVertexNormals();
}

/**
 * The print run. Drawing every page at once would hold the browser up for a second or more, so
 * each one is its own job, done while nothing else is going on, and kept for the next visit.
 */
type Prints = Record<string, THREE.Texture>;
const PRINTS: Prints = {};
const run = (im: CanvasImageSource, c: Chapter[]): [string, () => THREE.Texture][] => {
  const both = (k: string, seed: number, g: "left" | "right", d: Draw): [string, () => THREE.Texture][] => [[k, () => page((x) => paper(x, seed, g))], [`${k}+`, () => page((x) => { paper(x, seed, g); d(x); })]];
  return [
    ["cover", () => page(board(im, true))], ["spine", () => page(spineBack(im), 128, 1500)], ["edges", () => page(goldEdge, 64, 256)], ["feather", () => page(quill, 512, 512)], ["endR", () => page(marble("right"))],
    ...both("title", 5, "left", title), ["plate0", () => page(plate(c[0], 31))],
    ...c.flatMap((q, i) => [...both(`text${i}`, 41 + i * 7, "left", chapter(q, 3 + i * 2)), ...(i < 2 ? [[`plate${i + 1}`, () => page(plate(c[i + 1], 61 + i * 5))] as [string, () => THREE.Texture]] : both("last", 23, "right", last))]),
    ["endL", () => page(marble("left"))], ["back", () => page(board(im, false))], ...["argument.", ...c.map((q) => q.leaps)].map((w, i): [string, () => THREE.Texture] => [`word${i}`, () => wordTex(w)]),
  ];
};
const goldEdge: Draw = (g) => { const r = rng(8); g.fillStyle = "#e8cf98"; g.fillRect(0, 0, 64, 256); for (let y = 0; y < 256; y += 3) { g.fillStyle = r() > 0.5 ? "rgba(150,96,40,.55)" : "rgba(255,238,190,.6)"; g.fillRect(0, y, 64, 1 + r()); } };
const spineBack = (hide: CanvasImageSource): Draw => (g) => {
  const s = hide as HTMLImageElement; g.drawImage(s, s.width * 0.2, s.height * 0.2, s.width * 0.1, s.height * 0.6, 0, 0, 128, 1500); g.globalCompositeOperation = "multiply"; g.fillStyle = "#c23a44"; g.fillRect(0, 0, 128, 1500); g.globalCompositeOperation = "source-over";
    const v = g.createLinearGradient(0, 0, 128, 0); [["rgba(0,0,0,.6)", 0], ["rgba(255,220,180,.2)", 0.42], ["rgba(0,0,0,.62)", 1]].forEach(([c, p]) => v.addColorStop(p as number, c as string)); g.fillStyle = v; g.fillRect(0, 0, 128, 1500);
    g.fillStyle = "#f0cd7c"; for (const y of [90, 106, 330, 346, 1150, 1166, 1390, 1406]) g.fillRect(0, y, 128, 6);
    g.save(); g.translate(64, 750); g.rotate(Math.PI / 2); g.textAlign = "center"; g.textBaseline = "middle"; serif(g, 104, false, -2); g.fillText("Beyond the code", 0, 6); g.restore();
};

const LEAVES = 6, THICK = 0.13;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => x * x * (3 - 2 * x);
const bounce = (x: number) => { const c = 1.7; return x <= 0 ? 0 : x >= 1 ? 1 : 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

/** Paper that starts blank and takes the ink line by line, a little ragged at the wet edge. */
function inkable(blank: THREE.Texture, printed: THREE.Texture, side: THREE.Side) {
  const ink = { value: 0 }, map2 = { value: printed };
  const m = new THREE.MeshStandardMaterial({ map: blank, roughness: 0.94, side });
  m.onBeforeCompile = (s) => {
    s.uniforms.uInk = ink; s.uniforms.uPrint = map2;
    s.fragmentShader = "uniform float uInk; uniform sampler2D uPrint;\nfloat nse(vec2 p){ return fract(sin(dot(floor(p), vec2(127.1, 311.7))) * 43758.5453); }\n" + s.fragmentShader.replace("#include <map_fragment>", `
      vec4 bare = texture2D(map, vMapUv), full = texture2D(uPrint, vMapUv);
      float rows = 17., line = floor((1. - vMapUv.y) * rows), along = (line + fract(vMapUv.x)) / rows;
      float edge = (uInk * 1.12 - along) * rows * .9 + (nse(vMapUv * 420.) - .5) * .5 + (nse(vMapUv * 90.) - .5) * .35;
      float dry = clamp(edge, 0., 1.), wet = clamp(edge * .25, 0., 1.);
      vec4 inkd = vec4(full.rgb - max(bare.rgb - full.rgb, 0.) * .35 * (1. - wet), 1.);
      diffuseColor *= mix(bare, inkd, dry);`);
  };
  return { m, ink };
}

/** Where a word lifts off one page and where it comes down on the next, in page units from the spine. */
const FROM: [number, number][] = [[0.80, -0.63], [0.62, -0.70], [0.62, -0.70], [0.62, -0.70]];
const TO: [number, number][] = [[0.52, 0.52], [0.52, 0.52], [0.62, 0.52], [-0.72, 0.18]];

/** The cut-out for one chapter, hinged at its feet, with something for it to do once it is up. */
function PopUp({ tex, kind, up, w, seat }: { tex: THREE.Texture; kind: number; up: React.RefObject<number[]>; w: number; seat: [number, number, number] }) {
  const card = useRef<THREE.Group>(null), extra = useRef<THREE.Group>(null), root = useRef<THREE.Group>(null), beam = useRef<THREE.ShaderMaterial>(null);
  const im = tex.image as HTMLImageElement, h = (w * im.height) / im.width;
  const letters = useMemo(() => (kind === 0 ? [..."whyhowprove"].map((c, i) => page((g) => { serif(g, 96, i % 2 === 0); g.textAlign = "center"; g.fillStyle = i % 3 ? INK : RED; g.fillText(c, 64, 92); }, 128, 128)) : []), [kind]);
  const flags = useMemo(() => (kind === 2 ? [["#8e1d24", "#f4e6c4"], ["#1d6156", "#e0a030"], ["#e0a030", "#8e1d24"], ["#2b4a7a", "#f4e6c4"], ["#f4e6c4", "#1d6156"]].map(([a, b], i) => page((g) => { g.fillStyle = a; g.fillRect(0, 0, 160, 110); g.fillStyle = b; if (i % 2) g.fillRect(0, 38, 160, 34); else { g.beginPath(); g.moveTo(0, 0); g.lineTo(90, 55); g.lineTo(0, 110); g.fill(); } g.fillStyle = INK; g.globalAlpha = 0.16; for (let y = 0; y < 110; y += 5) g.fillRect(0, y, 160, 1.2); }, 160, 110)) : []), [kind]);
  useFrame((s) => {
    const k = up.current![kind], t = s.clock.elapsedTime, g = root.current!;
    g.visible = k > 0.004;
    if (!g.visible) return;
    card.current!.rotation.x = 0.02 + bounce(k) * 0.98 + (k > 0.98 ? Math.sin(t * 1.1) * 0.012 : 0);
    if (kind === 2) { const beat = (t * 0.55) % 1, hit = beat < 0.12 ? Math.sin((beat / 0.12) * Math.PI) : 0; card.current!.rotation.z = -hit * 0.13; card.current!.position.z = hit * 0.05; }
    extra.current!.children.forEach((c, i) => {
      if (kind === 0) { const q = (t * 0.16 + i / letters.length) % 1; c.position.set(w * 0.28 + q * 1.15, h * 0.62 + Math.sin(q * 5 + i) * 0.12 + q * 0.12, 0.5 + Math.sin(q * Math.PI) * 0.35); c.rotation.z = Math.sin(t + i * 2) * 0.5; c.scale.setScalar(clamp(k) * Math.sin(Math.min(1, q * 1.25) * Math.PI) * 0.95 + 0.001); }
      if (kind === 2) c.rotation.x = 0.02 + bounce(clamp(k * 1.7 - 0.16 * i)) * 0.95 + Math.sin(t * 2 + i) * 0.03;
    });
    if (beam.current) { beam.current.uniforms.uK.value = clamp(k * 2 - 1) * (0.86 + 0.14 * Math.sin(t * 31) * Math.sin(t * 17)); beam.current.uniforms.uT.value = t; }
  });
  return (
    <group ref={root} position={seat}>
      <group ref={card}><mesh position={[0, h / 2, 0.004]} castShadow receiveShadow><planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.9} /></mesh></group>
      <group ref={extra}>
        {letters.map((l, i) => <mesh key={i}><planeGeometry args={[0.17, 0.17]} /><meshBasicMaterial map={l} transparent depthWrite={false} toneMapped={false} /></mesh>)}
        {flags.map((f, i) => (
          <group key={i} position={[(i - 2) * 0.235, h * 0.62 + (i % 2) * 0.05, 0.006]}>
            <mesh position={[-0.085, 0.13, 0]} castShadow><planeGeometry args={[0.012, 0.28]} /><meshStandardMaterial color="#5a3a22" side={THREE.DoubleSide} /></mesh>
            <mesh position={[0.006, 0.205, 0.001]} castShadow><planeGeometry args={[0.18, 0.124]} /><meshStandardMaterial map={f} side={THREE.DoubleSide} roughness={0.9} /></mesh>
          </group>
        ))}
      </group>
      {kind === 1 && (
        // the lamp in the projector really throws a beam, across the gutter and on to the words
        <mesh position={[w * 0.5 + 0.62, h * 0.36, 0.44]} rotation={[0, 0.16, 0]}><planeGeometry args={[1.5, 1.24]} />
          <shaderMaterial ref={beam} transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={{ uK: { value: 0 }, uT: { value: 0 } }}
            vertexShader={`varying vec2 uv_; void main(){ uv_ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`}
            fragmentShader={`varying vec2 uv_; uniform float uK, uT; float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.2))) * 43758.5); }
              void main(){ vec2 v = clamp(uv_, 0., 1.); float w = mix(.03, .5, v.x), d = abs(v.y - .5) / w; float a = (1. - smoothstep(.55, 1., d)) * mix(.85, .10, pow(v.x, .7)) * smoothstep(0., .03, v.x) * (1. - smoothstep(.8, 1., v.x));
              a *= .82 + .3 * h(floor(vec2(v.x * 90. - uT * 5., (v.y - .5) / w * 26.))); gl_FragColor = vec4(vec3(1., .86, .56) * a * uK * .75, 1.); }`} />
        </mesh>
      )}
    </group>
  );
}

/** The shelf it goes back to: the shop's own spines, sliding in from both sides. */
function Shelf({ on, atlas, wood, wide }: { on: React.RefObject<number>; atlas: THREE.Texture; wood: THREE.Texture; wide: number }) {
  const root = useRef<THREE.Group>(null), halves = useRef<(THREE.Group | null)[]>([]), boards = useRef<THREE.Group>(null);
  const sets = useMemo(() => [-1, 1].map((side) => {
    const r = rng(side > 0 ? 91 : 47), pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
    let x = 0.095;
    while (x < wide) {
      const w = 0.075 + r() * 0.12, h = H * (0.72 + r() * 0.29), y0 = -H * 0.52, z = 0.02 - r() * 0.12, c = Math.floor(r() * 8), q = Math.floor(r() * 8), n = pos.length / 3, bend = 6;
      // a rounded back, darker into the joints, with the title running up it
      for (let i = 0; i <= bend; i++) { const f = i / bend, a = (f - 0.5) * 2, zz = z + 0.03 * Math.sqrt(1 - a * a * 0.96), sh = 0.36 + 0.64 * Math.sqrt(1 - a * a * 0.92); for (const k of [0, 1]) { pos.push(side * (x + f * w), y0 + k * h, zz); const vv = 1 - (q + 0.05 + 0.9 * (side > 0 ? 1 - f : f)) / 8; uv.push((c + 0.004 + (1 - k) * 0.992) / 8, vv); col.push(sh, sh, sh); } }
      for (let i = 0; i < bend; i++) { const a = n + i * 2; if (side > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      x += w + 0.004;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }), [wide]);
  useFrame(() => {
    const k = on.current!, g = root.current!; g.visible = k > 0.001; if (!g.visible) return;
    halves.current.forEach((h, i) => { if (h) h.position.x = (i ? 1 : -1) * (1 - ease(clamp(k * 1.35))) * wide * 1.05; });
    boards.current!.position.y = -(1 - ease(clamp(k * 1.6))) * 4.2;
    g.position.z = 0.3;
  });
  return (
    <group ref={root}>
      <mesh position={[0, 0, -0.2]}><planeGeometry args={[wide * 2.4, 9]} /><meshBasicMaterial color="#1c0c06" toneMapped={false} /></mesh>
      {sets.map((g, i) => (
        <group key={i} ref={(el) => { halves.current[i] = el; }}>
          {[-1, 0, 1].map((row) => <mesh key={row} geometry={g} position-y={row * H * 1.23} scale-x={1}><meshStandardMaterial map={atlas} vertexColors roughness={0.62} color={row ? "#8d7f76" : "#fff"} /></mesh>)}
        </group>
      ))}
      <group ref={boards}>{[-1.75, -0.52, 0.71, 1.94].map((y) => <mesh key={y} position={[0, y * H - 0.055, 0.02]}><boxGeometry args={[wide * 2, 0.11, 0.34]} /><meshStandardMaterial map={wood} roughness={0.6} color="#d9b48c" /></mesh>)}</group>
    </group>
  );
}

/** Dust in the lamplight. */
function Dust({ n }: { n: number }) {
  const ref = useRef<THREE.Points>(null);
  const g = useMemo(() => { const r = rng(5), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([(r() - 0.5) * 5, (r() - 0.5) * 3.4, 0.2 + r() * 1.8], i * 3); return new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(a, 3)); }, [n]);
  useFrame((s) => { const t = s.clock.elapsedTime; ref.current!.position.set(Math.sin(t * 0.11) * 0.3, Math.sin(t * 0.17) * 0.2, 0); });
  return <points ref={ref} geometry={g}><pointsMaterial size={0.016} color="#ffd89a" transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} /></points>;
}

function Book({ prints, progress, chapters, phone, state }: { prints: Prints; progress: React.RefObject<number>; chapters: Chapter[]; phone: boolean; state: React.RefObject<LiquidState> }) {
  const [desk, spines, ...pops] = useTexture(["/shop/desk.webp", "/shop/spines.webp", ...chapters.map((c) => c.cutout)]);
  const { size, gl, scene, camera } = useThree();
  // have the shaders ready before the section arrives, not on the frame it does
  useEffect(() => { gl.compileAsync(scene, camera).catch(() => {}); }, [gl, scene, camera]);
  const book = useRef<THREE.Group>(null), turnTable = useRef<THREE.Group>(null), table = useRef<THREE.Mesh>(null), pen = useRef<THREE.Mesh>(null), jumpers = useRef<(THREE.Mesh | null)[]>([]), sun = useRef<THREE.DirectionalLight>(null);
  const eased = useRef(0), out = useRef(state), up = useRef([0, 0, 0]), shelfOn = useRef(0);
  const blocks = useRef<(THREE.Mesh | null)[]>([]), spine = useRef<THREE.Mesh>(null), spineFace = useRef<THREE.Mesh>(null), ribbon = useRef<THREE.Mesh>(null);
  const [colours] = useState(() => [desk, spines, ...pops].map((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }));

  /** Six leaves: board, title, three chapters, board. Each has a front and a back. */
  const leaves = useMemo(() => {
    const plain = (t: THREE.Texture, side: THREE.Side, hard = false) => ({ m: new THREE.MeshStandardMaterial({ map: t, bumpMap: hard ? t : null, bumpScale: hard ? 2.2 : 0, roughness: hard ? 0.42 : 0.92, metalness: hard ? 0.18 : 0, side }), ink: null as { value: number } | null });
    const flip = (t: THREE.Texture) => { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; return t; }, k = prints;
    const inked = (n: string, back = false) => inkable(back ? flip(k[n]) : k[n], back ? flip(k[`${n}+`]) : k[`${n}+`], back ? THREE.BackSide : THREE.FrontSide);
    return [
      [plain(k.cover, THREE.FrontSide, true), plain(flip(k.endR), THREE.BackSide)],
      [inked("title"), plain(flip(k.plate0), THREE.BackSide)],
      ...[0, 1, 2].map((i) => [inked(`text${i}`), i < 2 ? plain(flip(k[`plate${i + 1}`]), THREE.BackSide) : inked("last", true)]),
      [plain(k.endL, THREE.FrontSide), plain(flip(k.back), THREE.BackSide, true)],
    ];
  }, [prints]);
  const geos = useMemo(() => Array.from({ length: LEAVES }, leafGeo), []);
  const words = ["word0", "word1", "word2", "word3"].map((k) => prints[k]), feather = prints.feather, edges = prints.edges, back = prints.spine;
  useEffect(() => () => { leaves.flat().forEach((l) => l.m.dispose()); geos.forEach((g) => g.dispose()); }, [leaves, geos]);

  // upright screens see the picture first and only then the words, so the ink waits for the camera
  const inkAt = (i: number) => (phone && i > 0 ? 0.6 : phone ? 0.29 : 0.33), inkFor = phone ? 0.22 : 0.36;
  const bound = useRef(leaves);
  useEffect(() => { bound.current = leaves; }, [leaves]);

  useFrame((s, dt) => {
    const was = eased.current, sheets = bound.current;
    eased.current += (progress.current! - was) * (1 - Math.exp(-dt * 7));
    const p = eased.current, turnFor = phone ? 0.4 : 0.46;
    const beat = p * (LEAVES + 2.15) - 0.75, turn = (i: number) => ease(clamp((beat - i) / turnFor));
    // shut between the boards the pages lie flat; they only lift once the book is open
    const loose = Math.min(turn(0), 1 - turn(LEAVES - 1)), read = ease(clamp((beat - 1) / (LEAVES - 2))), away = clamp((beat - LEAVES + 0.42) / 1.05);
    let open = 0;
    for (let i = 0; i < LEAVES; i++) {
      const t = turn(i), hard = i === 0 || i === LEAVES - 1;
      const under = hard ? (i ? 0 : THICK + 0.014) : THICK * (1 - read) + (LEAVES - 1 - i) * 0.003, over = hard ? (i ? THICK + 0.014 : 0) : THICK * read + i * 0.003;
      bend(geos[i], t, hard ? 0.97 : 0, under + (over - under) * t + 0.012, loose);
      if (hard) open += t;
      const front = sheets[i][0].ink, behind = sheets[i][1].ink;
      if (front) front.value = clamp((beat - (i - 1) - inkAt(i - 1)) / inkFor);
      if (behind) behind.value = clamp((beat - i - turnFor * 0.8) / 0.34);
    }
    const shut = Math.max(1 - turn(0), turn(LEAVES - 1));
    [1 - read, read].forEach((h, i) => { const m = blocks.current[i]!, z = Math.max(0.002, h * THICK); m.scale.z = z; m.position.z = z / 2 + 0.008; m.visible = h > 0.02; });
    spine.current!.scale.z = 0.012 + (THICK + 0.012) * shut; spine.current!.position.z = spine.current!.scale.z / 2;
    spineFace.current!.visible = shut > 0.98; spineFace.current!.position.z = spine.current!.scale.z / 2;
    ribbon.current!.position.z = THICK * (1 - read) + 0.012; ribbon.current!.visible = away < 0.3;

    // cut-outs stand up as their spread opens and fold away before the page leaves
    chapters.forEach((_, i) => { up.current[i] = Math.min(clamp((beat - (i + 1) - turnFor * (phone ? 0.7 : 0.86)) / (phone ? 0.2 : 0.3)), 1 - clamp((beat - (i + 2) + 0.08) / 0.13)); });

    // the quill keeps up with the wet edge
    const on = Math.floor(beat), ink = on >= 0 && on < 4 ? sheets[on + 1][0].ink!.value : 0, q = pen.current!;
    const writing = ink > 0.01 && ink < 0.99; q.visible = writing || q.scale.x > 0.02;
    q.scale.setScalar(q.scale.x + ((writing ? 1 : 0) - q.scale.x) * 0.14);
    if (writing) { const row = ink * 1.12 * 17, along = row - Math.floor(row), tx = 0.2 + along * (W - 0.36), ty = H / 2 - ((Math.floor(row) + 0.7) / 17) * H; q.position.x += (tx - q.position.x) * 0.3; q.position.y += (ty - q.position.y) * 0.3; q.position.z = THICK * (1 - read) + 0.05 + Math.abs(Math.sin(along * 40)) * 0.012; q.rotation.z = Math.sin(along * 30) * 0.05; }

    // the last word of each chapter gets up and jumps the gutter
    jumpers.current.forEach((m, i) => {
      if (!m) return;
      const born = clamp((beat - i - inkAt(i) - inkFor + 0.02) / 0.07), fly = clamp((beat - (i + 1) + 0.02) / (turnFor + 0.12)), gone = clamp((beat - (i + 1) - turnFor - 0.12) / 0.12), e = ease(fly);
      m.visible = born > 0 && gone < 1; if (!m.visible) return;
      const [x0, y0] = FROM[i], [x1, y1] = TO[i], hop = Math.sin(e * Math.PI);
      m.position.set(x0 + (x1 - x0) * e - hop * 0.35, y0 + (y1 - y0) * e + hop * 0.18, THICK + 0.05 + hop * 1.15);
      m.rotation.set(hop * 0.35, hop * -0.7, Math.sin(e * Math.PI * 2) * 0.35); const k = (0.55 + 0.45 * bounce(born)) * (1 + e * 0.55 + hop * 0.35) * (1 + gone * 0.25); m.scale.setScalar(k);
      (m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, born * 2) * (1 - gone);
    });

    // shut, the book sits in the middle; open, its spine does; put away, only its back shows
    const lift = ease(clamp(away * 1.7)), stand = ease(clamp((away - 0.12) / 0.55)), slot = ease(clamp((away - 0.55) / 0.45));
    shelfOn.current = clamp((away - 0.22) / 0.62);
    const shift = open <= 1 ? -W / 2 + (open * W) / 2 : ((open - 1) * W) / 2, b = book.current!;
    b.position.x += (shift * (1 - stand) - b.position.x) * (stand > 0 ? 1 : 0.16);
    const tt = turnTable.current!; tt.rotation.y = -stand * Math.PI * 0.5; tt.position.z = lift * 0.75 + slot * -0.36; tt.position.x = stand * (THICK + 0.026) * 0.5; tt.scale.setScalar(1 - slot * 0.02);
    (table.current!.material as THREE.MeshBasicMaterial).color.setScalar(1 - stand * 0.85);

    const cam = s.camera as THREE.PerspectiveCamera, asp = size.width / size.height, arrive = ease(clamp((beat + 0.75) / 0.95));
    let look = 0;
    if (phone) {
      // upright screens read one page at a time: the picture, then across to the words
      const k = beat - Math.floor(beat), right = W / 2;
      if (beat > 0.3 && beat < 1) look = right;
      else if (beat >= 1 && beat < 4) look = k < turnFor ? right - W * ease(k / turnFor) : -right + W * ease(clamp((k - 0.56) / 0.12));
      else if (beat >= 4 && beat < LEAVES - 1) look = right - W * ease(clamp(k / turnFor));
    }
    // comes in low across the desk, settles above the page, and stands up to meet the shelf
    const tilt = (0.98 * (1 - arrive) + (phone ? 0.24 : 0.38) * arrive) * (1 - stand), yaw = (1 - arrive) * -0.5;
    const need = phone ? W * 1.2 : Math.max(W * 2.62, H * 1.42 * asp), dist = ((need * (0.74 + 0.26 * arrive)) / (2 * Math.tan((cam.fov * Math.PI) / 360) * asp)) * (1 + stand * (phone ? 0.35 : -0.06));
    const cx = look + Math.sin(yaw) * dist + (phone ? 0 : s.pointer.x * 0.14), cy = -Math.sin(tilt) * dist + (phone ? 0 : s.pointer.y * 0.1) + 0.04;
    cam.position.x += (cx - cam.position.x) * 0.14; cam.position.y += (cy - cam.position.y) * 0.14; cam.position.z = Math.cos(tilt) * Math.cos(yaw) * dist + lift * 0.3;
    cam.lookAt(phone ? cam.position.x - Math.sin(yaw) * dist : s.pointer.x * 0.05, 0.06 * arrive, 0.05 + stand * 0.3);
    out.current.current!.wave += (Math.min(1, Math.abs(p - was) * 70) - out.current.current!.wave) * 0.08;
  });

  return (
    <group>
      <directionalLight ref={sun} position={[-2.4, 2.1, 3.3]} intensity={3.1} color="#ffd9a2" castShadow shadow-mapSize={phone ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0012} shadow-normalBias={0.012} shadow-radius={5} shadow-camera-left={-2.6} shadow-camera-right={2.6} shadow-camera-top={2.2} shadow-camera-bottom={-2.2} shadow-camera-near={1} shadow-camera-far={9} />
      <mesh ref={table} position={[0, 0, -0.012]} scale={phone ? 1.05 : 1.32}><planeGeometry args={[6.4, 4]} /><meshBasicMaterial map={colours[0]} toneMapped={false} /></mesh>
      <mesh position={[0, 0, -0.008]} receiveShadow><planeGeometry args={[9, 6]} /><shadowMaterial opacity={0.62} color="#120402" /></mesh>
      <Shelf on={shelfOn} atlas={colours[1]} wood={colours[0]} wide={phone ? 2.4 : 4.2} />
      <group ref={turnTable}><group ref={book} position={[-W / 2, 0, 0]}>
        {[1, -1].map((k, i) => (
          <mesh key={k} ref={(el) => { blocks.current[i] = el; }} position={[(k * W) / 2 - k * 0.012, 0, 0]} castShadow receiveShadow><boxGeometry args={[W - 0.024, H - 0.012, 1]} /><meshStandardMaterial map={edges} roughness={0.8} /></mesh>
        ))}
        <mesh ref={spine} castShadow><boxGeometry args={[0.07, H * 1.035, 1]} /><meshStandardMaterial color="#6d1119" roughness={0.5} /></mesh>
        <mesh ref={spineFace} position={[0.037, 0, 0]} rotation-y={Math.PI / 2}><planeGeometry args={[THICK + 0.024, H * 1.035]} /><meshStandardMaterial map={back} roughness={0.45} metalness={0.15} /></mesh>
        <mesh ref={ribbon} position={[0.2, -H / 2 - 0.1, 0.1]} rotation-z={0.05} castShadow><planeGeometry args={[0.05, 0.34]} /><meshStandardMaterial color="#e0a030" side={THREE.DoubleSide} /></mesh>
        {geos.map((g, i) => (
          <group key={i} scale={i === 0 || i === LEAVES - 1 ? [1.035, 1.035, 1] : 1}>
            <mesh geometry={g} material={leaves[i][0].m} castShadow receiveShadow />
            <mesh geometry={g} material={leaves[i][1].m} receiveShadow />
          </group>
        ))}
        {chapters.map((c, i) => <PopUp key={c.no} tex={colours[2 + i]} kind={i} up={up} w={[0.52, 0.94, 0.92][i]} seat={[-W * 0.52, -0.42, THICK * [0.25, 0.5, 0.75][i] + 0.03]} />)}
        {words.map((t, i) => <mesh key={i} ref={(el) => { jumpers.current[i] = el; }} visible={false}><planeGeometry args={[0.56, 0.184]} /><meshBasicMaterial map={t} transparent depthWrite={false} toneMapped={false} /></mesh>)}
        <mesh ref={pen} scale={0}><planeGeometry args={[0.95, 0.95]} onUpdate={(g) => g.translate(0.44, 0.44, 0)} /><meshStandardMaterial map={feather} transparent alphaTest={0.08} side={THREE.DoubleSide} roughness={0.9} /></mesh>
      </group></group>
      <Dust n={phone ? 60 : 130} />
    </group>
  );
}

/** Runs the print jobs one at a time and hands each to the graphics card as it dries. */
function Press({ chapters, ...rest }: Omit<Parameters<typeof Book>[0], "prints">) {
  const hide = useTexture("/shop/leather-back.webp"), gl = useThree((s) => s.gl);
  const [done, setDone] = useState(false);
  useEffect(() => {
    let off = false;
    const idle = () => new Promise<void>((ok) => { if ("requestIdleCallback" in window) requestIdleCallback(() => ok(), { timeout: 160 }); else setTimeout(ok, 24); });
    (async () => {
      for (const [k, draw] of run(hide.image as CanvasImageSource, chapters)) { await idle(); if (off) return; gl.initTexture((PRINTS[k] ??= draw())); }
      setDone(true);
    })();
    return () => { off = true; };
  }, [hide, gl, chapters]);
  return done ? <Book prints={PRINTS} chapters={chapters} {...rest} /> : null;
}

export default function BookScene({ live, phone, progress, chapters }: { live: boolean; phone: boolean; progress: React.RefObject<number>; chapters: Chapter[] }) {
  const state = useRef<LiquidState>({ wave: 0, fade: 0 });
  const [type, setType] = useState(false);
  useEffect(() => { let off = false; const go = () => { if (!off) setType(true); }; Promise.all([document.fonts.load('40px "Instrument Serif"'), document.fonts.load('italic 40px "Instrument Serif"')]).then(go, go); return () => { off = true; }; }, []);
  return (
    <Canvas shadows="soft" frameloop={live ? "always" : "never"} dpr={[1, phone ? 1.6 : 1.5]} camera={{ fov: 27, position: [0, -1.6, 6], near: 0.1, far: 30 }} gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}>
      <color attach="background" args={["#170a05"]} />
      <ambientLight intensity={1.6} color="#ffe2b8" />
      <Suspense fallback={null}>{type && <Press progress={progress} chapters={chapters} phone={phone} state={state} />}</Suspense>
      <LiquidPass state={state} glow={0} vignette={0.55} />
    </Canvas>
  );
}
