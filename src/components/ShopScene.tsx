"use client";
import { useEffect, useRef, useState } from "react";
import { Fluid, LIQUID_GLSL } from "@/lib/fluid";
import { makeAirborne } from "@/lib/airborne";
import { gate, lull, onPace, sharpness } from "@/lib/pace";

/**
 * The bookshop front. The picture itself is a ray-traced still I modelled for this page; this
 * file makes it feel like a place. A second image stores distance and which pixels are leaves,
 * so the front shifts as you move, the creepers sway, the bulbs breathe,
 * and birds and petals go by. The whole thing sits
 * behind a thin layer of liquid that the pointer or a finger drags about.
 */

export type Frame = { src: string; data: string; /** the same view with the lamps off, and by day */ dark?: string; day?: string; ar: number; door: [number, number] };
// where things are in each picture, measured from the camera that rendered it
export const WIDE: Frame = { src: "/shop/wide.webp", data: "/shop/wide-data.webp", ar: 1.6, door: [0.4832, 0.5644] };
export const WIDE_NIGHT: Frame = { ...WIDE, src: "/shop/night-lit-wide.webp", dark: "/shop/night-dark-wide.webp", day: WIDE.src };
export const TALL: Frame = { src: "/shop/tall.webp", data: "/shop/tall-data.webp", ar: 1080 / 2224, door: [0.4815, 0.65] };
export const TALL_NIGHT: Frame = { ...TALL, src: "/shop/night-lit-tall.webp", dark: "/shop/night-dark-tall.webp", day: TALL.src };

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const DRAW = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D pic, dat, vel, dye, off, noon;
uniform vec2 res, look, door; uniform float ar, t, e, wave, lamp, sun; uniform vec4 orb[28]; uniform int many;

// screen -> picture, filling the screen whatever its shape
vec2 cover(vec2 s){
  float a = res.x / res.y; vec2 k = a > ar ? vec2(1., ar / a) : vec2(a / ar, 1.);
  return (s - .5) * k * .955 + vec2(.5, a > ar * .998 && ar > 1. ? .545 : .5);
}

