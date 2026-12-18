"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { BRIDGES, PROJECTS, type Project } from "@/data/projects";
import { canvasTexture, fontsReady, roundRect, type Ctx } from "@/lib/texture";
import { sfx } from "@/lib/audio";

/**
 * Selected work as one long tilted plane, seen from above at an angle.
 * Each project is a segment of the plane: its title, story and numbers are printed on
 * the surface, and its screen floats just above it, tilted up toward you.
 * The camera glides over the plane and pauses over every project.
 * The dark ground on both sides is a technical drawing (grid, scale marks, turning
 * wireframes) so the space reads as 3D rather than as empty margins.
 * Phones get a steeper, almost top-down view so the whole width of the plane fits.
 */
const SEG = 40;                 // length of one project segment (world units)
const FW = 16;                  // plane width
const N = PROJECTS.length;
const segNear = (i: number) => -i * SEG; // z of the near edge of segment i
const FOCUS_U = 21;             // where in a segment the camera rests

/* ---------- printing on the plane ---------- */
function lines(g: Ctx, text: string, maxW: number) {
  const out: string[] = []; let line = "";
  for (const w of text.split(" ")) { const t = line ? line + " " + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line);
  return out;
}
function shade(hex: string, k: number) {
  const c = new THREE.Color(hex); const hsl = { h: 0, s: 0, l: 0 }; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + k * hsl.l)));
  return "#" + c.getHexString();
}
// canvas covers the whole segment: canvas bottom = near edge (u = 0), canvas top = far edge (u = SEG)
const TW = 1000, TH = Math.round(TW * (SEG / FW));
const uy = (u: number) => TH - (u / SEG) * TH;
const PX = TH / SEG; // canvas pixels per world unit

function floorTexture(p: Project, i: number) {
  const t = canvasTexture(TW, TH, (g: Ctx) => {
    const grd = g.createLinearGradient(0, TH, 0, 0);
    grd.addColorStop(0, shade(p.floor, -0.2)); grd.addColorStop(1, p.floor);
    g.fillStyle = grd; g.fillRect(0, 0, TW, TH);
    g.strokeStyle = "rgba(255,255,255,.07)"; g.lineWidth = 1;
    for (let x = 0; x <= TW; x += PX) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, TH); g.stroke(); }
    for (let y = 0; y <= TH; y += PX) { g.beginPath(); g.moveTo(0, y); g.lineTo(TW, y); g.stroke(); }
    g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(0, 0, TW, 4);
    const ink = "#f6f1e7", dim = "rgba(246,241,231,.72)", pad = 64, cw = TW - pad * 2;

    // far end, read first: bridge sentence, index, giant title, tagline
    g.fillStyle = dim; g.font = 'italic 400 46px "Instrument Serif"';
    lines(g, BRIDGES[p.id] ?? "", cw).slice(0, 2).forEach((l, k) => g.fillText(l, pad, uy(39.4) + 40 + k * 52));
    g.fillStyle = ink; g.font = '700 30px "JetBrains Mono"';
    g.fillText(`${String(i + 1).padStart(2, "0")} / ${String(N).padStart(2, "0")}   ${p.kicker.toUpperCase()}`, pad, uy(36.4));
    g.fontStretch = "ultra-expanded";
    let s = 250; g.font = `900 ${s}px Archivo`;
    const m = g.measureText(p.title).width; if (m > cw) { s *= cw / m; g.font = `900 ${s}px Archivo`; }
    g.fillText(p.title, pad - 6, uy(36.4) + 40 + s * 0.76);
    g.fontStretch = "normal";
    g.font = 'italic 400 76px "Instrument Serif"';
    g.fillText(p.tagline, pad, uy(36.4) + 40 + s * 0.76 + 96);

    // near end: results, problem, stack, call to action
    const ry = uy(16.8);
    p.results.slice(0, 4).forEach((r, k) => {
      const x = pad + k * (cw / 4), colW = cw / 4 - 24;
      g.fillStyle = ink; g.fontStretch = "condensed";
      let fs = 74; g.font = `800 ${fs}px Bricolage`;
      const mw = g.measureText(r.v).width; if (mw > colW) { fs *= colW / mw; g.font = `800 ${fs}px Bricolage`; }
      g.fillText(r.v, x, ry); g.fontStretch = "normal";
      g.fillStyle = dim; g.font = '500 20px "JetBrains Mono"';
      lines(g, r.k.toUpperCase(), colW).slice(0, 2).forEach((l, j) => g.fillText(l, x, ry + 32 + j * 24));
    });
    g.fillStyle = "rgba(246,241,231,.25)"; g.fillRect(pad, uy(15.3), cw, 2);
    g.fillStyle = dim; g.font = '700 22px "JetBrains Mono"'; g.fillText("THE PROBLEM", pad, uy(14.5));
    g.fillStyle = ink; g.font = '500 29px "JetBrains Mono"';
    lines(g, p.problem, cw).slice(0, 4).forEach((l, k) => g.fillText(l, pad, uy(14.5) + 44 + k * 40));
    g.font = '700 22px "JetBrains Mono"';
    const y = uy(10.2); let x = pad;
    for (const st of p.stack.slice(0, 8)) {
      const w = g.measureText(st).width + 30;
      if (x + w > TW - pad) break;
      roundRect(g, x, y - 30, w, 42, 21); g.strokeStyle = "rgba(246,241,231,.6)"; g.lineWidth = 2; g.stroke();
      g.fillStyle = ink; g.fillText(st, x + 15, y - 2);
      x += w + 10;
    }
    g.fillStyle = ink; g.font = '700 26px "JetBrains Mono"';
    g.fillText("↑ TAP THE SCREEN FOR THE FULL CASE FILE", pad, uy(8.6));
  });
  t.tex.anisotropy = 16;
  return t.tex;
}

