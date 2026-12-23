// 4 rochers : blocs taillés par des plans de fracture, puis érodés.
import * as THREE from 'three';
import { Kit, addMesh } from './kit.js';
import { Noise, mulberry, smooth } from '../world/noise.js';

const nz = new Noise(66), n2 = new Noise(67);
function ico(sub) { const g = new THREE.IcosahedronGeometry(1, sub), p = g.attributes.position, map = new Map(), pos = [], idx = []; for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; let q = map.get(k); if (q === undefined) { q = pos.length / 3; map.set(k, q); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(q); } return { pos, idx }; }
const SH = [[1.15, 0.72, 0.95, 9], [0.85, 1.05, 0.80, 8], [1.35, 0.50, 1.05, 7], [0.95, 0.80, 1.15, 11]];
function rock(kind, sub) {
  const { pos, idx } = ico(sub), R = mulberry(500 + kind * 7), S = SH[kind], pl = [];
  for (let i = 0; i < S[3]; i++) { const y = R() * 1.7 - 0.6, a = R() * 6.283, s = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))); pl.push([Math.cos(a) * s, y, Math.sin(a) * s, 0.60 + 0.28 * R()]); }
  for (let i = 0; i < pos.length; i += 3) {
    let x = pos[i], y = pos[i + 1], z = pos[i + 2]; const w = 1 + 0.16 * nz.fbm(x * 1.3 + kind * 9, y * 1.3 + z * 1.7, 2); x *= w; y *= w; z *= w;
    for (const p of pl) { const d = x * p[0] + y * p[1] + z * p[2] - p[3]; if (d > 0) { x -= p[0] * d * 0.94; y -= p[1] * d * 0.94; z -= p[2] * d * 0.94; } }
    const f = 0.05 * nz.fbm(x * 3.1 + 5, z * 3.1 + y * 2.3 + kind, 3) + 0.022 * n2.n(x * 9 + y * 5, z * 9 - y * 4), l = Math.hypot(x, y, z); x += x / l * f; y += y / l * f; z += z / l * f;
    pos[i] = x * S[0]; pos[i + 1] = y * S[1] + 0.34 * S[1]; pos[i + 2] = z * S[2];
  }
  const k = new Kit(); k.mat('roche', { tri: true, wear: 0.5, tint: [[1, 1, 1], [0.94, 0.95, 0.96], [1.0, 0.97, 0.92], [0.9, 0.9, 0.9]][kind].map(v => Math.min(1, v)) }); addMesh(k, pos, idx, (x, y, z) => 0.42 + 0.58 * smooth(-0.05, 0.55, y)); return k.geometry();
}
export function buildRocks(d) { const o = {}; for (let i = 0; i < 4; i++) o['rocher' + i] = { name: 'Rock ' + (i + 1), lods: d ? [rock(i, 11), rock(i, 4), rock(i, 2)] : [rock(i, 5), rock(i, 3), rock(i, 1)], shadow: rock(i, 1), R: 1.5, H: 1.4 }; return o; }
