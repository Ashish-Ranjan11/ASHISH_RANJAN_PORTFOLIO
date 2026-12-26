"use client";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import Tick from "./Tick";
import { FACE_H, FACE_SCALE, FACE_W, CTA_FROM, LINKS, drawFront, drawStrap, loadFaceAssets } from "@/lib/badgeFace";
import { sfx } from "@/lib/audio";

// card, in world units (camera sees roughly 2.8 x 4.2 at z = 0)
const CARD_W = 1.5;
const CARD_H = 2.4;
const CARD_D = 0.05;
const CARD_R = 0.17;

// lanyard
const LINKS_N = 12;
const SEG = 0.145;
const CLIP = 0.26; // strap end to the top edge of the card
const STRAP_W = 0.12;
const STRAP_TILE = STRAP_W * 8; // the print tile is 1:8
const SAMPLES = 48;
const ANCHOR_Y = 2.55; // just above the top of the frame

// physics, fixed 60 Hz
const DT = 1 / 60;
const GRAVITY = 30;
const DAMPING = 0.991;
const ITERATIONS = 10;
const CARD_INV_MASS = 0.18;
const DROP_HEIGHT = 3.4;

type Faces = { front: THREE.CanvasTexture; strap: THREE.CanvasTexture };

type Grab = { t: number; z: number; x: number; y: number; moved: number; at: number; write: boolean };