/* ---------- side annotations: scale marks like a technical drawing ---------- */
function sideTexture(p: Project, i: number, right: boolean) {
  return canvasTexture(256, 1280, (g: Ctx, w, h) => {
    const ppu = h / SEG;
    g.strokeStyle = "rgba(241,236,225,.28)"; g.fillStyle = "rgba(241,236,225,.4)"; g.lineWidth = 2;
    const edge = right ? 4 : w - 4;
    g.beginPath(); g.moveTo(edge, 0); g.lineTo(edge, h); g.stroke();
    g.font = '500 18px "JetBrains Mono"'; g.textAlign = right ? "left" : "right";
    for (let u = 0; u <= SEG; u += 2) {
      const y = h - u * ppu, big = u % 10 === 0;
      g.beginPath(); g.moveTo(edge, y); g.lineTo(edge + (right ? 1 : -1) * (big ? 40 : 16), y); g.stroke();
      if (big) g.fillText(String((i * SEG + u) * 25), edge + (right ? 52 : -52), y + 6);
    }
    g.save(); g.translate(w / 2, h * 0.55); g.rotate(right ? Math.PI / 2 : -Math.PI / 2);
    g.textAlign = "center"; g.fillStyle = p.color; g.font = '700 30px "JetBrains Mono"';
    g.fillText(`${String(i + 1).padStart(2, "0")} · ${p.title.toUpperCase()}`, 0, 0);
    g.restore();
  }).tex;
}

/* ---------- the floating screen ---------- */
function loadImg(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
}
async function screenCanvas(p: Project) {
  const img = await loadImg(p.image);
  const w = 1600, bar = 60, ih = 1000, h = bar + ih;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")! as Ctx;
  roundRect(g, 0, 0, w, h, 30); g.save(); g.clip();
  g.fillStyle = "#15151c"; g.fillRect(0, 0, w, bar);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((col, k) => { g.fillStyle = col; g.beginPath(); g.arc(34 + k * 26, bar / 2, 8, 0, Math.PI * 2); g.fill(); });
  roundRect(g, 150, 13, w - 300, bar - 26, 17); g.fillStyle = "#24242d"; g.fill();
  g.fillStyle = "rgba(241,236,225,.7)"; g.font = '500 22px "JetBrains Mono"'; g.textAlign = "center";
  g.fillText((p.live?.[0]?.href ?? p.github).replace("https://", ""), w / 2, bar / 2 + 8); g.textAlign = "left";
  const r = Math.max(w / img.width, ih / img.height);
  g.drawImage(img, (w - img.width * r) / 2, bar, img.width * r, img.height * r);
  g.restore();
  roundRect(g, 1.5, 1.5, w - 3, h - 3, 30); g.lineWidth = 3; g.strokeStyle = "rgba(241,236,225,.3)"; g.stroke();
  return c;
}

