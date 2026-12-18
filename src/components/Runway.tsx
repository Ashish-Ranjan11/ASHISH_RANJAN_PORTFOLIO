"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { BRIDGES, PROJECTS, type Project } from "@/data/projects";
import { canvasTexture, fontsReady, roundRect, wrap, type Ctx } from "@/lib/texture";
import { sfx } from "@/lib/audio";

/**
 * Selected work as a page laid out in 3D: every project is a chapter of a long runway.
 * The camera glides over it with the scroll; each chapter ends in a standing card
 * that opens the case file, and breaks into particles as you pass through it.
 */
export const CH = 46;          // chapter length (world units)
const FW = 16;                 // floor width
export const START_Z = 14;
export const END_Z = -CH * PROJECTS.length - 10;
const chapterZ = (i: number) => -i * CH; // near edge of chapter i

/* ---------- floor page texture ---------- */
function floorTexture(p: Project, i: number) {
  const W = 900, H = Math.round(900 * (CH / FW));
  return canvasTexture(W, H, (g: Ctx) => {
    // paper: chapter colour with a soft grain gradient
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, p.floor); grd.addColorStop(1, shade(p.floor, -0.35));
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(255,255,255,.06)";
    for (let y = 0; y < H; y += 48) g.fillRect(0, y, W, 1);
    const ink = "#f1ece1", pad = 56;
    // the page is read from the bottom (near the camera) to the top (far)
    let y = H - 70;
    g.fillStyle = "rgba(241,236,225,.75)"; g.font = 'italic 400 46px "Instrument Serif"';
    const bridge = BRIDGES[p.id] ?? "";
    const bLines = Math.ceil(g.measureText(bridge).width / (W - pad * 2)) + 1;
    wrap(g, bridge, pad, y - bLines * 52, W - pad * 2, 52);
    y -= bLines * 52 + 150;
    g.fillStyle = ink; g.font = '700 30px "JetBrains Mono"';
    g.fillText(`${String(i + 1).padStart(2, "0")} / ${String(PROJECTS.length).padStart(2, "0")} — ${p.kicker.toUpperCase()}`, pad, y);
    y -= 40;
    // giant title
    g.fontStretch = "ultra-expanded";
    let s = 230; g.font = `900 ${s}px Archivo`;
    const m = g.measureText(p.title).width; if (m > W - pad * 2) { s *= (W - pad * 2) / m; g.font = `900 ${s}px Archivo`; }
    g.fillText(p.title, pad - 6, y);
    g.fontStretch = "normal";
    y -= s * 0.9 + 30;
    g.font = 'italic 400 74px "Instrument Serif"'; g.fillStyle = ink;
    g.fillText(p.tagline, pad, y);
    y -= 120;
    // problem paragraph (written upward: compute height first)
    g.font = '500 30px "JetBrains Mono"';
    const lines = wrapLines(g, p.problem, W - pad * 2);
    g.fillStyle = "rgba(241,236,225,.55)"; g.font = '700 24px "JetBrains Mono"';
    g.fillText("THE PROBLEM", pad, y - lines.length * 42 - 18);
    g.fillStyle = "rgba(241,236,225,.92)"; g.font = '500 30px "JetBrains Mono"';
    lines.forEach((l, k) => g.fillText(l, pad, y - (lines.length - 1 - k) * 42));
    y -= lines.length * 42 + 130;
    // stats
    p.results.slice(0, 4).forEach((r, k) => {
      const x = pad + (k % 2) * ((W - pad * 2) / 2), yy = y - Math.floor(k / 2) * 150;
      g.fillStyle = ink; g.fontStretch = "condensed";
      let fs = 78; g.font = `800 ${fs}px Bricolage`;
      const cw = (W - pad * 2) / 2 - 30, mw = g.measureText(r.v).width;
      if (mw > cw) { fs *= cw / mw; g.font = `800 ${fs}px Bricolage`; }
      g.fillText(r.v, x, yy);
      g.fontStretch = "normal";
      g.fillStyle = "rgba(241,236,225,.6)"; g.font = '500 24px "JetBrains Mono"'; g.fillText(r.k.toUpperCase(), x, yy + 36);
    });
    y -= 360;
    // stack chips
    g.font = '700 24px "JetBrains Mono"';
    let x = pad;
    for (const st of p.stack) {
      const w = g.measureText(st).width + 34;
      if (x + w > W - pad) { x = pad; y -= 58; }
      roundRect(g, x, y - 34, w, 46, 23); g.strokeStyle = "rgba(241,236,225,.6)"; g.lineWidth = 2; g.stroke();
      g.fillStyle = ink; g.fillText(st, x + 17, y - 3);
      x += w + 12;
    }
    y -= 110;
    g.fillStyle = ink; g.font = '700 28px "JetBrains Mono"';
    g.fillText("↑  THE CASE FILE IS AHEAD · GITHUB + LIVE LINKS BELOW", pad, Math.max(120, y));
  });
}
function wrapLines(g: Ctx, text: string, maxW: number) {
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

/* ---------- standing card: the real screenshot in a browser frame ---------- */
function loadImg(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
}
async function cardCanvas(p: Project) {
  const img = await loadImg(p.image);
  const w = 1280, bar = 54, ih = 800, h = bar + ih;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")! as Ctx;
  roundRect(g, 0, 0, w, h, 28); g.save(); g.clip();
  g.fillStyle = "#16161d"; g.fillRect(0, 0, w, bar);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(30 + i * 24, bar / 2, 7, 0, Math.PI * 2); g.fill(); });
  roundRect(g, 130, 12, w - 260, bar - 24, 15); g.fillStyle = "#24242d"; g.fill();
  g.fillStyle = "rgba(241,236,225,.7)"; g.font = '500 20px "JetBrains Mono"'; g.textAlign = "center";
  g.fillText((p.live?.[0]?.href ?? p.github).replace("https://", ""), w / 2, bar / 2 + 7); g.textAlign = "left";
  const r = Math.max(w / img.width, ih / img.height), dw = img.width * r, dh = img.height * r;
  g.drawImage(img, (w - dw) / 2, bar + (ih - dh) / 2 * 0, dw, dh);
  g.restore();
  roundRect(g, 1, 1, w - 2, h - 2, 28); g.lineWidth = 3; g.strokeStyle = "rgba(241,236,225,.25)"; g.stroke();
  return c;
}
function plateTexture(p: Project, i: number) {
  return canvasTexture(1280, 300, (g: Ctx, w) => {
    g.fillStyle = p.color; g.font = '700 30px "JetBrains Mono"';
    g.fillText(`${String(i + 1).padStart(2, "0")}  ${p.kicker.toUpperCase()}`, 6, 44);
    g.fillStyle = "#f1ece1"; g.fontStretch = "ultra-expanded";
    let s = 150; g.font = `900 ${s}px Archivo`;
    const m = g.measureText(p.title).width; if (m > w * 0.62) { s *= (w * 0.62) / m; g.font = `900 ${s}px Archivo`; }
    g.fillText(p.title, 0, 60 + s * 0.85); g.fontStretch = "normal";
    g.textAlign = "right"; g.fillStyle = "rgba(241,236,225,.85)"; g.font = 'italic 400 52px "Instrument Serif"';
    g.fillText("open the case file ↗", w - 6, 60 + s * 0.8); g.textAlign = "left";
  }).tex;
}

