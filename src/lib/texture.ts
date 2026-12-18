"use client";
import * as THREE from "three";

export type Ctx = CanvasRenderingContext2D & { fontStretch?: string; letterSpacing?: string };

export function canvasTexture(w: number, h: number, draw: (g: Ctx, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")! as Ctx;
  draw(g, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, canvas: c };
}

export function wrap(g: Ctx, text: string, x: number, y: number, maxW: number, lh: number) {
  const words = text.split(" ");
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; }
    else line = t;
  }
  if (line) g.fillText(line, x, y);
  return y + lh;
}

export function roundRect(g: Ctx, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export const fontsReady = () =>
  Promise.all([
    document.fonts.load('900 100px Archivo'),
    document.fonts.load('500 12px "JetBrains Mono"'),
    document.fonts.load('700 12px "JetBrains Mono"'),
    document.fonts.load('italic 400 100px "Instrument Serif"'),
    document.fonts.load('800 100px Bricolage'),
  ]).catch(() => undefined);
