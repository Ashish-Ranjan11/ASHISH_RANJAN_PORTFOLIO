"use client";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { PROJECTS } from "@/data/projects";
import { DEEP } from "@/data/deep";
import { fontsReady } from "@/lib/texture";
import { sfx } from "@/lib/audio";

/**
 * Landing: the name is ~50k particles that scatter around the cursor and re-form,
 * in front of a tilted cylinder of real project screens. Scrolling streams it all into depth.
 */
const NAME_W = 15.5;

function nameGeometry() {
  const cw = 1800, ch = 820;
  const c = document.createElement("canvas"); c.width = cw; c.height = ch;
  const g = c.getContext("2d")! as CanvasRenderingContext2D & { fontStretch?: string };
  g.fillStyle = "#fff";
  g.font = 'italic 400 380px "Instrument Serif"';
  g.fillText("Ashish", 40, 330);
  g.fontStretch = "ultra-expanded";
  let s = 400; g.font = `900 ${s}px Archivo`;
  const m = g.measureText("RANJAN").width; s *= (cw - 60) / m; g.font = `900 ${s}px Archivo`;
  g.fillText("RANJAN", 26, 330 + s * 0.92);
  const d = g.getImageData(0, 0, cw, ch).data;
  const pos: number[] = [], start: number[] = [], rnd: number[] = [], tint: number[] = [];
  let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const H = NAME_W * (ch / cw);
  for (let y = 0; y < ch; y += 3) for (let x = 0; x < cw; x += 3) {
    if (d[(y * cw + x) * 4 + 3] < 128) continue;
    const px = (x / cw - 0.5) * NAME_W, py = (0.5 - y / ch) * H;
    pos.push(px, py, 0);
    const a = r() * Math.PI * 2, rad = 8 + r() * 14;
    start.push(Math.cos(a) * rad, Math.sin(a) * rad * 0.6, -10 - r() * 30);
    rnd.push(r());
    tint.push(y < ch * 0.46 ? 1 : 0); // serif line vs grotesque line
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("aStart", new THREE.Float32BufferAttribute(start, 3));
  geo.setAttribute("aRand", new THREE.Float32BufferAttribute(rnd, 1));
  geo.setAttribute("aTint", new THREE.Float32BufferAttribute(tint, 1));
  return geo;
}

const VERT = /* glsl */ `
attribute vec3 aStart; attribute float aRand; attribute float aTint;
uniform vec2 uMouse; uniform float uRad; uniform float uTime; uniform float uIntro; uniform float uScroll; uniform float uPx;
varying vec3 vCol; varying float vA;
vec3 hash3(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453)*2.-1.; }
void main(){
  float t = clamp(uIntro * 1.6 - aRand * .6, 0., 1.);
  t = t*t*(3.-2.*t);
  vec3 p = mix(aStart, position, t);
  // cursor: blow particles apart, they spring back as it leaves
  vec2 dl = p.xy - uMouse; float d = length(dl);
  float f = 1. - smoothstep(0., uRad, d);
  vec3 jitter = hash3(position * 3.1 + floor(uTime * 2.));
  p.xy += normalize(dl + 1e-4) * f * (0.9 + aRand * 1.6);
  p += jitter * f * .5;
  p.z += f * (1.5 + aRand * 3.5);
  // idle shimmer
  p.y += sin(uTime * 1.4 + position.x * 1.3 + aRand * 6.) * .025;
  // genie: everything streams back into depth on scroll
  p.z -= uScroll * (14. + aRand * 40.);
  p.xy *= 1. + uScroll * (.4 + aRand * .6);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uPx * (1. + f * 1.4) / -mv.z;
  vec3 cream = vec3(.95,.93,.88), lime = vec3(.83,1.,.23), pink = vec3(1.,.24,.6), blue = vec3(.35,.45,1.);
  vec3 base = mix(cream, lime, aTint);
  vCol = mix(base, mix(pink, blue, aRand), f);
  vA = t * (1. - uScroll * .9);
}`;
const FRAG = /* glsl */ `
varying vec3 vCol; varying float vA;
void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(vCol, vA * (1. - smoothstep(.4, .5, d))); }`;

function Name({ intro, scroll }: { intro: MutableRefObject<number>; scroll: MutableRefObject<number> }) {
  const geo = useMemo(() => nameGeometry(), []);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const u = useMemo(() => ({ uMouse: { value: new THREE.Vector2(99, 99) }, uRad: { value: 1.1 }, uTime: { value: 0 }, uIntro: { value: 0 }, uScroll: { value: 0 }, uPx: { value: 40 } }), []);
  const target = useMemo(() => new THREE.Vector2(99, 99), []);
  const last = useRef(new THREE.Vector2()), lastSfx = useRef(0);
  const pts = useRef<THREE.Points>(null);
  useFrame(({ pointer, viewport, clock }, dt) => {
    const m = mat.current; if (!m) return;
    const vp = viewport.getCurrentViewport(undefined, new THREE.Vector3(0, 0, 0));
    // portrait phones: shrink the name to fit the width (landscape/desktop stays at 1)
    const k = vp.aspect < 1 ? Math.min(1, (vp.width * 0.94) / NAME_W) : 1;
    if (pts.current) pts.current.scale.setScalar(k);
    m.uniforms.uPx.value = 40 * Math.max(0.5, k);
    target.set((pointer.x * vp.width) / 2 / k, (pointer.y * vp.height) / 2 / k);
    const speed = target.distanceTo(last.current) / Math.max(dt, 1e-3);
    last.current.copy(target);
    m.uniforms.uMouse.value.lerp(target, 0.25);
    m.uniforms.uRad.value = THREE.MathUtils.lerp(m.uniforms.uRad.value, 0.9 + Math.min(speed * 0.04, 1.2), 0.1);
    m.uniforms.uTime.value = clock.elapsedTime;
    m.uniforms.uIntro.value = intro.current;
    m.uniforms.uScroll.value = scroll.current;
    const now = performance.now();
    if (speed > 6 && now - lastSfx.current > 160) { sfx.drip(); lastSfx.current = now; }
  });
  return (
    <points ref={pts} geometry={geo} position={[0, 0.3, 0]} frustumCulled={false}>
      <shaderMaterial ref={mat} vertexShader={VERT} fragmentShader={FRAG} uniforms={u} transparent depthWrite={false} />
    </points>
  );
}

function Panel({ src, i, n, R }: { src: string; i: number; n: number; R: number }) {
  const raw = useLoader(THREE.TextureLoader, src);
  const tex = useMemo(() => { const t = raw.clone(); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }, [raw]);
  const geo = useMemo(() => {
    const seg = (Math.PI * 2) / n, gap = 0.06;
    return new THREE.CylinderGeometry(R, R, 4.4, 24, 1, true, i * seg + gap / 2, seg - gap);
  }, [i, n, R]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial map={tex} side={THREE.DoubleSide} color="#6c6c86" toneMapped={false} transparent opacity={0.7} />
    </mesh>
  );
}

function Cylinder({ scroll }: { scroll: MutableRefObject<number> }) {
  const g = useRef<THREE.Group>(null);
  const R = 10.5;
  useFrame(({ pointer, viewport }, dt) => {
    if (!g.current) return;
    const vp = viewport.getCurrentViewport(undefined, new THREE.Vector3(0, 0, 0));
    g.current.scale.setScalar(vp.aspect < 1 ? Math.min(1, (vp.width * 0.94) / NAME_W) : 1);
    g.current.rotation.y += dt * (0.06 + scroll.current * 0.8);
    g.current.rotation.x = THREE.MathUtils.lerp(g.current.rotation.x, 0.2 + pointer.y * 0.06, 0.05);
    g.current.position.z = -17 - scroll.current * 22;
  });
  return (
    <group ref={g} position={[0, -0.6, -17]} rotation={[0.2, 0, -0.12]}>
      {PROJECTS.map((p, i) => <Panel key={p.id} src={DEEP[p.id]?.alt.src ?? p.image} i={i} n={PROJECTS.length} R={R} />)}
    </group>
  );
}

export default function HeroScene({ active, scroll }: { active: boolean; scroll: MutableRefObject<number> }) {
  const [ready, setReady] = useState(false);
  const intro = useRef(0);
  useEffect(() => { fontsReady().then(() => setReady(true)); }, []);
  useEffect(() => {
    if (!active) return;
    const t0 = performance.now();
    let raf = 0;
    const loop = () => { intro.current = Math.min(1, (performance.now() - t0) / 2400); if (intro.current < 1) raf = requestAnimationFrame(loop); };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [active]);
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 14], fov: 40 }} gl={{ antialias: false, alpha: true }}>
      <fog attach="fog" args={["#07071a", 18, 48]} />
      {ready && <Cylinder scroll={scroll} />}
      {ready && <Name intro={intro} scroll={scroll} />}
    </Canvas>
  );
}
