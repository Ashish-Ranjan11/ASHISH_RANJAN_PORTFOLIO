"use client";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import LiquidPass, { type LiquidState } from "./LiquidPass";
import ICONS from "@/data/icons.json";
import { STACK } from "@/data/projects";
import { canvasTexture, roundRect } from "@/lib/texture";
import { sfx } from "@/lib/audio";

/**
 * Tools of the trade, in three acts driven by scroll:
 *   1. the tiles come flying in from all over and pack into a sphere,
 *   2. the sphere turns (drag it, or scroll faster to whip it),
 *   3. it comes apart and the tiles file into labelled shelves, one per kind of work.
 * Every tile is a small glass card with the tool's mark, drawn once to a canvas.
 */

const icons = ICONS as Record<string, { t: string; p: string; h: string }>;

export const GROUPS: [string, string[]][] = [
  ["Languages", ["python", "cplusplus", "javascript", "typescript"]],
  ["Machine learning", ["pytorch", "tensorflow", "huggingface", "scikitlearn", "opencv", "ultralytics"]],
  ["Agents & LLMs", ["langchain", "langgraph", "googlegemini"]],
  ["Backend", ["fastapi", "flask", "nodedotjs", "socketdotio", "jsonwebtokens"]],
  ["Data", ["postgresql", "mongodb", "sqlite", "sqlalchemy", "pandas", "numpy"]],
  ["Frontend & design", ["react", "nextdotjs", "tailwindcss", "figma"]],
  ["Everyday", ["docker", "git", "linux", "googlecolab"]],
];
const LABEL = Object.fromEntries(STACK.map((s) => [s.key, s.label]));
// tiles in shelf order, each knowing its shelf and slot
const TILES = GROUPS.flatMap(([, keys], g) => keys.filter((k) => LABEL[k]).map((k, slot) => ({ key: k, label: LABEL[k], g, slot })));
const N = TILES.length;

function tileTex(key: string, label: string) {
  return canvasTexture(256, 256, (g, w, h) => {
    roundRect(g, 4, 4, w - 8, h - 8, 44);
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "rgba(38, 84, 70, .96)");
    bg.addColorStop(1, "rgba(9, 30, 24, .97)");
    g.fillStyle = bg; g.fill();
    // a glassy top edge and a soft sheen
    const sheen = g.createLinearGradient(0, 0, w * 0.7, h);
    sheen.addColorStop(0, "rgba(255,255,255,.16)"); sheen.addColorStop(0.45, "rgba(255,255,255,0)");
    g.fillStyle = sheen; g.fill();
    g.lineWidth = 3; g.strokeStyle = "rgba(255,240,205,.42)"; g.stroke();
    const ic = icons[key];
    if (ic) {
      const n = parseInt(ic.h, 16);
      const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
      g.save(); g.translate(w / 2 - 48, 46); g.scale(4, 4);
      g.fillStyle = lum < 0.3 ? "#f4f2ee" : "#" + ic.h;
      g.fill(new Path2D(ic.p)); g.restore();
    }
    g.fillStyle = "#f4f2ee"; g.font = '600 25px Bricolage, sans-serif'; g.textAlign = "center";
    g.fillText(label, w / 2, h - 40);
  }).tex;
}

function labelTex(text: string) {
  return canvasTexture(512, 64, (g, w) => {
    g.fillStyle = "#ffc65c"; g.font = '600 30px Bricolage, sans-serif'; g.textAlign = "center";
    g.fillText(text, w / 2, 42);
  }).tex;
}

