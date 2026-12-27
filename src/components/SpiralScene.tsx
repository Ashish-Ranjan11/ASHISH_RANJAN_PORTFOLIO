"use client";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import Tick from "./Tick";
import LiquidPass, { type LiquidState } from "./LiquidPass";
import { PROJECTS } from "@/data/projects";
import { filmUrl, warmFilms } from "@/lib/films";
import { rolling } from "@/lib/pace";

export type SpiralView = { f: number; color: string };

const N = PROJECTS.length;
export const STEP = (38 * Math.PI) / 180;
const RISE = 1.35;
const R = 3.3;
const CW = 3.2, CH = 2.0;
const TEX = PROJECTS.map((p) => `/films/${p.id}.jpg`);

// compact 2D simplex noise, shared by the card shader
const NOISE = /* glsl */ `
vec3 permute(vec3 x){return mod(((x*34.0)+1.0)*x,289.0);}
float snoise(vec2 v){
  const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod(i,289.);
  vec3 p=permute(permute(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
  vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.); m=m*m; m=m*m;
  vec3 x=2.*fract(p*C.www)-1.; vec3 h=abs(x)-.5; vec3 ox=floor(x+.5); vec3 a0=x-ox;
  m*=1.79284291400159-.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw; return 130.*dot(m,g);
}`;

/** A slab of glass with the screenshot behind it: the picture wobbles like it is seen through
 *  water, bends harder towards the rim, splits into colour at the edge and catches a moving glint. */
const cardShader = {
  vertex: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragment: /* glsl */ `
    uniform sampler2D map; uniform float uTime, uLit, uAlpha, uHover, uFilm, uSlosh; uniform vec3 uTint;
    varying vec2 vUv;
    ${NOISE}
    float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    void main(){
      const float A = ${(CW / CH).toFixed(3)};
      vec2 p = (vUv - .5) * vec2(A, 1.);
      float d = box(p, vec2(A, 1.) * .5, .085);
      float inside = smoothstep(.003, -.003, d);
      float edge = smoothstep(-.13, 0., d);
      vec2 n = vec2(snoise(vUv * 2.2 + uTime * .11), snoise(vUv * 2.2 + 9.7 - uTime * .09));
      vec2 bend = -normalize(p + 1e-4) * edge * edge * .045;
      vec2 uv = vUv + n * (.006 + .018 * uHover) + bend;
      float ca = .004 + edge * .022;
      if (uSlosh > .004) {
        // phones: the film is under water. A swell bends it, a finer one runs across that, and the colours part where it bends most
        vec2 q = vUv * vec2(A, 1.);
        vec2 big = vec2(snoise(q * 1.3 + vec2(0., uTime * .5)), snoise(q * 1.3 + vec2(4.7, -uTime * .42)));
        vec2 fine = vec2(sin(q.y * 17. + big.x * 3.4 + uTime * 3.1), cos(q.x * 14. + big.y * 3.4 - uTime * 2.6));
        vec2 push = (big * .062 + fine * .011) * uSlosh * (1. - edge * .6);
        uv += push; ca += length(push) * .32;
      }
      vec3 col = vec3(texture2D(map, uv + vec2(ca, 0.)).r, texture2D(map, uv).g, texture2D(map, uv - vec2(ca, 0.)).b);
      // a video arrives still gamma-encoded, unlike the stills
      col = mix(col, mix(col / 12.92, pow((max(col, 0.) + .055) / 1.055, vec3(2.4)), step(.04045, col)), uFilm);
      col = mix(col, uTint, edge * .16);
      col += edge * edge * .12;
      float glint = smoothstep(.12, 0., abs(vUv.x + vUv.y * .5 - fract(uTime * .045) * 2.6 + .4));
      col += glint * .08 + uSlosh * smoothstep(.55, 1., sin((vUv.x + vUv.y) * 9. + n.x * 5. + uTime * 2.)) * .05;
      float rim = smoothstep(.016, 0., abs(d + .008));
      col += rim * vec3(1., .93, .8);
      col *= .2 + .8 * uLit;
      gl_FragColor = vec4(col, inside * uAlpha);
      #include <colorspace_fragment>
    }`,
};

