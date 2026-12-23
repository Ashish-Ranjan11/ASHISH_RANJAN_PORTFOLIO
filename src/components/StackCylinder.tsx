"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import ICONS from "@/data/icons.json";
import { STACK } from "@/data/projects";
import { canvasTexture, fontsReady, roundRect } from "@/lib/texture";
import { sfx } from "@/lib/audio";

/**
 * The desktop stack: two rings of tool tiles spinning in opposite directions. Lives in its
 * own module so three.js is only downloaded where it's actually shown.
 */
const icons = ICONS as Record<string, { t: string; p: string; h: string }>;

// fixed slices, so the rings don't rebuild their textures every time the page re-renders
const HALF = Math.ceil(STACK.length / 2);
const TOP_ROW = STACK.slice(0, HALF);
const BOTTOM_ROW = STACK.slice(HALF);

function tileTex(key: string, label: string) {
  return canvasTexture(320, 400, (g, w, h) => {
    roundRect(g, 6, 6, w - 12, h - 12, 34);
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, "rgba(24,22,30,.96)"); grd.addColorStop(1, "rgba(12,11,16,.96)");
    g.fillStyle = grd; g.fill();
    g.lineWidth = 2; g.strokeStyle = "rgba(241,236,225,.25)"; g.stroke();
    const ic = icons[key];
    if (ic) {
      const hex = ic.h;
      const r = parseInt(hex.slice(0, 2), 16), gg = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
      const lum = (0.299 * r + 0.587 * gg + 0.114 * b) / 255;
      g.save(); g.translate(w / 2 - 84, 70); g.scale(7, 7);
      g.fillStyle = lum < 0.3 ? "#f2efe8" : "#" + hex;
      g.fill(new Path2D(ic.p)); g.restore();
    }
    g.fillStyle = "#f2efe8"; g.font = '700 30px "JetBrains Mono"'; g.textAlign = "center";
    g.fillText(label, w / 2, h - 52);
  }).tex;
}

function Ring({ items, y, dir, radius, speed }: { items: typeof STACK; y: number; dir: 1 | -1; radius: number; speed: { current: number } }) {
  const grp = useRef<THREE.Group>(null);
  const texes = useMemo(() => items.map((s) => tileTex(s.key, s.label)), [items]);
  const [hov, setHov] = useState(-1);
  useFrame((_, dt) => { grp.current!.rotation.y += dir * dt * (0.12 + speed.current); });
  return (
    <group ref={grp} position={[0, y, 0]}>
      {items.map((s, i) => {
        const a = (i / items.length) * Math.PI * 2;
        return (
          <mesh
            key={s.key}
            position={[Math.sin(a) * radius, 0, Math.cos(a) * radius]}
            rotation={[0, a, 0]}
            scale={hov === i ? 1.15 : 1}
            onPointerOver={(e) => { e.stopPropagation(); setHov(i); sfx.hover(); }}
            onPointerOut={() => setHov(-1)}
          >
            <planeGeometry args={[1.6, 2]} />
            <meshBasicMaterial map={texes[i]} transparent side={THREE.DoubleSide} toneMapped={false} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
}

export default function StackCylinder({ active }: { active: boolean }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { fontsReady().then(() => setReady(true)); }, []);
  const speed = useRef(0);
  const drag = useRef<{ x: number } | null>(null);
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => { speed.current = Math.min(2.5, speed.current + Math.abs(window.scrollY - lastY) * 0.002); lastY = window.scrollY; };
    const decay = setInterval(() => { speed.current *= 0.9; }, 50);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); clearInterval(decay); };
  }, []);
  return (
    <div
      className="stack-canvas"
      onPointerDown={(e) => { drag.current = { x: e.clientX }; }}
      onPointerMove={(e) => { if (drag.current) { speed.current = Math.min(3, Math.abs(e.clientX - drag.current.x) * 0.01); drag.current.x = e.clientX; } }}
      onPointerUp={() => { drag.current = null; }}
    >
      <Canvas frameloop={active ? "always" : "never"} dpr={[1, 1.5]} camera={{ position: [0, 0.4, 17], fov: 36 }}>
        <group rotation={[0.22, 0, -0.14]} position={[1.2, -0.8, 0]}>
          {ready && <Ring items={TOP_ROW} y={1.25} dir={1} radius={5.2} speed={speed} />}
          {ready && <Ring items={BOTTOM_ROW} y={-1.25} dir={-1} radius={5.2} speed={speed} />}
        </group>
      </Canvas>
    </div>
  );
}