function createSim() {
  const count = LINKS_N + 2; // strap points, then the card's top and bottom
  const p = Array.from({ length: count }, () => new THREE.Vector3());
  const q = Array.from({ length: count }, () => new THREE.Vector3());

  // strap geometry: two vertices per sample, rewritten every frame
  const geo = new THREE.BufferGeometry();
  const index: number[] = [];
  for (let s = 0; s < SAMPLES - 1; s++) {
    const a = s * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const attr = (size: number) => new THREE.BufferAttribute(new Float32Array(SAMPLES * 2 * size), size).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("position", attr(3));
  geo.setAttribute("normal", attr(3));
  geo.setAttribute("uv", attr(2));
  geo.setIndex(index);

  return {
    p, q,
    inv: p.map((_, i) => (i === 0 ? 0 : i >= LINKS_N ? CARD_INV_MASS : 1)),
    rest: p.map((_, i) => (i === LINKS_N - 1 ? CLIP : i === LINKS_N ? CARD_H : SEG)),
    anchor: new THREE.Vector3(0, ANCHOR_Y, 0),
    anchorVel: 0,
    dropping: false,
    started: false,
    yaw: 0, yawVel: 0, yawTarget: 0,
    time: 0, acc: 0,
    grab: null as Grab | null,
    pane: null as HTMLElement | null, // the frosted sheet under the canvas
    pointer: new THREE.Vector2(),
    target: new THREE.Vector3(),
    geo,
    ctrl: Array.from({ length: LINKS_N }, () => new THREE.Vector3()),
    line: Array.from({ length: SAMPLES }, () => new THREE.Vector3()),
  };
}
type Sim = ReturnType<typeof createSim>;

// scratch objects, so a frame allocates nothing
const _d = new THREE.Vector3();
const _t = new THREE.Vector3();
const _up = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _x = new THREE.Vector3();
const _z = new THREE.Vector3();
const _side = new THREE.Vector3();
const _n = new THREE.Vector3();
const _ring = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _ray = new THREE.Raycaster();
const _plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const Z = new THREE.Vector3(0, 0, 1);

/** Hang everything straight down from the anchor. With slack, the strap starts bunched up. */
function layRest(sim: Sim, slack = 0) {
  const { p, q, anchor, rest } = sim;
  let y = anchor.y;
  for (let i = 0; i < p.length; i++) {
    if (i > 0) y -= rest[i - 1] * (i < LINKS_N ? 1 - slack : 1);
    const wiggle = i > 0 && i < LINKS_N ? Math.sin(i * 1.7) * slack * 0.6 : 0;
    p[i].set(anchor.x + wiggle, y, 0);
    q[i].copy(p[i]);
  }
}

/** One fixed 1/60 s step: integrate, satisfy the links, pin the grabbed point, turn the card. */
function step(sim: Sim, camera: THREE.Camera, still: boolean) {
  const { p, q, inv, rest, anchor, grab } = sim;
  sim.time += DT;

  if (sim.dropping) {
    sim.anchorVel += GRAVITY * 1.7 * DT;
    anchor.y -= sim.anchorVel * DT;
    anchor.x *= 0.9;
    if (anchor.y <= ANCHOR_Y) {
      anchor.set(0, ANCHOR_Y, 0);
      sim.dropping = false;
    }
  }

  const idle = !grab && !still;
  const g = GRAVITY * DT * DT;
  const last = p.length - 1;
  for (let i = 1; i < p.length; i++) {
    const a = p[i], b = q[i];
    let vx = (a.x - b.x) * DAMPING, vy = (a.y - b.y) * DAMPING, vz = (a.z - b.z) * DAMPING;
    // keep a hard throw from tunnelling through the solver
    const v = Math.hypot(vx, vy, vz);
    if (v > 0.35) { vx *= 0.35 / v; vy *= 0.35 / v; vz *= 0.35 / v; }
    b.copy(a);
    a.x += vx;
    a.y += vy - g;
    a.z += vz - a.z * 0.002; // drift back toward the wall
    if (idle && i === last) {
      // the faintest breeze
      a.x += Math.sin(sim.time * 0.9) * 0.00018 + Math.sin(sim.time * 2.3) * 0.00007;
      a.z += Math.sin(sim.time * 0.6 + 1) * 0.00012;
    }
  }

  if (grab) {
    _ray.setFromCamera(sim.pointer, camera);
    _plane.constant = -grab.z;
    if (_ray.ray.intersectPlane(_plane, sim.target)) {
      // keep the card inside the frame
      sim.target.x = THREE.MathUtils.clamp(sim.target.x, -1.25, 1.25);
      sim.target.y = THREE.MathUtils.clamp(sim.target.y, -1.2, 1.6);
    }
  }

  for (let k = 0; k < ITERATIONS; k++) {
    p[0].copy(anchor);
    for (let i = 0; i < last; i++) {
      const a = p[i], b = p[i + 1];
      _d.subVectors(b, a);
      const dist = _d.length() || 1e-6;
      const wa = inv[i], wb = inv[i + 1], sum = wa + wb;
      if (!sum) continue;
      const diff = (dist - rest[i]) / (dist * sum);
      a.addScaledVector(_d, diff * wa);
      b.addScaledVector(_d, -diff * wb);
    }
    if (grab) {
      // pin the point that was grabbed to the pointer and let the rest of the card hang off it
      const top = p[LINKS_N], bottom = p[LINKS_N + 1];
      _t.lerpVectors(top, bottom, grab.t);
      _d.subVectors(sim.target, _t).multiplyScalar(0.5);
      top.add(_d);
      bottom.add(_d);
    }
  }

  // turning about the vertical axis: a soft spring toward the face we want to show
  const sway = idle ? Math.sin(sim.time * 0.7) * 0.12 + Math.sin(sim.time * 1.9) * 0.03 : 0;
  const swing = (p[last].x - q[last].x) * 9; // sideways motion twists the card a little
  sim.yawVel += ((sim.yawTarget + sway - sim.yaw) * 62 - sim.yawVel * 8.5 + swing * 6) * DT;
  sim.yaw += sim.yawVel * DT;
}

/** Place the card from its two points and yaw, then rebuild the strap ribbon up to the clip ring. */
function pose(sim: Sim, card: THREE.Object3D) {
  const top = sim.p[LINKS_N], bottom = sim.p[LINKS_N + 1];
  _up.subVectors(top, bottom).normalize();
  _fwd.set(Math.sin(sim.yaw), 0, Math.cos(sim.yaw));
  _x.crossVectors(_up, _fwd).normalize();
  _z.crossVectors(_x, _up);
  _m.makeBasis(_x, _up, _z);
  card.quaternion.setFromRotationMatrix(_m);
  card.position.lerpVectors(top, bottom, 0.5);
  card.updateMatrix();

  _ring.set(0, CARD_H / 2 + CLIP - 0.03, 0).applyMatrix4(card.matrix);
  for (let i = 0; i < LINKS_N - 1; i++) sim.ctrl[i].copy(sim.p[i]);
  sim.ctrl[LINKS_N - 1].copy(_ring);
  sampleCurve(sim.ctrl, sim.line);

  const { line, geo } = sim;
  const pos = geo.attributes.position.array as Float32Array;
  const nor = geo.attributes.normal.array as Float32Array;
  const uv = geo.attributes.uv.array as Float32Array;
  const half = STRAP_W * 0.5;
  let along = 0;
  for (let s = 0; s < SAMPLES; s++) {
    const c = line[s];
    if (s > 0) along += c.distanceTo(line[s - 1]);
    _t.subVectors(line[Math.min(SAMPLES - 1, s + 1)], line[Math.max(0, s - 1)]).normalize();
    // face the camera along most of the strap, then turn to meet the clip square-on
    _side.crossVectors(_t, Z).normalize();
    const blend = THREE.MathUtils.smoothstep(s / (SAMPLES - 1), 0.75, 1);
    if (blend > 0) {
      // whichever way the card faces, meet it without a half twist
      _d.copy(_x).negate();
      if (_d.dot(_side) < 0) _d.negate();
      _side.lerp(_d, blend).normalize();
    }
    _n.crossVectors(_side, _t).normalize();
    const o = s * 6;
    pos[o] = c.x + _side.x * half;
    pos[o + 1] = c.y + _side.y * half;
    pos[o + 2] = c.z + _side.z * half;
    pos[o + 3] = c.x - _side.x * half;
    pos[o + 4] = c.y - _side.y * half;
    pos[o + 5] = c.z - _side.z * half;
    nor[o] = nor[o + 3] = _n.x;
    nor[o + 1] = nor[o + 4] = _n.y;
    nor[o + 2] = nor[o + 5] = _n.z;
    const u = s * 4;
    uv[u] = 0; uv[u + 1] = along / STRAP_TILE;
    uv[u + 2] = 1; uv[u + 3] = along / STRAP_TILE;
  }
  geo.attributes.position.needsUpdate = true;
  geo.attributes.normal.needsUpdate = true;
  geo.attributes.uv.needsUpdate = true;
}

/** A rounded card outline, centred on the origin. */
function outline(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

const _c = new THREE.Vector3(), _r = new THREE.Vector3(), _b = new THREE.Vector3();
/**
 * What's behind the glass is the page itself, which WebGL can't see. So a frosted pane sits under
 * the canvas and is laid over the card's projection each frame, and the browser does the blurring.
 */
function lay(pane: HTMLElement, card: THREE.Object3D, camera: THREE.Camera, w: number, h: number) {
  const px = (v: THREE.Vector3) => { v.applyMatrix4(card.matrix).project(camera); v.x = (v.x + 1) * 0.5 * w; v.y = (1 - v.y) * 0.5 * h; return v; };
  px(_c.set(0, 0, 0)); px(_r.set(CARD_W / 2, 0, 0)); px(_b.set(0, -CARD_H / 2, 0));
  const a = (_r.x - _c.x) / (PANE_W / 2), b = (_r.y - _c.y) / (PANE_W / 2), c = (_b.x - _c.x) / (PANE_H / 2), d = (_b.y - _c.y) / (PANE_H / 2);
  pane.style.visibility = "visible";
  pane.style.transform = `matrix(${a.toFixed(4)},${b.toFixed(4)},${c.toFixed(4)},${d.toFixed(4)},${(_c.x - PANE_W / 2).toFixed(2)},${(_c.y - PANE_H / 2).toFixed(2)})`;
}
const PANE_W = 240, PANE_H = 384;

/** True while a released card is still moving or turning (used to stop frames under reduced motion). */
function moving(sim: Sim) {
  const b = sim.p[LINKS_N + 1];
  return Math.abs(sim.yawTarget - sim.yaw) > 1e-4 || b.distanceToSquared(sim.q[LINKS_N + 1]) > 1e-10;
}

const setCursor = (el: HTMLElement, c: string) => { el.style.cursor = c; };

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function makeTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, maxAniso: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/** Uniform Catmull-Rom through pts, written into out (length SAMPLES). */
function sampleCurve(pts: THREE.Vector3[], out: THREE.Vector3[]) {
  const n = pts.length - 1;
  for (let s = 0; s < SAMPLES; s++) {
    const f = (s / (SAMPLES - 1)) * n;
    const i = Math.min(n - 1, Math.floor(f));
    const t = f - i, t2 = t * t, t3 = t2 * t;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
    const a = -0.5 * t3 + t2 - 0.5 * t;
    const b = 1.5 * t3 - 2.5 * t2 + 1;
    const c = -1.5 * t3 + 2 * t2 + 0.5 * t;
    const d = 0.5 * t3 - 0.5 * t2;
    out[s].set(
      a * p0.x + b * p1.x + c * p2.x + d * p3.x,
      a * p0.y + b * p1.y + c * p2.y + d * p3.y,
      a * p0.z + b * p1.z + c * p2.z + d * p3.z,
    );
  }
}

/** Draws the card faces and the strap print once the fonts and the photo are in. */
function useFaces() {
  const gl = useThree((s) => s.gl);
  const [faces, setFaces] = useState<Faces | null>(null);
  useEffect(() => {
    let dead = false;
    let made: Faces | null = null;
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    loadFaceAssets().then((avatar) => {
      if (dead) return;
      const fw = FACE_W * FACE_SCALE, fh = FACE_H * FACE_SCALE;
      const face = (draw: (g: CanvasRenderingContext2D) => void) =>
        makeTexture(fw, fh, (g) => { g.scale(FACE_SCALE, FACE_SCALE); draw(g); }, aniso);
      const strap = makeTexture(128, 1024, (g) => drawStrap(g, 128, 1024), aniso);
      strap.wrapT = THREE.RepeatWrapping;
      strap.flipY = false;
      made = { front: face((g) => drawFront(g, avatar)), strap };
      setFaces(made);
    });
    return () => {
      dead = true;
      if (made) { made.front.dispose(); made.strap.dispose(); }
    };
  }, [gl]);
  return faces;
}

function Badge3D({ live, still }: { live: boolean; still: boolean }) {
  const faces = useFaces();
  return faces ? <Lanyard faces={faces} live={live} still={still} /> : null;
}

function Lanyard({ faces, live, still }: { faces: Faces; live: boolean; still: boolean }) {
  const { gl, invalidate, setEvents } = useThree();
  // the canvas is wider than the badge's box and ignores the mouse; events come from the box
  const events = useThree((st) => st.events);
  const card = useRef<THREE.Group>(null);
  const strapMesh = useRef<THREE.Mesh>(null);
  // everything the simulation touches lives in here, outside React
  const simRef = useRef<Sim | null>(null);
  const getSim = () => (simRef.current ??= createSim());

  useEffect(() => {
    const sim = (simRef.current ??= createSim());
    strapMesh.current!.geometry = sim.geo;
    sim.pane = gl.domElement.closest(".badge-scene")!.querySelector(".badge-pane");
    layRest(sim);
    if (still) {
      sim.started = true;
      invalidate();
    }
  }, [still, invalidate, gl]);

  useEffect(() => () => simRef.current?.geo.dispose(), []);

  // Aim clicks from where the canvas really is. Left alone, the library takes the page's corner as
  // the canvas's own, and a click on the card lands somewhere beside it.
  useEffect(() => {
    setEvents({
      compute: (e, state) => {
        const r = state.gl.domElement.getBoundingClientRect(), m = e as unknown as PointerEvent;
        state.pointer.set(((m.clientX - r.left) / r.width) * 2 - 1, -((m.clientY - r.top) / r.height) * 2 + 1);
        state.raycaster.setFromCamera(state.pointer, state.camera);
      },
    });
  }, [setEvents]);

  // start the drop the first time the badge is properly in view
  useEffect(() => {
    const sim = (simRef.current ??= createSim());
    if (!live) { if (!still) sim.started = false; return; }
    if (sim.started) return;
    sim.started = true;
    sim.dropping = true;
    sim.anchorVel = 0;
    sim.anchor.set(0.3, ANCHOR_Y + DROP_HEIGHT, 0);
    layRest(sim, 0.45);
  }, [live, still]);

  // pointer: grab on the card, follow and release on the window so a fast drag never slips off
  useEffect(() => {
    const sim = (simRef.current ??= createSim());
    const el = (events.connected as HTMLElement | undefined) ?? gl.domElement;
    const toNdc = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect();
      sim.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };
    const move = (e: PointerEvent) => {
      const g = sim.grab;
      if (!g) return;
      g.moved += Math.abs(e.clientX - g.x) + Math.abs(e.clientY - g.y);
      g.x = e.clientX;
      g.y = e.clientY;
      toNdc(e);
      invalidate();
    };
    const up = (e: PointerEvent) => {
      const g = sim.grab;
      if (!g) return;
      sim.grab = null;
      setCursor(el, "pointer");
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      if (g.moved > 6 || e.timeStamp - g.at > 450) return;
      // a click, not a drag: the button writes to me, the rest of the card is my GitHub
      sfx.click();
      const link = LINKS.find((l) => l.key === (g.write ? "email" : "github"))!;
      window.open(link.href, link.key === "email" ? "_self" : "_blank", "noopener");
    };
    el.addEventListener("pointerdown", toNdc);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", toNdc);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [gl, events, invalidate, still]);

  const hitArea = () => (events.connected as HTMLElement | undefined) ?? gl.domElement;

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const sim = getSim();
    const top = sim.p[LINKS_N], bottom = sim.p[LINKS_N + 1];
    const axis = new THREE.Vector3().subVectors(bottom, top);
    const t = THREE.MathUtils.clamp(new THREE.Vector3().subVectors(e.point, top).dot(axis) / axis.lengthSq(), 0, 1);
    sim.grab = { t, z: e.point.z, x: e.clientX, y: e.clientY, moved: 0, at: e.nativeEvent.timeStamp, write: t > CTA_FROM };
    hitArea().setPointerCapture(e.pointerId);
    setCursor(hitArea(), "grabbing");
    sfx.tick();
    invalidate();
  };

  const onHover = () => { if (!getSim().grab) setCursor(hitArea(), "pointer"); };

  const onLeave = () => {
    if (!getSim().grab) setCursor(hitArea(), "");
  };

  useFrame((state, delta) => {
    const sim = getSim();
    if (!sim.started) { card.current!.visible = false; strapMesh.current!.visible = false; if (sim.pane) sim.pane.style.visibility = "hidden"; return; }
    if (!still || sim.grab) {
      sim.acc += Math.min(delta, 0.1);
      let n = 0;
      while (sim.acc >= DT && n < 5) { step(sim, state.camera, still); sim.acc -= DT; n++; }
      if (n === 5) sim.acc = 0;
    } else if (moving(sim)) {
      // reduced motion: let a released card settle, then stop asking for frames
      step(sim, state.camera, still);
      state.invalidate();
    }
    pose(sim, card.current!);
    if (sim.pane) lay(sim.pane, card.current!, state.camera, state.size.width, state.size.height);
    card.current!.visible = true;
    strapMesh.current!.visible = true;
  });

  // Glass on a dark page: the slab adds only what it reflects (clearcoat, a little iridescence),
  // so its edges catch the light and everything else stays see-through.
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: "#000000",
    metalness: 0,
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    iridescence: 0.6,
    iridescenceIOR: 1.3,
    iridescenceThicknessMinimum: 160,
    iridescenceThicknessMaximum: 480,
    specularIntensity: 1,
    envMapIntensity: 1.6,
    transparent: true,
    // light only: it adds to the picture and leaves the alpha alone, so the slab never greys the page
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    depthWrite: false,
  }), []);
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e2c48a", metalness: 1, roughness: 0.22, envMapIntensity: 1.3 }), []);
  const [slab, sheet] = useMemo(() => {
    const e = 0.014, body = new THREE.ExtrudeGeometry(outline(CARD_W - e * 2, CARD_H - e * 2, CARD_R - e), { depth: CARD_D - e * 2, bevelSize: e, bevelThickness: e, bevelSegments: 4, curveSegments: 14 });
    body.translate(0, 0, -CARD_D / 2 + e);
    return [body, new THREE.ShapeGeometry(outline(CARD_W - 0.02, CARD_H - 0.02, CARD_R - 0.01), 14)];
  }, []);
  useEffect(() => () => { glass.dispose(); metal.dispose(); slab.dispose(); sheet.dispose(); }, [glass, metal, slab, sheet]);

  return (
    <>
      <mesh ref={strapMesh} frustumCulled={false} visible={false}>
        <meshStandardMaterial map={faces.strap} roughness={0.75} side={THREE.DoubleSide} />
      </mesh>

      <group ref={card} visible={false} onPointerDown={onDown} onPointerMove={onHover} onPointerOut={onLeave}>
        <mesh geometry={slab} material={glass} />
        <mesh position={[0, 0, CARD_D / 2 + 0.002]}>
          <planeGeometry args={[CARD_W, CARD_H]} />
          <meshBasicMaterial map={faces.front} transparent toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        {/* a polished sheet over the print, so glare slides across it as it turns */}
        <mesh position={[0, 0, CARD_D / 2 + 0.006]} geometry={sheet} material={glass} raycast={() => null} />

        {/* clip: a clamp biting the slot, a short neck, and the ring the strap loops through */}
        <group position={[0, CARD_H / 2, 0]}>
          <RoundedBox args={[0.2, 0.16, 0.075]} radius={0.025} smoothness={3} position={[0, -0.03, 0]} material={metal} />
          <mesh position={[0, 0.09, 0]} material={metal}>
            <boxGeometry args={[0.07, 0.1, 0.03]} />
          </mesh>
          <mesh position={[0, CLIP - 0.03, 0]} rotation={[0, Math.PI / 2, 0]} material={metal}>
            <torusGeometry args={[0.06, 0.016, 10, 28]} />
          </mesh>
        </group>
      </group>
    </>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[2, 4, 6]} intensity={1.4} />
      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer form="circle" intensity={4} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={Math.PI / 2} position={[-5, 1, -1]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={Math.PI / 2} position={[-5, -1, -1]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={-Math.PI / 2} position={[10, 1, 0]} scale={8} />
        </group>
        <Lightformer form="rect" intensity={3} color="#ff9a4d" position={[-6, 2, 4]} rotation-y={Math.PI / 3} scale={[2, 8, 1]} />
        <Lightformer form="rect" intensity={3} color="#ffd9a0" position={[6, -1, 4]} rotation-y={-Math.PI / 3} scale={[2, 8, 1]} />
        <Lightformer form="rect" intensity={5} position={[-4, 6, 6]} rotation={[0.6, -0.4, 0]} scale={[6, 0.3, 1]} />
      </Environment>
    </>
  );
}

/** The desktop badge: a glass card on a printed lanyard, in its own small WebGL canvas. */
export default function BadgeScene() {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [live, setLive] = useState(false);
  const [still] = useState(reducedMotion);

  useEffect(() => {
    const el = wrap.current!;
    const io = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting);
      // let go as soon as there is enough on screen to see it land
      if (e.intersectionRatio > 0.3) setLive(true); else if (!e.isIntersecting) setLive(false);
    }, { threshold: [0, 0.3] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const frameloop = still ? "demand" : visible ? "demand" : "never";

  return (
    <div ref={wrap} className="badge-scene">
      <div className="badge-behind" aria-hidden><div className="badge-pane" /></div>
      <Canvas
        className="badge-gl"
        eventSource={wrap as React.RefObject<HTMLElement>}
        eventPrefix="client"
        dpr={1}
        frameloop={frameloop}
        camera={{ position: [0, 0, 12], fov: 20, near: 1, far: 40 }}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      >
        <Lights />
        <Tick live={visible && !still} millions={0.8} most={1.5} rest={40} />
        <Badge3D live={live} still={still} />
      </Canvas>
    </div>
  );
}
