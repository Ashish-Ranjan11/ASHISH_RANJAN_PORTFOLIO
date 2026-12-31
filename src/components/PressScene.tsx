"use client";
/* eslint-disable react-hooks/immutability -- uniforms and the shared view are written every frame, outside React */
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { Suspense } from "react";
import * as THREE from "three";
import Tick from "./Tick";
import LiquidPass, { type LiquidState } from "./LiquidPass";
import { PROJECTS } from "@/data/projects";
import { filmUrl, warmFilms } from "@/lib/films";
import { press } from "@/lib/press";
import { rolling } from "@/lib/pace";

/** `run`: how far the paper has been pulled, in pixels. `at`: the pointer, from the middle of the stage. `over`: the sheet under it.
 *  `slots`: the place each sheet has at the moment, -1 for the ones put away. `lag`: what is left of a jump, so a change of slots slides. */
export type PressView = { run: number; at: [number, number] | null; over: number; slots: number[]; lag: number; /** how far the eye has leant, -1 to 1 */ lean: [number, number]; /** where a spot on the screen falls on the flat paper, now that the eye moves */ paper: ((x: number, y: number) => [number, number]) | null; /** true once the section has the screen: the ink runs off and the plates come into line */ up: boolean; /** how far off the plates still are, 1 to 0 */ mis: number };

const N = PROJECTS.length, FOV = 36;
const TEX = PROJECTS.map((p) => `/films/${p.id}.jpg`);
const PAPER = "#f6ead2";

/**
 * How a sheet leaves. It comes up flat from below; near the top it peels off, over and back down behind.
 * Paper never does that along a ruler: the line it folds on leans one way or the other and ripples, so each
 * point is sent round at right angles to its own bit of fold. `vTurn` is which way the surface faces: 1 towards
 * you, 0 edge on at the top of the curl, -1 when you are looking at its back.
 */
const BELT = /* glsl */ `
  uniform float uFlat, uRoll, uAt, uSpeed, uHalf, uTime, uLean; varying float vTurn, vPast;
  vec3 belt(vec2 p, float lift){
    float x = p.x / uHalf, s = p.y + uAt, w = uLean * 5.1, t = uTime * .55;
    float fold = uFlat + uRoll * (uLean * .62 * x + .26 * sin(x * 2.2 + w + t) + .10 * sin(x * 4.6 - w - t * 1.4));
    float slope = uRoll / uHalf * (uLean * .62 + .26 * 2.2 * cos(x * 2.2 + w + t) + .10 * 4.6 * cos(x * 4.6 - w - t * 1.4));
    vec2 n = normalize(vec2(-slope, 1.)); float r = uRoll * (.86 + .24 * sin(x * 1.7 + w)) + lift, d = max((s - fold) * n.y, 0.), a = min(d / r, 3.14159), rest = max(d - 3.14159 * r, 0.);
    vec2 q = vec2(p.x, s) - n * d + n * (r * sin(a) - rest); float z = r * cos(a) - r - rest * .10;
    vTurn = cos(a); vPast = d / r;
    // pulled quickly, the middle of a sheet lags behind its edges
    z -= abs(uSpeed) * (1. - x * x) * uRoll * .55 * max(vTurn, 0.); q.y -= uSpeed * (1. - x * x) * uRoll * .22;
    return vec3(q, z);
  }`;

const NOISE = /* glsl */ `
  vec3 permute(vec3 x){ return mod(((x * 34.) + 1.) * x, 289.); }
  float snoise(vec2 v){
    const vec4 C = vec4(.211324865405187, .366025403784439, -.577350269189626, .024390243902439);
    vec2 i = floor(v + dot(v, C.yy)), x0 = v - i + dot(i, C.xx), i1 = x0.x > x0.y ? vec2(1., 0.) : vec2(0., 1.);
    vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1; i = mod(i, 289.);
    vec3 p = permute(permute(i.y + vec3(0., i1.y, 1.)) + i.x + vec3(0., i1.x, 1.));
    vec3 m = max(.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.); m = m * m; m = m * m;
    vec3 x = 2. * fract(p * C.www) - 1., h = abs(x) - .5, a0 = x - floor(x + .5);
    m *= 1.79284291400159 - .85373472095314 * (a0 * a0 + h * h);
    vec3 g; g.x = a0.x * x0.x + h.x * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw; return 130. * dot(m, g);
  }`;

