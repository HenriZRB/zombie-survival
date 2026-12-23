// Bord de route : glissières, bornes, panneaux, poteaux électriques, clôtures.
import * as THREE from 'three';
import { Kit, V } from './kit.js';
import { SIGN } from '../render/library.js';
import { mulberry, lerp } from '../world/noise.js';

// profil en W d'une glissière, le long de X
function rail(k, x0, x1, y, z, q, bendFn) {
  const P = [[-0.155, 0.0], [-0.125, 0.045], [-0.07, 0.075], [-0.028, 0.03], [0.0, 0.006], [0.028, 0.03], [0.07, 0.075], [0.125, 0.045], [0.155, 0.0]], n = q === 0 ? 12 : q === 1 ? 4 : 1; k.sheet((u, v) => { const x = lerp(x0, x1, u), i = v * 8, a = Math.min(7, i | 0), t = i - a, p = V(x, y + lerp(P[a][0], P[a + 1][0], t), z + lerp(P[a][1], P[a + 1][1], t)); return bendFn ? bendFn(p, u) : p; }, n, q === 2 ? 2 : 8);
}
function guard(q, kind) {
  const k = new Kit(q ? 1 : 0), L = 4; const bend = kind === 1 ? (p, u) => { const b = Math.exp(-(((u - 0.55) / 0.22) ** 2)); p.z -= b * 0.55; p.y -= b * 0.16; return p; } : null;
  k.mat('metal_peint', { wear: 0.8, tint: [0.60, 0.62, 0.61] }); rail(k, -L / 2 - 0.02, L / 2 + 0.02, 0.62, 0.09, q, bend); if (q < 2) { k.mat('rouille', { wear: 0.6 }); for (const x of [-1, 1]) { const o = kind === 1 && x > 0 ? 0.35 : 0; k.at(x, 0, -o * 0.6, 0, -o, 0); k.box(0, 0.12, 0, 0.055, 1.4, 0.11, { bevel: 0.004 }); k.box(0, 0.62, 0.055, 0.09, 0.2, 0.07, { bevel: 0.004 }); if (q === 0) k.cyl(V(0, 0.62, 0.08), V(0, 0.62, 0.115), 0.016, 0.014, 7); k.pop(); } } if (kind === 2) { k.mat('metal_peint', { wear: 0.8, tint: [0.60, 0.62, 0.61] }); k.sheet((u, v) => { const a = u * 2.4; return V(L / 2 + Math.sin(a) * 0.22, 0.62 + (v - 0.5) * 0.31, 0.09 - 0.22 + Math.cos(a) * 0.22); }, q ? 4 : 10, 2); }
  return k.geometry();
}
function borne(q) { const k = new Kit(q ? 1 : 0), n = q === 0 ? 9 : 5; const prof = [[-0.21, 0], [0.21, 0], [0.21, 0.42]]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; prof.push([Math.cos(a) * 0.21, 0.42 + Math.sin(a) * 0.21]); } prof.push([-0.21, 0.42]); k.mat('beton', { wear: 0.9, tint: [1.0, 0.99, 0.95].map(v => Math.min(1, v * 1.0)) }); k.at(0, 0, 0, 0, 0.03, 0.04); k.extrude(prof.slice(0, -1), 0.26); k.box(0, -0.1, 0, 0.52, 0.3, 0.34, { bevel: 0.02 }); const cap = [[0.215, 0.40], ...Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * Math.PI) * 0.215, 0.42 + Math.sin(i / n * Math.PI) * 0.215]), [-0.215, 0.40]]; k.mat('bois_peint', { tint: [0.80, 0.62, 0.22], wear: 1 }); k.extrude(cap, 0.268); k.sign?.(); k.pop(); return k.geometry(); }

