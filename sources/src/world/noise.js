// Bruit déterministe : même résultat sur téléphone et PC (table de permutation à graine fixe).

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// hachage d'entiers -> [0,1)
export function hash2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647 - 1640531527);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  h = Math.imul(h, 0x9E3779B1);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export class Noise {
  constructor(seed) {
    const r = mulberry(seed);
    const p = new Uint8Array(512);
    const t = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; const k = t[i]; t[i] = t[j]; t[j] = k; }
    for (let i = 0; i < 512; i++) p[i] = t[i & 255];
    this.p = p;
    const gx = new Float64Array(256), gy = new Float64Array(256);
    for (let i = 0; i < 256; i++) { const a = (i / 256) * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
    this.gx = gx; this.gy = gy;
    this.dx = 0; this.dy = 0;
  }
  // bruit de gradient, environ [-1, 1]
  n(x, y) {
    const p = this.p, gx = this.gx, gy = this.gy;
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const X = xi & 255, Y = yi & 255;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = p[X] + Y, b = p[X + 1] + Y;
    const g00 = p[a], g10 = p[b], g01 = p[a + 1], g11 = p[b + 1];
    const n00 = gx[g00] * fx + gy[g00] * fy, n10 = gx[g10] * (fx - 1) + gy[g10] * fy;
    const n01 = gx[g01] * fx + gy[g01] * (fy - 1), n11 = gx[g11] * (fx - 1) + gy[g11] * (fy - 1);
    const nx0 = n00 + u * (n10 - n00), nx1 = n01 + u * (n11 - n01);
    return (nx0 + v * (nx1 - nx0)) * 1.5;
  }
  // avec dérivées approchées dans this.dx, this.dy
  nd(x, y) {
    const e = 0.01;
    const n = this.n(x, y);
    this.dx = (this.n(x + e, y) - n) / e;
    this.dy = (this.n(x, y + e) - n) / e;
    return n;
  }
  fbm(x, y, o = 4, g = 0.5, l = 2.03) {
    let s = 0, a = 1, t = 0;
    for (let i = 0; i < o; i++) { s += a * this.n(x, y); t += a; a *= g; const nx = x * l * 0.8 - y * l * 0.6 + 17.3; y = x * l * 0.6 + y * l * 0.8 - 9.1; x = nx; }
    return s / t;
  }
  ridged(x, y, o = 5) {
    let s = 0, a = 0.5, prev = 1, t = 0;
    for (let i = 0; i < o; i++) {
      let n = 1 - Math.abs(this.n(x, y)); n *= n;
      s += n * a * prev; t += a; prev = n; a *= 0.5;
      const nx = x * 1.64 - y * 1.23 + 31.7; y = x * 1.23 + y * 1.64 + 11.9; x = nx;
    }
    return s / t;
  }
  // relief "érodé" : les fortes pentes reçoivent moins de détail
  eroded(x, y, o = 6) {
    let s = 0, a = 1, dx = 0, dy = 0, t = 0;
    for (let i = 0; i < o; i++) {
      const n = this.nd(x, y);
      dx += this.dx * a; dy += this.dy * a;
      s += a * n / (1 + 0.9 * (dx * dx + dy * dy)); t += a; a *= 0.5;
      const nx = x * 1.64 - y * 1.23 + 5.7; y = x * 1.23 + y * 1.64 - 7.9; x = nx;
    }
    return s / t;
  }
}

export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
