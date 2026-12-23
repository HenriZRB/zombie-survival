// Pièces mobiles des armes : culasse, chargeur, barillet, pompe, verrou, arcs et cordes, posées à partir de quelques curseurs.
import * as THREE from 'three';
import { buildWeapon } from '../models/weapons.js';
import { surfaceMaterial, surfaceShadow } from '../render/surface.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T = new THREE.Matrix4(), T2 = new THREE.Matrix4(), q = new THREE.Quaternion(), a = V(), b = V(), c = V(), one = V(1, 1, 1), Z = V(0, 0, 1);
// état au repos ; s culasse, m chargeur sorti, t détente, h chien armé, r angle du barillet, o barillet ouvert, p pompe, b verrou tourné, d corde tendue, a trait posé, l levier, e cartouche présentée, g baguette, n boulet, v volet
export const rest = () => ({ s: 0, m: 0, t: 0, h: 0, r: 0, o: 0, p: 0, b: 0, d: 0, a: 1, l: 0, e: 0, g: 0, n: 0, v: 0, mv: null });
const rot = (M, p, x, y, z) => M.makeTranslation(p[0], p[1], p[2]).multiply(T.makeRotationFromEuler(new THREE.Euler(x, y, z, 'YXZ'))).multiply(T.makeTranslation(-p[0], -p[1], -p[2]));
// segment tendu entre deux points (cylindre unité le long de Z)
const line = (M, A, B) => { c.subVectors(B, A); const l = c.length() || 1e-4; q.setFromUnitVectors(Z, c.divideScalar(l)); return M.compose(A, q, V(1, 1, l)); };
const hide = M => M.makeScale(0, 0, 0);

