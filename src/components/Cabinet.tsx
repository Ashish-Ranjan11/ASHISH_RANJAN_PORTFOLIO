"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import LiquidPass, { type LiquidState } from "./LiquidPass";
import { TOOLS } from "@/data/tools";
import { sfx } from "@/lib/audio";

/**
 * The shop's old cabinet of drawers, one drawer for every tool. The fronts and cards are two
 * printed sheets (see tools/cabinet), so the whole thing costs a couple of small pictures.
 * Coming in, the camera slides along the brass; a ripple of drawers opens and shuts on the way
 * back; after that a drawer opens for whoever points at it, or by itself if nobody does.
 */
const W = 1.5, H = 1, GAP = 0.075, DEEP = 1.15, N = TOOLS.length;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => x * x * (3 - 2 * x);

/** A plane showing cell i of a sheet eight wide and four high. */
function cell(w: number, h: number, i: number) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv as THREE.BufferAttribute, c = i % 8, r = Math.floor(i / 8), e = 0.0012;
  for (let k = 0; k < 4; k++) uv.setXY(k, (c + e * 8 + uv.getX(k) * (1 - e * 16)) / 8, 1 - (r + 1 - (e * 4 + uv.getY(k) * (1 - e * 8))) / 4);
  return g;
}
/** The tray behind a front: two sides, a floor and a back, in one piece. */
function tray() {
  const t = 0.05, w = W - 0.12, h = H - 0.24, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const [sx, sy, sz, x, y, z] of [[t, h, DEEP, -w / 2, -0.05, -DEEP / 2 - 0.09], [t, h, DEEP, w / 2, -0.05, -DEEP / 2 - 0.09], [w, t, DEEP, 0, -h / 2 - 0.05, -DEEP / 2 - 0.09], [w, h, t, 0, -0.05, -DEEP], [w + 0.1, H - 0.05, 0.06, 0, 0, -0.055]]) {
    const b = new THREE.BoxGeometry(sx, sy, sz), n = pos.length / 3; b.translate(x, y, z);
    pos.push(...b.attributes.position.array); nor.push(...b.attributes.normal.array); uv.push(...b.attributes.uv.array); idx.push(...Array.from(b.index!.array, (q) => q + n)); b.dispose();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

type Props = { active: boolean; progress: React.RefObject<number>; phone: boolean; onOpen: (i: number) => void };

function Drawers({ progress, phone, onOpen }: Omit<Props, "active">) {
  const [fronts, cards, wood] = useTexture(["/shop/drawers.webp", "/shop/cards.webp", "/shop/desk.webp"], (t) => { for (const x of t) { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; } });
  const cols = phone ? 4 : 8, rows = N / cols, wide = cols * (W + GAP) + GAP, tall = rows * (H + GAP) + GAP;
  const rack = useRef<(THREE.Group | null)[]>([]), card = useRef<(THREE.Mesh | null)[]>([]), lamp = useRef<THREE.PointLight>(null);
  const hover = useRef(-1), shown = useRef(-1), self = useRef({ i: 4, at: 0 }), open = useRef(new Float32Array(N)), speed = useRef(new Float32Array(N));
  const { size, gl, scene, camera } = useThree();
  useEffect(() => { [fronts, cards, wood].forEach((x) => gl.initTexture(x)); gl.compileAsync(scene, camera).catch(() => {}); }, [gl, scene, camera, fronts, cards, wood]);
  const at = useMemo(() => TOOLS.map((_, i) => [((i % cols) - (cols - 1) / 2) * (W + GAP), ((rows - 1) / 2 - Math.floor(i / cols)) * (H + GAP)] as const), [cols, rows]);
  const geo = useMemo(() => ({ front: TOOLS.map((_, i) => cell(W, H, i)), card: TOOLS.map((_, i) => cell(0.98, 1.225, i)), tray: tray() }), []);

  useFrame((s, dt) => {
    const p = progress.current!, t = s.clock.elapsedTime, step = Math.min(dt, 0.033), cam = s.camera as THREE.PerspectiveCamera;
    const wave = (p - 0.1) / 0.46, free = p > 0.56;
    // nobody pointing: it shows one of its own drawers every couple of seconds
    if (free && hover.current < 0 && t - self.current.at > 2.3) { self.current.at = t; self.current.i = (self.current.i * 7 + 11) % N; }
    const chosen = !free ? -1 : hover.current >= 0 ? hover.current : self.current.i;
    if (chosen !== shown.current) { shown.current = chosen; onOpen(chosen); if (chosen >= 0 && hover.current >= 0) sfx.click(); }
    for (let i = 0; i < N; i++) {
      const d = ((i % cols) / cols) * 0.62 + (Math.floor(i / cols) / rows) * 0.38, k = wave * 1.5 - d;
      const want = free ? (i === chosen ? 1 : 0) : k > 0 && k < 0.42 ? Math.sin((k / 0.42) * Math.PI) * 0.92 : 0;
      // a loose spring, so they run out, knock the stop and settle
      speed.current[i] += ((want - open.current[i]) * 95 - speed.current[i] * 13) * step; open.current[i] += speed.current[i] * step;
      const o = open.current[i], g = rack.current[i], c = card.current[i];
      if (g) g.position.z = 0.02 + Math.max(-0.02, o) * 0.8;
      if (c) { const up = ease(clamp((o - 0.35) / 0.6)); c.position.y = -0.14 + up * 1.04; c.rotation.x = -0.05 - up * 0.1; c.rotation.z = Math.sin(t * 1.6 + i) * 0.02 * up; c.visible = o > 0.03; }
    }
    // from close along the brass, back to the whole cabinet
    const far = ease(clamp((p + 0.12) / 0.62)), asp = size.width / size.height, half = Math.tan((cam.fov * Math.PI) / 360);
    const need = phone ? (wide * 1.21) / (2 * half * asp) : Math.max((wide * 1.07) / (2 * half * asp), (tall * 1.62) / (2 * half)), dist = 3.4 + (need - 3.4) * far;
    const lift = phone ? tall * 0.112 : (need * half * 2 - tall) * 0.27; // the cabinet sits low, the title has the wall above it
    const yaw = (1 - far) * 0.95 + s.pointer.x * (phone ? 0 : 0.07) * far, cx = (1 - far) * -wide * 0.3, cy = lift * far + (1 - far) * 0.25;
    cam.position.set(cx + Math.sin(yaw) * dist, cy + 0.55 * far + s.pointer.y * 0.18 * far, Math.cos(yaw) * dist);
    cam.lookAt(cx, cy, 0);
    lamp.current!.position.x += (s.pointer.x * wide * 0.52 - lamp.current!.position.x) * 0.08; lamp.current!.position.y += (cy + s.pointer.y * dist * half - lamp.current!.position.y) * 0.08;
  });

  const bars = useMemo(() => {
    const out: [number, number, number, number, number][] = [];
    for (let c = 0; c <= cols; c++) out.push([(c - cols / 2) * (W + GAP), 0, c % cols ? GAP * 0.9 : 0.2, tall, 0.12]);
    for (let r = 0; r <= rows; r++) out.push([0, (r - rows / 2) * (H + GAP), wide, r % rows ? GAP * 0.9 : 0.16, 0.13]);
    out.push([0, tall / 2 + 0.2, wide + 0.62, 0.17, 0.62], [0, tall / 2 + 0.06, wide + 0.34, 0.16, 0.4], [0, -tall / 2 - 0.2, wide + 0.44, 0.3, 0.5]);
    return out;
  }, [cols, rows, wide, tall]);

  return (
    <group>
      <ambientLight intensity={1.15} color="#ffe6c4" />
      <directionalLight position={[-3.2, 5.2, 6.4]} intensity={2.3} color="#ffe0b0" castShadow shadow-mapSize={phone ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-camera-left={-wide * 0.62} shadow-camera-right={wide * 0.62} shadow-camera-top={tall * 0.75} shadow-camera-bottom={-tall * 0.75} shadow-camera-near={1} shadow-camera-far={18} />
      <pointLight ref={lamp} position={[0, 1, 2.1]} intensity={9} distance={6.5} decay={1.7} color="#ffbe6a" />
      <mesh position={[0, 1, -0.62]}><planeGeometry args={[60, 30]} /><meshStandardMaterial color="#7a3a1c" roughness={1} /></mesh>
      <mesh position={[0, 0, -0.32]} receiveShadow><planeGeometry args={[wide, tall]} /><meshStandardMaterial color="#150a05" roughness={1} /></mesh>
      {bars.map(([x, y, w, h, d], i) => <mesh key={i} position={[x, y, d / 2 - 0.09]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial map={wood} color="#ffc493" roughness={0.5} /></mesh>)}
      {TOOLS.map((tool, i) => (
        <group key={tool.key} ref={(el) => { rack.current[i] = el; }} position={[at[i][0], at[i][1], 0.02]}>
          <mesh geometry={geo.front[i]} castShadow receiveShadow onPointerOver={(e) => { e.stopPropagation(); hover.current = i; }} onPointerOut={() => { if (hover.current === i) hover.current = -1; }} onClick={() => { hover.current = i; }}>
            <meshStandardMaterial map={fronts} roughness={0.5} />
          </mesh>
          <mesh geometry={geo.tray} castShadow receiveShadow><meshStandardMaterial map={wood} color="#a87a58" roughness={0.8} /></mesh>
          <mesh ref={(el) => { card.current[i] = el; }} geometry={geo.card[i]} position={[0, -0.14, -0.3]} castShadow><meshStandardMaterial map={cards} roughness={0.9} side={THREE.DoubleSide} /></mesh>
        </group>
      ))}
    </group>
  );
}

export default function Cabinet({ active, progress, phone, onOpen }: Props) {
  const liquid = useRef<LiquidState>({ wave: 0, fade: 0 });
  return (
    <div className="stack-canvas">
      <Canvas shadows="soft" frameloop={active ? "always" : "never"} dpr={[1, phone ? 1.4 : 1.5]} camera={{ position: [0, 0, 9], fov: 30, near: 0.1, far: 60 }} gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}>
        <color attach="background" args={["#1d0d07"]} />
        <Suspense fallback={null}><Drawers progress={progress} phone={phone} onOpen={onOpen} /></Suspense>
        <LiquidPass state={liquid} vignette={0.32} />
      </Canvas>
    </div>
  );
}
