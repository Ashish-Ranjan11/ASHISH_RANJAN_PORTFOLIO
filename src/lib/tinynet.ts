/**
 * A very small neural network, trained from scratch in the visitor's browser in a few milliseconds.
 * It learns one thing: given a point on the page, which of the three stories sits there.
 */
export const SHAPE = [5, 9, 12, 9, 3];

/** The point, looked at five ways. x and y run from -1 to 1. */
const features = (x: number, y: number) => [x, y, x * x * 2 - 1, x * y, Math.sin(x * 2.6)];

export class TinyNet {
  w: Float32Array[] = []; b: Float32Array[] = []; a: Float32Array[] = SHAPE.map((n) => new Float32Array(n));
  private seed = 7;
  private rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  constructor() {
    for (let l = 1; l < SHAPE.length; l++) {
      const n = SHAPE[l - 1], m = SHAPE[l], k = Math.sqrt(3 / n);
      this.w.push(Float32Array.from({ length: n * m }, () => (this.rnd() * 2 - 1) * k)); this.b.push(new Float32Array(m));
    }
    for (let i = 0; i < 6000; i++) {
      const x = this.rnd() * 2 - 1, y = this.rnd() * 2 - 1, edge = x + Math.sin(y * 3) * 0.07;
      this.learn(x, y, edge < -0.34 ? 0 : edge < 0.33 ? 1 : 2, 0.05 * (1 - i / 7000));
    }
  }

  run(x: number, y: number) {
    this.a[0].set(features(x, y));
    this.w.forEach((w, l) => {
      const from = this.a[l], to = this.a[l + 1], n = from.length, last = l === this.w.length - 1;
      for (let j = 0; j < to.length; j++) { let s = this.b[l][j]; for (let i = 0; i < n; i++) s += w[j * n + i] * from[i]; to[j] = last ? s : Math.tanh(s); }
    });
    const out = this.a[SHAPE.length - 1], top = Math.max(...out); let sum = 0;
    for (let j = 0; j < out.length; j++) sum += out[j] = Math.exp(out[j] - top);
    for (let j = 0; j < out.length; j++) out[j] /= sum;
    return out;
  }

  private learn(x: number, y: number, label: number, rate: number) {
    let d = Float32Array.from(this.run(x, y), (p, j) => p - (j === label ? 1 : 0));
    for (let l = this.w.length - 1; l >= 0; l--) {
      const from = this.a[l], n = from.length, w = this.w[l], back = new Float32Array(n);
      for (let j = 0; j < d.length; j++) { for (let i = 0; i < n; i++) { back[i] += w[j * n + i] * d[j]; w[j * n + i] -= rate * d[j] * from[i]; } this.b[l][j] -= rate * d[j]; }
      if (l) for (let i = 0; i < n; i++) back[i] *= 1 - from[i] * from[i];
      d = back;
    }
  }
}