${LIQUID_GLSL}
void main(){
  vec2 slope; float thick; vec2 f = liquid(vel, dye, v, slope, thick);
  vec2 s = v - f - vec2(sin(v.y * 9. + t * 1.4), cos(v.x * 7. - t * 1.1)) * wave * .006;
  s.y = 1. - s.y;
  vec2 base = cover(s);
  float zoom = 1. + e * e * 5.2;
  // walk towards the door; near things slide past faster than far ones
  vec2 u = door + (base - door) / zoom;
  float soft = 1.5 + e * 9.;
  for (int i = 0; i < 2; i++) {
    float d = textureLod(dat, u, soft).r;
    float z = 1. + e * e * 5.2 * (.86 + .34 * d);
    u = door + (base - door) / z + look * (d - .42) * vec2(.078 / max(ar, .6), .05) * (1. - e);
  }
  vec2 dm = texture(dat, u).rg;
  float leaf = dm.g;
  float ph = u.x * 34. + u.y * 21.;
  u += leaf * vec2(sin(t * 1.15 + ph) + .5 * sin(t * 2.6 + ph * 1.7), .5 * cos(t * 1.4 + ph)) * vec2(.0011 / max(ar, .6), .0011);
  vec3 c = texture(pic, u).rgb;
  if (wet > 0.) { vec2 spl = vec2(f.x, -f.y) * (.05 + length(f) * 1.6); c.r = texture(pic, u + spl).r; c.b = texture(pic, u - spl).b; }

  if (lamp < 1.) {
    // lights people have left: each one shows the bit of the shop it hangs in
    float near = 0.; vec3 halo = vec3(0.);
    for (int i = 0; i < many; i++) {
      vec2 d = (v - f - orb[i].xy) * vec2(res.x / res.y, 1.) / orb[i].w; float r = dot(d, d);
      near += orb[i].z * exp(-r * 52.); halo += orb[i].z * vec3(1., .66, .3) * (exp(-r * 900.) * .5 + exp(-r * 60.) * .09);
    }
    near = 1. - exp(-near * 1.5);
    c = mix(texture(off, u).rgb, c * mix(1., 1.12, near), clamp(lamp + near * (1. - lamp), 0., 1.)) + halo * (1. - lamp);
  }
  if (sun > 0.) {
    // the shadow of the street climbs the wall, and the light turns red just ahead of it
    float line = 1.45 - sun * 1.9, up = v.y + .05 * sin(v.x * 5. + 1.), s = smoothstep(line - .34, line + .34, up);
    vec3 d = texture(noon, u).rgb; float red = smoothstep(0., .5, s) * smoothstep(1.25, .35, s) * smoothstep(1., .8, sun);
    c = mix(c, d * mix(vec3(1.), vec3(1.4, .68, .38), red), s);
  }

  // bulbs: the brightest warm spots breathe, each on its own beat
  float hot = smoothstep(.80, 1., min(c.r, c.g * 1.12));
  c *= 1. + hot * .16 * sin(t * 2.1 + floor(u.x * 40.) * 2.3);
  vec3 g = textureLod(pic, u, 5.).rgb;
  c += lamp * max(g - .52, 0.) * (.55 + .12 * sin(t * .9));

  c += gloss(slope, thick) * (1. - e);
  vec2 q = v - .5; c *= 1. - .38 * smoothstep(.12, .62, dot(q, q));
  o = vec4(mix(c, vec3(.965, .918, .824), smoothstep(.66, .97, e)), 1.);
}`;

const load = (src: string) => fetch(src).then((r) => r.blob()).then((b) => createImageBitmap(b)).catch(() => plain(src));
// older browsers: an ordinary picture, unpacked when it is handed over
const plain = (src: string) => new Promise<HTMLImageElement>((ok, no) => {
  const i = new Image();
  i.onload = () => i.decode().then(() => ok(i), () => ok(i));
  i.onerror = no; i.src = src;
});

type Props = { live: boolean; frame: Frame; progress: React.RefObject<number>; onReady: () => void; /** 1 with the lamps on, 0 with them off */ lamp?: React.RefObject<number>; /** 1 in the afternoon, 0 once the sun is down */ sun?: React.RefObject<number>; /** lights left by visitors: x, y, strength, reach */ orbs?: React.RefObject<Float32Array> };

export default function ShopScene({ live, frame, progress, onReady, lamp, sun, orbs }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), [life, setLife] = useState(0);
  const run = useRef<{ start: () => void; stop: () => void } | null>(null);
  const liveRef = useRef(live);

  useEffect(() => { liveRef.current = live; if (live) run.current?.start(); else run.current?.stop(); }, [live]);

  useEffect(() => {
    const cv = canvas.current!;
    const gl = cv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) { cv.classList.add("on"); cv.style.background = `url(${frame.src}) center / cover`; onReady?.(); return; } // the still picture
    let dead = false, raf = 0;
    // A phone that runs short of memory takes the picture back without asking. Show the still one behind, and start over on a clean canvas.
    const lost = (e: Event) => { e.preventDefault(); if (dead) return; cv.style.display = "none"; cancelAnimationFrame(raf); raf = 0; dead = true; setTimeout(() => setLife((n) => n + 1), 500); };
    cv.addEventListener("webglcontextlost", lost);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = matchMedia("(pointer: coarse)").matches;

    const program = (fs: string) => {
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]] as const) {
        const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      }
      gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p);
      const at: Record<string, WebGLUniformLocation | null> = {};
      return { p, u: (n: string) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) };
    };
    const draw = program(DRAW), fluid = new Fluid(gl, touch);
    const tri = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tri);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const texture = (img: TexImageSource | null, mip = false, w = 1, h = 1) => {
      const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
      if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      return t;
    };

    // birds by day; after dark only a few petals are left in the air
    const air = makeAirborne(gl, frame.dark ? 12 : touch ? 22 : 46, !frame.dark);

    const due = gate(touch ? 24 : 30, 20);
    let W = 0, H = 0;
    const size = () => {
      const r = cv.getBoundingClientRect(), scale = sharpness(r.width, r.height, touch ? (frame.day ? 0.36 : 0.62) : 1.7, 1.4), w = Math.round(r.width * scale), h = Math.round(r.height * scale);
      if (w && h && (w !== W || h !== H)) { W = cv.width = w; H = cv.height = h; }
    };
    const ro = new ResizeObserver(size); ro.observe(cv); const unpace = onPace(size);

    const ptr = { x: 0.5, y: 0.5, lx: 0.5, inside: false }, look = { x: 0, y: 0 };
    const move = (ev: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      ptr.x = (ev.clientX - r.left) / r.width; ptr.y = 1 - (ev.clientY - r.top) / r.height;
      if (!ptr.inside) { ptr.lx = ptr.x; ptr.inside = true; }
    };
    const leave = () => { ptr.inside = false; };
    addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", move, { passive: true });
    addEventListener("pointerup", (ev) => { if (ev.pointerType !== "mouse") leave(); }, { passive: true }); document.addEventListener("pointerleave", leave);

    let shown = false, tex: WebGLTexture[] = [], e = 0, wave = 0, t0 = 0, before = 0;
    const paint = (now: number) => {
      raf = 0;
      if (dead || !tex.length) return;
      if (!still && liveRef.current && !due(now)) { raf = requestAnimationFrame(paint); return; }
      const dt = Math.min(0.05, (now - before) / 1000 || 0.016); before = now;
      if (!t0) t0 = now;
      const t = (now - t0) / 1000 + 20;

      const was = e; e += (progress.current! - e) * (1 - Math.exp(-dt * 8));
      wave += (Math.min(1, Math.abs(e - was) * 45) - wave) * 0.08;
      const vx = Math.max(-1, Math.min(1, (ptr.x - ptr.lx) * 12));
      ptr.lx = ptr.x;
      const tx = touch ? Math.sin(t * 0.35) * 0.6 : (ptr.x - 0.5) * 2, ty = touch ? Math.cos(t * 0.28) * 0.4 : (ptr.y - 0.5) * -2;
      look.x += (tx - look.x) * 0.05; look.y += (ty - look.y) * 0.05;
      if (!touch) { const box = cv.parentElement; box?.style.setProperty("--lx", (look.x * (1 - e)).toFixed(3)); box?.style.setProperty("--ly", (look.y * (1 - e)).toFixed(3)); }

      fluid.step(dt, { x: ptr.x, y: ptr.y, on: ptr.inside }, W / H, wave);
      gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.useProgram(draw.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
      [tex[0], tex[1], fluid.velocity, fluid.dye, tex[2], tex[3]].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
      ["pic", "dat", "vel", "dye", "off", "noon"].forEach((n, i) => gl.uniform1i(draw.u(n), i));
      gl.uniform2f(draw.u("res"), W, H); gl.uniform2f(draw.u("look"), look.x, look.y); gl.uniform2f(draw.u("door"), ...frame.door);
      gl.uniform1f(draw.u("ar"), frame.ar); gl.uniform1f(draw.u("t"), t); gl.uniform1f(draw.u("e"), e); gl.uniform1f(draw.u("wave"), wave); gl.uniform1f(draw.u("wet"), fluid.wet); gl.uniform1f(draw.u("lamp"), lamp ? lamp.current! : 1); if (orbs) { let n = 28; while (n && orbs.current![n * 4 - 2] < 0.003) n--; gl.uniform4fv(draw.u("orb"), orbs.current!); gl.uniform1i(draw.u("many"), n); } gl.uniform1f(draw.u("sun"), sun && frame.day && !still ? sun.current! : 0);
     
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      air(t, dt, W / H, look, Math.min(1, Math.abs(vx)) * (vx < 0 ? 0.25 : -0.12), (1 - Math.min(1, e * 2.2)) * (frame.dark ? 0.5 : 1));
      gl.bindBuffer(gl.ARRAY_BUFFER, tri);
      if (!shown) { shown = true; cv.classList.add("on"); }
      if (!still && liveRef.current) raf = requestAnimationFrame(paint);
    };
    run.current = {
      start: () => { if (!raf) { before = performance.now(); raf = requestAnimationFrame(paint); } },
      stop: () => { cancelAnimationFrame(raf); raf = 0; },
    };

    Promise.all([load(frame.src), load(frame.data), frame.dark ? load(frame.dark) : null, frame.day ? load(frame.day) : null]).then(async (sheets) => {
      // one at a time; all four together stop a phone for half a second
      const up: WebGLTexture[] = [];
      for (const [i, s] of sheets.entries()) { if (frame.day) await lull(); if (dead) return; up.push(texture(s, i < 2)); if (s && "close" in s) s.close(); }
      size(); tex = up;
      run.current!.start(); onReady();
    }).catch(() => { /* the plain picture underneath stays */ });

    return () => {
      cv.removeEventListener("webglcontextlost", lost); dead = true; cancelAnimationFrame(raf); ro.disconnect(); unpace();
      removeEventListener("pointermove", move); removeEventListener("pointerdown", move); document.removeEventListener("pointerleave", leave);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [frame, progress, onReady, lamp, sun, orbs, life]);

  return <canvas key={life} ref={canvas} className="shop-gl" />;
}
