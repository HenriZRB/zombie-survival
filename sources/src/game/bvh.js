// Arbre de boîtes sur les triangles d'une géométrie : un tir sur une maison de 60 000 triangles se règle en quelques dizaines de tests.
const LEAF = 4, stack = new Int32Array(96);
export class Bvh {
  constructor(g) { this.P = g.attributes.position.array; this.I = g.index.array; this.n = this.I.length / 3; this.A = g.attributes.aM?.array || null; const N = g.attributes.normal; this.N = N?.array || null; this.ns = N?.itemSize || 3; this.ready = false; }
  build() { const it = this.steps(1e9); while (!it.next().done); return this; }
  // construction découpée : rend la main tous les « k » triangles traités
  *steps(k = 20000) {
    const { P, I, n } = this, T = new Uint32Array(n), C = new Float32Array(n * 3), X = new Float32Array(n * 6); let w = 0;
    for (let i = 0; i < n; i++) { T[i] = i; const a = I[i * 3] * 3, b = I[i * 3 + 1] * 3, c = I[i * 3 + 2] * 3; for (let q = 0; q < 3; q++) { const u = P[a + q], v = P[b + q], s = P[c + q], lo = u < v ? (u < s ? u : s) : (v < s ? v : s), hi = u > v ? (u > s ? u : s) : (v > s ? v : s); X[i * 6 + q] = lo; X[i * 6 + 3 + q] = hi; C[i * 3 + q] = (lo + hi) * 0.5; } if (++w > k) { w = 0; yield; } }
    const B = new Float32Array(Math.max(1, n * 2) * 6), L = new Int32Array(Math.max(1, n * 2) * 2), st = [0, 0, n]; let used = 1;
    while (st.length) {
      const c = st.pop(), s = st.pop(), o = st.pop(); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, a0 = 1e9, b0 = 1e9, c0 = 1e9, a1 = -1e9, b1 = -1e9, c1 = -1e9;
      for (let i = s; i < s + c; i++) { const t = T[i] * 6, u = T[i] * 3; if (X[t] < x0) x0 = X[t]; if (X[t + 1] < y0) y0 = X[t + 1]; if (X[t + 2] < z0) z0 = X[t + 2]; if (X[t + 3] > x1) x1 = X[t + 3]; if (X[t + 4] > y1) y1 = X[t + 4]; if (X[t + 5] > z1) z1 = X[t + 5]; const p = C[u], q = C[u + 1], r = C[u + 2]; if (p < a0) a0 = p; if (p > a1) a1 = p; if (q < b0) b0 = q; if (q > b1) b1 = q; if (r < c0) c0 = r; if (r > c1) c1 = r; }
      B[o * 6] = x0; B[o * 6 + 1] = y0; B[o * 6 + 2] = z0; B[o * 6 + 3] = x1; B[o * 6 + 4] = y1; B[o * 6 + 5] = z1; w += c; if (w > k) { w = 0; yield; }
      const dx = a1 - a0, dy = b1 - b0, dz = c1 - c0; if (c <= LEAF || Math.max(dx, dy, dz) < 1e-7) { L[o * 2] = s; L[o * 2 + 1] = c; continue; }
      const ax = dx >= dy && dx >= dz ? 0 : dy >= dz ? 1 : 2, m = ax === 0 ? (a0 + a1) / 2 : ax === 1 ? (b0 + b1) / 2 : (c0 + c1) / 2; let i = s, j = s + c - 1; while (i <= j) { if (C[T[i] * 3 + ax] < m) i++; else { const t = T[i]; T[i] = T[j]; T[j] = t; j--; } } let l = i - s; if (l === 0 || l === c) l = c >> 1;
      const q = used; used += 2; L[o * 2] = q; L[o * 2 + 1] = 0; st.push(q, s, l, q + 1, s + l, c - l);
    }
    this.T = T; this.B = B.slice(0, used * 6); this.L = L.slice(0, used * 2); this.ready = true;
  }
  // premier triangle touché avant « max », dans le repère de l'objet ; skip(tri) : triangles à ignorer. Renvoie -1 ou l'indice, distance dans this.t
  cast(ox, oy, oz, dx, dy, dz, max, skip) {
    const { P, I, T, B, L } = this; let t = max, hit = -1, sp = 0; const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); stack[sp++] = 0;
    while (sp) {
      const k = stack[--sp], b = k * 6; let u = (B[b] - ox) * ix, v = (B[b + 3] - ox) * ix, lo = u < v ? u : v, hi = u < v ? v : u; u = (B[b + 1] - oy) * iy; v = (B[b + 4] - oy) * iy; if (u > v) { const s = u; u = v; v = s; } if (u > lo) lo = u; if (v < hi) hi = v; u = (B[b + 2] - oz) * iz; v = (B[b + 5] - oz) * iz; if (u > v) { const s = u; u = v; v = s; } if (u > lo) lo = u; if (v < hi) hi = v; if (hi < 0 || lo > hi || lo > t) continue;
      const c = L[k * 2 + 1], s = L[k * 2]; if (!c) { if (sp < 94) { stack[sp++] = s; stack[sp++] = s + 1; } continue; }
      for (let q = s; q < s + c; q++) { const i = T[q] * 3, a = I[i] * 3, e = I[i + 1] * 3, f = I[i + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], e1x = P[e] - ax, e1y = P[e + 1] - ay, e1z = P[e + 2] - az, e2x = P[f] - ax, e2y = P[f + 1] - ay, e2z = P[f + 2] - az, px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-11 && det < 1e-11) continue; const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, w1 = (tx * px + ty * py + tz * pz) * inv; if (w1 < 0 || w1 > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w2 = (dx * qx + dy * qy + dz * qz) * inv; if (w2 < 0 || w1 + w2 > 1) continue; const w = (e2x * qx + e2y * qy + e2z * qz) * inv; if (w > 1e-4 && w < t && !(skip && skip(T[q]))) { t = w; hit = T[q]; } }
    }
    this.t = t; return hit;
  }
  // normale géométrique du triangle ; layer : matière
  normal(i, out) { const { P, I } = this, a = I[i * 3] * 3, b = I[i * 3 + 1] * 3, c = I[i * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; return out.set(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx).normalize(); }
  // côté visible de la surface : vrai si le rayon arrive par derrière
  back(i, dx, dy, dz) { if (!this.N) return false; const a = this.I[i * 3] * this.ns, N = this.N, l = Math.hypot(N[a], N[a + 1], N[a + 2]) || 1; return (N[a] * dx + N[a + 1] * dy + N[a + 2] * dz) / l > 0.12; }
  layer(i) { return this.A ? this.A[this.I[i * 3] * 4] : 0; }
}
// un seul arbre par géométrie, construit au premier besoin
const all = new WeakMap();
export const treeOf = g => { let t = all.get(g); if (!t) { t = new Bvh(g); t.build(); all.set(g, t); } return t; };
export const hasTree = g => all.has(g);
export const growTree = g => { const t = new Bvh(g), it = t.steps(); return () => { if (it.next().done) { all.set(g, t); return true; } return false; }; };
