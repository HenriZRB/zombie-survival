// Heure du jeu -> soleil, lune, ambiance, brume, exposition et étalonnage.
import * as THREE from 'three';
import { TIME } from '../config.js';
import { clamp, lerp, smooth } from '../world/noise.js';

const TILT = 36 * Math.PI / 180, AX = Math.sin(TILT), AY = Math.cos(TILT);
// clés : heure, exposition, contraste, saturation, teinte r g b (gain), relevé des noirs, densité de brume, brume basse
const KEYS = [
  [0, 4.3, 1.10, 0.72, 0.92, 0.99, 1.10, 0.000, 1.0, 0.85], [4.2, 4.3, 1.10, 0.72, 0.92, 0.99, 1.10, 0.000, 1.1, 1.1], [5.4, 3.1, 1.05, 0.90, 0.97, 0.99, 1.05, 0.002, 1.3, 1.7],
  [6.4, 1.75, 1.06, 1.0, 1.05, 1.0, 0.95, 0.002, 1.35, 1.9], [8, 1.12, 1.07, 1.02, 1.03, 1.0, 0.965, 0.001, 1.1, 1.15], [10.5, 0.92, 1.08, 1.0, 1.01, 1.0, 0.985, 0.0, 0.8, 0.42],
  [15, 0.90, 1.08, 1.0, 1.01, 1.0, 0.98, 0.0, 0.75, 0.32], [18, 1.05, 1.08, 1.02, 1.035, 1.0, 0.955, 0.0, 0.85, 0.42], [20, 1.55, 1.07, 1.02, 1.055, 0.99, 0.945, 0.001, 1.05, 0.7],
  [21, 3.0, 1.05, 0.92, 1.01, 0.985, 1.02, 0.002, 1.1, 0.85], [22.2, 4.2, 1.10, 0.74, 0.92, 0.99, 1.10, 0.0, 1.05, 0.8], [24, 4.3, 1.10, 0.72, 0.92, 0.99, 1.10, 0.0, 1.0, 0.85],
];

export class Lighting {
  constructor(atmo) {
    this.atmo = atmo; this.hour = 8;
    this.sun = new THREE.Vector3(); this.moon = new THREE.Vector3(); this.dir = new THREE.Vector3();
    this.col = [0, 0, 0]; this.amb = Array.from({ length: 6 }, () => new THREE.Vector3());
    this.sunE = [0, 0, 0]; this.moonE = [0, 0, 0]; this.airglow = [0, 0, 0]; this.k = new Array(9).fill(0); this.night = 0;
    this._t = [0, 0, 0]; this._d = fib(42);
  }
  static sunAt(h, out) { const t = h >= TIME.dayStart && h <= TIME.dayEnd ? (h - TIME.dayStart) / (TIME.dayEnd - TIME.dayStart) : 1 + ((h - TIME.dayEnd + 24) % 24) / (24 - TIME.dayEnd + TIME.dayStart); const a = Math.PI * t; const s = Math.sin(a); return out.set(Math.cos(a), s * AY + 0.035, s * AX).normalize(); }
  static moonAt(h, out) { const t = clamp(((h - 19.6 + 24) % 24) / 11.4); const a = Math.PI * t, s = Math.sin(a); return out.set(Math.cos(a) * 0.96, s * 0.80 - 0.06, s * 0.52 + 0.22 * Math.cos(a)).normalize(); }

