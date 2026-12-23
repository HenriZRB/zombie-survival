// Boîte à outils de modélisation pour les objets durs : boîtes biseautées, cylindres, profils, nappes.
// Chaque sommet porte sa matière, sa teinte, son usure et sa position sur la face (pour user les arêtes au bon endroit).
import * as THREE from 'three';
import { L } from '../render/library.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const a = V(), b = V(), n = V(), M3 = new THREE.Matrix3();
const BIG = 400, WOOD = new Set([L.bois, L.noyer, L.planches, L.bois_peint]);   // le fil du bois suit la longueur de la pièce

export class Kit {
  constructor(lod = 0) { this.lod = lod; this.p = []; this.n = []; this.f = []; this.m = []; this.c = []; this.i = []; this.M = new THREE.Matrix4(); this.stack = []; this.nm = new THREE.Matrix3(); this.mat('beton'); }
  get verts() { return this.p.length / 3; }
  // matière courante. tri = plaquage par projection (formes arrondies)
  mat(name, o = {}) { this.layer = L[name]; if (this.layer === undefined) throw new Error('matière ' + name); this.tint = o.tint || [1, 1, 1]; this.wear = o.wear ?? 0.5; this.ao = o.ao ?? 1; this.tri = o.tri ? 1 : 0; this.gloss = o.gloss ?? 0; this.aoFn = o.aoFn; return this; }
  push(m) { this.stack.push(this.M.clone()); if (m) this.M.multiply(m); this.nm.getNormalMatrix(this.M); return this; }
  pop() { this.M.copy(this.stack.pop()); this.nm.getNormalMatrix(this.M); return this; }
  at(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { return this.push(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : s)); }
  vert(x, y, z, nx, ny, nz, u, v, w = BIG, h = BIG, ao = 1) {
    a.set(x, y, z).applyMatrix4(this.M); n.set(nx, ny, nz).applyMatrix3(this.nm).normalize();
    this.p.push(a.x, a.y, a.z); this.n.push(n.x, n.y, n.z, this.gloss); this.f.push(u, v, w, h);
    const k = (this.aoFn ? this.aoFn(a) : 1) * (this.gain ? this.gain(a, n) : 1); this.m.push(this.layer, this.tri, this.wear * 255, Math.max(0, Math.min(255, ao * this.ao * k * 255))); this.c.push(this.tint[0], this.tint[1], this.tint[2], 1); return this.verts - 1;
  }
  tri3(q, w, e) { this.i.push(q, w, e); }
  // étiquette : repère ce qu'on construit ensuite (mur d'une pièce, toit, volets...) pour pouvoir le repeindre plus tard
  tag(n) { if (n === this.tn) return this; const T = this.T || (this.T = []), q = T[T.length - 1]; if (q && this.tn) { q.v1 = this.verts; q.i1 = this.i.length; if (q.v1 === q.v0) T.pop(); } this.tn = n; if (n) T.push({ n, v0: this.verts, v1: this.verts, i0: this.i.length, i1: this.i.length }); return this; }
  // quadrilatère plan, sommets dans l'ordre direct ; u le long de p0->p1
  quad(p0, p1, p2, p3, o = {}) {
    a.subVectors(p1, p0); b.subVectors(p3, p0); const w = a.length(), h = b.length(), nn = o.n || V().crossVectors(a, b).normalize(), u0 = o.u0 || 0, v0 = o.v0 || 0, ao = o.ao || [1, 1, 1, 1], E = o.edge === false;
    const uvs = o.swap ? [[0, 0], [0, w], [h, w], [h, 0]] : [[0, 0], [w, 0], [w, h], [0, h]], W = o.swap ? h : w, Hh = o.swap ? w : h, s = this.verts;
    [p0, p1, p2, p3].forEach((p, k) => this.vert(p.x, p.y, p.z, nn.x, nn.y, nn.z, uvs[k][0] + u0, uvs[k][1] + v0, E ? BIG : W, E ? BIG : Hh, ao[k]));
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3); return this;
  }
  // boîte centrée ; bevel = chanfrein ; grain = axe du fil (0 x, 1 y, 2 z) ; skip = faces absentes 'x-','y+'...
  box(cx, cy, cz, sx, sy, sz, o = {}) {
    const bv = this.lod === 0 ? Math.min(o.bevel ?? 0.008, sx * 0.3, sy * 0.3, sz * 0.3) : 0, H = [sx / 2, sy / 2, sz / 2], S = [sx, sy, sz], skip = o.skip || '', long = o.grain ?? (sx >= sy && sx >= sz ? 0 : sy >= sz ? 1 : 2), ru = o.rnd ? (cx * 7.31 + cy * 3.17 + cz * 5.71) % 3 : 0;
    const put = (p, nn, ax, sg) => { // coordonnées de face
      const t = [0, 1, 2].filter(k => k !== ax), U = t[0] === long ? t[0] : t[1] === long ? t[1] : t[0] === 1 ? t[1] : t[0], W = t[0] === U ? t[1] : t[0];
      return this.vert(cx + p[0], cy + p[1], cz + p[2], nn[0], nn[1], nn[2], p[U] + H[U] + Math.abs(ru), p[W] + H[W], BIG * (ru ? 1 : 0) || S[U], S[W], o.aoY ? (p[1] < 0 ? o.aoY[0] : o.aoY[1]) : 1);
    };
    const I = H.map(h => h - bv);
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      if (skip.includes('xyz'[ax] + (sg < 0 ? '-' : '+'))) continue;
      const u = (ax + 1) % 3, v = (ax + 2) % 3, nn = [0, 0, 0]; nn[ax] = sg; const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const p = [0, 0, 0]; p[ax] = sg * H[ax]; p[u] = x * I[u]; p[v] = y * I[v]; return put(p, nn, ax, sg); });
      if (sg > 0) this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); else this.i.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
    if (bv > 0 && !skip) {
      for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3; for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) { const nn = [0, 0, 0]; nn[u] = s1 * 0.7071; nn[v] = s2 * 0.7071; const mk = (e, k) => { const p = [0, 0, 0]; p[ax] = e * I[ax]; p[u] = s1 * (k ? I[u] : H[u]); p[v] = s2 * (k ? H[v] : I[v]); return put(p, nn, u, s1); }; const q = [mk(-1, 0), mk(1, 0), mk(1, 1), mk(-1, 1)]; if (s1 * s2 < 0) this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); else this.i.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const nn = [x * 0.577, y * 0.577, z * 0.577], q = [put([x * H[0], y * I[1], z * I[2]], nn, 0, x), put([x * I[0], y * H[1], z * I[2]], nn, 1, y), put([x * I[0], y * I[1], z * H[2]], nn, 2, z)]; if (x * y * z > 0) this.i.push(q[0], q[1], q[2]); else this.i.push(q[0], q[2], q[1]); }
    }
    return this;
  }
  // cylindre ou cône entre deux points
  cyl(p0, p1, r0, r1, sides, o = {}) {
    const d = b.subVectors(p1, p0).clone(), len = d.length(); d.normalize(); const ref = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), e1 = V().crossVectors(ref, d).normalize(), e2 = V().crossVectors(d, e1), s = this.verts, sl = (r0 - r1) / len, per = 2 * Math.PI * Math.max(r0, r1), rep = o.circ || per, seg = o.segs || 1, sw = o.swap ?? (this.layer === L.bois || this.layer === L.bois_peint || this.layer === L.planches);
    for (let j = 0; j <= seg; j++) { const t = j / seg, r = r0 + (r1 - r0) * t; for (let k = 0; k <= sides; k++) { const an = k / sides * Math.PI * 2 + (o.rot || 0), c = Math.cos(an), q = Math.sin(an), nx = e1.x * c + e2.x * q, ny = e1.y * c + e2.y * q, nz = e1.z * c + e2.z * q; this.vert(p0.x + d.x * len * t + nx * r, p0.y + d.y * len * t + ny * r, p0.z + d.z * len * t + nz * r, nx + d.x * sl, ny + d.y * sl, nz + d.z * sl, sw ? len * t : k / sides * rep, sw ? k / sides * rep : len * t, BIG, o.edge ? len : BIG, o.ao ? o.ao(t) : 1); } }
    for (let j = 0; j < seg; j++) for (let k = 0; k < sides; k++) { const q = s + j * (sides + 1) + k, w = q + sides + 1; this.i.push(q, q + 1, w, q + 1, w + 1, w); }
    const cap = (p, r, sg) => { const c = this.vert(p.x, p.y, p.z, d.x * sg, d.y * sg, d.z * sg, r, r, 2 * r, 2 * r); const st = this.verts; for (let k = 0; k <= sides; k++) { const an = k / sides * Math.PI * 2 + (o.rot || 0), x = Math.cos(an), y = Math.sin(an); this.vert(p.x + (e1.x * x + e2.x * y) * r, p.y + (e1.y * x + e2.y * y) * r, p.z + (e1.z * x + e2.z * y) * r, d.x * sg, d.y * sg, d.z * sg, r + x * r, r + y * r, 2 * r, 2 * r); } for (let k = 0; k < sides; k++) sg > 0 ? this.i.push(c, st + k, st + k + 1) : this.i.push(c, st + k + 1, st + k); };
    if (o.cap0 && r0 > 0) cap(p0, r0, -1); if (o.cap1 !== false && r1 > 0) cap(p1, r1, 1); return this;
  }
  // tube le long d'un chemin (points lissés), section circulaire
  tube(pts, r, sides, o = {}) {
    const s = this.verts, N = pts.length, t = V(), e1 = V(0, 0, 0), e2 = V(); let len = 0;
    for (let i = 0; i < N; i++) {
      t.subVectors(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); if (i === 0) { e1.set(0, 1, 0); if (Math.abs(t.y) > 0.9) e1.set(1, 0, 0); } e1.addScaledVector(t, -e1.dot(t)).normalize(); e2.crossVectors(t, e1); if (i) len += pts[i].distanceTo(pts[i - 1]); const rr = typeof r === 'function' ? r(i / (N - 1)) : r;
      for (let k = 0; k <= sides; k++) { const an = k / sides * Math.PI * 2, c = Math.cos(an), q = Math.sin(an), x = e1.x * c + e2.x * q, y = e1.y * c + e2.y * q, z = e1.z * c + e2.z * q; this.vert(pts[i].x + x * rr, pts[i].y + y * rr, pts[i].z + z * rr, x, y, z, len, k / sides * Math.max(0.1, 6.283 * rr), BIG, BIG); }
    }
    for (let i = 0; i < N - 1; i++) for (let k = 0; k < sides; k++) { const q = s + i * (sides + 1) + k, w = q + sides + 1; this.i.push(q, q + 1, w, q + 1, w + 1, w); }
    if (o.caps) for (const e of [0, N - 1]) { t.subVectors(pts[Math.min(N - 1, e + 1)], pts[Math.max(0, e - 1)]).normalize().multiplyScalar(e ? 1 : -1); const c = this.vert(pts[e].x, pts[e].y, pts[e].z, t.x, t.y, t.z, 0, 0); const st = s + e * (sides + 1); for (let k = 0; k < sides; k++) e ? this.i.push(c, st + k, st + k + 1) : this.i.push(c, st + k + 1, st + k); }
    return this;
  }
  // solide de révolution autour de Y : profil [[r, y], ...] du bas vers le haut
  lathe(prof, sides, o = {}) {
    const s = this.verts, N = prof.length; let len = 0; const arc = o.arc || Math.PI * 2;
    for (let i = 0; i < N; i++) { const p = prof[Math.max(0, i - 1)], q = prof[Math.min(N - 1, i + 1)]; let nr = q[1] - p[1], ny = -(q[0] - p[0]); const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l; if (i) len += Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]); for (let k = 0; k <= sides; k++) { const an = k / sides * arc + (o.rot || 0), c = Math.cos(an), z = Math.sin(an); { const ua = k / sides * arc * (o.ur || Math.max(0.05, prof[i][0])), w = WOOD.has(this.layer); this.vert(prof[i][0] * c, prof[i][1], prof[i][0] * z, nr * c, ny, nr * z, w ? len : ua, w ? ua : len, BIG, BIG, prof[i][2] ?? 1); } } }
    for (let i = 0; i < N - 1; i++) for (let k = 0; k < sides; k++) { const q = s + i * (sides + 1) + k, w = q + sides + 1; this.i.push(q, w, q + 1, q + 1, w, w + 1); } return this;
  }
  // nappe lisse : fn(u, v) -> Vector3, normales calculées ; flip inverse la face
  sheet(fn, nu, nv, o = {}) {
    const s = this.verts, e = 1e-3, P = [], us = o.us, vs = o.vs, U = us ? us.length - 1 : nu, W = vs ? vs.length - 1 : nv, wu = o.lu || 1, wv = o.lv || 1;
    for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const u = us ? us[i] : i / U, v = vs ? vs[j] : j / W, p = fn(u, v), du = fn(Math.min(1, u + e), v).sub(fn(Math.max(0, u - e), v)), dv = fn(u, Math.min(1, v + e)).sub(fn(u, Math.max(0, v - e))), q = du.cross(dv).normalize(); if (o.flip) q.negate(); this.vert(p.x, p.y, p.z, q.x, q.y, q.z, o.swap ? v * wv : u * wu, o.swap ? u * wu : v * wv, o.edge ? wu : BIG, o.edge ? wv : BIG, o.ao ? o.ao(u, v, p) : 1); }
    for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { if (o.hole && o.hole((us ? (us[i] + us[i + 1]) / 2 : (i + 0.5) / U), (vs ? (vs[j] + vs[j + 1]) / 2 : (j + 0.5) / W))) continue; const q = s + j * (U + 1) + i, w = q + U + 1; o.flip ? this.i.push(q, w, q + 1, q + 1, w, w + 1) : this.i.push(q, q + 1, w, q + 1, w + 1, w); } return this;
  }
  // polygone plan extrudé selon Z : pts [[x, y], ...] sens direct, z de -d/2 à d/2
  extrude(pts, d, o = {}) {
    const f = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []), N = pts.length;
    let x0 = 1e9, y0 = 1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); }
    for (const sg of [1, -1]) { if (o.skip === sg) continue; const s = this.verts; for (const p of pts) this.vert(p[0], p[1], sg * d / 2, 0, 0, sg, p[0] - x0, p[1] - y0); for (const t of f) sg > 0 ? this.i.push(s + t[0], s + t[1], s + t[2]) : this.i.push(s + t[0], s + t[2], s + t[1]); }
    if (d > 0 && !o.noSide) { let len = 0; for (let i = 0; i < N; i++) { const p = pts[i], q = pts[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-5) continue; const nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l, s = this.verts; this.vert(p[0], p[1], d / 2, nx, ny, 0, len, d, BIG, d); this.vert(p[0], p[1], -d / 2, nx, ny, 0, len, 0, BIG, d); this.vert(q[0], q[1], -d / 2, nx, ny, 0, len + l, 0, BIG, d); this.vert(q[0], q[1], d / 2, nx, ny, 0, len + l, d, BIG, d); this.i.push(s, s + 1, s + 2, s, s + 2, s + 3); len += l; } }
    return this;
  }
  // comme extrude, avec des arêtes chanfreinées de b : pièces usinées, crosses, lames
  slab(pts, d, b = 0.0012, o = {}) {
    const N = pts.length; let A = 0; for (let i = 0; i < N; i++) { const p = pts[i], q = pts[(i + 1) % N]; A += p[0] * q[1] - q[0] * p[1]; } if (A < 0) pts = pts.slice().reverse(); if (this.lod > 0 || b <= 0) return this.extrude(pts, d, o);
    const nn = pts.map((p, i) => { const a = pts[(i + N - 1) % N], q = pts[(i + 1) % N], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x1 = (p[1] - a[1]) / l1, y1 = -(p[0] - a[0]) / l1, x2 = (q[1] - p[1]) / l2, y2 = -(q[0] - p[0]) / l2, k = 1 + x1 * x2 + y1 * y2, m = 1 / Math.max(0.35, k); return [(x1 + x2) * m, (y1 + y2) * m]; }), ins = pts.map((p, i) => [p[0] - nn[i][0] * b, p[1] - nn[i][1] * b]);
    let x0 = 1e9, y0 = 1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); } const f = THREE.ShapeUtils.triangulateShape(ins.map(p => new THREE.Vector2(p[0], p[1])), []);
    for (const sg of [1, -1]) { const s = this.verts; for (const p of ins) this.vert(p[0], p[1], sg * d / 2, 0, 0, sg, p[0] - x0, p[1] - y0); for (const t of f) sg > 0 ? this.i.push(s + t[0], s + t[1], s + t[2]) : this.i.push(s + t[0], s + t[2], s + t[1]); }
    let len = 0; for (let i = 0; i < N; i++) { const j = (i + 1) % N, p = pts[i], q = pts[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-6) continue; const nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l, h = d / 2 - b, sm = o.smooth ? [nn[i], nn[j]] : [[nx, ny], [nx, ny]], s = this.verts;
      for (const [P, S, u] of [[p, sm[0], len], [q, sm[1], len + l]]) { this.vert(P[0], P[1], h, S[0], S[1], 0, u, d, BIG, d); this.vert(P[0], P[1], -h, S[0], S[1], 0, u, 0, BIG, d); } this.i.push(s, s + 1, s + 3, s, s + 3, s + 2);
      for (const sg of [1, -1]) { const e = this.verts; for (const [I, S, u] of [[i, sm[0], len], [j, sm[1], len + l]]) { this.vert(pts[I][0], pts[I][1], sg * h, S[0] * 0.7, S[1] * 0.7, sg * 0.7, u, 0.0004, BIG, 0.0012); this.vert(ins[I][0], ins[I][1], sg * d / 2, S[0] * 0.7, S[1] * 0.7, sg * 0.7, u, 0.0008, BIG, 0.0012); } sg > 0 ? this.i.push(e, e + 2, e + 1, e + 1, e + 2, e + 3) : this.i.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); } len += l; }
    return this;
  }
  // volume organique : sections [z, x, y, demi-largeur, demi-hauteur, puissance] reliées en douceur
  loft(S, nu, nv, o = {}) {
    const at = v => { const t = v * (S.length - 1), i = Math.min(S.length - 2, t | 0), u = t - i, a0 = S[Math.max(0, i - 1)], a1 = S[i], a2 = S[i + 1], a3 = S[Math.min(S.length - 1, i + 2)]; return a1.map((_, k) => { const m1 = (a2[k] - a0[k]) * 0.5, m2 = (a3[k] - a1[k]) * 0.5, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a1[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * a2[k] + (u3 - u2) * m2; }); };
    const ring = (q, a) => { const c = Math.cos(a), n = Math.sin(a), p = 2 / (q[5] || 2); return V(q[1] + Math.sign(c) * Math.pow(Math.abs(c), p) * q[3], q[2] + Math.sign(n) * Math.pow(Math.abs(n), p) * q[4], q[0]); }; let L = 0; for (let i = 1; i < S.length; i++) L += Math.hypot(S[i][0] - S[i - 1][0], S[i][2] - S[i - 1][2]);
    const f = (u, v) => ring(at(v), u * Math.PI * 2 + 0.7854), W = 4 * (S[1][3] + S[1][4]); this.sheet(f, nu, nv, { lu: W, lv: L, flip: o.flip, ao: o.ao, swap: true });
    for (const e of [0, 1]) { if (o.cap && !o.cap.includes(e)) continue; const q = at(e), sg = (S[S.length - 1][0] > S[0][0]) === (e === 1) ? 1 : -1, c = this.vert(q[1], q[2], q[0], 0, 0, sg, 0, 0), s = this.verts; for (let i = 0; i <= nu; i++) { const p = ring(q, i / nu * Math.PI * 2 + 0.7854); this.vert(p.x, p.y, p.z, 0, 0, sg, p.x - q[1], p.y - q[2]); } for (let i = 0; i < nu; i++) sg > 0 ? this.i.push(c, s + i, s + i + 1) : this.i.push(c, s + i + 1, s + i); }
    return this;
  }
  add(k) { const s = this.verts; for (let i = 0; i < k.p.length; i += 3) { a.set(k.p[i], k.p[i + 1], k.p[i + 2]).applyMatrix4(this.M); const j = i / 3 * 4; n.set(k.n[j], k.n[j + 1], k.n[j + 2]).applyMatrix3(this.nm).normalize(); this.p.push(a.x, a.y, a.z); this.n.push(n.x, n.y, n.z, k.n[j + 3]); } this.f.push(...k.f); this.m.push(...k.m); this.c.push(...k.c); for (const q of k.i) this.i.push(q + s); return this; }
  // occlusion simple au sol et sous l'objet
  groundAo(h = 0.5, lo = 0.45) { for (let i = 0; i < this.verts; i++) { const y = this.p[i * 3 + 1]; this.m[i * 4 + 3] *= Math.min(1, lo + (1 - lo) * Math.max(0, y) / h); } return this; }
  geometry() {
    const g = new THREE.BufferGeometry(), N = this.verts, n8 = new Int8Array(N * 4), c8 = new Uint8Array(N * 4);
    for (let i = 0; i < N * 4; i++) n8[i] = Math.max(-127, Math.min(127, Math.round(this.n[i] * 127))); for (let i = 0; i < N * 4; i++) c8[i] = Math.max(0, Math.min(255, Math.round(this.c[i] * 255)));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(n8, 4, true)); g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(this.f), 4)); g.setAttribute('aM', new THREE.BufferAttribute(new Uint8Array(this.m), 4)); g.setAttribute('aC', new THREE.BufferAttribute(c8, 4, true));
    g.setIndex(N > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    if (this.T) { this.tag(null); g.userData.tags = this.T; } g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}
export { V };

// géométrie quelconque (positions + triangles) -> sommets lissés du kit, plaquage par projection
export function addMesh(k, pos, idx, aoFn) {
  const N = pos.length / 3, nr = new Float32Array(N * 3);
  for (let i = 0; i < idx.length; i += 3) { const A = idx[i] * 3, B = idx[i + 1] * 3, C = idx[i + 2] * 3, ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [A, B, C]) { nr[q] += x; nr[q + 1] += y; nr[q + 2] += z; } }
  const s = k.verts; for (let i = 0; i < N; i++) { const l = Math.hypot(nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]) || 1; k.vert(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], nr[i * 3] / l, nr[i * 3 + 1] / l, nr[i * 3 + 2] / l, 0, 0, BIG, BIG, aoFn ? aoFn(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) : 1); }
  for (const q of idx) k.i.push(q + s); return k;
}
