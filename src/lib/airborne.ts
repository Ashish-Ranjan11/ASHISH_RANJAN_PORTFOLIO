/**
 * What drifts through the air in front of the shop: sparrows crossing in twos and threes, and
 * petals and leaves coming down at different distances. Everything is a small sprite in one
 * vertex buffer, so it is a single draw on top of the picture.
 */
const S = 128, TAU = Math.PI * 2;

/** Eight wing positions along the top row; four petals underneath, sharp and then out of focus. */
function sprites() {
  const c = document.createElement("canvas"); c.width = S * 8; c.height = S * 2;
  const g = c.getContext("2d")!;
  for (let f = 0; f < 8; f++) {
    g.save(); g.translate(f * S + S / 2, S / 2); g.beginPath(); g.rect(-S / 2, -S / 2, S, S); g.clip();
    const up = Math.cos((f / 8) * TAU), sweep = Math.sin((f / 8) * TAU);
    const wing = (tone: string, edge: string, dx: number, k: number) => {
      const tx = dx - 13 - sweep * 11, ty = -up * 45 * k - 4;
      g.fillStyle = tone; g.beginPath(); g.moveTo(dx + 11, -4); g.quadraticCurveTo(dx + 13 + (tx - dx) * 0.4, ty * 0.62, tx + 5, ty); g.quadraticCurveTo(tx - 7, ty * 0.86, tx - 9, ty * 0.66);
      g.quadraticCurveTo(dx - 19, ty * 0.34, dx - 13, 3); g.closePath(); g.fill();
      g.strokeStyle = edge; g.lineWidth = 1.3; for (let i = 0; i < 6; i++) { const q = i / 5; g.beginPath(); g.moveTo(dx + 6 - q * 15, -2); g.lineTo(tx + 4 - q * 12, ty * (0.97 - q * 0.33)); g.stroke(); }
    };
    wing("#4a3020", "rgba(20,10,6,.5)", 4, 0.88);
    const body = g.createLinearGradient(0, -13, 0, 14); body.addColorStop(0, "#80502c"); body.addColorStop(0.5, "#a97b52"); body.addColorStop(0.72, "#e9dcc6"); body.addColorStop(1, "#cbb99d");
    g.fillStyle = "#4f3422"; g.beginPath(); g.moveTo(-20, -4); g.lineTo(-47, -9); g.lineTo(-49, 1); g.lineTo(-20, 6); g.fill();
    g.fillStyle = body; g.beginPath(); g.moveTo(-26, -1); g.bezierCurveTo(-12, -15, 14, -16, 27, -12); g.bezierCurveTo(42, -14, 43, 4, 31, 6); g.bezierCurveTo(16, 17, -10, 13, -26, 3); g.fill();
    g.fillStyle = "#6f3f1e"; g.beginPath(); g.ellipse(31, -8, 10, 5.5, 0.1, 0, TAU); g.fill();
    g.fillStyle = "#1c120d"; g.beginPath(); g.arc(35, -4, 2, 0, TAU); g.fill(); g.beginPath(); g.ellipse(32, 3, 6, 3.4, 0.2, 0, TAU); g.fill(); g.beginPath(); g.moveTo(40, -5); g.lineTo(50, -1); g.lineTo(39, 1); g.fill();
    wing("#744625", "rgba(28,14,8,.55)", 0, 1);
    g.restore();
  }
  const hues: [string, string][] = [["#ff8fbd", "#c2185f"], ["#ffc0da", "#e2478c"], ["#f7568f", "#9d1048"], ["#b9c25a", "#55752c"]];
  for (let i = 0; i < 8; i++) {
    const [light, dark] = hues[i % 4], soft = i > 3;
    g.save(); g.beginPath(); g.rect(i * S, S, S, S); g.clip(); g.translate(i * S + S / 2, S * 1.5); if (soft) g.filter = "blur(9px)";
    const k = soft ? 33 : 46, d = g.createLinearGradient(0, k, 0, -k); d.addColorStop(0, dark); d.addColorStop(0.55, light); d.addColorStop(1, light);
    g.fillStyle = d; g.beginPath(); g.moveTo(0, k); g.bezierCurveTo(k * 0.95, k * 0.35, k * 0.7, -k * 0.75, 0, -k); g.bezierCurveTo(-k * 0.7, -k * 0.75, -k * 0.95, k * 0.35, 0, k); g.fill();
    if (!soft) { g.strokeStyle = dark; g.globalAlpha = 0.55; g.lineWidth = 1.6; for (const q of [-0.32, -0.16, 0, 0.16, 0.32]) { g.beginPath(); g.moveTo(0, k); g.quadraticCurveTo(q * k * 1.7, 0, q * k * 1.1, -k * 0.86); g.stroke(); } }
    g.restore();
  }
  return c;
}

const VERT = `#version 300 es
in vec2 p; in vec2 uv; in vec2 k; out vec2 v; out vec2 w; void main(){ v = uv; w = k; gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision mediump float; in vec2 v; in vec2 w; out vec4 o; uniform sampler2D s;
void main(){ vec4 c = w.y > .5 ? vec4(0., 0., 0., textureLod(s, v, 2.6).a) : texture(s, v); o = vec4(mix(c.rgb, vec3(.16, .06, .02) * c.a, step(.5, w.y)), c.a) * w.x; }`;

type Petal = { x: number; y: number; z: number; v: number; a: number; spin: number; kind: number; ph: number };
type Bird = { t: number; dur: number; y: number; rise: number; dir: number; size: number; beat: number; ph: number; lag: number };