const rnd = (() => { let s = 99; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
const SCATTER = TILES.map(() => new THREE.Vector3((rnd() - 0.5) * 26, (rnd() - 0.5) * 16, -14 - rnd() * 18));
const SPIN = TILES.map(() => new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6));
// even spread over a sphere
const SPHERE = TILES.map((_, i) => {
  const y = 1 - ((i + 0.5) / N) * 2, r = Math.sqrt(1 - y * y), t = i * Math.PI * (3 - Math.sqrt(5));
  return new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r);
});

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function Tiles({ progress, spin, phone }: { progress: React.RefObject<number>; spin: React.RefObject<number>; phone: boolean }) {
  const { viewport } = useThree();
  const tex = useMemo(() => TILES.map((t) => tileTex(t.key, t.label)), []);
  const labels = useMemo(() => GROUPS.map(([name]) => labelTex(name)), []);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const heads = useRef<(THREE.Mesh | null)[]>([]);
  const ball = useRef(new THREE.Euler());
  const hover = useRef(-1);
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), qs: new THREE.Quaternion(), m: new THREE.Matrix4(), up: new THREE.Vector3(0, 1, 0), o: new THREE.Vector3() }), []);

  const size = phone ? 0.5 : 0.95;
  const R = phone ? 2.1 : 3.3;

  // shelf positions: columns on a wide screen, rows on a phone
  const shelf = useMemo(() => {
    const gap = size * 1.12;
    return TILES.map((t) => {
      if (phone) {
        const rowY = 3.5 - t.g * (gap + 0.42);
        const count = GROUPS[t.g][1].length;
        return new THREE.Vector3((t.slot - (count - 1) / 2) * gap, rowY, 0);
      }
      const colX = (t.g - (GROUPS.length - 1) / 2) * (gap * 1.55);
      return new THREE.Vector3(colX, 2.2 - t.slot * gap, 0);
    });
  }, [phone, size]);
  const headPos = useMemo(() => GROUPS.map((_, g) => phone
    ? new THREE.Vector3(0, 3.5 - g * (size * 1.12 + 0.42) + size * 0.66, 0)
    : new THREE.Vector3((g - (GROUPS.length - 1) / 2) * (size * 1.12 * 1.55), 2.2 + size * 0.85, 0)), [phone, size]);

  const rack = useRef<THREE.Group>(null);
  useFrame((s, dt) => {
    const p = progress.current!;
    const gather = smooth(0.02, 0.34, p);
    const shelve = smooth(0.62, 0.86, p);
    // the ball keeps turning; dragging and fast scrolling add to it
    ball.current.y += dt * (0.18 + spin.current!) * (1 - shelve);
    ball.current.x = Math.sin(s.clock.elapsedTime * 0.2) * 0.25 * (1 - shelve);
    spin.current! *= 0.94;
    const t = s.clock.elapsedTime;
    TILES.forEach((_, i) => {
      const m = meshes.current[i];
      if (!m) return;
      // 1 → 2: from the scatter onto the sphere, each tile a beat after the last
      const g = smooth(0, 1, gather * 1.6 - (i / N) * 0.6);
      tmp.o.copy(SPHERE[i]).multiplyScalar(R).applyEuler(ball.current);
      tmp.p.copy(SCATTER[i]).lerp(tmp.o, g);
      // 2 → 3: onto the shelves
      tmp.p.lerp(shelf[i], shelve);
      // a gentle float while on the shelves
      tmp.p.y += Math.sin(t * 1.2 + i) * 0.04 * shelve;
      m.position.copy(tmp.p);
      // facing: tumbling, then outward from the sphere, then square to the camera
      tmp.qs.setFromEuler(SPIN[i]);
      tmp.m.lookAt(tmp.o.clone().multiplyScalar(2), tmp.o, tmp.up);
      tmp.q.setFromRotationMatrix(tmp.m);
      tmp.qs.slerp(tmp.q, g);
      tmp.qs.slerp(new THREE.Quaternion(), shelve);
      m.quaternion.copy(tmp.qs);
      const big = hover.current === i ? 1.22 : 1;
      m.scale.setScalar(THREE.MathUtils.lerp(m.scale.x, big, 0.18));
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = g * (hover.current >= 0 && hover.current !== i ? 0.55 : 1);
    });
    // the sphere sits to the right of the title; the shelves use the whole width
    rack.current!.position.x = phone ? 0 : viewport.width * 0.08 * (1 - shelve);
    heads.current.forEach((h) => { if (h) (h.material as THREE.MeshBasicMaterial).opacity = shelve; });
  });

  const over = (i: number) => (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); hover.current = i; sfx.hover(); };
  const out = () => { hover.current = -1; };

  return (
    <group ref={rack} position={[phone ? 0 : viewport.width * 0.08, phone ? -0.5 : -0.3, 0]}>
      {TILES.map((t, i) => (
        <mesh key={t.key} ref={(el) => { meshes.current[i] = el; }} onPointerOver={over(i)} onPointerOut={out}>
          <planeGeometry args={[size, size]} />
          <meshBasicMaterial map={tex[i]} transparent side={THREE.DoubleSide} toneMapped={false} depthWrite={false} opacity={0} />
        </mesh>
      ))}
      {GROUPS.map(([name], g) => (
        <mesh key={name} ref={(el) => { heads.current[g] = el; }} position={headPos[g]}>
          <planeGeometry args={[size * 1.9, size * 0.24]} />
          <meshBasicMaterial map={labels[g]} transparent toneMapped={false} depthWrite={false} opacity={0} />
        </mesh>
      ))}
    </group>
  );
}

/** Faint motes drifting behind everything, so the dark has some depth. */
function Motes({ count }: { count: number }) {
  const pts = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(), a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) a.set([(rnd() - 0.5) * 30, (rnd() - 0.5) * 18, -6 - rnd() * 14], i * 3);
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    return g;
  }, [count]);
  useFrame((_, dt) => { pts.current!.rotation.y += dt * 0.01; });
  return (
    <points ref={pts} geometry={geo}>
      <pointsMaterial size={0.05} color="#ffcf8a" transparent opacity={0.5} depthWrite={false} sizeAttenuation />
    </points>
  );
}

/** Whipping the sphere round sends a wave through the liquid over it. */
function Stir({ spin, state }: { spin: React.RefObject<number>; state: React.RefObject<LiquidState> }) {
  const out = useRef(state);
  useFrame(() => { const s = out.current.current!; s.wave += (Math.min(1, spin.current! * 0.4) - s.wave) * 0.08; });
  return null;
}

export default function ToolSphere({ active, progress, phone }: { active: boolean; progress: React.RefObject<number>; phone: boolean }) {
  const spin = useRef(0);
  const drag = useRef<number | null>(null);
  const liquid = useRef<LiquidState>({ wave: 0, fade: 0 });
  const [ready, setReady] = useState(false);
  useEffect(() => { Promise.all([document.fonts.load('600 25px Bricolage'), document.fonts.load('600 30px Bricolage')]).then(() => setReady(true), () => setReady(true)); }, []);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => { spin.current = Math.min(3, spin.current + Math.abs(window.scrollY - last) * 0.002); last = window.scrollY; };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className="stack-canvas"
      onPointerDown={(e) => { drag.current = e.clientX; }}
      onPointerMove={(e) => { if (drag.current !== null) { spin.current = Math.min(4, Math.abs(e.clientX - drag.current) * 0.02); drag.current = e.clientX; } }}
      onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      <Canvas frameloop={active ? "always" : "never"} dpr={phone ? [1, 1.4] : [1, 1.75]} camera={{ position: [0, 0, 12], fov: 38 }} gl={{ alpha: true, antialias: false }}>
        <Motes count={phone ? 160 : 360} />
        {ready && <Tiles progress={progress} spin={spin} phone={phone} />}
        <Stir spin={spin} state={liquid} />
        <LiquidPass state={liquid} />
      </Canvas>
    </div>
  );
}