const P_VERT = /* glsl */ `
attribute vec3 aDir; attribute float aRand;
uniform float uBreak; uniform float uTime; uniform float uSize;
varying vec3 vCol; varying float vA;
void main(){
  vA = 0.;
  vec3 p = position;
  float b = smoothstep(aRand*.5, aRand*.5 + .5, uBreak);
  p += aDir * b * (5. + aRand*12.);
  p.y += sin(uTime*2. + aRand*30.) * b * .5;
  vA = (1. - b*.9) * step(.001, uBreak);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uSize * (1. + b) / -mv.z, 0., 7.);
  vA *= smoothstep(1.5, 5., -mv.z);
  vCol = color * 1.3;
}`;
const P_FRAG = /* glsl */ `
varying vec3 vCol; varying float vA;
void main(){ float d = length(gl_PointCoord - .5); if(d>.5) discard; gl_FragColor = vec4(vCol, vA * (1. - smoothstep(0., .5, d))); }`;

function sample(canvas: HTMLCanvasElement, pw: number, ph: number) {
  const g = canvas.getContext("2d")!; const { width: w, height: h } = canvas;
  const d = g.getImageData(0, 0, w, h).data;
  const pos: number[] = [], col: number[] = [], dir: number[] = [], rnd: number[] = [];
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
    const i = (y * w + x) * 4; if (d[i + 3] < 120) continue;
    pos.push((x / w - 0.5) * pw, (0.5 - y / h) * ph, 0);
    col.push(Math.max(d[i] / 255, 0.15), Math.max(d[i + 1] / 255, 0.15), Math.max(d[i + 2] / 255, 0.18));
    const a = r() * Math.PI * 2, u = r() * 2 - 1;
    dir.push(Math.cos(a) * Math.sqrt(1 - u * u), Math.sin(a) * Math.sqrt(1 - u * u), u * 0.5 + 0.7);
    rnd.push(r());
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute("aDir", new THREE.Float32BufferAttribute(dir, 3));
  geo.setAttribute("aRand", new THREE.Float32BufferAttribute(rnd, 1));
  return geo;
}

