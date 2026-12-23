// Ce qu'on croise le long des routes et des chemins : épaves mises en scène, panneaux, bornes,
// glissières, poteaux et câbles, clôtures des champs. Quelque chose tous les 90 à 120 m.
import * as THREE from 'three';
import { Kit, V } from '../models/kit.js';
import { POLE_WIRES } from '../models/roadside.js';
import { Colliders } from '../game/collisions.js';
import { hash2 as H, smooth, lerp, Noise } from './noise.js';
import { fieldMask } from './mapgen.js';
import { WRECKS } from '../models/street.js';
import { TOWN } from '../data/rotfield.js';
import { PLANS, planAt, SIZE } from '../data/towns.js';
import { TOWNS, BRIDGES, JUNCTION, PLACES, CABINS, MARSH } from '../data/map.js';

const O = -1536, NC = 31, keyOf = (x, z) => Math.floor((z - O) / 100) * NC + Math.floor((x - O) / 100);
const Qa = new THREE.Quaternion(), Qb = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), UP = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3();

export function layoutRoadside(world) {
  const { map } = world, chunks = new Map(), wires = new Map(), scenes = [], M = world.models;
  const cell = (x, z) => { const k = keyOf(x, z); let c = chunks.get(k); if (!c) chunks.set(k, c = { types: {}, col: [] }); return c; };
  const town = (x, z, f) => TOWNS.some(t => Math.hypot(x - t.x, z - t.z) < t.r * f), bridge = (x, z, d) => BRIDGES.some(b => Math.hypot(x - b.x, z - b.z) < d), wet = (x, z) => { const w = map.waterLevel(x, z); return w > -900 && map.height(x, z) < w + 0.1; };
  // pose un objet : lacet, inclinaison sur la pente mesurée sous l'emprise de l'objet
  const put = (type, x, z, yaw, o = {}) => {
    const c = cell(x, z), L = o.len || 0.5, W = o.wid || 0.5, fx = Math.cos(yaw), fz = -Math.sin(yaw), sx = Math.sin(yaw), sz = Math.cos(yaw); let y;
    if (o.y !== undefined) { y = o.y; Qa.identity(); } else if (o.flat) { y = map.height(x, z); Qa.identity(); } else { const a = map.height(x + fx * L, z + fz * L), b = map.height(x - fx * L, z - fz * L), d = map.height(x + sx * W, z + sz * W), e = map.height(x - sx * W, z - sz * W); y = o.max ? Math.max((a + b) / 2, (d + e) / 2) : (a + b + d + e) / 4; const ga = (a - b) / (2 * L), gs = (d - e) / (2 * W); N.set(-(fx * ga + sx * gs), 1, -(fz * ga + sz * gs)).normalize(); Qa.setFromUnitVectors(UP, N); }
    E.set(o.pitch || 0, yaw, o.roll || 0); Qb.setFromEuler(E); Qa.multiply(Qb); const s = o.s || 1; (c.types[type] || (c.types[type] = [])).push(x, y + (o.dy || 0), z, s, Qa.x, Qa.y, Qa.z, Qa.w); return y;
  };
  const solid = (x, z, l) => cell(x, z).col.push(...l);
  const SZ = { citadine: [1.93, 0.83, 0.92, 1.45], break: [2.31, 0.88, 0.95, 1.5], pickup: [2.52, 0.92, 1.05, 1.76], camion: [3.7, 1.2, 1.6, 2.8], bus: [5.3, 1.25, 2.9, 3.0], militaire: [2.85, 1.35, 1.6, 2.25] };
  const vehicle = (t, x, z, yaw, o = {}) => { const S = SZ[t], y = put(t, x, z, yaw, { len: S[0] * 0.66, wid: S[1] * 0.8, dy: -0.03, ...o }); const f = Math.cos(yaw), g = -Math.sin(yaw), k = t === 'pickup' ? 0.35 : t === 'camion' ? 2.5 : t === 'bus' || t === 'militaire' ? 0 : -0.35; solid(x, z, [Colliders.box(x, z, S[0], S[1], yaw, y - 0.6, y + S[2], 2)]); if (S[3] > S[2] + 0.2) { const hl = t === 'pickup' ? 0.75 : t === 'camion' ? 1.0 : S[0] * 0.48; solid(x, z, [Colliders.box(x + f * k, z + g * k, hl, S[1] * 0.85, yaw, y, y + S[3], 2)]); if (t === 'camion') solid(x, z, [Colliders.box(x - f * 1.15, z - g * 1.15, 2.55, 1.2, yaw, y, y + 2.6, 2)]); } };
  const cars = ['citadine', 'break', 'pickup'];

  // ni poteau ni panneau au milieu d'une rue ou contre un bâtiment
  const built = (x, z) => { const T = planAt(x, z, 0); if (!T || T.now) return false; for (const c of map.roads) { if (c.town !== T.id) continue; for (let i = 0; i < c.n; i += 1) if (Math.hypot(c.x[i] - x, c.z[i] - z) < 5) return true; } return T.buildings.some(b => Math.hypot(b.x + T.x - x, b.z + T.z - z) < Math.hypot(...SIZE[b.type]) / 2 + 1); };
  map.roads.forEach((c, ri) => {
    if (c.street) return;
    const at = i => { const k = Math.max(0, Math.min(c.n - 1, i)); return [c.x[k], c.z[k], c.tx[k], c.tz[k]]; }, L = c.length, ds = c.ds, side = ri % 2 ? 1 : -1; const S = s => Math.round(s / ds);
    // position décalée : off > 0 à droite dans le sens du tracé ; yaw aligné sur la route
    const P = (s, off) => { const [x, z, tx, tz] = at(S(s)); return { x: x - tz * off, z: z + tx * off, yaw: Math.atan2(-tz, tx), tx, tz }; };
    // courbure pour les glissières et panneaux de virage
    const curv = i => { const a = Math.max(0, i - 4), b = Math.min(c.n - 1, i + 4); return (c.tx[a] * c.tz[b] - c.tz[a] * c.tx[b]) / ((b - a) * ds); };
    let run = null; const rails = [];
    for (let i = 0; i < c.n; i++) { const k = curv(i), [x, z] = at(i), on = Math.abs(k) > 0.0072 && !town(x, z, 1.02) && !bridge(x, z, 34); if (on && (!run || run.sg === Math.sign(k))) { if (!run) run = { a: i, sg: Math.sign(k) }; run.b = i; } else if (run) { if ((run.b - run.a) * ds > 16) rails.push(run); run = on ? { a: i, b: i, sg: Math.sign(k) } : null; } }
    for (const r of rails) { const off = -r.sg * 4.75, s0 = r.a * ds - 6, s1 = Math.min(r.b * ds + 6, s0 + 88), n = Math.floor((s1 - s0) / 4); for (let j = 0; j < n; j++) { const s = s0 + j * 4 + 2, p = P(s, off); if (s < 5 || s > L - 5 || town(p.x, p.z, 1.0) || map.pathDist(p.x, p.z) < 3.2) continue; const h = H(ri * 100 + j, r.a, 3); if (h > 0.95) continue; const yaw = p.yaw + (off > 0 ? 0 : Math.PI), k = j === 0 || j === n - 1 ? 'glissiere2' : h < 0.12 ? 'glissiere1' : 'glissiere0', y = put(k, p.x, p.z, j === 0 && off > 0 || j === n - 1 && off < 0 ? yaw + 0 : yaw, { len: 1.8, wid: 0.3 }); solid(p.x, p.z, [Colliders.box(p.x, p.z, 2, 0.12, p.yaw, y - 0.3, y + 0.8, 2)]); }
      const w = P(Math.max(6, s0 - 55), 4.9); if (!town(w.x, w.z, 1) && !bridge(w.x, w.z, 30)) { const y = put('p_virage', w.x, w.z, w.yaw - Math.PI / 2, { flat: true }); solid(w.x, w.z, [Colliders.cyl(w.x, w.z, 0.07, y - 1, y + 2.4, 2)]); } }
    // rampes d'accès des ponts
    for (const b of BRIDGES) if (b.road === c.id) { let best = 1e9, bi = 0; for (let i = 0; i < c.n; i++) { const d = Math.hypot(c.x[i] - b.x, c.z[i] - b.z); if (d < best) { best = d; bi = i; } } for (const e of [-1, 1]) for (const o of [-4.55, 4.55]) for (let j = 0; j < 5; j++) { const s = bi * ds + e * (b.len / 2 + 2.4 + j * 4), p = P(s, o), end = j === 4; const y = put(end ? 'glissiere2' : j === 2 && o * e > 0 ? 'glissiere1' : 'glissiere0', p.x, p.z, p.yaw + (o > 0 ? 0 : Math.PI) + 0, { len: 1.8, wid: 0.3 }); solid(p.x, p.z, [Colliders.box(p.x, p.z, 2, 0.12, p.yaw, y - 0.3, y + 0.8, 2)]); } }
    // poteaux et câbles
    const poles = []; const nP = Math.round(L / 47); for (let j = 0; j <= nP; j++) { let s = j * L / nP; s = Math.max(4, Math.min(L - 4, s + (H(ri, j, 8) - 0.5) * 8)); let p = P(s, side * 8.6); if (bridge(p.x, p.z, 40) || built(p.x, p.z)) { poles.push(null); continue; } if (map.pathDist(p.x, p.z) < 2.4) p = P(s + 6, side * 8.6); const h = H(ri, j, 9), dead = h < 0.07 && !town(p.x, p.z, 1), lean = dead ? 0 : (H(ri, j, 10) - 0.5) * 0.11, k = dead ? 'poteau2' : h > 0.88 ? 'poteau1' : 'poteau0', yaw = Math.atan2(-p.tx, -p.tz) + Math.PI; const y = put(k, p.x, p.z, yaw, { flat: true, roll: lean, pitch: lean * 0.6 }); solid(p.x, p.z, [Colliders.cyl(p.x, p.z, 0.17, y - 1, y + (dead ? 2.3 : 8.5), 1)]); poles.push({ x: p.x, y, z: p.z, yaw, lean, dead, h }); if (wet(p.x, p.z)) poles[poles.length - 1].dead = true; }
    for (let j = 0; j < poles.length - 1; j++) { const a = poles[j], b = poles[j + 1]; if (!a) continue; const k = keyOf(a.x, a.z); if (!wires.has(k)) wires.set(k, []); wires.get(k).push([a.dead ? null : a, b && !b.dead ? b : null, H(ri, j, 12)]); if (a.dead && b && !b.dead) wires.get(k).push([b, null, H(ri, j, 13)]); }
    // bornes tous les 250 m, panneaux d'entrée de ville et limitations
    for (let s = 125; s < L - 30; s += 250) { const p = P(s, 5.0); if (town(p.x, p.z, 0.98) || bridge(p.x, p.z, 32) || map.pathDist(p.x, p.z) < 3) continue; const y = put('borne', p.x, p.z, p.yaw - Math.PI / 2 + (H(ri, s, 1) - 0.5) * 0.3, { flat: true, roll: (H(ri, s, 2) - 0.5) * 0.16 }); solid(p.x, p.z, [Colliders.cyl(p.x, p.z, 0.2, y - 1, y + 0.6)]); }
    for (const [id, end] of [[c.def.a, 0], [c.def.b, 1]]) { if (!id) continue; const t = TOWNS.find(t => t.id === id); let i = end ? c.n - 1 : 0; const st = end ? -1 : 1; while (i > 0 && i < c.n - 1 || Math.hypot(c.x[i] - t.x, c.z[i] - t.z) < t.r) { if (Math.hypot(c.x[i] - t.x, c.z[i] - t.z) > t.r * 1.06) break; i += st; } const s = i * ds, off = end ? 5.4 : -5.4, p = P(s, off), y = put('p_ville_' + id, p.x, p.z, p.yaw + (end ? -Math.PI / 2 : Math.PI / 2), { flat: true, roll: (H(i, ri, 4) - 0.5) * 0.08 }); solid(p.x, p.z, [Colliders.box(p.x, p.z, 0.08, 0.7, p.yaw, y - 1, y + 2.3, 2)]); const p2 = P(s + st * 42, off * 0.93); if (!bridge(p2.x, p2.z, 30)) { const y2 = put(H(i, 3, 4) < 0.5 ? 'p_50' : 'p_70', p2.x, p2.z, p2.yaw + (end ? -Math.PI / 2 : Math.PI / 2), { flat: true }); solid(p2.x, p2.z, [Colliders.cyl(p2.x, p2.z, 0.07, y2 - 1, y2 + 2.4, 2)]); } }
    // scènes tous les 90 à 120 m
    let k = 0, lastBus = -2000; const mil = /delta/.test(c.id), mont = /valnoir/.test(c.id);
    for (let s = 58 + 30 * H(ri, 0, 20); s < L - 40; s += 90 + 28 * H(ri, k, 21)) {
      k++; const h = H(ri, k, 22), g = H(ri, k, 23), sd = g < 0.5 ? -1 : 1, p0 = P(s, 0); if (town(p0.x, p0.z, 0.97) || bridge(p0.x, p0.z, 46) || Math.hypot(p0.x - JUNCTION.x, p0.z - JUNCTION.z) < 26) continue; if (map.pathDist(p0.x, p0.z) < 7) { s += 12; }
      const car = cars[(H(ri, k, 24) * 3) | 0], car2 = cars[(H(ri, k, 25) * 3) | 0], j = (H(ri, k, 26) - 0.5); let kind;
      if (h < 0.24) { kind = 'garee'; const p = P(s, sd * 4.1); vehicle(car, p.x, p.z, p.yaw + (sd > 0 ? 0 : Math.PI) + j * 0.35); }
      else if (h < 0.40) { kind = 'fosse'; const p = P(s, sd * 7.0); vehicle(car, p.x, p.z, p.yaw + (sd > 0 ? 0 : Math.PI) - sd * (0.45 + j * 0.3), { roll: 0, len: 1.2, wid: 0.7, dy: -0.10 }); }
      else if (h < 0.50) { kind = 'collision'; const p = P(s, sd * 0.9), q = P(s + 4.3, -sd * 0.5); vehicle(car, p.x, p.z, p.yaw + 0.16 + j * 0.2); vehicle(car2, q.x, q.z, q.yaw + Math.PI + 0.42 + j * 0.3); }
      else if (h < 0.59) { kind = 'camion'; const p = P(s, sd * 2.6); vehicle('camion', p.x, p.z, p.yaw + (sd > 0 ? 0 : Math.PI) + j * 0.4); }
      else if (h < 0.66 && s - lastBus > 700) { kind = 'autocar'; lastBus = s; const p = P(s, sd * 1.6); vehicle('bus', p.x, p.z, p.yaw + 0.42 + j * 0.4); }
      else if (h < (mil ? 0.80 : 0.69)) { kind = 'barrage'; const p = P(s, sd * 2.0); vehicle('militaire', p.x, p.z, p.yaw + 1.15 + j * 0.5); for (const o of [-2.2, 0.2]) { const q = P(s - 9, o * sd + 0.4); const y = put('p_barree', q.x, q.z, q.yaw - Math.PI / 2 + j * 0.3, { flat: true }); solid(q.x, q.z, [Colliders.box(q.x, q.z, 0.08, 0.75, q.yaw, y - 1, y + 1.2, 2)]); } }
      else if (h < 0.80) { kind = 'tronc'; const p = P(s, sd * 1.4), yw = p.yaw + 1.2 + j * 0.7, sc = 1.35 + 0.3 * g, y = put('tronc', p.x, p.z, yw, { len: 2.4, wid: 0.4, s: sc, dy: -0.04, max: true }); solid(p.x, p.z, [Colliders.box(p.x, p.z, 2.6 * sc, 0.28 * sc, yw, y - 0.5, y + 0.52 * sc, 1)]); }
      else if (h < 0.88 || mont) { kind = 'eboulis'; for (let q = 0; q < 6; q++) { const a = H(ri * 7 + q, k, 27), b = H(ri * 7 + q, k, 28), p = P(s - 4 + 8 * a, sd * (3.0 + 3.2 * b)), sc = 0.28 + 0.62 * H(q, k, 29) ** 2, y = put('rocher' + (q & 3), p.x, p.z, a * 6.28, { s: sc, dy: -0.12 * sc, len: 0.5, wid: 0.5 }); if (sc > 0.4) solid(p.x, p.z, [Colliders.cyl(p.x, p.z, 0.95 * sc, y - 1, y + 0.95 * sc)]); } }
      else { kind = 'danger'; const p = P(s, sd * 5.0), y = put('p_danger', p.x, p.z, p.yaw - Math.PI / 2, { flat: true }); solid(p.x, p.z, [Colliders.cyl(p.x, p.z, 0.07, y - 1, y + 2.4, 2)]); const q = P(s + 7, -sd * 4.6); vehicle(car, q.x, q.z, q.yaw + 0.9 + j); }
      scenes.push({ road: c.id, s: Math.round(s), kind, x: Math.round(p0.x), z: Math.round(p0.z) });
    }
  });
  // carrefour
  for (const [id, dx, dz, yaw] of [['p_dir_jonction', -9, -9, 2.4], ['p_dir_belrive', -11, 9, 0.6]]) { const x = JUNCTION.x + dx, z = JUNCTION.z + dz, y = put(id, x, z, yaw, { flat: true }); solid(x, z, [Colliders.cyl(x, z, 0.08, y - 1, y + 2.6, 2)]); }
  // chemins : bois, pierres, clôtures ou voiture abandonnée tous les 100 m environ
  map.paths.forEach((c, pi) => { let k = 0; for (let s = 45 + 25 * H(pi, 1, 40); s < c.length - 26; s += 92 + 26 * H(pi, k, 41)) { k++; const i = Math.round(s / c.ds), h = H(pi, k, 42), sd = H(pi, k, 43) < 0.5 ? -1 : 1, x0 = c.x[i], z0 = c.z[i], tx = c.tx[i], tz = c.tz[i], P = o => [x0 - tz * o, z0 + tx * o], yaw = Math.atan2(-tz, tx); let kind;
    if (h < 0.16) { kind = 'voiture'; const [x, z] = P(sd * 3.4); if (wet(x, z)) continue; vehicle(cars[(h * 18) | 0] || 'break', x, z, yaw + sd * 0.4); } else if (h < 0.5) { kind = 'tronc'; const [x, z] = P(sd * 2.6), yw = yaw + 0.5 * sd; if (wet(x, z)) continue; const y = put('tronc', x, z, yw, { len: 2, wid: 0.4, s: 1.05, max: true, dy: -0.04 }); solid(x, z, [Colliders.box(x, z, 2.7, 0.3, yw, y - 0.5, y + 0.55, 1)]); const [x2, z2] = P(sd * 4.6); put('souche', x2, z2, h * 9, { flat: true, s: 1.2 }); solid(x2, z2, [Colliders.cyl(x2, z2, 0.36, map.height(x2, z2) - 1, map.height(x2, z2) + 0.5, 1)]); }
    else if (h < 0.78) { kind = 'pierres'; for (let q = 0; q < 4; q++) { const [x, z] = P(sd * (2.7 + 1.5 * H(q, k, 44))), xx = x + tx * (q - 1.5) * 1.3, zz = z + tz * (q - 1.5) * 1.3, sc = 0.3 + 0.55 * H(q, k, 45), y = put('rocher' + q, xx, zz, q * 1.7, { s: sc, dy: -0.12 * sc }); if (sc > 0.4) solid(xx, zz, [Colliders.cyl(xx, zz, 0.95 * sc, y - 1, y + 0.95 * sc)]); } }
    else { kind = 'cloture'; for (let q = -2; q <= 2; q++) { const xx = x0 - tz * sd * 2.5 + tx * q * 3, zz = z0 + tx * sd * 2.5 + tz * q * 3; if (wet(xx, zz)) continue; const y = put(q === 1 ? 'cloture3' : 'cloture2', xx, zz, yaw, { len: 1.4, wid: 0.3 }); if (q !== 1) solid(xx, zz, [Colliders.box(xx, zz, 1.5, 0.08, yaw, y - 0.5, y + 1.05, 1)]); } }
    scenes.push({ path: c.id, s: Math.round(s), kind, x: Math.round(x0), z: Math.round(z0) }); } });
  // clôtures des champs, sur les limites de parcelles sans haie
  fences(map, put, solid, town, wet);
  // ponts
  for (const id in world.bridges) { const b = world.bridges[id], c = cell(b.x, b.z); Qb.setFromAxisAngle(UP, b.yaw); (c.types[id] || (c.types[id] = [])).push(b.x, b.y, b.z, 1, Qb.x, Qb.y, Qb.z, Qb.w); const co = Math.cos(b.yaw), si = Math.sin(b.yaw); for (const s of b.solids) { const x = b.x + s[0] * co + s[3] * si, z = b.z - s[0] * si + s[3] * co; c.col.push(Colliders.box(x, z, s[4], s[5], b.yaw + (s[6] || 0), b.y + s[1], b.y + s[2], b.def.kind === 'metal' ? (s[2] < 0.1 ? 1 : 2) : 0)); } b.world = b.piles.map(p => { const x = b.x + p[0] * co + p[1] * si, z = b.z - p[0] * si + p[1] * co; return new THREE.Vector4(x, z, p[2], p[3]); }); }
  for (const c of chunks.values()) for (const t in c.types) c.types[t] = new Float32Array(c.types[t]);
  for (const [t, x, z, yaw] of WRECKS) vehicle(t, TOWN.x + x, TOWN.z + z, yaw); for (const T of PLANS) for (const [t, x, z, yaw] of T.wrecks || []) vehicle(t, T.x + x, T.z + z, yaw);
  return { chunks, wires, scenes };
}