/** A film under a sheet of wet glass: it swims a little, more under the pointer or when the paper is pulled, bends hard at the rim and parts into colour there. */
const FILM = {
  vertex: /* glsl */ `varying vec2 vUv; ${BELT} void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(belt(position.xy, 0.), 1.); }`,
  fragment: /* glsl */ `uniform sampler2D map; uniform float uTime, uFilm, uStir, uSpeed, uShow, uMis; uniform vec2 uPoint; uniform vec3 uPaper; varying vec2 vUv; varying float vTurn, vPast; ${NOISE}
    float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    void main(){
      const float A = 1.6; vec2 p = (vUv - .5) * vec2(A, 1.);
      float d = box(p, vec2(A, 1.) * .5, .045), px = fwidth(d), inside = smoothstep(px, -px, d); if (inside < .01) discard;
      float edge = smoothstep(-.075, 0., d);
      vec2 q = vUv * vec2(A, 1.), swell = vec2(snoise(q * 1.25 + vec2(0., uTime * .34)), snoise(q * 1.25 + vec2(4.7, -uTime * .3)));
      vec2 fine = vec2(sin(q.y * 15. + swell.x * 3.2 + uTime * 2.4), cos(q.x * 13. + swell.y * 3.2 - uTime * 2.));
      // rings running out from the pointer
      vec2 to = (vUv - uPoint) * vec2(A, 1.); float far = length(to), ring = sin(far * 34. - uTime * 7.) * exp(-far * 5.5);
      vec2 push = (swell * .03 + fine * .0045) * (.28 + uStir) + normalize(to + 1e-4) * ring * .022 * uStir;
      vec2 uv = vUv + push * (1. - edge * .6) - normalize(p + 1e-4) * edge * edge * .05;
      float part = .0014 + edge * .014 + length(push) * .22 + abs(uSpeed) * .012 * (.4 + abs(vUv.x - .5) * 2.);
      vec3 col = vec3(texture2D(map, uv + vec2(part, 0.)).r, texture2D(map, uv).g, texture2D(map, uv - vec2(part, 0.)).b);
      // fresh on the press the colour plates are out of line, whole blocks of one or another, until they settle
      if (uMis > .003) {
        vec2 cell = floor(vUv * vec2(26., 9.)); float n = floor(uTime * 11.), h = fract(sin(dot(cell + n, vec2(12.9898, 78.233))) * 43758.5453), g = fract(h * 71.3), hit = step(1. - uMis * .3, h); vec2 o = vec2(uMis * .075, uMis * .03);
        vec3 plates = vec3(texture2D(map, uv + o).r, texture2D(map, uv - o * vec2(.3, 1.2)).g, texture2D(map, uv - o * vec2(1.1, -.4)).b);
        vec3 lone = g < .34 ? vec3(plates.r, 1., 1.) : g < .67 ? vec3(1., plates.g, 1.) : vec3(1., 1., plates.b); col = mix(plates, lone * mix(vec3(1.), plates + .25, .35), hit);
      }
      col = mix(col, mix(col / 12.92, pow((max(col, 0.) + .055) / 1.055, vec3(2.4)), step(.04045, col)), uFilm);
      // glass: a bright lip, light sliding over the swell, a sheen where it turns over
      col += smoothstep(.55, 1., sin((vUv.x + vUv.y) * 8. + swell.x * 4.5 + uTime * 1.6)) * .07 * dot(col, vec3(.33)) * (.3 + uStir);
      col += edge * edge * .10 + smoothstep(.012, 0., abs(d + .006)) * vec3(.9, .82, .7) * .8;
      float front = smoothstep(-.05, .1, vTurn);
      col = col * (.42 + .58 * smoothstep(0., .9, vTurn)) + pow(max(1. - abs(vTurn - .66) * 2.4, 0.), 3.) * .34;
      // the back of the sheet is bare paper with the print showing through it, and it sinks into the light
      vec3 back = mix(uPaper * .92, col / max(.42 + .58 * smoothstep(0., .9, vTurn), .42), .93) * (.66 + .3 * smoothstep(0., -1., vTurn));
      col = mix(back, col, front);
      gl_FragColor = vec4(mix(col, uPaper, (1. - front) * smoothstep(3., 5.2, vPast) * .85), inside * uShow * mix(1. - smoothstep(3.5, 5.2, vPast), 1., front));
      #include <colorspace_fragment>
    }`,
};
/** Name and one line, printed on the same paper. */
const WORDS = {
  vertex: FILM.vertex,
  fragment: /* glsl */ `uniform sampler2D map; uniform float uSpeed, uShow, uIn, uTime; uniform vec3 uPaper; varying vec2 vUv; varying float vTurn, vPast; ${NOISE}
    void main(){ float k = uSpeed * .006 * (.3 + abs(vUv.x - .5) * 2.);
      // the words come up through the paper from left to right, still running at first, then sharp
      float up = smoothstep(0., .45, uIn * 1.45 - vUv.x), wet = 1. - up; vec2 q = vUv + vec2(snoise(vUv * vec2(9., 3.) + uTime * .5), snoise(vUv * vec2(7., 4.) + 5.)) * wet * wet * vec2(.022, .16) + vec2(0., wet * .12); k += wet * .008;
      vec4 t = texture2D(map, q);
      vec3 a = vec3(texture2D(map, q + vec2(k, 0.)).a, t.a, texture2D(map, q - vec2(k, 0.)).a); a = pow(a, vec3(.72)); float most = max(a.r, max(a.g, a.b)); 
      vec3 ink = t.a > .01 ? t.rgb / max(t.a, .01) : vec3(.02, .01, .008);
      vec3 c = clamp((vec3(1.) - a * (1. - ink) - (1. - most)) / max(most, .004), 0., 1.);
      // clean paper under the words, thinning out to the right, so whatever is going by behind never runs through them
      float here = uShow * smoothstep(-.1, .5, vTurn), ink_ = most * up * here, sheet = here * smoothstep(0., .5, uIn) * mix(.95, .25, smoothstep(.62, .95, vUv.x)) * smoothstep(0., .02, vUv.x) * smoothstep(0., .06, vUv.y) * smoothstep(1., .94, vUv.y), a_ = ink_ + sheet * (1. - ink_);
      if (a_ < .004) discard;
      gl_FragColor = vec4((c * ink_ + uPaper * sheet * (1. - ink_)) / a_, a_);
      #include <colorspace_fragment>
    }`,
};
const SHADE = {
  vertex: /* glsl */ `varying vec2 vUv; ${BELT} void main(){ vUv = uv; vec3 p = belt(position.xy, 0.); p.z -= 14.; p.y -= 16.; p.x += 9.; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
  fragment: /* glsl */ `uniform float uShow; varying vec2 vUv; varying float vTurn; void main(){ vec2 q = abs(vUv - .5) * 2.; float a = smoothstep(1., .82, q.x) * smoothstep(1., .72, q.y); gl_FragColor = vec4(.24, .11, .04, a * .3 * uShow * max(vTurn, 0.)); }`,
};

/** The caption, set on a canvas so it can bend with everything else. */
function caption(i: number, wide: boolean) {
  const W = 1536, H = Math.round(W * (wide ? 0.165 : 0.2)), c = document.createElement("canvas"), g = c.getContext("2d")!, p = PROJECTS[i];
  c.width = W; c.height = H; g.textBaseline = "alphabetic";
  const big = wide ? 122 : 158, small = wide ? 62 : 82, x = 6;
  g.fillStyle = "#1c120d"; g.font = `400 ${big}px "Instrument Serif", serif`; g.letterSpacing = `${-big * 0.045}px`; g.fillText(p.title, x, big * 0.92);
  g.fillStyle = "#8e1d24"; g.letterSpacing = `${-small * 0.02}px`; let s = small; do { g.font = `italic 400 ${s}px "Instrument Serif", serif`; s -= 2; } while (g.measureText(p.hook).width > W - 150 && s > 40);
  g.fillText(p.hook, x + 2, big * 0.92 + small * 1.16);
  // an arrow, and the rule under it all
  g.strokeStyle = "#1c120d"; g.lineWidth = 5; const ax = W - 82, ay = big * 0.92 + small * 0.55, r = 30; g.beginPath(); g.moveTo(ax - r, ay + r); g.lineTo(ax + r, ay - r); g.moveTo(ax - r * 0.7, ay - r); g.lineTo(ax + r, ay - r); g.lineTo(ax + r, ay + r * 0.7); g.stroke();
  g.fillStyle = "rgba(28, 18, 13, .5)"; g.fillRect(4, H - 5, W - 8, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

type Film = { el: HTMLVideoElement; tex: THREE.Texture; ok: boolean; on: boolean; ready: Promise<void> };

/** The films on screen play, up to a few at once, and the rest wait. On a phone each picture is handed to the graphics card by hand, one film per go, so scrolling keeps its time. */
function useFilms(playing: boolean, phone: boolean) {
  const films = useRef<Map<number, Film>>(new Map()), turn = useRef(0), fed = useRef(0);
  useEffect(() => { const all = films.current; return () => { all.forEach(({ el, tex }) => { el.pause(); el.removeAttribute("src"); el.load(); tex.dispose(); }); all.clear(); }; }, []);
  useEffect(() => { if (!playing) films.current.forEach((f) => { f.el.pause(); f.on = false; }); }, [playing]);
  const get = (i: number) => {
    let f = films.current.get(i); if (f) return f;
    const el = document.createElement("video"); el.muted = true; el.loop = true; el.playsInline = true; el.preload = "auto";
    const tex = phone ? new THREE.Texture(el) : new THREE.VideoTexture(el);
    tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
    const made: Film = { el, tex, ok: false, on: false, ready: filmUrl(i).then((url) => { el.src = url; }) };
    if (phone) el.addEventListener("loadedmetadata", () => { el.width = el.videoWidth; el.height = el.videoHeight; });
    el.addEventListener("playing", () => { made.ok = true; }); films.current.set(i, (f = made)); return f;
  };
  /** `near` is every sheet in sight, closest to the middle first */
  return (near: number[]) => {
    if (!playing) return null;
    const cast = near.slice(0, phone ? 2 : 4);
    films.current.forEach((f, i) => { if (f.on && !cast.includes(i)) { f.on = false; f.el.pause(); } });
    for (const i of cast) { const f = get(i); if (!f.on) { f.on = true; f.ready.then(() => { if (f.on) f.el.play().catch(() => { /* low-power mode: the still stays */ }); }); } }
    if (phone && cast.length && performance.now() - fed.current > (rolling() ? 60 : 30)) { const f = films.current.get(cast[turn.current++ % cast.length]); if (f?.ok && f.el.readyState >= 2) { fed.current = performance.now(); f.tex.needsUpdate = true; } }
    return films.current;
  };
}

function Sheets({ view, playing, phone }: { view: React.RefObject<PressView>; playing: boolean; phone: boolean }) {
  const { size } = useThree(), m = useMemo(() => press(size.width, size.height), [size.width, size.height]);
  const stills = useTexture(TEX), film = useFilms(playing, phone), [set, setSet] = useState<THREE.Texture[] | null>(null);
  const wide = m.cols === 2;
  useEffect(() => {
    let off = false, made: THREE.Texture[] = [];
    Promise.all([document.fonts.load('60px "Instrument Serif"'), document.fonts.load('italic 60px "Instrument Serif"')]).then(() => { if (off) return; made = PROJECTS.map((_, i) => caption(i, wide)); setSet(made); });
    return () => { off = true; made.forEach((t) => t.dispose()); };
  }, [wide]);
  const common = useMemo(() => ({ uFlat: { value: 1 }, uRoll: { value: 1 }, uSpeed: { value: 0 }, uTime: { value: 0 }, uHalf: { value: 1 } }), []);
  const mats = useMemo(() => stills.map((t, i) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const own = { ...common, uShow: { value: 1 }, uLean: { value: (i % 2 ? 1 : -1) * (0.75 + ((i * 7) % 5) * 0.09) }, uAt: { value: 0 }, map: { value: t as THREE.Texture } }, opt = { transparent: true, side: THREE.DoubleSide };
    return {
      film: new THREE.ShaderMaterial({ vertexShader: FILM.vertex, fragmentShader: FILM.fragment, ...opt, uniforms: { ...own, uFilm: { value: 0 }, uStir: { value: 0 }, uMis: { value: 0 }, uPoint: { value: new THREE.Vector2(0.5, 0.5) }, uPaper: { value: new THREE.Color(PAPER) } } }),
      words: new THREE.ShaderMaterial({ vertexShader: WORDS.vertex, fragmentShader: WORDS.fragment, ...opt, depthWrite: false, uniforms: { ...common, uShow: own.uShow, uLean: own.uLean, uIn: { value: 0 }, uPaper: { value: new THREE.Color(PAPER) }, uAt: { value: 0 }, map: { value: null as THREE.Texture | null } } }),
      shade: new THREE.ShaderMaterial({ vertexShader: SHADE.vertex, fragmentShader: SHADE.fragment, transparent: true, depthWrite: false, uniforms: { ...common, uShow: own.uShow, uLean: own.uLean, uAt: own.uAt } }),
    };
  }), [stills, common]);
  useEffect(() => { if (set) mats.forEach((x, i) => { x.words.uniforms.map.value = set[i]; }); }, [mats, set]);
  const geo = useMemo(() => ({ film: new THREE.PlaneGeometry(m.col, m.film, 30, 44), words: new THREE.PlaneGeometry(m.col, m.words, 30, 14), shade: new THREE.PlaneGeometry(m.col * 1.13, m.film * 1.2, 16, 30) }), [m]);
  const rows = useRef<(THREE.Group | null)[]>([]), was = useRef({ run: 0, v: 0, tap: 0 }), place = useRef(PROJECTS.map((_, i) => ({ row: Math.floor(i / m.cols), side: i % m.cols, show: 1 })));
  useEffect(() => { const poke = () => { was.current.tap = 1; }; addEventListener("pointerdown", poke, { passive: true }); return () => removeEventListener("pointerdown", poke); }, []);

  useFrame((s, dt) => {
    const v = view.current!, w = was.current, d = Math.min(Math.max(dt, 0.004), 0.1);
    const pull = Math.max(-1, Math.min(1, (v.run - w.run) / d / (size.height * 2.6))); w.run = v.run;
    w.v += (pull - w.v) * (1 - Math.exp(-d * 9)); w.tap *= Math.exp(-d * 3.4);
    common.uFlat.value = m.flat; common.uRoll.value = m.roll; common.uSpeed.value = w.v; common.uTime.value = s.clock.elapsedTime; common.uHalf.value = m.col / 2;
    v.lag *= Math.exp(-d * 5); if (Math.abs(v.lag) < 0.5) v.lag = 0;
    const seen: [number, number][] = [], glide = 1 - Math.exp(-d * 5.5); let over = -1;
    mats.forEach((x, i) => {
      const p = place.current[i], slot = v.slots[i], out = slot < 0;
      if (!out) { const row = Math.floor(slot / m.cols), side = slot % m.cols; if (p.show < 0.02) { p.row = row; p.side = side; } p.row += (row - p.row) * glide; p.side += (side - p.side) * glide; }
      p.show += ((out ? 0 : 1) - p.show) * (1 - Math.exp(-d * (out ? 11 : 6))); x.film.uniforms.uShow.value = p.show;
      x.film.uniforms.uMis.value = Math.max(0, v.mis * 1.25 - (i % 3) * 0.12);
      const at = v.run + v.lag - p.row * m.pitch + m.rest, cx = m.cols === 2 ? (p.side * 2 - 1) * (m.col + m.gap) / 2 : 0;
      const ink = x.words.uniforms.uIn, due = at - m.film / 2 > -m.low * 0.94 && p.show > 0.5 ? 1 : 0; ink.value = due ? Math.min(1, ink.value + d * 1.15) : Math.max(0, ink.value - d * 3);
      x.film.uniforms.uAt.value = at; x.words.uniforms.uAt.value = at - m.film / 2 - m.words / 2 - (wide ? 10 : 7);
      const g = rows.current[i], reach = m.flat + m.roll * 3.2 + m.film; if (g) { g.visible = p.show > 0.01 && at < reach + m.film && at > -m.low - m.film; g.position.x = cx; }
      if (!out && at < m.flat + m.film * 0.6 && at > -m.low - m.film * 0.45) seen.push([Math.abs(at) + (i % 2) * 0.1, i]);
      let stir = Math.abs(w.v) * 0.9 + (phone ? 0.3 : 0.12);
      if (v.at && !out) { const on = v.paper ? v.paper(...v.at) : v.at, px = on[0], py = on[1] + m.head / 2, u = (px - cx) / m.col + 0.5, y = (py - at) / m.film + 0.5; if (py < m.flat && u > 0 && u < 1 && y > -(m.words + 10) / m.film && y < 1) { over = i; x.film.uniforms.uPoint.value.set(u, y); stir += phone ? w.tap : 0.6 + w.tap * 0.8; } }
      const q = x.film.uniforms.uStir; q.value += (Math.min(1.3, stir) - q.value) * (1 - Math.exp(-d * 5));
    });
    v.over = over;
    const run = film(seen.sort((a, b) => a[0] - b[0]).map((x) => x[1]));
    run?.forEach((f, i) => { if (f.ok && f.el.readyState >= 2 && (!phone || f.tex.version > 0)) { mats[i].film.uniforms.map.value = f.tex; mats[i].film.uniforms.uFilm.value = 1; } });
  });

  return <group position-y={-m.head / 2}>{mats.map((x, i) => (
    <group key={PROJECTS[i].id} ref={(g) => { rows.current[i] = g; }}>
      {!phone && <mesh geometry={geo.shade} material={x.shade} frustumCulled={false} renderOrder={1} />}
      <mesh geometry={geo.film} material={x.film} frustumCulled={false} renderOrder={2} />
      {set && <mesh geometry={geo.words} material={x.words} frustumCulled={false} renderOrder={3} />}
    </group>
  ))}</group>;
}

const rng = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

/** Petals off the bougainvillea over the shop door, coming down in front of the paper and behind it. */
const PETAL = {
  vertex: /* glsl */ `attribute vec4 aSeed; attribute vec3 aColor; uniform float uTime, uRun; uniform vec2 uSize; varying vec2 vUv; varying vec3 vC; varying float vL;
    void main(){ vUv = uv; vC = aColor; float t = uTime * (.05 + .05 * aSeed.z) + aSeed.y + uRun * (.35 + aSeed.w * .5) / uSize.y, k = 1.25 * uSize.y;
      float a = uTime * (.5 + aSeed.x) + aSeed.y * 40., b = uTime * (.8 + aSeed.z * .9) + aSeed.x * 20.; vec3 p = vec3((uv - .5) * vec2(17., 23.) * (.7 + aSeed.w), 0.);
      p.z = sin(uv.y * 3.) * 5.; p.yz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.yz; p.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xy; vL = .72 + .28 * abs(cos(b));
      // the paper pulls the air up with it, so they fall against the scroll
      vec3 c = vec3((aSeed.x - .5) * 1.15 * uSize.x + sin(uTime * .5 + aSeed.y * 30.) * 46., (.5 - fract(t - 2. * uRun * (.35 + aSeed.w * .5) / uSize.y)) * k, mix(-420., 190., aSeed.w));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(c + p, 1.); }`,
  fragment: /* glsl */ `varying vec2 vUv; varying vec3 vC; varying float vL; void main(){ float y = vUv.y, w = pow(sin(3.14159 * clamp(y, 0., 1.)), .7) * .47, a = smoothstep(w, w - .1, abs(vUv.x - .5)); if (a < .02) discard; gl_FragColor = vec4(mix(vC * .62, vC, y) * vL, a * .95);
      #include <colorspace_fragment>
    }`,
};
const HUES = ["#d81f68", "#ee5b93", "#f493b8", "#eda23a", "#c93b2e", "#5d8a45"].map((c) => new THREE.Color(c));
function Petals({ view, count, near }: { view: React.RefObject<PressView>; count: number; /** the few that pass in front of the paper */ near?: boolean }) {
  const { size } = useThree();
  const { geo, mat } = useMemo(() => {
    const r = rng(near ? 57 : 31), g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1, 1, 4); g.index = base.index; g.setAttribute("position", base.attributes.position); g.setAttribute("uv", base.attributes.uv); g.instanceCount = count;
    const seed = new Float32Array(count * 4), col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { seed.set([r(), r(), r(), near ? 0.75 + r() * 0.25 : r() * 0.55], i * 4); const c = HUES[Math.floor(r() * HUES.length)]; col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 4)); g.setAttribute("aColor", new THREE.InstancedBufferAttribute(col, 3));
    return { geo: g, mat: new THREE.ShaderMaterial({ vertexShader: PETAL.vertex, fragmentShader: PETAL.fragment, uniforms: { uTime: { value: 0 }, uRun: { value: 0 }, uSize: { value: new THREE.Vector2() } }, transparent: true, side: THREE.DoubleSide, depthWrite: false }) };
  }, [count, near]);
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((s) => { const u = (mesh.current!.material as THREE.ShaderMaterial).uniforms; u.uTime.value = s.clock.elapsedTime; u.uRun.value = view.current!.run; u.uSize.value.set(size.width, size.height); });
  return <mesh ref={mesh} geometry={geo} material={mat} frustumCulled={false} renderOrder={near ? 5 : 0} />;
}

/** The network that used to sit in the dark, drawn in ink on the paper behind, with a red signal running along its links. */
const LINK = {
  vertex: /* glsl */ `attribute float aT; attribute vec2 aSeed; varying float vT, vZ; varying vec2 vS; void main(){ vT = aT; vS = aSeed; vec4 p = modelViewMatrix * vec4(position, 1.); vZ = smoothstep(-3200., -1500., p.z); gl_Position = projectionMatrix * p; }`,
  fragment: /* glsl */ `uniform float uTime; varying float vT, vZ; varying vec2 vS; void main(){ float d = fract(uTime * (.1 + .16 * vS.x) + vS.y) * 1.7 - .35 - vT, pulse = smoothstep(.34, 0., d) * step(0., d); gl_FragColor = vec4(mix(vec3(.30, .19, .11), vS.x > .5 ? vec3(.76, .10, .11) : vec3(.86, .46, .08), pulse), (.16 + .72 * pulse) * vZ); }`,
};
const NODE = {
  vertex: /* glsl */ `attribute vec2 aSeed; uniform float uTime, uPx; varying float vA; varying vec2 vS; void main(){ vS = aSeed; vec4 p = modelViewMatrix * vec4(position, 1.); vA = smoothstep(-3200., -1500., p.z); gl_PointSize = uPx * (5. + 6. * aSeed.x + 3. * pow(.5 + .5 * sin(uTime * (.8 + aSeed.x) + aSeed.y * 6.28), 6.)) * 1800. / -p.z; gl_Position = projectionMatrix * p; }`,
  fragment: /* glsl */ `varying float vA; varying vec2 vS; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vS.x > .72 ? vec3(.70, .08, .10) : vec3(.27, .17, .10), smoothstep(1., .7, r) * vA * (vS.x > .72 ? .75 : .38)); }`,
};
function Network({ view, count }: { view: React.RefObject<PressView>; count: number }) {
  const group = useRef<THREE.Group>(null), { size } = useThree();
  const built = useMemo(() => {
    const r = rng(77), pts: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) pts.push(new THREE.Vector3((r() - 0.5) * 2.6, (r() - 0.5) * 3.4, (r() - 0.5) * 0.9));
    const pos: number[] = [], t: number[] = [], seed: number[] = [], seen = new Set<string>();
    pts.forEach((p, i) => pts.map((q, j) => [p.distanceToSquared(q), j]).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 3).forEach(([, j]) => {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`; if (seen.has(key)) return; seen.add(key);
      const q = pts[j], mid = p.clone().add(q).multiplyScalar(0.5).add(new THREE.Vector3((r() - 0.5) * 0.09, (r() - 0.5) * 0.09, 0)), c = new THREE.QuadraticBezierCurve3(p, mid, q), a = r(), b = r();
      for (let k = 0; k < 8; k++) for (const e of [k, k + 1]) { const o = c.getPoint(e / 8); pos.push(o.x, o.y, o.z); t.push(e / 8); seed.push(a, b); }
    }));
    const lines = new THREE.BufferGeometry(); lines.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); lines.setAttribute("aT", new THREE.Float32BufferAttribute(t, 1)); lines.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 2));
    const cells = new THREE.BufferGeometry().setFromPoints(pts); cells.setAttribute("aSeed", new THREE.Float32BufferAttribute(pts.flatMap(() => [r(), r()]), 2));
    const opt = { transparent: true, depthWrite: false, depthTest: false };
    return { lines, cells, a: new THREE.ShaderMaterial({ vertexShader: LINK.vertex, fragmentShader: LINK.fragment, uniforms: { uTime: { value: 0 } }, ...opt }), b: new THREE.ShaderMaterial({ vertexShader: NODE.vertex, fragmentShader: NODE.fragment, uniforms: { uTime: { value: 0 }, uPx: { value: 1 } }, ...opt }) };
  }, [count]);
  useFrame((s) => {
    const g = group.current!, t = s.clock.elapsedTime, h = size.height; g.scale.set(h * 0.95, h * 0.95, h); const [lx, ly] = view.current!.lean; g.position.set(lx * size.width * 0.07, view.current!.run * 0.16 - h * 0.35 + ly * h * 0.06, -h * 0.45); g.rotation.y = Math.sin(t * 0.05) * 0.12 - lx * 0.1;
    g.children.forEach((c) => { const u = ((c as THREE.Mesh).material as THREE.ShaderMaterial).uniforms; u.uTime.value = t; if (u.uPx) u.uPx.value = s.gl.getPixelRatio(); });
  });
  return <group ref={group}><lineSegments geometry={built.lines} material={built.a} frustumCulled={false} renderOrder={-2} /><points geometry={built.cells} material={built.b} frustumCulled={false} renderOrder={-1} /></group>;
}