// panneaux : cell = case de l'atlas de panneaux [u0, v0, u1, v1]
function signFace(k, w, h, cell, z, shape, q) {
  const n0 = k.verts, [a, b, c, d] = cell, put = (x, y) => { const i = k.vert(x, y, z, 0, 0, 1, lerp(a, c, x / w + 0.5), lerp(b, d, y / h + 0.5), 400, 400); k.m[i * 4] = SIGN; return i; };
  if (shape === 'tri') { const i = [put(-w / 2, -h / 2), put(w / 2, -h / 2), put(0, h / 2)]; k.i.push(...i); } else if (shape === 'disc') { const m = q ? 12 : 28, c0 = put(0, 0), s = k.verts; for (let i = 0; i <= m; i++) put(Math.cos(i / m * 6.2832) * w / 2, Math.sin(i / m * 6.2832) * h / 2); for (let i = 0; i < m; i++) k.i.push(c0, s + i, s + i + 1); } else if (shape === 'arrow') { const i = [put(-w / 2, -h / 2), put(w / 2 - h * 0.45, -h / 2), put(w / 2, 0), put(w / 2 - h * 0.45, h / 2), put(-w / 2, h / 2)]; k.i.push(i[0], i[1], i[2], i[0], i[2], i[4], i[2], i[3], i[4]); } else { const i = [put(-w / 2, -h / 2), put(w / 2, -h / 2), put(w / 2, h / 2), put(-w / 2, h / 2)]; k.i.push(i[0], i[1], i[2], i[0], i[2], i[3]); }
}
const outline = (w, h, shape, q) => shape === 'tri' ? [[-w / 2, -h / 2], [w / 2, -h / 2], [0, h / 2]] : shape === 'disc' ? Array.from({ length: q ? 12 : 28 }, (_, i, m = q ? 12 : 28) => [Math.cos(i / m * 6.2832) * w / 2, Math.sin(i / m * 6.2832) * h / 2]) : shape === 'arrow' ? [[-w / 2, -h / 2], [w / 2 - h * 0.45, -h / 2], [w / 2, 0], [w / 2 - h * 0.45, h / 2], [-w / 2, h / 2]] : [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
export function signPost(q, plates, o = {}) {
  const k = new Kit(q ? 1 : 0), H = o.H || 2.6, two = o.two; k.at(0, 0, 0, 0, o.lean || 0.02, o.roll || -0.03); k.mat('metal_peint', { tint: [0.55, 0.56, 0.55], wear: 1 }); for (const x of two ? [-two, two] : [0]) { k.box(x, H / 2 - 0.25, -0.03, 0.05, H + 0.5, 0.05, { bevel: 0.006 }); if (q < 2) { k.mat('beton', { wear: 0.8 }); k.box(x, 0.0, -0.03, 0.3, 0.16, 0.3, { bevel: 0.03 }); k.mat('metal_peint', { tint: [0.55, 0.56, 0.55], wear: 1 }); } }
  for (const p of plates) { k.at(p.x || 0, p.y, 0, p.ry || 0, 0, p.rz || 0); if (p.flip) k.push(new THREE.Matrix4().makeRotationY(Math.PI)); k.mat('metal_peint', { tint: [0.5, 0.51, 0.5], wear: 0.8 }); k.at(0, 0, p.flip ? 0.055 : 0); k.extrude(outline(p.w, p.h, p.shape, q), 0.012, { skip: 1 }); k.mat('metal_peint', { tint: [1, 1, 1], wear: 0.6 }); signFace(k, p.w, p.h, p.cell, 0.0065, p.shape, q); if (q === 0) { k.mat('rouille', { wear: 0.3 }); for (const y of [-p.h * 0.22, p.h * 0.22]) k.box(0, y, -0.02, 0.09, 0.03, 0.03, { bevel: 0.004 }); } k.pop(); if (p.flip) k.pop(); k.pop(); }
  k.pop(); return k.geometry();
}
// poteau électrique bois : traverse, isolateurs ; variantes : transformateur, penché, brisé
export const POLE_WIRES = [[-0.85, 8.32], [0, 8.62], [0.85, 8.32]];
function pole(q, kind) {
  const k = new Kit(q ? 1 : 0), H = 8.4, sd = q === 0 ? 14 : q === 1 ? 8 : 5, broken = kind === 2; k.mat('bois', { wear: 0.4, tint: [0.60, 0.585, 0.56] });
  const top = () => { k.mat('bois', { wear: 0.7, tint: [0.55, 0.535, 0.51] }); k.box(0, 8.05, 0.13, 2.1, 0.12, 0.10, { bevel: 0.01 }); if (q < 2) { k.mat('rouille', { wear: 0.3 }); for (const s of [-1, 1]) k.at(s * 0.36, 7.78, 0.13, 0, 0, s * 0.86).box(0, 0, 0, 0.92, 0.04, 0.012, {}).pop(); } for (const [x, y] of POLE_WIRES) { k.mat('rouille', {}); if (q < 2) k.cyl(V(x, x ? 8.1 : 8.2, x ? 0.13 : 0), V(x, y - 0.12, x ? 0.13 : 0), 0.012, 0.012, 5); k.mat('carrelage', { tint: [1, 1, 1], wear: 0.1 }); k.at(x, y - 0.14, x ? 0.13 : 0); k.lathe(q < 2 ? [[0.035, 0], [0.055, 0.02], [0.05, 0.045], [0.032, 0.055], [0.045, 0.08], [0.038, 0.11], [0.02, 0.14], [0, 0.15]] : [[0.05, 0], [0.04, 0.12], [0, 0.15]], q === 0 ? 12 : 6); k.pop(); } };
  if (broken) { k.cyl(V(0, -0.5, 0), V(0.02, 2.1, 0), 0.155, 0.145, sd, { cap1: false, circ: 0.95, swap: true }); if (q < 2) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, h = 0.1 + 0.32 * Math.abs(Math.sin(i * 2.3)); k.cyl(V(Math.cos(a) * 0.09, 2.05, Math.sin(a) * 0.09), V(Math.cos(a) * 0.11, 2.1 + h, Math.sin(a) * 0.11), 0.045, 0.008, 4); } k.at(0.35, 1.95, 0.1, 0.35, 0, -1.92); k.push(new THREE.Matrix4().makeTranslation(0, -2.1, 0)); k.cyl(V(0, 2.1, 0), V(0, H, 0), 0.142, 0.095, sd, { cap0: true, circ: 0.95, swap: true }); top(); k.pop().pop(); return k.geometry(); }
  k.cyl(V(0, -0.5, 0), V(0, H, 0), 0.155, 0.095, sd, { circ: 0.95, swap: true, segs: 2 }); top();
  if (kind === 1) { k.mat('metal_peint', { tint: [0.52, 0.55, 0.53], wear: 1 }); k.at(0, 6.3, -0.38); k.lathe([[0, 0], [0.24, 0], [0.26, 0.03], [0.26, 0.74], [0.28, 0.76], [0.28, 0.82], [0, 0.88]], q === 0 ? 20 : 10); if (q < 2) { for (let i = 0; i < 8; i++) { const a = Math.PI + 0.5 + i * 0.3; k.at(Math.cos(a) * 0.29, 0.38, Math.sin(a) * 0.29, -a).box(0, 0, 0, 0.09, 0.56, 0.015, {}).pop(); } k.mat('carrelage', { tint: [0.6, 0.4, 0.3] }); for (const x of [-0.12, 0, 0.12]) k.cyl(V(x, 0.86, 0), V(x, 1.06, 0), 0.03, 0.02, 7); } k.pop(); k.mat('rouille', { wear: 0.4 }); for (const y of [6.45, 6.95]) k.box(0, y, -0.12, 0.1, 0.06, 0.32, { bevel: 0.005 }); }
  if (q < 2) { k.mat('metal_peint', { tint: [0.80, 0.68, 0.28], wear: 1 }); k.at(0, 2.1, 0.153); k.extrude([[-0.08, -0.07], [0.08, -0.07], [0, 0.07]], 0.006); k.pop(); }
  return k.geometry();
}
// clôture : poteaux de bois et 3 fils, travée de 3 m ; variante couchée
function fence(q, kind) {
  const k = new Kit(q ? 1 : 0), R = mulberry(300 + kind), r = (a, b) => a + (b - a) * R(), L = 3; k.mat('bois', { wear: 0.6, tint: [0.60, 0.59, 0.57] });
  const post = (x, lean) => { k.at(x, 0, 0, r(0, 3), r(-0.05, 0.05) + lean, r(-0.05, 0.05)); k.cyl(V(0, -0.35, 0), V(0, 1.22 + r(-0.06, 0.06), 0), 0.062, 0.050, q === 0 ? 9 : 5, { circ: 0.5, swap: true }); k.pop(); };
  if (kind === 0 || kind === 1) { post(-1.5, 0); if (q < 2) post(0, kind ? 0.5 : 0); if (q < 2) { k.mat('rouille', { tint: [0.6, 0.6, 0.6] }); for (const y of [0.42, 0.75, 1.08]) { if (kind === 1 && y > 1) continue; const P = []; const n = q === 0 ? 9 : 3; for (let i = 0; i <= n; i++) { const t = i / n; P.push(V(lerp(-1.5, 1.5, t), y - 0.05 * Math.sin(t * 6.283 * 1) ** 2 - (kind ? 0.18 * Math.sin(t * Math.PI) : 0), 0.055 + (kind ? 0.2 * Math.sin(t * Math.PI) * y : 0))); } k.tube(P, 0.0035, 3); if (q === 0) for (let i = 1; i < 12; i++) { const t = i / 12, p = V(lerp(-1.5, 1.5, t), y - 0.05 * Math.sin(t * 6.283) ** 2 - (kind ? 0.18 * Math.sin(t * Math.PI) : 0), 0.055 + (kind ? 0.2 * Math.sin(t * Math.PI) * y : 0)); k.tube([p.clone().add(V(-0.012, 0.014, 0.006)), p, p.clone().add(V(0.012, 0.012, -0.008))], 0.002, 3); } } } }
  else { post(-1.5, 0); k.mat('planches', { wear: 0.9 }); for (const [y, a] of [[0.45, 0.02], [0.88, kind === 3 ? -0.30 : -0.015]]) { k.at(kind === 3 && y > 0.6 ? -0.15 : 0, y - (kind === 3 && y > 0.6 ? 0.28 : 0), 0.07, 0, 0, a); k.box(0, 0, 0, L + 0.08, 0.14, 0.035, { bevel: 0.005, rnd: 1 }); k.pop(); } }
  return k.geometry();
}