function fences(map, put, solid, town, wet) {
  const PA = 0.21, PC = Math.cos(PA), PS = Math.sin(PA), PW = 148, PH = 104, nA = new Noise(1871), nB = new Noise(4409);
  const inv = (u, v) => { const wx = u * PC - v * PS, wz = u * PS + v * PC; let x = wx, z = wz; for (let i = 0; i < 7; i++) { const a = wx - 14 * nA.n(x / 160, z / 160), b = wz - 14 * nB.n(x / 160, z / 160); x = a; z = b; } return [x, z]; };
  const line = (f, id, sd) => { if (id < 0.62 || id > 0.90) return; const wood = id > 0.80; for (let t = 1.5; t < f.len; t += 3) { const a = inv(...f.at(t - 1.5)), b = inv(...f.at(t + 1.5)), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (Math.abs(x) > 1410 || Math.abs(z) > 1400 || fieldMask(x, z) < 0.6 || map.forest(x, z) > 0.15 || map.roadDist(x, z) < 7 || map.pathDist(x, z) < 2.6 || town(x, z, 1.02) || wet(x, z)) continue; if (CABINS.some(c => Math.hypot(c.x - x, c.z - z) < 14) || PLACES.some(c => Math.hypot(c.x - x, c.z - z) < c.r)) continue; const h = H(Math.round(x * 3), Math.round(z * 3), sd); if (h > 0.93) continue; const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), bad = h > 0.80, y = put('cloture' + (wood ? (bad ? 3 : 2) : bad ? 1 : 0), x, z, yaw, { len: 1.4, wid: 0.3, s: 1 }); if (!bad) solid(x, z, [Colliders.box(x, z, 1.5, 0.07, yaw, y - 0.5, y + 1.05, 1)]); } };
  for (let r = -4; r < 18; r++) { const off = H(r, 5, 11) * PW; for (let c = -14; c < 14; c++) { const u0 = c * PW - off, v0 = r * PH; line({ len: PW, at: t => [u0 + t, v0 + 0.8] }, H(c, r, 57), 1); line({ len: PH, at: t => [u0 + 0.8, v0 + t] }, H(c, r, 31), 2); } }
}