/** The spine: a hollow column that is mostly edge light, with bands of colour running up it. */
const spineShader = {
  vertex: /* glsl */ `varying vec3 vN; varying vec3 vV; varying float vY;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.); vY = position.y; vN = normalize(normalMatrix * normal);
      vV = normalize(-(viewMatrix * w).xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragment: /* glsl */ `uniform float uTime; uniform vec3 uColor; varying vec3 vN; varying vec3 vV; varying float vY;
    void main(){
      float fres = pow(1. - abs(dot(vN, vV)), 2.2);
      float band = pow(.5 + .5 * sin(vY * 1.3 - uTime * 2.2), 6.);
      vec3 col = vec3(.20, .34, .20) * fres * .4 + uColor * band * .30 * (.3 + fres);
      gl_FragColor = vec4(col, 1.);
    }`,
};

/** One petal: a soft teardrop, white at the base fading into its colour, drawn additively. */
const petalShader = {
  vertex: /* glsl */ `attribute vec3 aColor; attribute float aPhase; uniform float uTime; varying vec2 vUv; varying vec3 vC;
    void main(){ vUv = uv; vC = aColor; vec3 p = position;
      p.x += sin(uTime * .9 + aPhase) * .05 * p.y;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`,
  fragment: /* glsl */ `varying vec2 vUv; varying vec3 vC;
    void main(){
      float y = vUv.y; float w = pow(sin(3.14159 * clamp(y, 0., 1.)), .75) * .46;
      float a = smoothstep(w, w - .12, abs(vUv.x - .5)) * smoothstep(0., .06, y);
      float mid = 1. - abs(vUv.x - .5) * 2.;
      vec3 col = mix(vC * .28, vC * 1.05, smoothstep(0., .85, y)) * (.72 + .28 * mid) + vec3(1., .8, .5) * mid * pow(1. - y, 3.) * .22;
      gl_FragColor = vec4(col, a * .92);
    }`,
};

const PETALS = ["#d81f68", "#f0609f", "#ff9cc4", "#f0b04a", "#3f7a3c", "#6f9a3c", "#e0382f"].map((c) => new THREE.Color(c));

function rng(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

/** Flowers and drifting pollen packed round the spine for the full height of the helix. */
function Flora({ blossoms, dust }: { blossoms: number; dust: number }) {
  const petals = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: petalShader.vertex, fragmentShader: petalShader.fragment, uniforms: { uTime: { value: 0 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }), []);
  const { geo, count } = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.translate(0, 0.5, 0); // pivot at the base of the petal
    const r = rng(11);
    const per = 7;
    const n = blossoms * per;
    const colors = new Float32Array(n * 3), phase = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const c = PETALS[Math.floor(r() * PETALS.length)];
      colors.set([c.r, c.g, c.b], i * 3);
      phase[i] = r() * 6.28;
    }
    g.setAttribute("aColor", new THREE.InstancedBufferAttribute(colors, 3));
    g.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phase, 1));
    return { geo: g, count: n };
  }, [blossoms]);

  useEffect(() => {
    const m = petals.current!;
    const r = rng(29), d = new THREE.Object3D(), out = new THREE.Vector3();
    let i = 0;
    for (let b = 0; b < blossoms; b++) {
      const a = r() * Math.PI * 2, rad = 0.3 + r() * 0.45;
      const y = 2.5 - r() * (N * RISE + 4);
      const c = new THREE.Vector3(Math.sin(a) * rad, y, Math.cos(a) * rad);
      out.set(Math.sin(a), (r() - 0.5) * 0.8, Math.cos(a)).normalize();
      const size = 0.16 + r() * 0.36, tilt = 0.6 + r() * 0.7;
      for (let k = 0; k < 7; k++) {
        d.position.copy(c);
        d.lookAt(c.clone().add(out));
        d.rotateZ((k / 7) * Math.PI * 2 + r() * 0.3);
        d.rotateX(-tilt);
        d.scale.set(size * 0.55, size, size);
        d.updateMatrix();
        m.setMatrixAt(i++, d.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  }, [blossoms]);

  const pollen = useMemo(() => {
    const r = rng(53), pos = new Float32Array(dust * 3);
    for (let i = 0; i < dust; i++) {
      const a = r() * Math.PI * 2, rad = 0.4 + Math.pow(r(), 2) * 2.4;
      pos.set([Math.sin(a) * rad, 3 - r() * (N * RISE + 6), Math.cos(a) * rad], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [dust]);

  useFrame((s) => { (petals.current!.material as THREE.ShaderMaterial).uniforms.uTime.value = s.clock.elapsedTime; });

  return (
    <>
      <instancedMesh ref={petals} args={[geo, mat, count]} frustumCulled={false} />
      <points geometry={pollen} frustumCulled={false}>
        <pointsMaterial size={0.045} color="#ffcf8a" transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
    </>
  );
}

type Film = { el: HTMLVideoElement; tex: THREE.Texture; ok: boolean; ready: Promise<void> };

/**
 * One short film per project. The file is already in memory by the time its card comes round (see
 * lib/films), and the next one along has its first picture decoded and waiting. Only the card at
 * the front plays on.
 */
function useFilms(view: React.RefObject<SpiralView>, playing: boolean, phone: boolean) {
  const fed = useRef(0);
  const films = useRef<Map<number, Film>>(new Map());
  const front = useRef(-1);
  useEffect(() => {
    const all = films.current;
    return () => { all.forEach(({ el, tex }) => { el.pause(); el.removeAttribute("src"); el.load(); tex.dispose(); }); all.clear(); };
  }, []);
  useEffect(() => {
    if (playing) { front.current = -1; return; }
    films.current.forEach((f) => f.el.pause());
  }, [playing]);
  const get = (i: number) => {
    let f = films.current.get(i);
    if (!f) {
      const el = document.createElement("video");
      el.muted = true; el.loop = true; el.playsInline = true; el.preload = "auto";
      // handing a video frame to WebGL is slow on an iPhone, so there it's done by hand, fifteen times a second and never mid-scroll
      const tex = phone ? new THREE.Texture(el) : new THREE.VideoTexture(el);
      tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      const made: Film = { el, tex, ok: false, ready: filmUrl(i).then((url) => { el.src = url; }) };
      // a plain texture reads its size from these, and a video leaves them at nought
      if (phone) el.addEventListener("loadedmetadata", () => { el.width = el.videoWidth; el.height = el.videoHeight; });
      el.addEventListener("playing", () => { made.ok = true; });
      films.current.set(i, (f = made));
    }
    return f;
  };
  const start = (i: number) => {
    const f = get(i);
    f.ready.then(() => {
      // a phone hands over no picture until a film has been played, so the next one is run for an instant and held
      f.el.play().then(() => { if (front.current !== i) { f.el.pause(); f.el.currentTime = 0; } }).catch(() => { /* low-power mode: the still stays */ });
    });
  };
  /** Called every frame; returns the film to show on the front card once it has a picture. */
  return () => {
    if (!playing) return null;
    const v = view.current!, k = Math.max(0, Math.min(N - 1, Math.round(v.f)));
    if (k !== front.current && Math.abs(v.f - k) < 0.42 && !(phone && rolling())) {
      films.current.get(front.current)?.el.pause();
      front.current = k;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        start(k);
        if (k + 1 < N && !phone) start(k + 1);
        warmFilms([k + 1, k + 2, k + 3, k - 1]);
      }
    }
    const f = films.current.get(front.current);
    if (phone && f?.ok && f.el.readyState >= 2 && !rolling() && performance.now() - fed.current > 64) { fed.current = performance.now(); f.tex.needsUpdate = true; }
    return f && f.ok && (!phone || f.tex.version > 0) && f.el.readyState >= 2 ? { i: front.current, tex: f.tex } : null;
  };
}

function Cards({ view, onPick, playing, phone }: { view: React.RefObject<SpiralView>; onPick: (i: number) => void; playing: boolean; phone: boolean }) {
  const film = useFilms(view, playing, phone);
  const textures = useTexture(TEX);
  const hover = useRef(-1);
  const mats = useMemo(() => textures.map((t, i) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return new THREE.ShaderMaterial({
      vertexShader: cardShader.vertex, fragmentShader: cardShader.fragment, transparent: true, depthWrite: false,
      uniforms: { map: { value: t }, uTime: { value: 0 }, uLit: { value: 1 }, uAlpha: { value: 1 }, uHover: { value: 0 }, uFilm: { value: 0 }, uSlosh: { value: 0 }, uTint: { value: new THREE.Color(PROJECTS[i].color) } },
    });
  }), [textures]);
  const geo = useMemo(() => new THREE.PlaneGeometry(CW, CH), []);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  // how stirred up the films are: turning the helix or a tap pushes it, then it settles, but never quite goes still
  const slosh = useRef({ v: 0.16, f: 0, tap: 0 });
  useEffect(() => { if (!phone) return; const poke = () => { slosh.current.tap = 1; }; addEventListener("pointerdown", poke, { passive: true }); return () => removeEventListener("pointerdown", poke); }, [phone]);

  useFrame((s, dt) => {
    const f = view.current!.f, t = s.clock.elapsedTime, now = film();
    if (phone) {
      const w = slosh.current, d = Math.min(dt, 0.1), want = Math.max(0.16, Math.min(1, (Math.abs(f - w.f) / Math.max(d, 0.001)) * 0.75), w.tap);
      w.v += (want - w.v) * (1 - Math.exp(-d * (want > w.v ? 9 : 1.5))); w.f = f; w.tap *= Math.exp(-d * 5);
    }
    mats.forEach((m, i) => {
      if (now?.i === i) { m.uniforms.map.value = now.tex; m.uniforms.uFilm.value = 1; }
      const d = i - f;
      const face = Math.cos(d * STEP), far = Math.abs(d);
      const a = far > 4 ? 0 : Math.max(0, Math.min(1, (0.22 + 0.78 * Math.max(0, face)) * (1 - Math.max(0, far - 2.5) / 1.5)));
      m.uniforms.uTime.value = t; if (phone) m.uniforms.uSlosh.value = slosh.current.v;
      m.uniforms.uLit.value = Math.max(0, face) ** 5; // the films are bright, so only the front card gets full light
      m.uniforms.uAlpha.value = a;
      m.uniforms.uHover.value += ((hover.current === i ? 1 : 0) - m.uniforms.uHover.value) * 0.08;
      const mesh = meshes.current[i];
      if (mesh) mesh.visible = a > 0.01;
    });
  });

  return (
    <>
      {PROJECTS.map((p, i) => {
        const a = i * STEP;
        return (
          <mesh
            key={p.id}
            ref={(el) => { meshes.current[i] = el; }}
            geometry={geo}
            material={mats[i]}
            position={[Math.sin(a) * R, -i * RISE, Math.cos(a) * R]}
            rotation={[0, a, 0]}
            onClick={(e) => { e.stopPropagation(); onPick(i); }}
            onPointerOver={(e) => { e.stopPropagation(); hover.current = i; document.body.style.cursor = "pointer"; }}
            onPointerOut={() => { hover.current = -1; document.body.style.cursor = ""; }}
          />
        );
      })}
    </>
  );
}

function Helix({ view, onPick, phone, live }: { view: React.RefObject<SpiralView>; onPick: (i: number) => void; phone: boolean; live: boolean }) {
  const group = useRef<THREE.Group>(null);
  const spine = useRef<THREE.Mesh>(null);
  const spineMat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: spineShader.vertex, fragmentShader: spineShader.fragment,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color("#f0b04a") } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }), []);
  const { viewport } = useThree();
  const target = useMemo(() => new THREE.Color(), []);

  useFrame((s) => {
    const v = view.current!, g = group.current!;
    g.rotation.y = -v.f * STEP;
    const k = phone ? 0.62 : 1;
    g.position.y = v.f * RISE * k + (phone ? viewport.height * 0.2 : 0);
    g.position.x = phone ? 0 : viewport.width * 0.1;
    const u = (spine.current!.material as THREE.ShaderMaterial).uniforms;
    u.uTime.value = s.clock.elapsedTime;
    u.uColor.value.lerp(target.set(v.color), 0.05);
  });

  return (
    <group ref={group} scale={phone ? 0.62 : 1}>
      <mesh ref={spine} material={spineMat} position={[0, -N * RISE * 0.5, 0]}>
        <cylinderGeometry args={[0.42, 0.42, N * RISE + 30, 48, 1, true]} />
      </mesh>
      <Flora blossoms={phone ? 90 : 210} dust={phone ? 220 : 600} />
      <Cards view={view} onPick={onPick} playing={live} phone={phone} />
    </group>
  );
}

/**
 * The space behind the helix: a neural graph, drawn as nerve cells joined to their nearest
 * neighbours, with signals running along the links. It turns slightly slower than the cards,
 * so it reads as distance rather than wallpaper.
 */
const linkShader = {
  vertex: /* glsl */ `attribute float aT; attribute vec2 aSeed; varying float vT; varying vec2 vS; varying float vZ;
    void main(){ vT = aT; vS = aSeed; vec4 p = modelViewMatrix * vec4(position, 1.); vZ = smoothstep(-34., -12., p.z); gl_Position = projectionMatrix * p; }`,
  fragment: /* glsl */ `uniform float uTime; uniform vec3 uColor; varying float vT; varying vec2 vS; varying float vZ;
    void main(){
      float head = fract(uTime * (.10 + .16 * vS.x) + vS.y) * 1.7 - .35;
      float d = head - vT, pulse = smoothstep(.34, 0., d) * step(0., d);
      vec3 base = mix(vec3(.10, .26, .20), vec3(.34, .22, .09), vS.x);
      gl_FragColor = vec4(base * .55 * vZ + mix(uColor, vec3(1., .82, .5), .55) * pulse * vZ * 1.15, 1.);
    }`,
};
const nodeShader = {
  vertex: /* glsl */ `attribute vec2 aSeed; uniform float uTime, uPx; varying float vA; varying vec2 vS;
    void main(){ vS = aSeed; vec4 p = modelViewMatrix * vec4(position, 1.); vA = smoothstep(-34., -12., p.z);
      float beat = pow(.5 + .5 * sin(uTime * (.8 + aSeed.x) + aSeed.y * 6.28), 6.);
      gl_PointSize = uPx * (13. + 22. * aSeed.x + 16. * beat) * 14. / -p.z; vA *= .55 + .6 * beat; gl_Position = projectionMatrix * p; }`,
  fragment: /* glsl */ `uniform vec3 uColor; varying float vA; varying vec2 vS;
    void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., 0., r); a = a * a * a * .5 + smoothstep(.26, .16, r) * .9;
      gl_FragColor = vec4(mix(vec3(1., .78, .42), uColor, vS.x * .6) * a * vA, 1.); }`,
};

function Neurons({ view, count }: { view: React.RefObject<SpiralView>; count: number }) {
  const group = useRef<THREE.Group>(null);
  const { viewport } = useThree();
  const built = useMemo(() => {
    const r = rng(77), pts: THREE.Vector3[] = [];
    // cells gather in loose layers, the way they are usually drawn, but in the round
    for (let i = 0; i < count; i++) {
      const layer = i % 7, a = (layer / 7) * Math.PI * 2 + (r() - 0.5) * 0.7, rad = 7.5 + r() * 7;
      pts.push(new THREE.Vector3(Math.sin(a) * rad, (r() - 0.5) * 26, Math.cos(a) * rad));
    }
    const pos: number[] = [], t: number[] = [], seed: number[] = [], seen = new Set<string>();
    pts.forEach((p, i) => {
      const near = pts.map((q, j) => [p.distanceToSquared(q), j]).filter(([, j]) => j !== i).sort((x, y) => x[0] - y[0]).slice(0, 4);
      near.forEach(([, j]) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (seen.has(key)) return;
        seen.add(key);
        // each link sags a little, so it reads as a fibre and not a ruler line
        const q = pts[j], mid = p.clone().add(q).multiplyScalar(0.5).add(new THREE.Vector3((r() - 0.5) * 0.7, (r() - 0.5) * 0.7, (r() - 0.5) * 0.7));
        const curve = new THREE.QuadraticBezierCurve3(p, mid, q), sx = r(), sy = r(), n = 8;
        for (let k = 0; k < n; k++) for (const e of [k, k + 1]) { const c = curve.getPoint(e / n); pos.push(c.x, c.y, c.z); t.push(e / n); seed.push(sx, sy); }
      });
    });
    const lines = new THREE.BufferGeometry();
    lines.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    lines.setAttribute("aT", new THREE.Float32BufferAttribute(t, 1));
    lines.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 2));
    const cells = new THREE.BufferGeometry().setFromPoints(pts);
    cells.setAttribute("aSeed", new THREE.Float32BufferAttribute(pts.flatMap(() => [r(), r()]), 2));
    const opts = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending };
    return {
      lines, cells,
      lineMat: new THREE.ShaderMaterial({ vertexShader: linkShader.vertex, fragmentShader: linkShader.fragment, uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color("#f0b04a") } }, ...opts }),
      cellMat: new THREE.ShaderMaterial({ vertexShader: nodeShader.vertex, fragmentShader: nodeShader.fragment, uniforms: { uTime: { value: 0 }, uPx: { value: 1 }, uColor: { value: new THREE.Color("#f0b04a") } }, ...opts }),
    };
  }, [count]);
  const tint = useRef(new THREE.Color());
  useFrame((s) => {
    const g = group.current!, v = view.current!, t = s.clock.elapsedTime;
    g.rotation.y = -v.f * 0.42 + t * 0.012;
    g.position.y = Math.sin(v.f * 0.6) * 1.4;
    g.children.forEach((c) => {
      const u = ((c as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
      u.uTime.value = t; u.uColor.value.lerp(tint.current.set(v.color), 0.05);
      if (u.uPx) u.uPx.value = s.gl.getPixelRatio();
    });
  });
  return (
    <group ref={group} position-z={-9} scale={viewport.aspect < 1 ? 0.8 : 1} renderOrder={-10}>
      <lineSegments geometry={built.lines} material={built.lineMat} frustumCulled={false} renderOrder={-10} />
      <points geometry={built.cells} material={built.cellMat} frustumCulled={false} renderOrder={-9} />
    </group>
  );
}

/** Turning the helix quickly sends a slow wave through the glass in front of it. */
function Ripple({ view, state }: { view: React.RefObject<SpiralView>; state: React.RefObject<LiquidState> }) {
  const last = useRef(0);
  const out = useRef(state);
  useFrame(() => {
    const f = view.current!.f, s = out.current.current!;
    s.wave += (Math.min(1, Math.abs(f - last.current) * 14) - s.wave) * 0.08;
    last.current = f;
  });
  return null;
}

export default function SpiralScene({ view, onPick, live, films, phone }: { view: React.RefObject<SpiralView>; onPick: (i: number) => void; live: boolean; films: boolean; phone: boolean }) {
  const state = useRef<LiquidState>({ wave: 0, fade: 0 });
  return (
    <Canvas
      className="sp-canvas"
      frameloop={live ? "demand" : "never"}
      dpr={1}
      camera={{ position: [0, 0, 13], fov: 32, near: 0.1, far: 60 }}
      gl={{ alpha: false, antialias: false, powerPreference: "high-performance" }} onCreated={({ gl }) => { gl.debug.checkShaderErrors = false; }}
    >
      <color attach="background" args={["#0b1511"]} />
      <Tick live={live} millions={phone ? 0.5 : 1.5} most={1.4} rest={phone ? 24 : 30} roll={30} />
      <Neurons view={view} count={phone ? 60 : 140} />
      <Suspense fallback={null}>
        <Helix view={view} onPick={onPick} phone={phone} live={live && films} />
      </Suspense>
      <Ripple view={view} state={state} />
      <LiquidPass state={state} />
    </Canvas>
  );
}