export function makeAirborne(gl: WebGL2RenderingContext, count: number, birds: boolean) {
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  ["p", "uv", "k"].forEach((n, i) => gl.bindAttribLocation(prog, i, n)); gl.linkProgram(prog);
  const vao = gl.createVertexArray(), buf = gl.createBuffer(), MAX = count + 16, data = new Float32Array(MAX * 6 * 6);
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 2, gl.FLOAT, false, 24, i * 8); }
  gl.bindVertexArray(null);
  const tex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sprites()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  const R = Math.random;
  // a few are right in front of the lens, most are near the wall
  const fall: Petal[] = Array.from({ length: count }, (_, i) => ({ x: R() * 1.3, y: R() * 1.2, z: i % 9 === 0 ? 1 : R() * 0.55, v: 0.6 + R() * 0.7, a: R() * TAU, spin: (R() - 0.5) * 2.4, kind: R() < 0.82 ? Math.floor(R() * 3) : 3, ph: R() * TAU }));
  let flock: Bird[] = [], next = 0.5;
  let n = 0;
  const quad = (cx: number, cy: number, w: number, h: number, rot: number, sx: number, col: number, row: number, alpha: number, shade: number, ar: number) => {
    if (n >= MAX) return;
    const c = Math.cos(rot), s = Math.sin(rot), u0 = (col + 0.02) / 8, u1 = (col + 0.98) / 8, v0 = (row + 0.02) / 2, v1 = (row + 0.98) / 2;
    const pt = (a: number, b: number, u: number, vv: number, k: number) => { const x = a * w * sx, y = b * h, o = (n * 6 + k) * 6; data[o] = (cx + (x * c - y * s) / ar) * 2 - 1; data[o + 1] = 1 - (cy + (x * s + y * c)) * 2; data[o + 2] = u; data[o + 3] = vv; data[o + 4] = alpha; data[o + 5] = shade; };
    pt(-0.5, -0.5, u0, v0, 0); pt(0.5, -0.5, u1, v0, 1); pt(0.5, 0.5, u1, v1, 2); pt(-0.5, -0.5, u0, v0, 3); pt(0.5, 0.5, u1, v1, 4); pt(-0.5, 0.5, u0, v1, 5); n++;
  };

  /** Units are screen heights, so nothing stretches with the window. */
  return (t: number, dt: number, ar: number, look: { x: number; y: number }, gust: number, fade: number) => {
    if (fade <= 0.01) return;
    n = 0;
    const blow = Math.pow(Math.max(0, Math.sin(t * 0.42)), 6); // every so often a real gust
    const wind = 0.05 + 0.035 * Math.sin(t * 0.37) + 0.02 * Math.sin(t * 1.1) + blow * 0.34;
    for (const p of fall) {
      const near = 0.35 + p.z * 1.5;
      p.y += dt * p.v * near * 0.085; p.x -= dt * (wind + gust * 0.5) * near * 1.1 - Math.sin(t * 1.3 + p.ph) * dt * 0.035 * near; p.a += dt * p.spin * (1 + blow * 3); p.y -= dt * blow * near * 0.075;
      if (p.y > 1.15 || p.x < -0.2) { p.y = -0.12 - R() * 0.2; p.x = 0.15 + R() * 1.15; }
      const tumble = Math.cos(t * (1.1 + p.v) + p.ph), k = p.z > 0.9 ? 0.15 : 0.02 + p.z * 0.036;
      quad(p.x + (look.x * near * -0.02) / ar, p.y + look.y * near * 0.012, k, k, p.a, 0.28 + 0.72 * Math.abs(tumble), p.kind + (p.z > 0.9 ? 4 : 0), 1, (p.z > 0.9 ? 0.5 : 0.94) * fade, 0, ar);
    }
    if (birds) {
      next -= dt;
      if (next <= 0 && !flock.length) {
        const dir = R() < 0.5 ? 1 : -1, y = 0.3 + R() * 0.32, m = 2 + Math.floor(R() * 3), size = 0.12 + R() * 0.06;
        flock = Array.from({ length: m }, (_, i) => ({ t: 0, dur: 2.7 + R() * 0.7, y: y + (R() - 0.5) * 0.13, rise: -0.06 - R() * 0.16, dir, size: size * (0.85 + R() * 0.3), beat: 10 + R() * 3, ph: R() * 8, lag: i * (0.22 + R() * 0.3) }));
        next = 2 + R() * 3.5;
      }
      flock = flock.filter((b) => b.t < b.dur + b.lag);
      for (const b of flock) {
        b.t += dt; const q = (b.t - b.lag) / b.dur; if (q < 0) continue;
        // sparrows fly in bounds: a burst of wingbeats, then a short dip with the wings shut
        const bound = (b.t * 1.55 + b.ph) % 1, flap = bound < 0.68, bob = Math.sin(bound * TAU) * 0.017;
        const x = b.dir > 0 ? -0.08 + q * 1.16 : 1.08 - q * 1.16, y = b.y + b.rise * q + bob, f = flap ? Math.floor(b.t * b.beat * 8 + b.ph) % 8 : 3;
        const tilt = b.dir * (b.rise * 0.5 - Math.cos(bound * TAU) * 0.13);
        quad(x + 0.035 / ar, y + 0.075, b.size, b.size, tilt, b.dir, f, 0, 0.42 * fade, 1, ar);
        quad(x, y, b.size, b.size, tilt, b.dir, f, 0, fade, 0, ar);
      }
    }
    gl.useProgram(prog); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * 36);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, n * 6); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  };
}