/**
 * Paper birds. They make for the pointer, each to its own spot around it, swing wide when it turns and
 * catch up with quick wings; left alone they wander. On a phone they go where you last touched.
 */
const BIRD = {
  vertex: /* glsl */ `attribute vec2 aBird; attribute vec3 aHue; uniform float uTime; varying float vSide; varying vec3 vC;
    void main(){ vec3 p = position; float out_ = abs(p.x), beat = sin(uTime * (9. + aBird.y * 5.) + aBird.x * 6.28) * .75 + .25; p.z += out_ * beat * .95; p.x *= 1. - abs(beat) * .28; p.y -= out_ * out_ * .22;
      vSide = .5 + .5 * sign(position.x) * (beat > 0. ? 1. : -1.); vSide = mix(.5, vSide, step(.01, out_)); vC = aHue; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`,
  fragment: /* glsl */ `varying float vSide; varying vec3 vC; void main(){ gl_FragColor = vec4(vC * (.66 + .34 * vSide), 1.);
      #include <colorspace_fragment>
    }`,
};
const FLOCK = ["#3a2a20", "#8e1d24", "#3a2a20", "#6d5643", "#c98a34"].map((c) => new THREE.Color(c));
function Birds({ view, count }: { view: React.RefObject<PressView>; count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null), { size } = useThree(), last = useRef<[number, number] | null>(null);
  const { geo, mat, flock } = useMemo(() => {
    const r = rng(91), g = new THREE.BufferGeometry();
    // two swept wings, a body folded down the middle, a tail
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, .34, 0, 0, -.22, 0, 1, -.1, 0, 0, .34, 0, -1, -.1, 0, 0, -.22, 0, 0, .62, 0, -.09, .1, 0, .09, .1, 0, -.09, .1, 0, 0, -.3, 0, .09, .1, 0, 0, -.18, 0, -.2, -.62, 0, .2, -.62, 0], 3));
    const a = new Float32Array(count * 2); for (let i = 0; i < count; i++) a.set([r(), r()], i * 2); g.setAttribute("aBird", new THREE.InstancedBufferAttribute(a, 2));
    g.setAttribute("aHue", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: count }, (_, i) => FLOCK[i % FLOCK.length].toArray()).flat()), 3));
    return { geo: g, mat: new THREE.ShaderMaterial({ vertexShader: BIRD.vertex, fragmentShader: BIRD.fragment, uniforms: { uTime: { value: 0 } }, side: THREE.DoubleSide }),
      flock: Array.from({ length: count }, () => ({ x: (r() - 0.5) * 900, y: (r() - 0.5) * 500, vx: 0, vy: 0, a: r() * 6.28, far: 46 + r() * 150, turn: (r() > 0.5 ? 1 : -1) * (0.35 + r() * 0.6), keen: 5 + r() * 6, big: 9 + r() * 9, z: 46 + r() * 110 })) };
  }, [count]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame((s, dt) => {
    const d = Math.min(dt, 0.05), t = s.clock.elapsedTime, at = view.current!.at; if (at) last.current = [at[0], at[1]];
    const idle: [number, number] = [Math.sin(t * 0.23) * size.width * 0.34, Math.sin(t * 0.37 + 1) * size.height * 0.26], [gx, gy] = (at ?? (count < 8 ? null : last.current)) || idle;
    flock.forEach((b, i) => {
      b.a += b.turn * d; const wx = gx + Math.cos(b.a) * b.far + Math.sin(t * 0.9 + i * 2.1) * 26, wy = gy + Math.sin(b.a) * b.far * 0.62 + Math.cos(t * 1.1 + i) * 18;
      b.vx += ((wx - b.x) * b.keen - b.vx * 3.1) * d; b.vy += ((wy - b.y) * b.keen - b.vy * 3.1) * d;
      const v = Math.hypot(b.vx, b.vy), most = 1500; if (v > most) { b.vx *= most / v; b.vy *= most / v; } b.x += b.vx * d; b.y += b.vy * d;
      o.position.set(b.x, b.y, b.z); o.rotation.set(0.5, Math.max(-0.7, Math.min(0.7, b.vx / 900)), Math.atan2(b.vy, b.vx) - Math.PI / 2, "ZXY"); o.scale.setScalar(b.big); o.updateMatrix(); mesh.current!.setMatrixAt(i, o.matrix);
    });
    mesh.current!.instanceMatrix.needsUpdate = true; (mesh.current!.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
  });
  return <instancedMesh ref={mesh} args={[geo, mat, count]} frustumCulled={false} renderOrder={6} />;
}

