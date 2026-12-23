// Armes portées : la plus grosse en bandoulière dans le dos, le pistolet à la cuisse, les autres qui dépassent du sac, la cognée sur le côté.
// Elles sont suspendues à des ressorts, et passent de la main au dos sans disparaître.
import * as THREE from 'three';
import { BI } from '../models/character.js';
import { PACKS } from '../models/soldier.js';
import { WEAPONS } from '../data/weapons.js';
import { ITEMS } from '../data/items.js';
import { flatWeapon } from './gunparts.js';
import { surfaceMaterial, surfaceShadow } from '../render/surface.js';
import { clamp, smooth } from '../world/noise.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RK = { commun: 0, peu: 1, rare: 2, epique: 3, legende: 4 }, X = V(), Y = V(), Z = V(), Q = () => new THREE.Quaternion(), a0 = V(), b0 = V(), c0 = V(), q0 = Q(), q1 = Q(), m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), E = new THREE.Euler(), one = V(1, 1, 1);
// repère : z = direction du canon, y = dessus de l'arme
const basis = (p, z, y, s = 1) => { Z.set(...z).normalize(); Y.set(...y); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); X.crossVectors(Y, Z); return new THREE.Matrix4().makeBasis(X, Y, Z).scale(V(s, s, s)).setPosition(p[0], p[1], p[2]); };
// bas de l'arme caché dans le sac (en mètres le long de l'arme), hauteur de la poignée sous le haut du sac
const STICK = { couteau: [-0.02, 0.10], pied_de_biche: [-0.05, 0.12], batte: [0.05, 0.16], machette: [-0.05, 0.10], hache: [0.10, 0.26], pistolet: null, revolver: null, pompe: [0.10, 0.20], carabine: [0.12, 0.24], mitraillette: [0.02, 0.10], fusil_assaut: [0.08, 0.16], arbalete: [0.12, 0.22], arc: [-0.02, 0.10], canon_main: [0.16, 0.26], canon_laser: [0.14, 0.24] };
const big = id => { const w = WEAPONS[id]; return w.cls === 'long' || w.cls === 'bow' ? 2 : w.cls === 'melee2' ? 1 : 0; };
// ressorts : pulsation, amortissement, sensibilité, débattement
const SPRING = { sling: [10.5, 0.24, 0.026, 0.30], stick: [17, 0.30, 0.010, 0.10], hip: [19, 0.34, 0.012, 0.16], tool: [15, 0.30, 0.012, 0.14] };

