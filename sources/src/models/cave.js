// Grotte : masse rocheuse sculptée, tunnel, salle, puits de lumière. Obstacles tirés du même modèle.
import { Kit } from './kit.js';
import { polygonize, simplify, smin, smax, cone, ellip, noise3 } from './sdf.js';
import { Noise, clamp, lerp, smooth } from '../world/noise.js';
import { Colliders } from '../game/collisions.js';
import { CAVE } from '../data/caves.js';

const nz = new Noise(909), n2 = new Noise(910);
const outer = (x, y, z) => {
  const w = 0.9 * nz.fbm(x * 0.17 + 3, z * 0.17 - y * 0.11, 2), X = x + w, Z = z - w * 0.7;
  let d = ellip(X, y, Z, -3.8, 0.2, 0.2, 9.2, 6.6, 8.0); d = smin(d, ellip(X, y, Z, 3.0, 0.0, -4.0, 4.6, 4.6, 3.9), 1.5); d = smin(d, ellip(X, y, Z, 2.4, 0.0, 4.4, 4.6, 5.3, 3.8), 1.5); d = smin(d, ellip(X, y, Z, 3.6, 3.6, 0.4, 3.6, 1.5, 4.0), 1.2);
  const r = 1 - Math.abs(nz.n(x * 0.42 + z * 0.2, y * 0.55 + z * 0.33)) * 2; d += 0.62 * noise3(x * 0.36, y * 0.36, z * 0.36) + 0.24 * noise3(x * 1.05, y * 1.05, z * 1.05) - 0.30 * Math.max(0, r - 0.72) * 2.4;
  return d + 0.10 * Math.sin(y * 2.9 + 2.2 * n2.n(x * 0.3, z * 0.3) + x * 0.25);
};
const cavity = (x, y0, z) => {
  const y = Math.max(y0, 0.75), q = 0.22 * noise3(x * 0.7 + 9, y0 * 0.7, z * 0.7) + 0.09 * noise3(x * 2, y0 * 2, z * 2);
  let d = Math.min(cone(x, y, z, [8.4, 1.15, 0.2], [1.6, 1.2, -0.5], 1.72, 1.36), cone(x, y, z, [1.6, 1.2, -0.5], [-2.4, 1.45, 0.2], 1.36, 1.7)); d = smin(d, ellip(x, y, z, -4.7, 1.3, 0.3, 3.9, 2.9, 3.6), 0.9);
  d = smin(d, cone(x, y0, z, [-5.2, 3.4, 0.9], [-5.7, 9.5, 1.3], 0.72, 1.05), 0.5); return d + q;
};
const rockSdf = (x, y, z) => Math.max(smax(outer(x, y, z), -cavity(x, y, z), 0.30), -1.3 - y);

let cache = null;
export function buildCave(D) {
  const h = D ? 0.27 : 0.46, m = polygonize(rockSdf, [-14.2, -1.6, -9.6, 8.8, 8.2, 9.8], h);
  const ao = (x, y, z) => { const o = outer(x, y, z), c = cavity(x, y, z); if (o < -0.55 && Math.abs(c) < 0.9) { const w = Math.exp(-((x + 5.3) ** 2 + (z - 0.9) ** 2) * 0.35) * smooth(0, 3, y); return clamp(lerp(0.42, 0.95, smooth(-1, 7.2, x)) + 0.4 * w) * lerp(0.72, 1, smooth(0, 0.7, y)); } return lerp(0.42, 1, smooth(-0.1, 1.1, y)); };
  const make = n => { const s = n ? simplify(m, n) : m, k = new Kit(0); k.mat('roche', { tri: true, wear: 0.55, tint: [0.96, 0.95, 0.92] }); for (let i = 0; i < s.pos.length; i += 3) k.vert(s.pos[i], s.pos[i + 1], s.pos[i + 2], s.nor[i], s.nor[i + 1], s.nor[i + 2], 0, 0, 400, 400, ao(s.pos[i], s.pos[i + 1], s.pos[i + 2])); for (const q of s.idx) k.i.push(q); return k.geometry(); };
  const lods = D ? [make(22000), make(7000), make(1800)] : [make(5200), make(2200), make(800)];
  return { grotte: { name: 'Cave', cat: 'Rocks', lods, shadow: D ? lods[1] : lods[1], R: 13, H: 7 } };
}
// obstacles : parois et plafond, en repère local
export function caveSolids() {
  if (cache) return cache; const S = [], st = 0.62;
  for (let x = -14; x <= 8.6; x += st) for (let z = -9.4; z <= 9.6; z += st) {
    let top = -1; for (let y = 7.8; y > 0; y -= 0.2) if (rockSdf(x, y, z) < 0) { top = y; break; } if (top < 0.15) continue;
    const at1 = rockSdf(x, 1.0, z) < -0.05 && rockSdf(x, 0.4, z) < -0.05; if (at1) { let edge = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let t2 = -1; if (rockSdf(x + a * st, 1.0, z + b * st) > -0.05) edge = true; } S.push([x, z, 0.40, -1.5, top, edge]); continue; }
    if (rockSdf(x, 0.6, z) < 0) { S.push([x, z, 0.36, -1.5, Math.min(top, 0.95)]); if (top < 1.2) continue; }
    let roof = -1; for (let y = 1.1; y < top; y += 0.12) if (rockSdf(x, y, z) < 0) { roof = y; break; } if (roof > 0) S.push([x, z, 0.42, roof, top]);
  }
  return cache = S;
}
export function placeCave(c, y) { // du repère local au monde
  const co = Math.cos(c.yaw), si = Math.sin(c.yaw), s = c.s || 1, P = (x, z) => [c.x + (x * co + z * si) * s, c.z + (-x * si + z * co) * s];
  return { P, y, solids: caveSolids().map(q => { const [x, z] = P(q[0], q[1]); return Colliders.cyl(x, z, q[2] * s * 1.05, y + q[3] * s, y + q[4] * s, 3); }), room: [...P(CAVE.room[0], CAVE.room[2])], door: [...P(CAVE.door[0], CAVE.door[2])], well: [...P(CAVE.well[0], CAVE.well[2])], chest: [...P(CAVE.chest[0], CAVE.chest[2])] };
}