// câbles d'un chunk : chaînettes entre poteaux, câbles arrachés qui pendent
export function wireGeometry(list, map) {
  const k = new Kit(1); k.mat('cuir', { tint: [0.10, 0.10, 0.10], wear: 0, ao: 0.9 }); const head = (p, i) => { const [x, y] = POLE_WIRES[i], c = Math.cos(p.yaw), s = Math.sin(p.yaw), z = x ? 0.13 : 0, xx = x + y * -p.lean; return V(p.x + xx * c + z * s, p.y + y, p.z - xx * s + z * c); };
  for (const [a, b, h] of list) { if (!a) continue; for (let i = 0; i < 3; i++) { const A = head(a, i), cut = !b || (h > 0.80 && i === ((h * 97) | 0) % 3); if (!cut) { // on relie l'isolateur le plus proche de l'autre poteau
      const B = head(b, Math.cos(a.yaw - b.yaw) > 0 ? i : 2 - i), sag = 0.5 + 0.35 * h + i * 0.05, P = []; for (let j = 0; j <= 9; j++) { const t = j / 9, p = A.clone().lerp(B, t); p.y -= sag * 4 * t * (1 - t); P.push(p); } k.tube(P, 0.014, 3); } else { // câble qui pend jusqu'au sol
      const d = b ? head(b, i).sub(A).setY(0).normalize() : V(Math.sin(h * 40 + i), 0, Math.cos(h * 40 + i)), P = [A.clone()]; let L = 0; for (let j = 1; j <= 9; j++) { const t = j / 9, p = A.clone().addScaledVector(d, 0.9 * t + 2.4 * t * t * (0.6 + 0.3 * i)); p.y = Math.max(map.height(p.x, p.z) + 0.02, A.y - 10.2 * t * (0.75 + 0.1 * i) + 0.0); P.push(p); } k.tube(P, 0.014, 3); } } }
  return k.i.length ? k.geometry() : null;
}