export class Gear {
  constructor(model, q, S, scenes) { this.m = model; this.q = q; this.S = S; this.sc = scenes; this.at = []; this.pool = new Map(); this.key = ''; this.B = new THREE.Matrix4(); this.lp = V(); this.lv = V(); this.ac = V(); this.first = true; }
  // bag : le sac ; inHand : numéro de l'arme en main ; tool : cognée en main ; held : { id, M } arme qu'on vient de lâcher, dans le monde
  sync(bag, inHand, tool = false, held = null) {
    const G = bag.guns, list = []; G.forEach((g, i) => { if (g && i !== inHand) list.push(g.id); }); for (const s of bag.items) if (ITEMS[s.id].kind === 'arme') list.push(s.id); const lv = bag.level, full = bag.used >= bag.cap * 0.92, key = lv + '|' + list.join() + '|' + full + '|' + tool; if (key === this.key) return; const had = this.at; this.key = key; this.at = [];
    const L = list.slice().sort((a, b) => big(b) - big(a) || RK[WEAPONS[b].r] - RK[WEAPONS[a].r]), P = PACKS[lv], sling = L.findIndex(id => big(id) === 2), out = []; if (sling >= 0) { const id = L.splice(sling, 1)[0]; out.push([id, 'chest', this.sling(id, P), null, 'sling', [-0.085, 1.44, P.back]]); } this.m.setBag(lv, sling >= 0 ? 1 : 0);
    const h = L.findIndex(id => WEAPONS[id].cls === 'pistol'); if (h >= 0) { const id = L.splice(h, 1)[0]; out.push([id, 'thighR', basis([-0.238, 0.806, 0.006], [0, -1, 0.10], [0, 0.12, 1]), null, 'hip', [-0.225, 0.93, 0]]); }
    const n = [2, 2, 3][lv], st = L.filter(id => STICK[id]).slice(0, n), px = [[0.062, -0.058], [0.082, -0.078], [0.104, -0.098, 0.006]][lv]; st.forEach((id, i) => { const [, d] = STICK[id], x = px[i], t = x * 1.5 + (i ? -0.05 : 0.04), y = P.top - 0.035; out.push([id, 'chest', basis([x, y - d, P.z + (i === 2 ? 0.045 : 0.0)], [t, 1, i === 2 ? 0.02 : -0.05], [i % 2 ? -1 : 1, 0, -0.35]), [d - 0.02, 9], 'stick', [x, P.top - 0.12, P.z]]); });
    if (!tool) { const x = [0.196, 0.215, 0.250][lv]; out.push(['cognee', 'chest', basis([x, P.cy - 0.33, P.z + 0.015], [0.05, 1, 0.03], [-0.15, 0, -1]), null, 'tool', [x, P.cy + 0.06, P.z]]); }
    for (const [id, bone, M, clip, k, piv] of out) { let i = had.findIndex(t => t.id === id && t.k === k); if (i < 0) i = had.findIndex(t => t.id === id); const old = i >= 0 ? had.splice(i, 1)[0] : null, t = old && !!old.clip === !!clip ? old : this.make(id, clip); if (old && t !== old) { t.w.copy(old.w); this.free(old); } if (clip) t.clip.value.set(...clip); t.a.visible = t.b.visible = this.vis !== false; const from = old ? (old.k !== k || old.M.elements.some((v, j) => Math.abs(v - M.elements[j]) > 0.02) ? old.w : null) : held && held.id === id ? held.M : null; Object.assign(t, { id, bone: BI[bone], M, k, piv: V(...piv), S: SPRING[k], ax: t.ax || 0, az: t.az || 0, vx: t.vx || 0, vz: t.vz || 0, ly: t.ly || 0, vy: t.vy || 0, tr: null }); if (from && !this.first) { this.bone(t.bone); m0.copy(this.B).invert().multiply(from); t.tr = { p: V(), q: Q(), u: 0, T: k === 'hip' ? 0.34 : 0.44 }; m0.decompose(t.tr.p, t.tr.q, c0); } this.at.push(t); }
    // ce qui quitte le dos part dans la main : on donne aux bras l'endroit d'où il vient
    for (const t of had) { if (!this.first && this.m.arms && (tool ? t.id === 'cognee' : inHand >= 0 && bag.guns[inHand]?.id === t.id)) { this.bone(BI.chest); this.m.arms.take(m0.copy(this.B).invert().multiply(t.w), t.k); } this.free(t); } this.first = false;
  }
  make(id, clip) { const k = id + (clip ? 1 : 0), P = this.pool.get(k); if (P?.length) return P.pop(); const g = flatWeapon(id, this.q.detail), cl = clip ? { value: new THREE.Vector2() } : null, mat = surfaceMaterial(this.q, this.S, { dirt: 0, double: true, clip: !!clip, uniforms: cl ? { uClip: cl } : {} }), a = new THREE.Mesh(g, mat), b = new THREE.Mesh(g, this.sm || (this.sm = surfaceShadow(this.q, this.S, {}))); for (const m of [a, b]) { m.frustumCulled = false; m.matrixAutoUpdate = false; } a.renderOrder = 6; this.sc.opaque.add(a); this.sc.shadow.add(b); return { a, b, clip: cl, pk: k, w: new THREE.Matrix4() }; }
  free(t) { t.a.visible = t.b.visible = false; t.ax = t.az = t.vx = t.vz = t.ly = t.vy = 0; const P = this.pool.get(t.pk) || []; P.push(t); this.pool.set(t.pk, P); }
  sling(id, P) { const g = flatWeapon(id, 0); if (!g.boundingBox) g.computeBoundingBox(); const I = g.boundingBox, c = (I.min.z + I.max.z) / 2, cy = (I.min.y + I.max.y) / 2, z = [-0.60, 0.80, 0], y = [0.80, 0.60, 0], q = Math.max(I.max.x, -I.min.x), p = [0.0 - z[0] * c - y[0] * cy, P.cy + 0.015 - z[1] * c - y[1] * cy, P.back + 0.016 - q * 0.90]; return basis(p, z, y); }
  bone(i) { const r = this.m.rig, e = this.B.fromArray(r.data, i * 16).elements; e[3] = e[7] = e[11] = 0; e[15] = 1; e[12] += r.root.x; e[13] += r.root.y; e[14] += r.root.z; return this.B; }
  // à appeler après l'animation
  update(vis = true, dt = 1 / 60) {
    this.vis = vis; const h = Math.min(0.033, Math.max(1e-4, dt)), r = this.m.rig, P = a0.copy(r.wp[BI.chest]); if (dt > 1e-3) { b0.subVectors(P, this.lp).divideScalar(h); if (b0.lengthSq() > 900 || !Number.isFinite(b0.x + b0.y + b0.z)) b0.set(0, 0, 0); c0.subVectors(b0, this.lv).divideScalar(h).clampLength(0, 70); if (!Number.isFinite(c0.x + c0.y + c0.z)) c0.set(0, 0, 0); this.ac.lerp(c0, 1 - Math.exp(-22 * h)); this.lv.copy(b0); this.lp.copy(P); }
    for (const t of this.at) {
      t.a.visible = t.b.visible = vis; const B = this.bone(t.bone), M = t.a.matrix, S = t.S; if (dt > 1e-3) { // accélération ressentie, dans le repère de l'os
        q0.setFromRotationMatrix(B).invert(); const f = c0.copy(this.ac).applyQuaternion(q0), [w, z, k, lim] = S, sgn = t.k === 'hip' ? -1 : 1; for (let i = 0; i < 2; i++) { const e = h / 2; t.vx += (-w * w * t.ax - 2 * z * w * t.vx + f.z * k * w * w * sgn) * e; t.vz += (-w * w * t.az - 2 * z * w * t.vz - f.x * k * w * w) * e; t.vy += (-420 * t.ly - 13 * t.vy - f.y * 0.55) * e; t.ax += t.vx * e; t.az += t.vz * e; t.ly += t.vy * e; } if (!Number.isFinite(t.ax + t.az + t.ly)) t.ax = t.az = t.ly = t.vx = t.vz = t.vy = 0; const lo = t.k === 'sling' ? -0.03 : -lim; if (t.ax < lo) { t.ax = lo; t.vx = Math.abs(t.vx) * 0.25; } if (t.ax > lim) { t.ax = lim; t.vx *= -0.2; } if (Math.abs(t.az) > lim) { t.az = Math.sign(t.az) * lim; t.vz *= -0.2; } t.ly = clamp(t.ly, -0.028, 0.028); }
      m0.makeRotationFromEuler(E.set(t.ax, 0, t.az)); m1.makeTranslation(t.piv.x, t.piv.y + t.ly, t.piv.z).multiply(m0).multiply(m0.makeTranslation(-t.piv.x, -t.piv.y, -t.piv.z)).multiply(t.M);
      if (t.tr) { const T = t.tr; T.u += h / T.T; if (T.u >= 1) t.tr = null; else { const v = smooth(0, 1, T.u); m1.decompose(a0, q1, c0); const c = t.k === 'hip' ? b0.set(-0.36, 0.95, 0.16) : t.k === 'tool' ? b0.set(0.42, 1.42, 0.02) : b0.set(-0.40, 1.66, -0.02), i = 1 - v; a0.multiplyScalar(v * v).addScaledVector(c, 2 * v * i).addScaledVector(T.p, i * i); q0.copy(T.q).slerp(q1, smooth(0.12, 0.92, T.u)); m1.compose(a0, q0, one); } }
      M.multiplyMatrices(B, m1); t.w.copy(M); t.a.matrixWorld.copy(M); t.b.matrix.copy(M); t.b.matrixWorld.copy(M);
    }
  }
  clear() { for (const t of this.at) this.free(t); this.at = []; for (const P of this.pool.values()) for (const t of P) { this.sc.opaque.remove(t.a); this.sc.shadow.remove(t.b); t.a.material.dispose(); } this.pool.clear(); this.first = true; }
  dispose() { this.clear(); this.sm?.dispose(); }
}