const SW = 11.6, SH = SW * (1060 / 1600);
const TILT = 0.42; // radians the screen is tilted up toward the camera
function Screen({ p, i, onOpen }: { p: Project; i: number; onOpen: (p: Project) => void }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    screenCanvas(p).then((c) => {
      if (!alive) return;
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
      setTex(t);
    });
    return () => { alive = false; };
  }, [p]);
  const grp = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const z = segNear(i) - 23.2;
  useFrame(({ clock }) => {
    if (!grp.current) return;
    const lift = (SH / 2) * Math.sin(TILT) + (hover ? 0.9 : 0.45);
    grp.current.position.y += (lift + Math.sin(clock.elapsedTime * 1.2 + i) * 0.08 - grp.current.position.y) * 0.12;
    const s = hover ? 1.04 : 1; grp.current.scale.lerp(new THREE.Vector3(s, s, s), 0.12);
  });
  return (
    <>
      {/* soft shadow on the plane */}
      <mesh position={[0, 0.02, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[SW * 1.02, SH * 0.82]} />
        <meshBasicMaterial color="#000" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <group ref={grp} position={[0, 2, z]} rotation={[-Math.PI / 2 + TILT, 0, 0]}>
        <mesh position={[0, 0, -0.03]} scale={[1.025, 1.035, 1]}>
          <planeGeometry args={[SW, SH]} />
          <meshBasicMaterial color={p.color} transparent opacity={hover ? 0.85 : 0.45} toneMapped={false} />
        </mesh>
        {tex && (
          <mesh
            onPointerOver={(e) => { e.stopPropagation(); setHover(true); sfx.hover(); document.body.dataset.cursor = "open"; }}
            onPointerOut={() => { setHover(false); delete document.body.dataset.cursor; }}
            onClick={(e) => { e.stopPropagation(); sfx.open(); onOpen(p); }}>
            <planeGeometry args={[SW, SH]} />
            <meshBasicMaterial map={tex} toneMapped={false} />
          </mesh>
        )}
      </group>
    </>
  );
}

function Segment({ p, i }: { p: Project; i: number }) {
  const floor = useMemo(() => floorTexture(p, i), [p, i]);
  const left = useMemo(() => sideTexture(p, i, false), [p, i]);
  const right = useMemo(() => sideTexture(p, i, true), [p, i]);
  const zc = segNear(i) - SEG / 2;
  return (
    <group>
      <mesh position={[0, 0, zc]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[FW, SEG]} />
        <meshBasicMaterial map={floor} toneMapped={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (FW / 2 + 0.06), 0.03, zc]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.12, SEG]} />
          <meshBasicMaterial color={p.color} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[-(FW / 2 + 3.2), -0.35, zc]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6, SEG]} />
        <meshBasicMaterial map={left} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh position={[FW / 2 + 3.2, -0.35, zc]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6, SEG]} />
        <meshBasicMaterial map={right} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ---------- ground: a dark drafting table with turning wireframes ---------- */
