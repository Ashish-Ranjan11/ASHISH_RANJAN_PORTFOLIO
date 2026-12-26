/**
 * A sheet of paper with ink running into it. The words are drawn once on a 2D canvas; a small
 * shader lets the ink spread from a few drops and leaves the words behind, while the liquid over
 * them settles. Once it's dry nothing runs any more.
 */
const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D ink; uniform vec2 size; uniform float dev, wet, t; uniform vec4 drop[4];
float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float surface(vec2 q){
  float a = 0.;
  a += sin(length(q - vec2(.15, 1.1)) * 34. - t * 3.1);
  a += .8 * sin(length(q - vec2(1.5, -.1)) * 27. - t * 2.4);
  a += .6 * sin(length(q - vec2(.8, .4)) * 46. - t * 4.);
  return a * .4 + n(q * 5. + t * .3) - .5;
}
void main(){
  vec2 q = vec2(v.x * size.x / size.y, v.y);
  vec2 s = vec2(0.); float shine = 0.;
  if (wet > 0.) {
    float e = .012, c = surface(q); s = vec2(surface(q + vec2(e, 0.)) - c, surface(q + vec2(0., e)) - c) / e;
    shine = pow(max(0., dot(normalize(vec3(-s * .12, 1.)), normalize(vec3(-.35, .5, .8)))), 26.);
  }
  // rings from wherever it was touched
  vec2 push = s * wet * .00055; float ring = 0.;
  for (int i = 0; i < 4; i++) if (drop[i].w > .01) {
    vec2 d = q - drop[i].xy; float l = length(d) + 1e-4, age = drop[i].z, k = sin(l * 52. - age * 15.) * exp(-abs(l - age * .29) * 13.) * drop[i].w;
    push += vec2(d.x, -d.y) / l * k * .0075; ring += k * (d.y - d.x) / l;
  }
  vec4 word = texture(ink, vec2(v.x, 1. - v.y) + push); float a = word.a; vec3 c = word.rgb;
  // ink: five drops, each creeping along the fibres until they meet. It goes in black and thins out
  // behind the edge, leaving only what was written there.
  float up = 1., stain = 0.;
  if (dev < 1.) {
    vec2 a5 = vec2(size.x / size.y, 1.); float f = 9.;
    f = min(f, length(q - a5 * vec2(.17, .8)) - max(0., dev * 1.32) * 1.05);
    f = min(f, length(q - a5 * vec2(.7, .84)) - max(0., dev * 1.32 - .13));
    f = min(f, length(q - a5 * vec2(.3, .48)) - max(0., dev * 1.32 - .24));
    f = min(f, length(q - a5 * vec2(.8, .4)) - max(0., dev * 1.32 - .3));
    f = min(f, length(q - a5 * vec2(.46, .1)) - max(0., dev * 1.32 - .38));
    float away = max(f, 0.);
    f += (n(q * 5.) * .46 + n(q * 14. + 3.) * .3 + n(q * 41.) * .24 - .46) * .3 * smoothstep(0., .12, dev);
    up = smoothstep(-.02, -.16, f);
    stain = smoothstep(.012, -.012, f) * (.18 + .82 * exp(f * 10.)) * (1. - smoothstep(.72, 1., dev)) * step(away, .3) * smoothstep(0., .03, dev);
  }
  float fibre = n(v * size * .55) * .5 + n(v * size * vec2(.05, .3)) * .5;
  vec3 paper = mix(vec3(.985, .855, .74), vec3(.93, .74, .61), n(q * 1.7 + 9.) * .55 + fibre * .16);
  float edge = min(min(v.x * size.x, (1. - v.x) * size.x), min(v.y * size.y, (1. - v.y) * size.y));
  paper *= .9 + .1 * smoothstep(0., 26., edge);
  paper *= mix(1., .93 + .07 * n(q * 9. + t * .4), wet);
  // premultiplied ink over paper
  vec3 r = paper * (1. - a * up) + c * up;
  r = mix(r, r * vec3(.86, .5, .42), wet * .5) + vec3(1., .5, .34) * shine * wet * .3;
  r = mix(r, vec3(.13, .03, .045), stain * .93);
  r += ring * vec3(.13, .09, .07);
  o = vec4(r, 1.);
}`;

export type Sheet = { /** how far up the picture is, and how much liquid is still over it */ set: (dev: number, wet: number, t: number) => void; redraw: () => void; /** touch the liquid here, 0..1 across and up */ touch: (x: number, y: number) => void; end: () => void };

export function makeSheet(cv: HTMLCanvasElement, write: (g: CanvasRenderingContext2D, w: number, h: number) => void): Sheet | null {
  const gl = cv.getContext("webgl2", { antialias: false, alpha: false, depth: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const pr = gl.createProgram()!;
  for (const [k, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const s = gl.createShader(k)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
  gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, x);
  const u = (n: string) => gl.getUniformLocation(pr, n), at = { dev: u("dev"), wet: u("wet"), t: u("t"), size: u("size"), drop: u("drop") };
  const drops = new Float32Array(16); let next = 0, raf = 0, was = 0;
  let w = 0, h = 0, now: [number, number, number] = [0, 1, 0];
  // under moving liquid nobody can count pixels; it gets the full number back once it's still
  const fit = (wet: number) => {
    const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt((wet > 0 ? 0.6e6 : 2.4e6) / (w * h))), x = Math.round(w * d), y = Math.round(h * d);
    if (cv.width !== x || cv.height !== y) { cv.width = x; cv.height = y; gl.viewport(0, 0, x, y); }
  };
  const set = (dev: number, wet: number, t: number) => {
    if (w && dev === now[0] && wet === now[1] && wet === 0 && !raf) return;
    now = [dev, wet, t];
    if (!w) return;
    fit(wet);
    gl.uniform1f(at.dev, dev); gl.uniform1f(at.wet, wet); gl.uniform1f(at.t, t); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // rings run until they've died away, and not a frame longer
  const ripple = (ms: number) => {
    const dt = Math.min(0.05, (ms - was) / 1000); was = ms; let any = false;
    for (let i = 0; i < 4; i++) { const k = i * 4; if (drops[k + 3] <= 0) continue; drops[k + 2] += dt; drops[k + 3] *= Math.exp(-dt * 1.9); if (drops[k + 3] < 0.02) drops[k + 3] = 0; else any = true; }
    gl.uniform4fv(at.drop, drops); set(...now); raf = any ? requestAnimationFrame(ripple) : 0;
  };
  const touch = (x: number, y: number) => {
    if (!w) return;
    drops.set([(x * w) / h, y, 0, 1], next * 4); next = (next + 1) % 4;
    if (!raf) { was = performance.now(); raf = requestAnimationFrame(ripple); }
  };
  const redraw = () => {
    w = cv.offsetWidth; h = cv.offsetHeight; if (!w) return;
    const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / (w * h)));
    const c = document.createElement("canvas"); c.width = Math.round(w * d); c.height = Math.round(h * d);
    const g = c.getContext("2d")!; g.scale(c.width / w, c.height / h); write(g, w, h);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.uniform2f(at.size, w, h); const [a, b, t] = now; now = [-1, b, t]; set(a, b, t);
  };
  return { set, redraw, touch, end: () => { cancelAnimationFrame(raf); gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
}
