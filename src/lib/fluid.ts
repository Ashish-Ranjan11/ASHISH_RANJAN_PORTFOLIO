/**
 * A small fluid simulation: the pointer pushes, the push swirls, spreads and dies away. It
 * hands back two textures, how the liquid is moving and how thick it is, and each scene bends
 * its picture through them. Works on a bare WebGL2 context, so the plain shaders and the
 * three.js scenes share it.
 */
import { rolling } from "./pace";

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const HEAD = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D a, b; uniform vec2 px; `;
const SRC = {
  splat: `uniform vec2 at; uniform vec3 add; uniform float r, ar; void main(){ vec2 d = (v - at) * vec2(ar, 1.); o = vec4(texture(a, v).xyz + add * exp(-dot(d, d) / r), 1.); }`,
  curl: `void main(){ float l = texture(a, v - vec2(px.x, 0.)).y, r = texture(a, v + vec2(px.x, 0.)).y, t = texture(a, v + vec2(0., px.y)).x, d = texture(a, v - vec2(0., px.y)).x; o = vec4(.5 * (r - l - t + d), 0., 0., 1.); }`,
  swirl: `uniform float dt; void main(){ float l = texture(b, v - vec2(px.x, 0.)).x, r = texture(b, v + vec2(px.x, 0.)).x, t = texture(b, v + vec2(0., px.y)).x, d = texture(b, v - vec2(0., px.y)).x, c = texture(b, v).x;
    vec2 f = .5 * vec2(abs(t) - abs(d), abs(r) - abs(l)); f /= length(f) + 1e-4; f *= 2.2 * c * vec2(1., -1.); o = vec4(clamp(texture(a, v).xy + f * dt, -900., 900.), 0., 1.); }`,
  div: `void main(){ float l = texture(a, v - vec2(px.x, 0.)).x, r = texture(a, v + vec2(px.x, 0.)).x, t = texture(a, v + vec2(0., px.y)).y, d = texture(a, v - vec2(0., px.y)).y; vec2 c = texture(a, v).xy;
    if (v.x < px.x) l = -c.x; if (v.x > 1. - px.x) r = -c.x; if (v.y > 1. - px.y) t = -c.y; if (v.y < px.y) d = -c.y; o = vec4(.5 * (r - l + t - d), 0., 0., 1.); }`,
  press: `void main(){ float s = texture(a, v - vec2(px.x, 0.)).x + texture(a, v + vec2(px.x, 0.)).x + texture(a, v + vec2(0., px.y)).x + texture(a, v - vec2(0., px.y)).x; o = vec4((s - texture(b, v).x) * .25, 0., 0., 1.); }`,
  proj: `void main(){ vec2 g = vec2(texture(b, v + vec2(px.x, 0.)).x - texture(b, v - vec2(px.x, 0.)).x, texture(b, v + vec2(0., px.y)).x - texture(b, v - vec2(0., px.y)).x); o = vec4(texture(a, v).xy - g, 0., 1.); }`,
  move: `uniform float dt, fade; void main(){ o = texture(b, v - dt * texture(a, v).xy * px) / (1. + fade * dt); o.a = 1.; }`,
};
type Name = keyof typeof SRC;
type Side = { tex: WebGLTexture; fb: WebGLFramebuffer };
export type Pointer = { x: number; y: number; on: boolean };

export class Fluid {
  velocity: WebGLTexture; dye: WebGLTexture;
  readonly ok: boolean;
  /** 1 while there is anything to see in the liquid, easing to 0 when it is left alone. */
  wet = 0; private calm = 9;
  private gl: WebGL2RenderingContext;
  private prog = {} as Record<Name, { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }>;
  private vel: [Side, Side]; private ink: [Side, Side]; private prs: [Side, Side]; private crl: Side; private dvg: Side;
  private vao: WebGLVertexArrayObject; private buf: WebGLBuffer; private clock = Math.random() * 50; private last: Pointer = { x: 0.5, y: 0.5, on: false }; private hand = { x: 0.5, y: 0.5 };
  private w: number; private h: number; private steps: number; private light: boolean;

  constructor(gl: WebGL2RenderingContext, light = false) {
    this.gl = gl; this.light = light; this.w = light ? 96 : 144; this.h = light ? 96 : 96; this.steps = light ? 5 : 9;
    this.ok = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
    gl.getExtension("OES_texture_float_linear");
    (Object.keys(SRC) as Name[]).forEach((n) => {
      const p = gl.createProgram()!;
      for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + SRC[n]]] as const) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh); }
      gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p);
      const at: Record<string, WebGLUniformLocation | null> = {};
      this.prog[n] = { p, u: (k) => (k in at ? at[k] : (at[k] = gl.getUniformLocation(p, k))) };
    });
    this.vao = gl.createVertexArray()!; this.buf = gl.createBuffer()!;
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    const side = (): Side => {
      const tex = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      if (this.ok) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, this.w, this.h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      const fb = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex, fb };
    };
    this.vel = [side(), side()]; this.ink = [side(), side()]; this.prs = [side(), side()]; this.crl = side(); this.dvg = side();
    this.velocity = this.vel[0].tex; this.dye = this.ink[0].tex;
  }

  private run(n: Name, to: Side, a: WebGLTexture, b: WebGLTexture | null, set?: (u: (k: string) => WebGLUniformLocation | null) => void) {
    const { gl } = this, { p, u } = this.prog[n];
    gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a); gl.uniform1i(u("a"), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b); gl.uniform1i(u("b"), 1);
    gl.uniform2f(u("px"), 1 / this.w, 1 / this.h); set?.(u); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  private poke(x: number, y: number, fx: number, fy: number, r: number, ar: number, thick: number) {
    const { gl } = this;
    this.run("splat", this.vel[1], this.vel[0].tex, null, (u) => { gl.uniform2f(u("at"), x, y); gl.uniform3f(u("add"), fx, fy, 0); gl.uniform1f(u("r"), r); gl.uniform1f(u("ar"), ar); }); this.vel.reverse();
    this.run("splat", this.ink[1], this.ink[0].tex, null, (u) => { gl.uniform2f(u("at"), x, y); gl.uniform3f(u("add"), thick, thick * 0.5, 0); gl.uniform1f(u("r"), r * 1.5); gl.uniform1f(u("ar"), ar); }); this.ink.reverse();
  }

  /** Move the liquid on by one frame. `stir` adds a push of its own, for scrolling and turning. */
  step(dt: number, ptr: Pointer, ar: number, stir = 0) {
    if (!this.ok) return;
    // a thumb that is scrolling isn't stirring: on a phone the liquid sleeps while the page moves, and takes the push once it stops
    if (this.light) { if (rolling()) { this.wet = 0; this.calm = 9; this.last = { ...ptr, on: false }; return; } }
    const moved = ptr.on && (!this.last.on || Math.hypot(ptr.x - this.last.x, ptr.y - this.last.y) > 0.0008);
    this.calm = moved || stir > 0.02 ? 0 : this.calm + dt;
    this.wet = this.calm < 1.6 ? 1 : Math.max(0, this.wet - dt * 1.4);
    if (this.wet <= 0) { this.last = { ...ptr }; this.hand.x = ptr.x; this.hand.y = ptr.y; return; } // asleep
    const { gl } = this, d = Math.min(dt, 1 / 40); this.clock += d;
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST); gl.colorMask(true, true, true, true);
    gl.bindVertexArray(this.vao); gl.viewport(0, 0, this.w, this.h);
    // the liquid follows a little behind the hand, so a jerk of the mouse arrives as a push
    const h = this.hand, near = 1 - Math.exp(-d * 8);
    if (ptr.on && !this.last.on) { h.x = ptr.x; h.y = ptr.y; }
    const hx = h.x, hy = h.y; h.x += (ptr.x - hx) * near; h.y += (ptr.y - hy) * near;
    const dx = h.x - hx, dy = h.y - hy, fast = Math.hypot(dx * ar, dy);
    if (ptr.on && this.last.on && fast > 0.0004) {
      // speed, not distance, so it feels the same at 30 frames a second as at 120
      const k = Math.min(1, 0.022 / fast) * Math.min(1.6, 1 / (60 * d)) * 1500;
      this.poke(h.x, h.y, dx * k, dy * k, 0.009, ar, Math.min(0.13, fast * 5.5));
    }
    this.last = { ...ptr };
    // left alone, it still turns over slowly, so nothing on screen is ever quite still
    const t = this.clock, ix = 0.5 + 0.38 * Math.sin(t * 0.31) * Math.cos(t * 0.17), iy = 0.5 + 0.36 * Math.sin(t * 0.23 + 1.3), a = t * 0.9 + Math.sin(t * 0.4) * 2;
    this.poke(ix, iy, Math.cos(a) * 3, Math.sin(a) * 3, 0.012, ar, 0.006);
    if (stir > 0.02) this.poke(0.5 + 0.35 * Math.sin(t * 5), 0.5, Math.cos(t * 3) * 34 * stir, (Math.sin(t * 2.2) > 0 ? 1 : -1) * 80 * stir, 0.03, ar, 0.05 * stir);

    this.run("curl", this.crl, this.vel[0].tex, null);
    this.run("swirl", this.vel[1], this.vel[0].tex, this.crl.tex, (u) => gl.uniform1f(u("dt"), d)); this.vel.reverse();
    this.run("div", this.dvg, this.vel[0].tex, null);
    for (let i = 0; i < this.steps; i++) { this.run("press", this.prs[1], this.prs[0].tex, this.dvg.tex); this.prs.reverse(); }
    this.run("proj", this.vel[1], this.vel[0].tex, this.prs[0].tex); this.vel.reverse();
    this.run("move", this.vel[1], this.vel[0].tex, this.vel[0].tex, (u) => { gl.uniform1f(u("dt"), d); gl.uniform1f(u("fade"), 1.5); }); this.vel.reverse();
    this.run("move", this.ink[1], this.vel[0].tex, this.ink[0].tex, (u) => { gl.uniform1f(u("dt"), d); gl.uniform1f(u("fade"), 1.25); }); this.ink.reverse();
    this.velocity = this.vel[0].tex; this.dye = this.ink[0].tex;
    gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  dispose() {
    const { gl } = this;
    [...this.vel, ...this.ink, ...this.prs, this.crl, this.dvg].forEach((s) => { gl.deleteTexture(s.tex); gl.deleteFramebuffer(s.fb); });
    Object.values(this.prog).forEach(({ p }) => gl.deleteProgram(p)); gl.deleteVertexArray(this.vao); gl.deleteBuffer(this.buf);
  }
}

/**
 * GLSL shared by every scene. `liquid` gives the offset to look the picture up with, and
 * `gloss` the light on the surface: a wet highlight along the slope, and the thin rainbow you
 * get on oil, only where the liquid is being pushed.
 */
export const LIQUID_GLSL = `
uniform float wet;
vec2 liquid(sampler2D vel, sampler2D dye, vec2 v, out vec2 slope, out float thick){
  slope = vec2(0.); thick = 0.; if (wet <= 0.) return vec2(0.);
  vec2 e = vec2(1. / 144., 1. / 96.);
  thick = texture(dye, v).x;
  slope = vec2(texture(dye, v + vec2(e.x, 0.)).x - texture(dye, v - vec2(e.x, 0.)).x, texture(dye, v + vec2(0., e.y)).x - texture(dye, v - vec2(0., e.y)).x);
  slope *= wet; thick *= wet;
  return clamp(texture(vel, v).xy * .00034, -.02, .02) * wet + clamp(slope * .085, -.016, .016);
}
vec3 gloss(vec2 slope, float thick){
  float s = length(slope), body = clamp(thick, 0., 1.);
  vec3 film = .5 + .5 * cos(6.2832 * (thick * 1.35 + vec3(0., .33, .67)) + slope.x * 7.);
  float lit = pow(clamp(dot(normalize(vec3(-slope * 5., 1.)), normalize(vec3(-.45, .65, .62))), 0., 1.), 18.);
  // a thin bright line where the surface turns, the way a real pane shows its edge
  float edge = smoothstep(.022, .05, s) * (1. - smoothstep(.05, .11, s)), side = .35 + .65 * clamp(dot(slope / max(s, 1e-4), vec2(-.7, .71)) * .5 + .5, 0., 1.);
  return film * smoothstep(.01, .16, s) * body * .10 + vec3(1., .95, .84) * (lit * smoothstep(.02, .16, s) * .24 + edge * side * .13);
}`;