/** One unit is one pixel at the front of the press, so the page and the paper agree about distances. The eye leans with the pointer, looking always at the same spot on the paper, so what lies behind slides past it. */
function Eye({ view }: { view: React.RefObject<PressView> }) {
  const { camera, size } = useThree(), lean = useRef({ x: 0, y: 0 }), ray = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => { const v = view.current!; v.paper = (x, y) => { ray.set((x / size.width) * 2, (y / size.height) * 2, 0.5).unproject(camera).sub(camera.position); const k = -camera.position.z / ray.z; return [camera.position.x + ray.x * k, camera.position.y + ray.y * k]; }; return () => { v.paper = null; }; }, [view, camera, size, ray]);
  useFrame((_, dt) => {
    const at = view.current!.at, l = lean.current, k = 1 - Math.exp(-Math.min(dt, 0.1) * 3.2), hand = size.width <= 760; l.x += ((at && !hand ? at[0] / size.width : 0) - l.x) * k; l.y += ((at && !hand ? at[1] / size.height : 0) - l.y) * k;
    view.current!.lean = [l.x * 2, l.y * 2]; camera.position.x = l.x * size.width * 0.28; camera.position.y = l.y * size.height * 0.28 + size.height * (hand ? 0.1 : 0.13); camera.position.z = (size.height / 2 / Math.tan((FOV * Math.PI) / 360)) * (1 - 0.16 * view.current!.mis); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); // from a little above, so you see the paper go over the top and away
  });
  useEffect(() => { const c = camera as THREE.PerspectiveCamera; c.position.set(0, 0, size.height / 2 / Math.tan((FOV * Math.PI) / 360)); c.near = 200; c.far = 9000; c.updateProjectionMatrix(); }, [camera, size]);
  return null;
}

