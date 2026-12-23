// Modelage par champs de distance : on assemble des formes fondues, puis on en tire un maillage lisse (surface nets).
import { Noise } from '../world/noise.js';
const nz = new Noise(31);

export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
export const noise3 = (x, y, z) => (nz.n(x + z * 0.7, y - z * 0.5) + nz.n(y + 13.1 + x * 0.4, z + 7.7)) * 0.5;
export const sphere = (x, y, z, cx, cy, cz, r) => len(x - cx, y - cy, z - cz) - r;
export const ellip = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k = Math.sqrt(a * a + b * b + c * c), q = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2); return q < 1e-9 ? -Math.min(rx, ry, rz) : k * (k - 1) / q; };
// cône arrondi entre deux points
export const cone = (x, y, z, a, b, ra, rb) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return len(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t); };
export const rbox = (x, y, z, cx, cy, cz, hx, hy, hz, r) => { const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, qz = Math.abs(z - cz) - hz + r; return len(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; };

// f(x, y, z) < 0 à l'intérieur ; b = [x0, y0, z0, x1, y1, z1] ; h = finesse
export function polygonize(f, b, h) {
  const nx = Math.ceil((b[3] - b[0]) / h) + 1, ny = Math.ceil((b[4] - b[1]) / h) + 1, nz2 = Math.ceil((b[5] - b[2]) / h) + 1, D = new Float32Array(nx * ny * nz2), I = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz2; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[I(i, j, k)] = f(b[0] + i * h, b[1] + j * h, b[2] + k * h);
  const id = new Int32Array(nx * ny * nz2).fill(-1), pos = [], nor = [], idx = [], C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = h * 0.35;
  for (let k = 0; k < nz2 - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; const v = []; for (let c = 0; c < 8; c++) { const q = D[I(i + C[c][0], j + C[c][1], k + C[c][2])]; v.push(q); if (q < 0) m++; } if (m === 0 || m === 8) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, c] of E) { if ((v[a] < 0) === (v[c] < 0)) continue; const t = v[a] / (v[a] - v[c]); x += C[a][0] + (C[c][0] - C[a][0]) * t; y += C[a][1] + (C[c][1] - C[a][1]) * t; z += C[a][2] + (C[c][2] - C[a][2]) * t; n++; }
    let px = b[0] + (i + x / n) * h, py = b[1] + (j + y / n) * h, pz = b[2] + (k + z / n) * h, gx, gy, gz;
    for (let it = 0; it < 3; it++) { const d = f(px, py, pz); gx = f(px + e, py, pz) - f(px - e, py, pz); gy = f(px, py + e, pz) - f(px, py - e, pz); gz = f(px, py, pz + e) - f(px, py, pz - e); const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= l; gy /= l; gz /= l; if (it < 2) { const s = Math.max(-h * 0.5, Math.min(h * 0.5, d)) * 0.8; px -= gx * s; py -= gy * s; pz -= gz * s; } }
    id[I(i, j, k)] = pos.length / 3; pos.push(px, py, pz); nor.push(gx, gy, gz);
  }
  const quad = (a, b2, c, d, flip) => { if (a < 0 || b2 < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b2, a, d, c); else idx.push(a, b2, c, a, c, d); };
  for (let k = 1; k < nz2 - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = D[I(i, j, k)] < 0; if (s !== D[I(i + 1, j, k)] < 0) quad(id[I(i, j - 1, k - 1)], id[I(i, j, k - 1)], id[I(i, j, k)], id[I(i, j - 1, k)], !s); if (s !== D[I(i, j + 1, k)] < 0) quad(id[I(i - 1, j, k - 1)], id[I(i - 1, j, k)], id[I(i, j, k)], id[I(i, j, k - 1)], !s); if (s !== D[I(i, j, k + 1)] < 0) quad(id[I(i - 1, j - 1, k)], id[I(i, j - 1, k)], id[I(i, j, k)], id[I(i - 1, j, k)], !s);
  }
  return { pos, nor, idx };
}

