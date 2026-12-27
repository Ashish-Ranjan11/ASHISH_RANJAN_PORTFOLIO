"use client";
import { useEffect, useRef, useState } from "react";

import { rolling } from "@/lib/pace";

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
/** Ink let into wet paper: noise folded through itself, thicker where it pools, pushed by the pointer. */
const FRAG = `precision highp float; varying vec2 v;
uniform vec2 res, m, vel; uniform float t, k; uniform vec3 paper, a, b, c;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float f(vec2 p){ float s = 0., w = .5; for (int i = 0; i < 4; i++) { s += w * n(p); p = p * 2.03 + 17.; w *= .5; } return s; }
void main(){
  vec2 q = v * vec2(res.x / res.y, 1.), d = (v - m) * vec2(res.x / res.y, 1.);
  // tall and narrow shows too small a piece of it, so step back
  float tall = step(res.x, res.y); q *= 1. + tall * .75;
  float near = exp(-dot(d, d) * 9.);
  q += vel * near * .55 + d * near * .12 * sin(t * 1.7);
  vec2 w = vec2(f(q * 1.5 + t * .035), f(q * 1.5 + 7. - t * .028));
  vec2 z = vec2(f(q * 1.8 + w * 2.6 + t * .05), f(q * 1.8 + w * 2.2 + 3.));
  float s = f(q * 1.3 + z * 2.4);
  float edge = smoothstep(.32, .0, min(min(v.y, 1. - v.y) * 1.6, 1.));
  float body = smoothstep(.50, .78, s + near * .10 + tall * .035) , rim = smoothstep(.045, 0., abs(s - .53)) * .55;
  vec3 ink = mix(mix(a, b, smoothstep(.35, .65, z.x)), c, smoothstep(.55, .75, w.y));
  gl_FragColor = vec4(mix(paper, ink, clamp(body + rim, 0., 1.) * k * (1. - edge)), 1.);
}`;
const rgb = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as [number, number, number];

type Props = { paper: string; inks: [string, string, string]; strength?: number };

/**
 * A slow WebGL ink wash behind a section. Phones only allow a handful of WebGL canvases at
 * once, so this one exists while its section is close by and is given back when it isn't.
 */
export default function InkField(props: Props) {
  const spot = useRef<HTMLDivElement>(null), [near, setNear] = useState(false);
  useEffect(() => { const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "40% 0px" }); io.observe(spot.current!); return () => io.disconnect(); }, []);
  return <div ref={spot} className="ink" style={{ background: props.paper }} aria-hidden>{near && <Ink {...props} />}</div>;
}

/** Drawn small and stretched, since it has no hard edges. */
function Ink({ paper, inks, strength = 0.6 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [a, b, c] = inks;
  useEffect(() => {
    const cv = ref.current!, gl = cv.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) return;
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(p, n), U = { res: u("res"), m: u("m"), vel: u("vel"), t: u("t") };
    gl.uniform1f(u("k"), strength); gl.uniform3f(u("paper"), ...rgb(paper)); gl.uniform3f(u("a"), ...rgb(a)); gl.uniform3f(u("b"), ...rgb(b)); gl.uniform3f(u("c"), ...rgb(c));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, slow = matchMedia("(pointer: coarse)").matches ? 60 : 30;
    let raf = 0, was = 0, mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, vx = 0, vy = 0;
    const size = () => { const r = cv.getBoundingClientRect(), k = slow > 30 ? 0.5 : 0.32; cv.width = Math.max(2, r.width * k); cv.height = Math.max(2, Math.min(900, r.height * k)); gl.viewport(0, 0, cv.width, cv.height); };
    const draw = (now: number) => {
      raf = still ? 0 : requestAnimationFrame(draw);
      if (now - was < slow || (was && rolling())) return;
      was = now;
      const ox = mx, oy = my; mx += (tx - mx) * 0.09; my += (ty - my) * 0.09; vx += ((ox - mx) * 9 - vx) * 0.12; vy += ((oy - my) * 9 - vy) * 0.12;
      gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.m, mx, my); gl.uniform2f(U.vel, vx, vy); gl.uniform1f(U.t, now / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const move = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = 1 - (e.clientY - r.top) / r.height; };
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); raf = 0; if (e.isIntersecting) { size(); raf = requestAnimationFrame(draw); addEventListener("pointermove", move, { passive: true }); } else removeEventListener("pointermove", move); });
    io.observe(cv); const ro = new ResizeObserver(size); ro.observe(cv);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener("pointermove", move); gl.getExtension("WEBGL_lose_context")?.loseContext(); };
  }, [paper, a, b, c, strength]);
  return <canvas ref={ref} />;
}
