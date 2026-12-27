"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import Tick from "./Tick";
import { lull } from "@/lib/pace";
import LiquidPass, { type LiquidState } from "./LiquidPass";
import type { Chapter } from "@/data/chapters";
import bulbs from "@/data/bulbs.json";

/**
 * An old storybook, taken down from the shop. It is lit and shadowed for real. Each leaf bends
 * as it turns, the words are written in by a quill, each chapter's picture stands up off the
 * page as a paper cut-out, and the last word of a chapter jumps across to start the next one.
 * When the story ends the book goes back on the shelf. All of it follows the scroll.
 */
const W = 1.42, H = 1.96, SEG = 26;
const INK = "#3a1a14", RED = "#8e1d24";

/* ---------- the pages: printed beforehand by tools/book, so there is nothing to draw while you scroll ---------- */

type Draw = (g: CanvasRenderingContext2D) => void;
function rng(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const serif = (g: CanvasRenderingContext2D, px: number, italic = false) => { g.font = `${italic ? "italic " : ""}400 ${px}px "Bodoni", serif`; };
function page(draw: Draw, w: number, h: number) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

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

const DESK = "/shop/desk.webp";
type Prints = Record<string, THREE.Texture>;
const PRINTS: Prints = {};
const SHEETS = ["cover", "back", "spine", "edges", "feather", "endL", "endR", "left", "right", "title", "last", "text0", "text1", "text2", "plate0", "plate1", "plate2", "word0", "word1", "word2", "word3"];
/** Fetched and decoded off the main thread, then kept for the next visit. */
async function sheet(k: string, phone = false) {
  if (PRINTS[k]) return PRINTS[k];
  const blob = await fetch(k[0] === "/" ? k : `/shop/book/${k}.webp`).then((r) => r.blob());
  const how: ImageBitmapOptions = { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" };
  let pic = await createImageBitmap(blob, how);
  // a phone shows a page about 650 pixels wide, so it doesn't need to hold them all at full size
  if (phone && !k.startsWith("shelf") && pic.width > 800) { const small = await createImageBitmap(blob, { ...how, resizeWidth: Math.round(pic.width * 0.86), resizeHeight: Math.round(pic.height * 0.86), resizeQuality: "high" }).catch(() => null); if (small) { pic.close(); pic = small; } }
  const t = new THREE.Texture(pic as unknown as HTMLImageElement);
  t.wrapS = THREE.RepeatWrapping; // the backs of the leaves are mirrored, and wrapping is fixed at upload
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  return (PRINTS[k] = t);
}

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

/** How much of the shelf each picture shows, in the book's own units: the tall one is for phones. */
const FRAME = { wide: [5.8, 3.4], tall: [3, 6.4] };

/**
 * The shelf it goes back to: the books I'd recommend with my own projects in between, a camera, a lamp.
 * It's modelled and lit beforehand (tools/book/shelf.py), so here it is two halves of one picture that
 * slide in and leave a gap the width of the book.
 */
function Shelf({ on, view, phone }: { on: React.RefObject<number>; view: THREE.Texture; phone: boolean }) {
  const root = useRef<THREE.Group>(null), halves = useRef<(THREE.Group | null)[]>([]), lights = useRef<(THREE.BufferGeometry | null)[]>([]), [w, h] = FRAME[phone ? "tall" : "wide"];
  const sides = useMemo(() => [0, 1].map((i) => { const g = new THREE.PlaneGeometry(w / 2, h), uv = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) / 2 + i / 2); g.translate(((i ? 1 : -1) * w) / 4, 0, 0); return g; }), [w, h]);
  // the bulbs are part of the picture; these are the halos that breathe over them
  const strings = useMemo(() => [0, 1].map((i) => {
    const at = bulbs[phone ? "tall" : "wide"].filter(([x]) => (x >= 0.5 ? 1 : 0) === i), g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(at.flatMap(([x, y]) => [(x - 0.5) * w, (0.5 - y) * h, 0.01]), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(at.length * 3), 3)); return g;
  }), [w, h, phone]);
  const halo = useMemo(() => page((g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,196,120,.9)"); r.addColorStop(0.3, "rgba(255,160,74,.34)"); r.addColorStop(0.62, "rgba(255,136,50,.1)"); r.addColorStop(1, "rgba(255,120,40,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }, 128, 128), []);
  useEffect(() => () => { [...sides, ...strings].forEach((g) => g.dispose()); halo.dispose(); }, [sides, strings, halo]);
  useFrame((s) => {
    const k = on.current!, g = root.current!, t = s.clock.elapsedTime; g.visible = k > 0.001; if (!g.visible) return;
    halves.current.forEach((m, i) => { if (m) m.position.x = (i ? 1 : -1) * (1 - ease(clamp(k * 1.35))) * (w / 2) * 1.05; });
    lights.current.forEach((p, i) => {
      if (!p) return; const c = p.attributes.color as THREE.BufferAttribute;
      for (let n = 0; n < c.count; n++) { const q = (0.52 + 0.3 * Math.sin(t * (0.7 + (n % 5) * 0.23) + n * 2.4 + i) + 0.18 * Math.sin(t * 2.1 + n * 5.1)) * clamp(k * 2 - 0.6) * 1.5; c.setXYZ(n, q, q, q); }
      c.needsUpdate = true;
    });
  });
  return (
    <group ref={root} position={[0, 0, 0.3]}>
      <mesh position={[0, 0, -0.02]}><planeGeometry args={[w * 2.4, 9]} /><meshBasicMaterial color="#14070a" toneMapped={false} /></mesh>
      {sides.map((g, i) => (
        <group key={i} ref={(el) => { halves.current[i] = el; }}>
          <mesh geometry={g}><meshBasicMaterial map={view} toneMapped={false} /></mesh>
          <points><primitive ref={(el: THREE.BufferGeometry | null) => { lights.current[i] = el; }} object={strings[i]} attach="geometry" /><pointsMaterial map={halo} size={0.62} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></points>
        </group>
      ))}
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
  const { size, gl, scene, camera } = useThree();
  // have the shaders ready before the section arrives, not on the frame it does
  useEffect(() => { gl.compileAsync(scene, camera).catch(() => {}); }, [gl, scene, camera]);
  const book = useRef<THREE.Group>(null), turnTable = useRef<THREE.Group>(null), table = useRef<THREE.Mesh>(null), pen = useRef<THREE.Mesh>(null), jumpers = useRef<(THREE.Mesh | null)[]>([]), sun = useRef<THREE.DirectionalLight>(null);
  const eased = useRef(0), out = useRef(state), up = useRef([0, 0, 0]), shelfOn = useRef(0);
  const blocks = useRef<(THREE.Mesh | null)[]>([]), spine = useRef<THREE.Mesh>(null), spineFace = useRef<THREE.Mesh>(null), ribbon = useRef<THREE.Mesh>(null);
  const colours = useMemo(() => [DESK, ...chapters.map((c) => c.cutout)].map((k) => prints[k]), [prints, chapters]);

  /** Six leaves: board, title, three chapters, board. Each has a front and a back. */
  const leaves = useMemo(() => {
    const plain = (t: THREE.Texture, side: THREE.Side, hard = false) => ({ m: new THREE.MeshStandardMaterial({ map: t, bumpMap: hard ? t : null, bumpScale: hard ? 2.2 : 0, roughness: hard ? 0.42 : 0.92, metalness: hard ? 0.18 : 0, side }), ink: null as { value: number } | null });
    const flip = (t: THREE.Texture) => { t.repeat.x = -1; return t; }, k = prints;
    const inked = (n: string, back = false) => inkable(back ? flip(k.right) : k.left, back ? flip(k[n]) : k[n], back ? THREE.BackSide : THREE.FrontSide);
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

  const odd = useRef(false), shown = useRef(0);
  // until there is a real frame, and again if the phone takes the context back, a still of the book is what you see
  useEffect(() => { const cv = gl.domElement, gone = () => { shown.current = 0; cv.closest(".bk-stage")?.classList.remove("is-inked"); }; cv.addEventListener("webglcontextlost", gone); return () => { gone(); cv.removeEventListener("webglcontextlost", gone); }; }, [gl]);
  useFrame((s, dt) => {
    if (++shown.current === 3) s.gl.domElement.closest(".bk-stage")?.classList.add("is-inked");
    // a shadow can be a frame old on a phone; drawing it is half the work
    if (phone) { s.gl.shadowMap.autoUpdate = false; if ((odd.current = !odd.current)) s.gl.shadowMap.needsUpdate = true; }
    const was = eased.current, sheets = bound.current;
    // however hard the page is flicked, a leaf takes its time going over
    const want = progress.current! - was, most = (dt * (Math.abs(want) > 0.24 ? 0.85 : 0.52)) / (LEAVES + 2.15);
    eased.current += Math.max(-most, Math.min(most, want * (1 - Math.exp(-dt * 5))));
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
      <directionalLight ref={sun} position={[-2.4, 2.1, 3.3]} intensity={3.1} color="#ffd9a2" castShadow shadow-mapSize={phone ? [512, 512] : [1024, 1024]} shadow-bias={-0.0012} shadow-normalBias={0.012} shadow-radius={5} shadow-camera-left={-2.6} shadow-camera-right={2.6} shadow-camera-top={2.2} shadow-camera-bottom={-2.2} shadow-camera-near={1} shadow-camera-far={9} />
      <mesh ref={table} position={[0, 0, -0.012]} scale={phone ? 1.05 : 1.32}><planeGeometry args={[6.4, 4]} /><meshBasicMaterial map={colours[0]} toneMapped={false} /></mesh>
      <mesh position={[0, 0, -0.008]} receiveShadow><planeGeometry args={[9, 6]} /><shadowMaterial opacity={0.62} color="#120402" /></mesh>
      <Shelf on={shelfOn} view={prints[phone ? "shelf-tall" : "shelf-wide"]} phone={phone} />
      <group ref={turnTable}><group ref={book} position={[-W / 2, 0, 0]}>
        {[1, -1].map((k, i) => (
          <mesh key={k} ref={(el) => { blocks.current[i] = el; }} position={[(k * W) / 2 - k * 0.012, 0, 0]} castShadow receiveShadow><boxGeometry args={[W - 0.024, H - 0.012, 1]} /><meshStandardMaterial map={edges} roughness={0.8} /></mesh>
        ))}
        <mesh ref={spine} castShadow><boxGeometry args={[0.07, H * 1.035, 1]} /><meshStandardMaterial color="#cc2f1c" roughness={0.42} /></mesh>
        <mesh ref={spineFace} position={[0.037, 0, 0]} rotation-y={Math.PI / 2}><planeGeometry args={[THICK + 0.024, H * 1.035]} /><meshStandardMaterial map={back} roughness={0.4} /></mesh>
        <mesh ref={ribbon} position={[0.2, -H / 2 - 0.1, 0.1]} rotation-z={0.05} castShadow><planeGeometry args={[0.05, 0.34]} /><meshStandardMaterial color="#e0a030" side={THREE.DoubleSide} /></mesh>
        {geos.map((g, i) => (
          <group key={i} scale={i === 0 || i === LEAVES - 1 ? [1.035, 1.035, 1] : 1}>
            <mesh geometry={g} material={leaves[i][0].m} castShadow receiveShadow />
            <mesh geometry={g} material={leaves[i][1].m} receiveShadow />
          </group>
        ))}
        {chapters.map((c, i) => <PopUp key={c.no} tex={colours[1 + i]} kind={i} up={up} w={[0.52, 0.94, 0.92][i]} seat={[-W * 0.52, -0.42, THICK * [0.25, 0.5, 0.75][i] + 0.03]} />)}
        {words.map((t, i) => <mesh key={i} ref={(el) => { jumpers.current[i] = el; }} visible={false}><planeGeometry args={[0.56, 0.184]} /><meshBasicMaterial map={t} transparent depthWrite={false} toneMapped={false} /></mesh>)}
        <mesh ref={pen} scale={0}><planeGeometry args={[0.95, 0.95]} onUpdate={(g) => g.translate(0.44, 0.44, 0)} /><meshStandardMaterial map={feather} transparent alphaTest={0.08} side={THREE.DoubleSide} roughness={0.9} /></mesh>
      </group></group>
      <Dust n={phone ? 60 : 130} />
    </group>
  );
}

/** Hands the printed sheets to the graphics card one per frame, then opens the shop. */
function Press({ chapters, ...rest }: Omit<Parameters<typeof Book>[0], "prints">) {
  const gl = useThree((s) => s.gl), [done, setDone] = useState(false);
  useEffect(() => {
    let off = false;
    (async () => {
      const all = [...SHEETS, rest.phone ? "shelf-tall" : "shelf-wide", DESK, ...chapters.map((c) => c.cutout)];
      // a few at a time, and handed over between flicks of the thumb rather than during one
      for (let i = 0; i < all.length; i += 4) for (const map of await Promise.all(all.slice(i, i + 4).map((k) => sheet(k, rest.phone)))) { await lull(140); if (off) return; gl.initTexture(map); }
      setDone(true);
    })().catch(() => { /* offline: the words are still in the page for readers that need them */ });
    return () => { off = true; };
  }, [gl, rest.phone, chapters]);
  return done ? <Book prints={PRINTS} chapters={chapters} {...rest} /> : null;
}

export default function BookScene({ live, phone, progress, chapters }: { live: boolean; phone: boolean; progress: React.RefObject<number>; chapters: Chapter[] }) {
  const state = useRef<LiquidState>({ wave: 0, fade: 0 });
  const [type, setType] = useState(false);
  useEffect(() => { let off = false; const go = () => { if (!off) setType(true); }; Promise.all([document.fonts.load('40px "Bodoni Text"'), document.fonts.load('italic 40px "Bodoni Text"'), document.fonts.load('40px "Bodoni"'), document.fonts.load('italic 40px "Bodoni"')]).then(go, go); return () => { off = true; }; }, []);
  return (
    <Canvas shadows={phone ? "basic" : "percentage"} frameloop={live ? "demand" : "never"} dpr={1} camera={{ fov: 27, position: [0, -1.6, 6], near: 0.1, far: 30 }} gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }} onCreated={({ gl }) => { gl.debug.checkShaderErrors = false; }}>
      <color attach="background" args={["#170a05"]} />
      <Tick live={live} millions={phone ? 1.05 : 1.5} most={phone ? 2 : 1.4} least={phone ? 1.7 : 0} rest={24} roll={30} />
      <ambientLight intensity={1.6} color="#ffe2b8" />
      <Suspense fallback={null}>{type && <Press progress={progress} chapters={chapters} phone={phone} state={state} />}</Suspense>
      <LiquidPass state={state} glow={0} vignette={0.55} />
    </Canvas>
  );
}