function Ground() {
  const len = N * SEG + 200;
  const tex = useMemo(() => {
    const t = canvasTexture(128, 128, (g: Ctx) => {
      g.strokeStyle = "rgba(241,236,225,.09)"; g.lineWidth = 2;
      g.strokeRect(0, 0, 128, 128);
      g.fillStyle = "rgba(241,236,225,.16)"; g.fillRect(62, 62, 4, 4);
    }).tex;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(160 / 4, len / 4);
    return t;
  }, [len]);
  const shapes = useMemo(() => PROJECTS.map((_, i) => ({
    geo: [new THREE.TorusGeometry(3, 1.1, 10, 28), new THREE.IcosahedronGeometry(3.2, 1), new THREE.TorusKnotGeometry(2.2, 0.6, 64, 8)][i % 3],
    x: (i % 2 ? 1 : -1) * (FW / 2 + 11), z: segNear(i) - 14,
  })), []);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((_, dt) => refs.current.forEach((m, k) => { if (m) { m.rotation.y += dt * (0.15 + k * 0.01); m.rotation.x += dt * 0.07; } }));
  return (
    <group>
      <mesh position={[0, -0.4, -len / 2 + 60]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[160, len]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      {shapes.map((s, k) => (
        <mesh key={k} ref={(m) => { refs.current[k] = m; }} geometry={s.geo} position={[s.x, 3, s.z]}>
          <meshBasicMaterial color="#f1ece1" wireframe transparent opacity={0.22} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- camera: pause over every project, glide between them ---------- */
const cA = new THREE.Color(), cB = new THREE.Color();
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function Rig({ progress, onChapter }: { progress: MutableRefObject<number>; onChapter: (i: number) => void }) {
  const cur = useRef(0), ch = useRef(-1);
  const focus = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, pointer, scene, size }, dt) => {
    cur.current += (progress.current - cur.current) * Math.min(1, dt * 6);
    const f = Math.min(N - 1, Math.max(0, cur.current * (N - 1)));
    const i = Math.min(N - 2, Math.floor(f));
    const e = f >= N - 1 ? N - 1 : i + smooth(0.28, 0.72, f - i); // dwell on each project
    const zf = segNear(e) - FOCUS_U;
    const aspect = size.width / size.height, portrait = aspect < 1;
    const pitch = portrait ? 1.22 : 0.98;                              // ~70° on phones, ~46° on desktop
    const pc = camera as THREE.PerspectiveCamera;
    const halfTan = Math.tan(THREE.MathUtils.degToRad(pc.fov / 2));
    const D = THREE.MathUtils.clamp((FW / 2) * (portrait ? 1.04 : 1.5) / (halfTan * aspect), 11, 50);
    focus.set(pointer.x * 0.6, 0, zf - (portrait ? 0 : 3));
    camera.position.set(focus.x + pointer.x * 1.2, Math.sin(pitch) * D + pointer.y * 0.4, zf + Math.cos(pitch) * D);
    camera.lookAt(focus);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = D * 0.9 + 6; scene.fog.far = D + 70; }
    pc.far = D + 140; pc.updateProjectionMatrix();
    const c = Math.round(e);
    if (c !== ch.current) { ch.current = c; onChapter(c); }
    cA.set(shade(PROJECTS[i].floor, -0.95)); cB.set(shade(PROJECTS[Math.min(N - 1, i + 1)].floor, -0.95));
    cA.lerp(cB, e - i);
    (scene.background as THREE.Color).copy(cA); scene.fog!.color.copy(cA);
  });
  return null;
}

export default function Runway({ progress, onOpen, onChapter, active }: { progress: MutableRefObject<number>; onOpen: (p: Project) => void; onChapter: (i: number) => void; active: boolean }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { fontsReady().then(() => setReady(true)); }, []);
  return (
    <Canvas frameloop={active ? "always" : "never"} dpr={[1, 1.75]} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 45, near: 0.5, far: 160, position: [0, 9, 10] }}>
      <color attach="background" args={["#05060f"]} />
      <fog attach="fog" args={["#05060f", 20, 90]} />
      <Rig progress={progress} onChapter={onChapter} />
      <Ground />
      {ready && PROJECTS.map((p, i) => <Segment key={p.id} p={p} i={i} />)}
      {ready && PROJECTS.map((p, i) => <Screen key={p.id} p={p} i={i} onOpen={onOpen} />)}
    </Canvas>
  );
}