function Card({ p, i, onOpen }: { p: Project; i: number; onOpen: (p: Project) => void }) {
  const W = 8.6, H = W * (854 / 1280);
  const z = chapterZ(i) - CH + 7, x = i % 2 ? 3.6 : -3.6;
  const [art, setArt] = useState<{ tex: THREE.Texture; geo: THREE.BufferGeometry } | null>(null);
  const plate = useMemo(() => plateTexture(p, i), [p, i]);
  useEffect(() => {
    let alive = true;
    cardCanvas(p).then((c) => {
      if (!alive) return;
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      setArt({ tex, geo: sample(c, W, H) });
    });
    return () => { alive = false; };
  }, [p, H]);
  const mesh = useRef<THREE.Mesh>(null), mat = useRef<THREE.ShaderMaterial>(null), grp = useRef<THREE.Group>(null), plateM = useRef<THREE.Mesh>(null), glowM = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  const broke = useRef(false);
  const uniforms = useMemo(() => ({ uBreak: { value: 0 }, uTime: { value: 0 }, uSize: { value: 80 } }), []);
  useFrame(({ camera, clock }) => {
    if (!grp.current) return;
    const d = camera.position.z - z;
    const br = THREE.MathUtils.clamp(1 - (d - 1.5) / 11, 0, 1);
    if (br > 0.05 && !broke.current) { broke.current = true; sfx.dust(); }
    if (br < 0.01) broke.current = false;
    if (mat.current) { mat.current.uniforms.uBreak.value = br; mat.current.uniforms.uTime.value = clock.elapsedTime; }
    const op = THREE.MathUtils.clamp(1 - br * 2, 0, 1);
    if (mesh.current) { (mesh.current.material as THREE.MeshBasicMaterial).opacity = op; mesh.current.visible = op > 0.01; }
    if (plateM.current) (plateM.current.material as THREE.MeshBasicMaterial).opacity = op;
    if (glowM.current) (glowM.current.material as THREE.MeshBasicMaterial).opacity = op * (hover ? 0.55 : 0.25);
    const s = hover ? 1.05 : 1;
    grp.current.scale.lerp(new THREE.Vector3(s, s, s), 0.15);
    grp.current.position.y = 3.9 + Math.sin(clock.elapsedTime * 1.1 + i) * 0.1;
    grp.current.rotation.y = THREE.MathUtils.lerp(grp.current.rotation.y, (x > 0 ? -0.2 : 0.2) * (hover ? 0.4 : 1), 0.08);
  });
  return (
    <group ref={grp} position={[x, 3.9, z]} rotation={[-0.06, x > 0 ? -0.2 : 0.2, 0]}>
      {art && (
        <mesh ref={mesh}
          onPointerOver={(e) => { e.stopPropagation(); setHover(true); sfx.hover(); document.body.dataset.cursor = "open"; }}
          onPointerOut={() => { setHover(false); delete document.body.dataset.cursor; }}
          onClick={(e) => { e.stopPropagation(); sfx.open(); onOpen(p); }}>
          <planeGeometry args={[W, H]} />
          <meshBasicMaterial map={art.tex} transparent toneMapped={false} />
        </mesh>
      )}
      {art && (
        <points geometry={art.geo} renderOrder={2} frustumCulled={false}>
          <shaderMaterial ref={mat} vertexShader={P_VERT} fragmentShader={P_FRAG} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} vertexColors />
        </points>
      )}
      {/* glow behind the screen in the project colour */}
      <mesh ref={glowM} position={[0, 0, -0.05]} scale={hover ? 1.08 : 1.03}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial color={p.color} transparent opacity={0.25} toneMapped={false} />
      </mesh>
      <mesh ref={plateM} position={[0, -H / 2 - 0.95, 0]}>
        <planeGeometry args={[W, W * (300 / 1280)]} />
        <meshBasicMaterial map={plate} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, -3.85, 0.6]} rotation={[-Math.PI / 2 + 0.06, 0, 0]}>
        <circleGeometry args={[4, 40]} />
        <meshBasicMaterial color="#000" transparent opacity={0.3} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Chapter({ p, i }: { p: Project; i: number }) {
  const tex = useMemo(() => { const t = floorTexture(p, i).tex; t.anisotropy = 8; return t; }, [p, i]);
  const z0 = chapterZ(i);
  return (
    <group>
      <mesh position={[0, 0, z0 - CH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[FW, CH - 2]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {/* glowing rails in the chapter colour */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (FW / 2 + 0.25), 0.02, z0 - CH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.08, CH - 2]} />
          <meshBasicMaterial color={p.color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* the path that runs through every chapter: pulses travel forward along it */
const PATH_FRAG = /* glsl */ `
varying vec2 vUv; uniform float uTime; uniform vec3 uCol;
void main(){
  float pulse = fract(vUv.y * 22. - uTime * .9);
  float a = smoothstep(.0, .08, pulse) * (1. - smoothstep(.12, .3, pulse));
  float edge = 1. - smoothstep(.2, .5, abs(vUv.x - .5));
  gl_FragColor = vec4(uCol, (.25 + a * .9) * edge);
}`;
function Path() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const len = START_Z - END_Z + 40;
  const u = useMemo(() => ({ uTime: { value: 0 }, uCol: { value: new THREE.Color("#d4ff3a") } }), []);
  useFrame(({ clock }) => { if (mat.current) mat.current.uniforms.uTime.value = clock.elapsedTime; });
  return (
    <mesh position={[FW / 2 + 1.4, 0.03, START_Z - len / 2]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.5, len]} />
      <shaderMaterial ref={mat} uniforms={u} transparent depthWrite={false}
        vertexShader={`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`}
        fragmentShader={PATH_FRAG} />
    </mesh>
  );
}

const cA = new THREE.Color(), cB = new THREE.Color();
function Rig({ progress, onChapter }: { progress: MutableRefObject<number>; onChapter: (i: number) => void }) {
  const cur = useRef(0), ch = useRef(-1);
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, pointer, scene }, dt) => {
    cur.current += (progress.current - cur.current) * Math.min(1, dt * 5);
    const z = START_Z + (END_Z - START_Z) * cur.current;
    camera.position.set(pointer.x * 1.4, 6.6 + pointer.y * 0.5, z);
    look.set(pointer.x * 2.4, 0.4, z - 17);
    camera.lookAt(look);
    camera.rotation.z = -pointer.x * 0.03;
    const f = THREE.MathUtils.clamp((-z + 6) / CH, 0, PROJECTS.length - 0.001);
    const i = Math.floor(f);
    if (i !== ch.current) { ch.current = i; onChapter(i); }
    // fog + sky take the colour of the chapter you're over
    cA.set(shade(PROJECTS[i].floor, -0.82)); cB.set(shade(PROJECTS[Math.min(PROJECTS.length - 1, i + 1)].floor, -0.82));
    cA.lerp(cB, THREE.MathUtils.smoothstep(f - i, 0.6, 1));
    (scene.background as THREE.Color).copy(cA); scene.fog!.color.copy(cA);
  });
  return null;
}

export default function Runway({ progress, onOpen, onChapter, active }: { progress: MutableRefObject<number>; onOpen: (p: Project) => void; onChapter: (i: number) => void; active: boolean }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { fontsReady().then(() => setReady(true)); }, []);
  return (
    <Canvas frameloop={active ? "always" : "never"} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: "high-performance" }} camera={{ fov: 52, near: 0.1, far: 120, position: [0, 6.6, START_Z] }}>
      <color attach="background" args={["#05060f"]} />
      <fog attach="fog" args={["#05060f", 26, 80]} />
      <Rig progress={progress} onChapter={onChapter} />
      {ready && PROJECTS.map((p, i) => <Chapter key={p.id} p={p} i={i} />)}
      {ready && PROJECTS.map((p, i) => <Card key={p.id} p={p} i={i} onOpen={onOpen} />)}
      <Path />
    </Canvas>
  );
}
