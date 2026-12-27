"use client";
import { useEffect, useRef } from "react";
import { gate, onPace, sharpness } from "@/lib/pace";

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main() { v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D ground, lamps; uniform float t, up, gone, ar; uniform vec2 size; uniform vec4 hand; uniform vec3 drop;
const vec3 INK = vec3(.058, .038, .036), OX = vec3(.2, .038, .034), RED = vec3(.8, .184, .11), EMBER = vec3(.91, .38, .12), GOLD = vec3(.91, .65, .18);
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float field(vec2 p) { return n(p) * .62 + n(p * 2.1 + 7.) * .27 + n(p * 4.3 + 3.) * .11; }
void main() {
  vec2 q = v * vec2(ar, 1.);
  // the hand drags the sheet with it and leaves rings behind
  vec2 d = q - hand.xy * vec2(ar, 1.); float near = exp(-dot(d, d) * 34.);
  vec2 bend = hand.zw * near * (1. + .5 * sin(length(d) * 46. - t * 7.));
  vec2 e = q - drop.xy * vec2(ar, 1.); float l = length(e), ring = exp(-pow((l - drop.z * .55) * 13., 2.)) * exp(-drop.z * 2.4);
  bend += normalize(e + 1e-5) * ring * .035;
  vec2 slow = vec2(n(q * 3. + t * .12), n(q * 3. - t * .1 + 9.)) - .5;
  vec2 w = v - (bend + slow * (.006 + .05 * (1. - up))) / vec2(ar, 1.);
  vec2 u = vec2(w.x, 1. - w.y); vec3 k = texture(ground, u).rgb; vec2 lit = texture(lamps, u).rg, g = w * vec2(ar, 1.);
  float speck = h(floor(v * size) + floor(t * 6.) * .37), rough = (speck - .5) * .06, inland = k.b * smoothstep(.3, .7, k.g), sea = k.b * (1. - smoothstep(.3, .7, k.g));

  // the city: flat colour sliding under the streets, ink over oxblood, with a hard printed edge
  float f = field(g * 1.7 + vec2(t * .035, -t * .02)) + rough * .5, low = smoothstep(.5, .508, f);
  vec3 c = mix(vec3(.115, .034, .03), vec3(.225, .042, .034), low) + RED * low * (1. - smoothstep(.512, .52, f)) * .3;
  c = mix(c * .78, c * 1.55 + vec3(.085, .034, .02), smoothstep(.1, .4, k.r));
  c = mix(c, OX * (.75 + .9 * k.g), smoothstep(.2, .5, k.g) * (1. - k.b));
  // windows: a few of them lit, some going on and off
  vec2 cell = floor(g * 150.); float lamp = h(cell), blink = .5 + .5 * sin(t * (.25 + lamp) + lamp * 40.);
  c += mix(EMBER, GOLD, h(cell + 3.)) * smoothstep(.55, .8, k.r) * step(.84, lamp) * (.25 + .55 * blink);
  // creeks and lakes, as bands of solid colour going downstream
  float s = field(vec2(g.x * 7. + n(g * 5.) * .8, g.y * 2.6 + t * .16)) + rough;
  vec3 r = mix(OX * 1.9, RED, smoothstep(.36, .372, s)); r = mix(r, EMBER, smoothstep(.52, .532, s)); r = mix(r, GOLD, smoothstep(.64, .652, s));
  c = mix(c, r * .86, inland);
  // the Arabian Sea: long swells of flat colour, darker the further out, and surf where it meets the land
  float near2 = 1. - textureLod(ground, u, 5.).b, far = 1. - textureLod(ground, u, 6.6).b, swell = field(vec2(g.x * 2.2 - t * .03, g.y * 5.5 + n(g * 3. + t * .05) * 1.2 + t * .05)) + rough;
  vec3 deep = mix(vec3(.024, .034, .062), vec3(.036, .056, .1), smoothstep(.42, .428, swell)); deep = mix(deep, vec3(.055, .086, .145), smoothstep(.56, .568, swell) * (.45 + far));
  float roll = fract(near2 * 3.4 - t * .09 + n(g * 9.) * .5), surf = smoothstep(.0, .05, roll) * (1. - smoothstep(.1, .34, roll)) * smoothstep(.02, .5, near2);
  deep += mix(RED, EMBER, near2) * surf * .5 + RED * smoothstep(.12, .75, near2) * .2;
  c = mix(c, deep, sea);
  // a lit edge where the two meet
  float edge = textureLod(ground, u, 1.6).b * (1. - inland); c += mix(EMBER, GOLD, .35) * smoothstep(.18, .5, edge) * (1. - smoothstep(.5, .86, edge)) * .6;
  // the railway, the bridges, and every lamp along the shore
  c = mix(c, vec3(.5, .2, .11), lit.y * .62 * smoothstep(.05, .3, lit.y));
  float bead = smoothstep(.12, .6, lit.x), halo = textureLod(lamps, u, 3.4).r;
  c += GOLD * bead * (1.1 + .3 * sin(t * 1.7 + g.x * 60.)) + mix(EMBER, GOLD, .5) * halo * 2.6;

  // arriving: the sheet is all red, and the ink eats into it from the first station outwards
  float a = up * 1.85 - length((g - vec2(.32 * ar, .56)) * vec2(.75, 1.)) - (field(g * 3.4 + 20. - t * .05) - .5) * .85 + rough, sheet = 1. - smoothstep(0., .012, a), burn = (1. - smoothstep(0., .07, a)) * (1. - sheet);
  float m = field(g * 1.25 + vec2(-t * .1, t * .06) + 40.); vec3 hot = mix(RED, EMBER, smoothstep(.5, .508, m)); hot = mix(hot, GOLD, smoothstep(.6, .608, m)); hot = mix(hot, vec3(.5, .08, .06), 1. - smoothstep(.36, .368, m));
  hot *= 1. - k.r * .16;
  c = mix(c + GOLD * burn * .75, hot, sheet);
  // the sheet has a torn, grainy edge, seen only while the camera is low
  vec2 m2 = min(v, 1. - v) * vec2(ar, 1.); float slim = step(ar, 1.); c *= 1. + slim * .28; c = mix(INK, c, smoothstep(.02 - slim * .03, .16 - slim * .11, min(m2.x, m2.y) + (field(g * 6.) - .5) * .12 + rough * 1.5));
  // leaving: it dries out in grain
  c = mix(c, INK, smoothstep(0., .25, gone * 1.35 - field(g * 5. + 60.) + rough * 3.));
  o = vec4(c * (1. + (speck - .5) * .2) + (speck - .5) * .014, sea);
}`;
/**
 * What a phone runs. The shader above is asked for one good picture, and this lays the parts that
 * move over it: a swell on the water, the lamps, the opening and the way out. The slow parts are
 * skipped whenever they have nothing to show.
 */
const LIGHT = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D plate, lamps; uniform float t, up, gone, ar; uniform vec3 drop;
const vec3 INK = vec3(.058, .038, .036), RED = vec3(.8, .184, .11), EMBER = vec3(.91, .38, .12), GOLD = vec3(.91, .65, .18);
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
void main() {
  vec2 g = v * vec2(ar, 1.), w = v;
  if (drop.z < 2.) { vec2 e = g - drop.xy * vec2(ar, 1.); float l = length(e); w += normalize(e + 1e-5) * exp(-pow((l - drop.z * .55) * 13., 2.)) * exp(-drop.z * 2.4) * .03; }
  vec4 k = texture(plate, w); vec3 c = k.rgb;
  if (k.a > .1) c += vec3(.022, .036, .06) * k.a * smoothstep(.5, .515, n(vec2(g.x * 5. - t * .06, g.y * 11. + t * .1)));
  c += GOLD * texture(lamps, vec2(w.x, 1. - w.y)).r * .4 * sin(t * 1.7 + g.y * 40.);
  if (up < 1.) {
    float a = up * 1.85 - length((g - vec2(.32 * ar, .56)) * vec2(.75, 1.)) - (n(g * 5. + 20.) * .7 + n(g * 13.) * .3 - .5) * .8, sheet = 1. - smoothstep(0., .014, a);
    float m = n(g * 2.4 + vec2(-t * .1, t * .06) + 40.); vec3 hot = mix(vec3(.5, .08, .06), RED, smoothstep(.24, .25, m)); hot = mix(hot, EMBER, smoothstep(.5, .51, m)); hot = mix(hot, GOLD, smoothstep(.72, .73, m));
    vec2 m2 = min(v, 1. - v) * vec2(ar, 1.); hot = mix(INK, hot, smoothstep(-.01, .06, min(m2.x, m2.y)));
    c = mix(c + GOLD * (1. - smoothstep(0., .07, a)) * .75, hot, sheet);
  }
  c = mix(INK, c, smoothstep(0., .2, 1. - v.y));
  if (gone > 0.) c = mix(c, INK, smoothstep(0., .25, gone * 1.35 - n(g * 9. + 60.)));
  o = vec4(c, 1.);
}`;

/** What the scroll and the map tell the field: how far it has opened, and how far it has gone again. */
export type Flood = { up: number; gone: number };

/** Mumbai under the metro map, inked live from two plates (tools/metro/mumbai.py). It gives under the pointer. */
export default function CityField({ tall, flood }: { tall: boolean; flood: React.RefObject<Flood> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, gl = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" }); if (!gl) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const build = (frag: string) => {
      const pr = gl.createProgram()!;
      for (const [k, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) { const s = gl.createShader(k)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
      gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(pr)); return null; }
      gl.useProgram(pr); ["ground", "lamps", "plate"].forEach((n, unit) => gl.uniform1i(gl.getUniformLocation(pr, n), unit));
      return { pr, at: Object.fromEntries(["t", "up", "gone", "ar", "size", "hand", "drop"].map((n) => [n, gl.getUniformLocation(pr, n)])) };
    };
    const full = build(FRAG), light = tall ? build(LIGHT) : null; if (!full || (tall && !light)) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const plate = light ? gl.createTexture() : null, frame = light ? gl.createFramebuffer() : null; let fresh = false;
    const hand = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, vx: 0, vy: 0 }, drop = { x: 0.5, y: 0.5, at: -9 };
    let raf = 0, seen = false, ready = false, time = 0, was = 0; const due = tall ? gate(8, 1) : gate(30, 20), rush = gate(24, 14);
    const fit = () => { const w = cv.offsetWidth, h = cv.offsetHeight, k = sharpness(w, h, tall ? 0.72 : 1, tall ? 1.6 : 1); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k)); gl.viewport(0, 0, cv.width, cv.height); fresh = false; };
    const pass = ({ pr, at }: NonNullable<typeof full>, time: number, up: number, gone: number) => {
      gl.useProgram(pr); gl.uniform1f(at.t, time + 20); gl.uniform1f(at.up, up); gl.uniform1f(at.gone, gone); gl.uniform1f(at.ar, cv.width / cv.height); gl.uniform2f(at.size, cv.width, cv.height);
      gl.uniform4f(at.hand, hand.x, 1 - hand.y, hand.vx, -hand.vy); gl.uniform3f(at.drop, drop.x, 1 - drop.y, Math.min(9, time - drop.at)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const draw = () => {
      const f = flood.current; if (!light) return pass(full, time, f.up, f.gone);
      if (!fresh) {
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, plate); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cv.width, cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, plate, 0);
        pass(full, 99, 1, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, plate); fresh = true;
      }
      pass(light, time, f.up, f.gone);
    };
    const tick = (now: number) => {
      raf = seen && ready && !still ? requestAnimationFrame(tick) : 0; 
      // on a phone nothing is drawn under a moving thumb; only the opening runs quicker
      const f = flood.current, opening = tall && (f.up < 1 || f.gone > 0) && f.up > 0; if (!(opening ? rush : due)(now)) return;
      const dt = Math.min(0.06, (now - was) / 1000); was = now; time += dt;
      const k = 1 - Math.exp(-dt * 7), dx = (hand.tx - hand.x) * k, dy = (hand.ty - hand.y) * k; hand.x += dx; hand.y += dy;
      const lim = (n: number) => Math.max(-0.075, Math.min(0.075, n)); hand.vx += (lim(dx * 3.4) - hand.vx) * k; hand.vy += (lim(dy * 3.4) - hand.vy) * k;
      draw();
    };
    const wake = () => { if (!ready) return; if (still) return draw(); if (!raf && seen) { was = performance.now(); raf = requestAnimationFrame(tick); } };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }); io.observe(cv);
    const ro = new ResizeObserver(() => { fit(); if (ready) draw(); }); ro.observe(cv); const off = onPace(fit); fit();
    const spot = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    const move = (e: PointerEvent) => { if (seen && e.pointerType === "mouse") [hand.tx, hand.ty] = spot(e); };
    const down = (e: PointerEvent) => { if (seen) { [drop.x, drop.y] = spot(e); drop.at = time; } };
    addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", down, { passive: true });
    const sheets = ["ground", "lamps"].map((name, unit) => new Promise<void>((done) => {
      const img = new Image(); img.decoding = "async";
      img.onload = () => {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        done();
      };
      img.src = `/shop/${name}-${tall ? "tall" : "wide"}.webp`;
    }));
    let gone = false; Promise.all(sheets).then(() => { if (gone) return; ready = true; draw(); wake(); });
    return () => { cancelAnimationFrame(raf); gone = true; io.disconnect(); ro.disconnect(); off(); removeEventListener("pointermove", move); removeEventListener("pointerdown", down); };
  }, [tall, flood]);
  return <canvas ref={ref} className="mt-city" aria-hidden />;
}