export function poseParts(w, s, O) {
  const I = w.ix, f = w.info, P = n => w.parts[I[n]].piv, id = w.id; for (let i = 0; i < w.N; i++) O[i].identity(); const S = (n, x, y, z) => { if (n in I) O[I[n]].makeTranslation(x, y, z); };
  if ('detente' in I) rot(O[I.detente], P('detente'), -0.30 * s.t, 0, 0);
  if (id === 'pistolet') { S('culasse', 0, 0, -0.036 * s.s); rot(O[I.chien], P('chien'), 0.55 * (1 - Math.max(s.h, s.s)), 0, 0); s.mv ? S('chargeur', ...s.mv) : S('chargeur', 0, -0.17 * s.m, -0.046 * s.m); }
  else if (id === 'revolver') { rot(O[I.chien], P('chien'), 0.62 * (1 - s.h) - 0.05, 0, 0); const M = O[I.barillet]; rot(M, [0.006, 0.026, 0], 0, 0, -1.55 * s.o); M.multiply(rot(T2, P('barillet'), 0, 0, s.r)); }
  else if (id === 'pompe') { S('pompe', 0, 0, -0.062 * s.p); if (s.e > 0) O[I.cartouche].makeTranslation(0, -0.085 * (1 - s.e), -0.015 * (1 - s.e)); else hide(O[I.cartouche]); }
  else if (id === 'carabine') { O[I.verrou].makeTranslation(0, 0, -0.088 * s.s).multiply(rot(T2, P('verrou'), 0, 0, -1.10 * s.b)); if (s.e > 0) O[I.balle].makeTranslation(0, 0.085 * (1 - s.e), 0); else hide(O[I.balle]); }
  else if (id === 'mitraillette') { S('culasse', 0, 0, -0.052 * s.s); s.mv ? S('chargeur', ...s.mv) : S('chargeur', 0, -0.24 * s.m, 0); }
  else if (id === 'fusil_assaut') { S('culasse', 0, 0, -0.056 * s.s); S('levier', 0, 0, -0.075 * s.l); s.mv ? S('chargeur', ...s.mv) : S('chargeur', 0, -0.22 * s.m, 0.045 * s.m); }
  else if (id === 'arbalete') {
    const k = 0.21 * s.d; for (const [n, g] of [['brasG', 1], ['brasD', -1]]) rot(O[I[n]], P(n), 0, g * k, 0); const N = a.set(f.nock[0], f.nock[1], f.rest[2] + (f.nock[2] - f.rest[2]) * s.d).clone(); for (const [n, g, m] of [['cordeG', 1, 'brasG'], ['cordeD', -1, 'brasD']]) { b.set(g * f.tip[0], f.tip[1] + 0.012, f.tip[2]).applyMatrix4(O[I[m]]); line(O[I[n]], b.clone(), N); } rot(O[I.noix], P('noix'), 0.5 * (1 - s.d), 0, 0); if (s.a > 0) S('trait', 0, 0.09 * (1 - s.a), 0.10 * (1 - s.a)); else hide(O[I.trait]);
  } else if (id === 'arc') {
    const k = 0.155 * s.d; rot(O[I.brasH], P('brasH'), -k, 0, 0); rot(O[I.brasB], P('brasB'), k, 0, 0); const H = b.set(...f.camH).applyMatrix4(O[I.brasH]).clone(), B = b.set(...f.camB).applyMatrix4(O[I.brasB]).clone(); for (const [n, p, g, c0] of [['cameH', H, 1, f.camH], ['cameB', B, -1, f.camB]]) O[I[n]].makeTranslation(p.x - c0[0], p.y - c0[1], p.z - c0[2]).multiply(rot(T2, c0, g * 2.3 * s.d, 0, 0));
    const N = V(f.nock[0], f.nock[1], f.nock[2] - (f.draw - 0.06) * s.d); line(O[I.cordeG], V(0, H.y, H.z - 0.0285), N); line(O[I.cordeD], V(0, B.y, B.z - 0.0285), N); line(O[I.cable1], V(0.006, H.y, H.z + 0.024), V(-0.006, B.y, B.z - 0.010)); line(O[I.cable2], V(-0.006, H.y, H.z - 0.010), V(0.006, B.y, B.z + 0.024)); if (s.a > 0) S('trait', 0, 0, -(f.draw - 0.06) * s.d - 0.18 * (1 - s.a)); else hide(O[I.trait]);
  } else if (id === 'canon_main') { rot(O[I.chien], P('chien'), 0.95 * (1 - s.h) - 0.1, 0, 0); if (s.g > 0) { const u = Math.min(1, s.g * 3), d = Math.min(1, Math.max(0, s.g * 1.5 - 0.5)); O[I.baguette].makeTranslation(0, 0.065 * u, 0.46 * u - 0.36 * d); } if (s.n > 0) O[I.boulet].makeTranslation(0, 0.05 * (1 - Math.min(1, s.n * 2)), 0.03 - 0.10 * Math.max(0, s.n * 2 - 1)); else hide(O[I.boulet]); }
  else if (id === 'canon_laser') { s.mv ? S('cellule', ...s.mv) : S('cellule', 0, -0.24 * s.m, 0); rot(O[I.volet], P('volet'), -1.0 * s.v, 0, 0); }
  return O;
}
// géométrie figée au repos : coffres, sol, vignettes
const flats = {};
export function flatWeapon(id, D, bare = false) {
  const key = id + D + bare; if (flats[key]) return flats[key]; const w = buildWeapon(id, D), O = Array.from({ length: w.N }, () => new THREE.Matrix4()); poseParts(w, { ...rest(), a: 0, h: 0 }, O); if (bare && 'sangle' in w.ix) hide(O[w.ix.sangle]); const g = new THREE.BufferGeometry(), P = w.geo.attributes.position, N = w.geo.attributes.normal, S = w.geo.attributes.skinIndex, p = new Float32Array(P.count * 3), n = new Int8Array(P.count * 4), nm = O.map(m => new THREE.Matrix3().getNormalMatrix(m.determinant() ? m : new THREE.Matrix4()));
  for (let i = 0; i < P.count; i++) { const k = S.getX(i); a.fromBufferAttribute(P, i).applyMatrix4(O[k]); p.set([a.x, a.y, a.z], i * 3); b.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(nm[k]).normalize(); n.set([b.x * 127, b.y * 127, b.z * 127, N.getW(i) * 127].map(Math.round), i * 4); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); for (const t of ['aF', 'aM', 'aC']) g.setAttribute(t, w.geo.attributes[t]); g.setIndex(w.geo.index); g.computeBoundingBox(); g.computeBoundingSphere(); return flats[key] = g;
}
// arme affichée, pièces animées
export class GunView {
  constructor(id, D, q, S, scenes) {
    this.w = buildWeapon(id, D); this.id = id; this.s = rest(); this.L = Array.from({ length: this.w.N }, () => new THREE.Matrix4()); this.data = new Float32Array(this.w.N * 16); this.tex = new THREE.DataTexture(this.data, this.w.N * 4, 1, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.root = V(); this.m = new THREE.Matrix4(); this.scenes = scenes; { const P = this.w.geo.attributes.position, K = this.w.geo.attributes.skinIndex, L = []; for (let i = 0; i < P.count; i++) if (K.getX(i) === 0) L.push(i); this.pts = []; let c = L[0], D2 = L.map(() => 1e9); for (let n = 0; n < 30; n++) { this.pts.push(V().fromBufferAttribute(P, c)); let b = 0, bd = -1; L.forEach((j, q) => { D2[q] = Math.min(D2[q], (P.getX(j) - P.getX(c)) ** 2 + (P.getY(j) - P.getY(c)) ** 2 + (P.getZ(j) - P.getZ(c)) ** 2); if (D2[q] > bd) { bd = D2[q]; b = j; } }); c = b; } }
    const U = { uBones: { value: this.tex }, uRoot: { value: this.root } }; this.mat = surfaceMaterial(q, S, { skin: true, double: true, dirt: 0, uniforms: U }); this.smat = surfaceShadow(q, S, { skin: true, uniforms: U }); this.mesh = new THREE.Mesh(this.w.geo, this.mat); this.smesh = new THREE.Mesh(this.w.geo, this.smat); for (const m of [this.mesh, this.smesh]) { m.frustumCulled = false; m.matrixAutoUpdate = false; } this.mesh.renderOrder = 4; scenes.opaque.add(this.mesh); scenes.shadow.add(this.smesh);
  }
  // M : matrice monde de l'arme
  update(M) { this.root.setFromMatrixPosition(M); poseParts(this.w, this.s, this.L); this.world = this.world || new THREE.Matrix4(); this.world.copy(M); T2.copy(M).setPosition(0, 0, 0); for (let i = 0; i < this.w.N; i++) { this.m.multiplyMatrices(T2, this.L[i]).toArray(this.data, i * 16); } this.tex.needsUpdate = true; }
  point(p, out) { return out.set(p[0], p[1], p[2]).applyMatrix4(this.world); }
  visible(v) { this.mesh.visible = this.smesh.visible = v; }
  dispose() { this.scenes.opaque.remove(this.mesh); this.scenes.shadow.remove(this.smesh); this.mat.dispose(); this.smat.dispose(); this.tex.dispose(); }
}