/**
 * The F.O.R.G.E. card grows to fill the screen, and what it fills it with is printer's ink. Once the press has the screen
 * the ink pulls in from the edges and runs away to a last drop, and leaves cyan, magenta and yellow at its rim.
 */
const INK = {
  vertex: /* glsl */ `varying vec2 vP; uniform float uAspect; void main(){ vP = position.xy * vec2(uAspect, 1.); gl_Position = vec4(position.xy, 0., 1.); }`,
  fragment: /* glsl */ `uniform float uGone, uTime, uTop; uniform vec3 uInk; varying vec2 vP; ${NOISE}
    float shore(vec2 p){ float t = uTime * .5;
      vec2 w = p + .22 * vec2(snoise(p * .8 + vec2(t, 3.)), snoise(p * .8 + vec2(7., -t)));
      float n = snoise(w * .95 + vec2(1.7, t * .7)) * .34 + snoise(w * 2.3 - t * .6) * .10, big = smoothstep(1., .25, uGone);
      return length(w * vec2(.74, 1.12) - vec2(.06, -.05)) + n * (.35 + .9 * big) - mix(2.3, -.24, uGone); }
    void main(){
      float d = shore(vP), off = .022 + .03 * uGone, px = fwidth(d) * 1.2;
      // on a phone it scrolls in from below, so its top is a shoreline as well
      float lip = (vP.y - 1. + .13 + .05 * sin(vP.x * 5. + uTime) + .035 * snoise(vec2(vP.x * 3., uTime * .4))) ; lip = mix(-9., lip, uTop); d = max(d, lip);
      float on = smoothstep(px, -px, d), c = smoothstep(px, -px, max(shore(vP + vec2(off, off * .4)), lip) - .012), m = smoothstep(px, -px, max(shore(vP - vec2(off * .8, -off * .5)), lip) - .006), y = smoothstep(px, -px, max(shore(vP + vec2(-off * .2, -off)), lip) - .016);
      vec3 rim = mix(vec3(1.), vec3(.05, .66, .86), c) * mix(vec3(1.), vec3(.93, .16, .52), m) * mix(vec3(1.), vec3(1., .82, .12), y); float any = max(c, max(m, y));
      // thick and wet: lit along the edge, darker in the middle
      float wet = smoothstep(-.16, 0., d), shine = smoothstep(.035, 0., abs(d + .055 + .012 * snoise(vP * 4.))) * smoothstep(-.2, .7, vP.y - vP.x * .4 + .2) * smoothstep(0., .12, uGone);
      vec3 ink = uInk * (1. - .10 * wet * smoothstep(0., .1, uGone)) + shine * vec3(.50, .47, .45);
      float a = max(on, any * .9); if (a < .004) discard;
      gl_FragColor = vec4(mix(rim, ink, on), a);
      #include <colorspace_fragment>
    }`,
};
function Ink({ view, phone }: { view: React.RefObject<PressView>; phone: boolean }) {
  const mesh = useRef<THREE.Mesh>(null), gone = useRef(0), { size } = useThree();
  const { geo, mat } = useMemo(() => ({ geo: new THREE.PlaneGeometry(2, 2), mat: new THREE.ShaderMaterial({ vertexShader: INK.vertex, fragmentShader: INK.fragment, transparent: true, depthTest: false, depthWrite: false, uniforms: { uGone: { value: 0 }, uTime: { value: 0 }, uTop: { value: 0 }, uAspect: { value: 1 }, uInk: { value: new THREE.Color("#0c0b10") } } }) }), []);
  useFrame((s, dt) => {
    const v = view.current!, d = Math.min(dt, 0.05); gone.current = v.up ? Math.min(1, gone.current + Math.min(dt, 0.14) / 1.3) : 0; // by the clock, so a slow phone isn't left in the dark
    const k = gone.current, u = (mesh.current!.material as THREE.ShaderMaterial).uniforms; mesh.current!.visible = k < 1;
    u.uGone.value = 1 - Math.pow(1 - k, 1.9); u.uTime.value = s.clock.elapsedTime; u.uAspect.value = size.width / size.height; u.uTop.value = 0;
    const m = Math.max(0, 1 - Math.max(0, k - 0.12) / 0.88); v.mis = m * m;
  });
  return <mesh ref={mesh} geometry={geo} material={mat} frustumCulled={false} renderOrder={20} />;
}