export function buildRoadside(d, S) {
  const lod = f => d ? [f(0), f(1), f(2)] : [f(1), f(2)], o = {}, add = (id, name, f, R, H, x = {}) => { o[id] = { name, lods: lod(f), R, H, ...x }; };
  add('glissiere0', 'Guardrail', q => guard(q, 0), 2.2, 0.9, { double: true }); add('glissiere1', 'Bent Guardrail', q => guard(q, 1), 2.3, 0.9, { double: true }); add('glissiere2', 'Guardrail End', q => guard(q, 2), 2.4, 0.9, { double: true });
  add('borne', 'Milestone', borne, 0.5, 0.7); add('poteau0', 'Power Pole', q => pole(q, 0), 4.5, 8.7); add('poteau1', 'Pole with Transformer', q => pole(q, 1), 4.5, 8.7); add('poteau2', 'Broken Pole', q => pole(q, 2), 4.5, 3);
  add('cloture0', 'Barbed Fence', q => fence(q, 0), 1.7, 1.3); add('cloture1', 'Sagging Fence', q => fence(q, 1), 1.7, 1.3); add('cloture2', 'Wooden Fence', q => fence(q, 2), 1.7, 1.3); add('cloture3', 'Broken Fence', q => fence(q, 3), 1.7, 1.3);
  for (const id in S) add(id, S[id].name, q => signPost(q, S[id].plates, S[id].o), S[id].R || 1.2, 2.8);
  return o;
}
