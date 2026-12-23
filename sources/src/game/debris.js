// Petits objets qui tombent vraiment : douilles, cartouches, chargeurs, éclats de verre. Ils rebondissent, roulent, se couchent et tintent.
import * as THREE from 'three';
import { instanced, drawable } from '../world/instances.js';
import { surfaceMaterial } from '../render/surface.js';
import { Kit, V } from '../models/kit.js';
import { buildWeapon } from '../models/weapons.js';

const FAR = new THREE.Vector4(0, 0, 1e6, 1e6 + 1), Y = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), q0 = new THREE.Quaternion(), rnd = (x, y) => x + (y - x) * Math.random();
// axe Z = longueur
const shell = f => { const k = new Kit(0); k.push(new THREE.Matrix4().makeRotationX(Math.PI / 2)); f(k); k.pop(); return k.geometry(); };
const lump = (n, sx, sy, sz, mat, tint, seed) => { const k = new Kit(0); k.mat(mat, { tint, wear: 0 }); const g = new THREE.IcosahedronGeometry(1, n), P = g.attributes.position, st = k.verts; for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i); const f = 1 + 0.30 * Math.sin(a.x * 5 + seed) * Math.sin(a.y * 4 + seed * 2) + 0.18 * Math.sin(a.z * 9 + seed * 3); const nn = a.clone(); k.vert(a.x * sx * f, a.y * sy * f, a.z * sz * f, nn.x, nn.y, nn.z, i * 0.01, 0); } for (let i = 0; i < P.count; i += 3) k.i.push(st + i, st + i + 1, st + i + 2); return k.geometry(); };
const GEO = {
  // chair et éclats d'os
  m: () => lump(1, 0.026, 0.018, 0.034, 'cuir', [0.40, 0.055, 0.045], 1.3), o: () => lump(1, 0.022, 0.009, 0.030, 'polymere', [0.72, 0.52, 0.42], 4.1),
  p: () => shell(k => { k.mat('laiton', { wear: 0.2 }); k.lathe([[0, -0.0145], [0.0074, -0.0145], [0.0074, -0.0125], [0.0064, -0.0118], [0.0072, -0.0105], [0.0070, 0.0145], [0.0060, 0.0145], [0.0058, -0.004], [0, -0.004]], 10); }),
  r: () => shell(k => { k.mat('laiton', { wear: 0.2 }); k.lathe([[0, -0.0335], [0.0072, -0.0335], [0.0072, -0.0312], [0.0062, -0.0305], [0.0071, -0.0290], [0.0068, 0.0140], [0.0047, 0.0215], [0.0046, 0.0335], [0.0038, 0.0335], [0.0038, 0.004], [0, 0.004]], 10); }),
  s: () => shell(k => { k.mat('polymere', { tint: [0.62, 0.13, 0.09], wear: 0.2 }); k.lathe([[0.0145, -0.018], [0.0145, 0.044], [0.0128, 0.046], [0.0122, 0.030], [0, 0.028]], 12); k.mat('laiton', { wear: 0.2 }); k.lathe([[0, -0.046], [0.0165, -0.046], [0.0165, -0.0425], [0.0148, -0.042], [0.0148, -0.018]], 12); }),
  v: () => { const k = new Kit(0); k.mat('verre', { tint: [0.62, 0.72, 0.70], wear: 0 }); const P = [V(-0.055, -0.004, -0.030), V(0.048, -0.004, -0.042), V(0.012, -0.004, 0.056)], Q = P.map(p => p.clone().setY(0.004)); k.tri?.(P[0], P[1], P[2]); const s = k.verts; for (const [T, n] of [[Q, 1], [P, -1]]) { const i = k.verts; for (const p of T) k.vert(p.x, p.y, p.z, 0, n, 0, p.x, p.z); n > 0 ? k.i.push(i, i + 2, i + 1) : k.i.push(i, i + 1, i + 2); } void s; return k.geometry(); },
};
export class Debris {
  constructor(g) { this.g = g; this.T = new Map(); this.L = []; this.max = g.q.detail ? 110 : 50; this.mat = surfaceMaterial(g.q, g.pipe.S, { instanced: true, lod: FAR, double: true, dirt: 0 }); }
  type(k, geo) { let t = this.T.get(k); if (!t) { const cap = 64, m = drawable(instanced(geo(), cap), this.mat, 8); this.g.pipe.opaque.add(m); t = { m, cap, n: 0, L: 0 }; const B = geo === undefined ? null : m.geometry; const P = B.attributes.position; let z = 0, r = 0; for (let i = 0; i < P.count; i++) { z = Math.max(z, Math.abs(P.getZ(i))); r = Math.max(r, Math.min(Math.abs(P.getX(i)), Math.abs(P.getY(i)) || 1)); } t.L = z; t.r = Math.max(0.003, Math.min(0.03, r)); this.T.set(k, t); } return t; }
  // chargeur d'une arme, détaché de son modèle
  mag(id) { return () => { const w = buildWeapon(id, this.g.q.detail), S = w.geo.attributes.skinIndex, k = w.ix.chargeur ?? w.ix.cellule, I = w.geo.index.array, keep = []; const c = new THREE.Vector3(), P = w.geo.attributes.position; let n = 0; for (let i = 0; i < I.length; i += 3) if (S.getX(I[i]) === k) { keep.push(I[i], I[i + 1], I[i + 2]); for (let q = 0; q < 3; q++) { c.add(a.fromBufferAttribute(P, I[i + q])); n++; } } c.divideScalar(Math.max(1, n)); const g = new THREE.BufferGeometry(); for (const at of ['normal', 'aF', 'aM', 'aC']) g.setAttribute(at, w.geo.attributes[at]); const p = P.array.slice(); for (let i = 0; i < p.length; i += 3) { p[i] -= c.x; p[i + 1] -= c.y; p[i + 2] -= c.z; } /* longueur du chargeur le long de Z */ const N = w.geo.attributes.normal.clone(); for (let i = 0; i < p.length; i += 3) { const y = p[i + 1]; p[i + 1] = -p[i + 2]; p[i + 2] = y; } for (let i = 0; i < N.count; i++) { const y = N.getY(i), z = N.getZ(i); N.setXYZ(i, N.getX(i), -z, y); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', N); g.setIndex(keep); return g; }; }
  add(k, p, v, o = {}) { if (!Number.isFinite(p.x + p.y + p.z + v.x + v.y + v.z)) return; const t = this.type(k, o.geo || GEO[k]); if (this.L.length >= this.max) this.L.shift(); this.L.push({ k, t, p: p.clone(), v: v.clone(), q: o.q ? o.q.clone() : new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6))), w: o.w ? o.w.clone() : new THREE.Vector3(rnd(-22, 22), rnd(-22, 22), rnd(-22, 22)), s: o.s || 1, e: o.e ?? 0.38, T: o.T || 26, age: 0, rest: 0, hits: 0, snd: o.snd || 'case', flat: !!o.flat }); }
  update(dt) {
    const C = this.g.world.colliders, G = this.g; for (const t of this.T.values()) t.n = 0; const n = Math.max(1, Math.ceil(dt / 0.018)), h = Math.min(0.1, dt) / n;
    for (let i = this.L.length - 1; i >= 0; i--) {
      const d = this.L[i], r = d.t.r * d.s; d.age += dt; if (d.age > d.T) { this.L.splice(i, 1); continue; }
      if (d.rest < 0.4) for (let s = 0; s < n; s++) {
        d.v.y -= 9.81 * h; d.p.addScaledVector(d.v, h); const wl = d.w.length(); if (wl > 0.05) d.q.premultiply(q0.setFromAxisAngle(a.copy(d.w).divideScalar(wl), wl * h)).normalize();
        const g = C.ground(d.p.x, d.p.z, d.p.y + 0.12, 0.06, 0) + r; b.set(d.p.x, 0, d.p.z); if (C.push(b, 0.02, d.p.y - 0.01, d.p.y + 0.02, 0)) { const nx = b.x - d.p.x, nz = b.z - d.p.z, l = Math.hypot(nx, nz); if (l > 1e-4 && l < 0.4) { const u = (d.v.x * nx + d.v.z * nz) / l; if (u < 0) { d.v.x -= 1.4 * u * nx / l; d.v.z -= 1.4 * u * nz / l; } d.p.x = b.x; d.p.z = b.z; } }
        if (d.p.y < g) { d.p.y = g; const sp = -d.v.y; if (sp > 0.45) { d.v.y = sp * d.e * rnd(0.7, 1.1); d.v.x = d.v.x * 0.62 + rnd(-0.18, 0.18); d.v.z = d.v.z * 0.62 + rnd(-0.18, 0.18); d.w.multiplyScalar(0.55).add(a.set(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6))); if (d.hits++ < 3) G.snd.clink?.(d.snd, Math.hypot(d.p.x - G.p.x, d.p.z - G.p.z), sp, C.last ? 1 : G.map.roadDist(d.p.x, d.p.z) < 3.6 ? 1 : 0); }
          else { d.v.y = 0; const f = Math.exp(-(d.flat ? 9 : 4.2) * h); d.v.x *= f; d.v.z *= f; d.w.multiplyScalar(Math.exp(-14 * h)); // couché sur le sol, l'axe long à plat
            a.set(0, 0, 1).applyQuaternion(d.q); b.set(a.x, 0, a.z); if (b.lengthSq() < 1e-6) b.set(1, 0, 0); b.normalize(); q0.setFromUnitVectors(a, b); const tq = q0.multiply(d.q); if (d.flat) { const u = new THREE.Vector3(1, 0, 0).applyQuaternion(tq), al = new THREE.Quaternion().setFromUnitVectors(u, new THREE.Vector3(0, Math.sign(u.y) || 1, 0)); tq.premultiply(al); } d.q.slerp(tq, 1 - Math.exp(-16 * h)); if (d.v.x * d.v.x + d.v.z * d.v.z < 4e-4) d.rest += h; } }
      }
      const t = d.t; if (t.n < t.cap) { const A = t.m.geometry.userData.ib.array, o = t.n++ * 8, f = d.s * Math.min(1, (d.T - d.age) * 1.5); A[o] = d.p.x; A[o + 1] = d.p.y; A[o + 2] = d.p.z; A[o + 3] = f; A[o + 4] = d.q.x; A[o + 5] = d.q.y; A[o + 6] = d.q.z; A[o + 7] = d.q.w; }
    }
    for (const t of this.T.values()) { const g = t.m.geometry; g.instanceCount = t.n; t.m.visible = t.n > 0; if (t.n) { const ib = g.userData.ib; ib.clearUpdateRanges(); ib.addUpdateRange(0, t.n * 8); ib.needsUpdate = true; } }
  }
  clear() { this.L.length = 0; for (const t of this.T.values()) t.m.visible = false; }
  dispose() { for (const t of this.T.values()) { this.g.pipe.opaque.remove(t.m); t.m.geometry.dispose(); } this.T.clear(); this.mat.dispose(); }
}
void Y;
