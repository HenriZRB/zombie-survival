// Ponts, épaves, panneaux, poteaux, glissières, bornes et clôtures : modèles et emplacements.
import * as THREE from 'three';
import { buildBridges } from '../models/bridges.js';
import { buildVehicles } from '../models/vehicles.js';
import { buildRoadside } from '../models/roadside.js';
import { buildSigns, signModels } from '../render/signs.js';
import { BRIDGES } from '../data/map.js';

const quat = (yaw, pitch = 0, roll = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));

export function bridgePose(map, b) { // orientation exacte de la route au milieu du pont
  const r = map.roads.find(r => r.id === b.road); let best = 1e9, k = 0; for (let i = 0; i < r.n; i++) { const d = Math.hypot(r.x[i] - b.x, r.z[i] - b.z); if (d < best) { best = d; k = i; } }
  const a = Math.max(0, k - 6), c = Math.min(r.n - 1, k + 6), tx = r.x[c] - r.x[a], tz = r.z[c] - r.z[a]; return { x: r.x[k], z: r.z[k], y: b.deck, yaw: Math.atan2(-tz, tx) };
}
export function buildProps(world) {
  const { q, map } = world, D = q.detail; const signs = buildSigns(); world.signs = signs; world.pipe.S.uSigns.value = signs.tex;
  const B = buildBridges(D); world.bridges = {}; for (const b of BRIDGES) { const m = B[b.id], p = bridgePose(map, b); world.bridges[b.id] = { ...p, solids: m.solids, piles: m.piles, def: b }; world.addProp(b.id, { ...m, name: b.name, cat: 'Bridges', ends: D ? [70, 200, 1600] : [130, 1500], caps: [1, 1, 1], shadowCap: 1, double: true }); }
  const V = buildVehicles(D); for (const k in V) world.addProp(k, { ...V[k], cat: 'Vehicles', ends: D ? [q.props[0] * 1.2, q.props[1] * 1.3, 560] : [34, 300], caps: D ? [12, 24, 60] : [8, 24], shadowCap: 16 });
  const R = buildRoadside(D, signModels(signs.cells)); for (const k in R) world.addProp(k, { ...R[k], cat: k.startsWith('p_') ? 'Signs' : 'Roadside', ends: k.startsWith('poteau') ? (D ? [30, 90, 520] : [26, 330]) : D ? [q.props[0], q.props[1], 320] : [22, 170], caps: D ? [80, 260, 700] : [40, 240], shadowCap: D ? 300 : 70, hidden: /^p_ville_(?!saint)/.test(k) });
}
export { quat };