// allège un maillage lisse jusqu'à environ « target » triangles en gardant les détails (erreur quadrique).
// Les sommets restants sont des sommets d'origine : normales et couleurs restent justes.
export function simplify(m, target) {
  const P = m.pos, n = P.length / 3, T = Int32Array.from(m.idx), nt = T.length / 3, Q = new Float64Array(n * 10), dead = new Uint8Array(nt), dirty = new Uint8Array(n); let live = nt;
  const nrm = (a, b, c, o) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.sqrt(x * x + y * y + z * z); if (l < 1e-14) { o[0] = o[1] = o[2] = 0; return 0; } o[0] = x / l; o[1] = y / l; o[2] = z / l; return l; };
  const N = [0, 0, 0], N2 = [0, 0, 0]; for (let t = 0; t < nt; t++) { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; if (!nrm(a, b, c, N)) continue; const d = -(N[0] * P[a * 3] + N[1] * P[a * 3 + 1] + N[2] * P[a * 3 + 2]), q = [N[0] * N[0], N[0] * N[1], N[0] * N[2], N[0] * d, N[1] * N[1], N[1] * N[2], N[1] * d, N[2] * N[2], N[2] * d, d * d]; for (const v of [a, b, c]) for (let i = 0; i < 10; i++) Q[v * 10 + i] += q[i]; }
  const err = (a, b, v) => { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], A = a * 10, B = b * 10, q = i => Q[A + i] + Q[B + i]; return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9); };
  const start = new Int32Array(n + 1); let ref = new Int32Array(nt * 3);
  for (let it = 0; it < 90 && live > target; it++) {
    const th = 1e-11 * Math.pow(it + 3, 5.2); dirty.fill(0); start.fill(0); for (let t = 0; t < nt; t++) if (!dead[t]) for (let j = 0; j < 3; j++) start[T[t * 3 + j] + 1]++; for (let i = 0; i < n; i++) start[i + 1] += start[i]; const at = start.slice(); for (let t = 0; t < nt; t++) if (!dead[t]) for (let j = 0; j < 3; j++) ref[at[T[t * 3 + j]]++] = t;
    for (let t = 0; t < nt && live > target; t++) {
      if (dead[t]) continue; for (let j = 0; j < 3; j++) {
        const a = T[t * 3 + j], b = T[t * 3 + (j + 1) % 3]; if (dirty[a] || dirty[b]) continue; const ea = err(a, b, a), eb = err(a, b, b); if (Math.min(ea, eb) > th) continue; const k = ea < eb ? a : b, r = k === a ? b : a; let ok = true;
        for (let s = start[r]; s < start[r + 1] && ok; s++) { const q = ref[s]; if (dead[q]) continue; const A = T[q * 3], B = T[q * 3 + 1], C = T[q * 3 + 2]; if (A === k || B === k || C === k) continue; if (!nrm(A, B, C, N)) continue; const l = nrm(A === r ? k : A, B === r ? k : B, C === r ? k : C, N2); if (l < 1e-10 || N[0] * N2[0] + N[1] * N2[1] + N[2] * N2[2] < 0.45) ok = false; }
        if (!ok) continue; for (let s = start[r]; s < start[r + 1]; s++) { const q = ref[s]; if (dead[q]) continue; for (let u = 0; u < 3; u++) { if (T[q * 3 + u] === r) T[q * 3 + u] = k; dirty[T[q * 3 + u]] = 1; } const A = T[q * 3], B = T[q * 3 + 1], C = T[q * 3 + 2]; if (A === B || B === C || A === C) { dead[q] = 1; live--; } }
        for (let s = start[k]; s < start[k + 1]; s++) { const q = ref[s]; if (!dead[q]) for (let u = 0; u < 3; u++) dirty[T[q * 3 + u]] = 1; } for (let i = 0; i < 10; i++) Q[k * 10 + i] += Q[r * 10 + i]; dirty[k] = dirty[r] = 1; break;
      }
    }
  }
  const map = new Int32Array(n).fill(-1), pos = [], nor = [], idx = []; for (let t = 0; t < nt; t++) { if (dead[t]) continue; for (let j = 0; j < 3; j++) { const v = T[t * 3 + j]; if (map[v] < 0) { map[v] = pos.length / 3; pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); nor.push(m.nor[v * 3], m.nor[v * 3 + 1], m.nor[v * 3 + 2]); } idx.push(map[v]); } }
  return { pos, nor, idx };
}
