"use client";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { PROJECTS } from "@/data/projects";

export type SpiralView = { f: number; color: string };

const N = PROJECTS.length;
export const STEP = (38 * Math.PI) / 180;
const RISE = 1.35;
const R = 3.3;
const CW = 3.2, CH = 2.0;
const TEX = PROJECTS.map((p) => p.image.replace("/work/", "/work/tex/"));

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
    uniform sampler2D map; uniform float uTime, uLit, uAlpha, uHover; uniform vec3 uTint;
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
      vec3 col = vec3(texture2D(map, uv + vec2(ca, 0.)).r, texture2D(map, uv).g, texture2D(map, uv - vec2(ca, 0.)).b);
      col = mix(col, uTint, .03 + edge * .2);
      col += edge * edge * .12;
      float glint = smoothstep(.12, 0., abs(vUv.x + vUv.y * .5 - fract(uTime * .045) * 2.6 + .4));
      col += glint * .08;
      float rim = smoothstep(.016, 0., abs(d + .008));
      col += rim * vec3(.75, .8, 1.);
      col *= .32 + .68 * uLit;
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
      vec3 col = vec3(.75, .82, 1.) * fres * .9 + uColor * (band * .9 + .18) * (.35 + fres);
      gl_FragColor = vec4(col, fres * .85 + band * .35 + .06);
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
      vec3 col = mix(vC * .35, vC * 1.15, smoothstep(0., .8, y)) + vec3(1.) * mid * (1. - y) * .35;
      gl_FragColor = vec4(col, a * .92);
    }`,
};

const PETALS = ["#ff6ad5", "#c04bff", "#7a6bff", "#3fe0d0", "#5ab8ff", "#ffd6f3", "#ff8fb1"].map((c) => new THREE.Color(c));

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
        <pointsMaterial size={0.045} color="#ffc6f0" transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
    </>
  );
}

function Cards({ view, onPick }: { view: React.RefObject<SpiralView>; onPick: (i: number) => void }) {
  const textures = useTexture(TEX);
  const hover = useRef(-1);
  const mats = useMemo(() => textures.map((t, i) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return new THREE.ShaderMaterial({
      vertexShader: cardShader.vertex, fragmentShader: cardShader.fragment, transparent: true, depthWrite: false,
      uniforms: { map: { value: t }, uTime: { value: 0 }, uLit: { value: 1 }, uAlpha: { value: 1 }, uHover: { value: 0 }, uTint: { value: new THREE.Color(PROJECTS[i].color) } },
    });
  }), [textures]);
  const geo = useMemo(() => new THREE.PlaneGeometry(CW, CH), []);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((s) => {
    const f = view.current!.f, t = s.clock.elapsedTime;
    mats.forEach((m, i) => {
      const d = i - f;
      const face = Math.cos(d * STEP), far = Math.abs(d);
      const a = far > 4 ? 0 : Math.max(0, Math.min(1, (0.22 + 0.78 * Math.max(0, face)) * (1 - Math.max(0, far - 2.5) / 1.5)));
      m.uniforms.uTime.value = t;
      m.uniforms.uLit.value = Math.max(0, face);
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

function Helix({ view, onPick, phone }: { view: React.RefObject<SpiralView>; onPick: (i: number) => void; phone: boolean }) {
  const group = useRef<THREE.Group>(null);
  const spine = useRef<THREE.Mesh>(null);
  const spineMat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: spineShader.vertex, fragmentShader: spineShader.fragment,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color("#7c5cff") } },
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
      <Flora blossoms={phone ? 120 : 260} dust={phone ? 350 : 900} />
      <Cards view={view} onPick={onPick} />
    </group>
  );
}

export default function SpiralScene({ view, onPick, live, phone }: { view: React.RefObject<SpiralView>; onPick: (i: number) => void; live: boolean; phone: boolean }) {
  return (
    <Canvas
      className="sp-canvas"
      frameloop={live ? "always" : "never"}
      dpr={phone ? [1, 1.3] : [1, 1.75]}
      camera={{ position: [0, 0, 13], fov: 32, near: 0.1, far: 60 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
    >
      <Suspense fallback={null}>
        <Helix view={view} onPick={onPick} phone={phone} />
      </Suspense>
    </Canvas>
  );
}