  update(h) {
    this.hour = h;
    Lighting.sunAt(h, this.sun); Lighting.moonAt(h, this.moon);
    const E = 20, T = this._t;
    this.sunE = [E, E * 0.985, E * 0.94];
    const ny = smooth(-0.02, -0.16, this.sun.y); this.night = ny;
    const me = 0.034 * smooth(-0.05, -0.17, this.sun.y) * smooth(-0.02, 0.12, this.moon.y);
    // lune rouge, certaines nuits : cuivre sourd, jamais criard
    const rd = (this.redF || 0) * (h > 12 ? smooth(20.6, 21.9, h) : 1 - smooth(4.8, 5.8, h)); this.redK = rd * ny;
    this.moonE = [E * me * lerp(0.80, 1.55, rd), E * me * lerp(0.94, 0.72, rd), E * me * lerp(1.16, 0.56, rd)];
    this.airglow = [lerp(0.0011, 0.0034, rd) * ny, lerp(0.0015, 0.0014, rd) * ny, lerp(0.0026, 0.0013, rd) * ny];
    // lumière directe : soleil puis lune, jamais les deux
    const useSun = this.sun.y > -0.03; this.useSun = useSun;
    this.dir.copy(useSun ? this.sun : this.moon);
    const src = useSun ? this.sunE : this.moonE;
    this.atmo.trans(0.1, this.dir.y, T);
    const up = useSun ? smooth(-0.012, 0.035, this.dir.y) : smooth(0.0, 0.12, this.dir.y);
    for (let c = 0; c < 3; c++) this.col[c] = src[c] * T[c] * up / Math.PI;
    // la direction de lumière reste au-dessus de l'horizon pour les ombres
    if (this.dir.y < 0.045) { this.dir.y = 0.045; this.dir.normalize(); }
    // ambiance en 6 directions
    const A = this.amb; for (const a of A) a.set(0, 0, 0); const w = [0, 0, 0, 0, 0, 0], o = [0, 0, 0], o2 = [0, 0, 0], n = this._d.length;
    for (const d of this._d) {
      this.atmo.sky(d[0], d[1], d[2], this.sun, this.sunE, o);
      if (me > 0) { this.atmo.sky(d[0], d[1], d[2], this.moon, this.moonE, o2); for (let c = 0; c < 3; c++) o[c] += o2[c]; }
      for (let c = 0; c < 3; c++) o[c] += this.airglow[c] * 1.5;
      // les nuages blanchissent un peu le ciel
      const l = o[0] * 0.3 + o[1] * 0.5 + o[2] * 0.2; for (let c = 0; c < 3; c++) o[c] = lerp(o[c], l * 1.12, 0.48);
      const f = [d[0], -d[0], d[1], 0, d[2], -d[2]];
      for (let q = 0; q < 6; q++) if (f[q] > 0) { A[q].x += o[0] * f[q]; A[q].y += o[1] * f[q]; A[q].z += o[2] * f[q]; w[q] += f[q]; }
    }
    // sol : rebond de lumière verte et ocre
    const gy = Math.max(0, this.dir.y); const sx = this.col[0] * gy, sy = this.col[1] * gy, sz = this.col[2] * gy;
    for (const q of [0, 1, 2, 4, 5]) A[q].multiplyScalar(1 / Math.max(1e-6, w[q]));
    const Up = A[2]; A[3].set(0.115 * (sx + Up.x), 0.112 * (sy + Up.y), 0.07 * (sz + Up.z));
    for (const q of [0, 1, 4, 5]) A[q].multiplyScalar(0.62).addScaledVector(A[3], 0.42);
    // clés horaires
    let i = 0; while (i < KEYS.length - 2 && h >= KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = smooth(a[0], b[0], h); for (let c = 0; c < 9; c++) this.k[c] = c === 0 ? Math.exp(lerp(Math.log(a[1]), Math.log(b[1]), t)) : lerp(a[c + 1], b[c + 1], t);
    if (rd > 0) { const K = this.k; K[2] = lerp(K[2], 0.80, rd); K[3] = lerp(K[3], 1.05, rd); K[4] = lerp(K[4], 0.955, rd); K[5] = lerp(K[5], 0.93, rd); }
    return this;
  }
}

function fib(n) { const o = []; for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n, a = i * 2.399963, s = Math.sqrt(1 - y * y); o.push([Math.cos(a) * s, y, Math.sin(a) * s]); } return o; }

// horloge : 14 min de jour (6 h à 21 h), 6 min de nuit
export function advanceHour(h, dt) {
  const day = h >= TIME.dayStart && h < TIME.dayEnd;
  const speed = day ? (TIME.dayEnd - TIME.dayStart) / (TIME.dayMinutes * 60) : (24 - TIME.dayEnd + TIME.dayStart) / (TIME.nightMinutes * 60);
  return h + dt * speed;
}