export default function PressScene({ view, live, films, phone }: { view: React.RefObject<PressView>; live: boolean; films: boolean; phone: boolean }) {
  const state = useRef<LiquidState>({ wave: 0, fade: 0 });
  useEffect(() => { if (films) void warmFilms([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].slice(0, N)); }, [films]);
  return (
    <Canvas flat className="pr-canvas" frameloop={live ? "demand" : "never"} dpr={1} camera={{ fov: FOV }} gl={{ alpha: false, antialias: false, powerPreference: "high-performance" }} onCreated={({ gl }) => { gl.debug.checkShaderErrors = false; }}>
      <color attach="background" args={[PAPER]} />
      <Eye view={view} />
      <Tick live={live} millions={phone ? 0.85 : 2.6} most={phone ? 2 : 1.75} least={phone ? 1.35 : 1} rest={30} roll={60} />
      <Network view={view} count={phone ? 34 : 110} />
      <Suspense fallback={null}><Sheets view={view} playing={live && films} phone={phone} /></Suspense>
      <Petals view={view} count={phone ? 18 : 60} /><Petals near view={view} count={phone ? 3 : 7} />
      <Birds view={view} count={phone ? 7 : 15} />
      <Ink view={view} phone={phone} />
      {/* a phone keeps the water inside each film; a mouse can stir the whole page */}
      {!phone && <LiquidPass state={state} />}
    </Canvas>
  );
}
