// Coffres du monde : emplacements fixes, rochers à grimper, grottes, ouverture, contenu tiré au sort.
import * as THREE from 'three';
import { TOWNS, CABINS, PLACES, BRIDGES, PEAKS, MARSH, START } from '../data/map.js';
import { CAVES } from '../data/caves.js';
import { ITEMS, RARITY, CHESTS, TASTE, MATS } from '../data/items.js';
import { buildChests } from '../models/chests.js';
import { buildItem, ITEM_MODELS } from '../models/items.js';
import { DEF } from '../models/defences.js';
import { helper } from '../models/parts.js';
import { Kit } from '../models/kit.js';
import { buildPack, packPut } from '../models/soldier.js';
import { buildCave, placeCave } from '../models/cave.js';
import { LIST, WEAPONS } from '../data/weapons.js';
import { flatWeapon } from '../game/gunparts.js';
import { Colliders } from '../game/collisions.js';
import { placeTrees } from './placement.js';
import { hash2, mulberry, clamp, lerp } from './noise.js';
import { Ground } from './ground.js';

const O = -1536, NC = 31, UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), N = new THREE.Vector3(), Zx = new THREE.Vector3(0, 0, 1), P = new THREE.Vector3();
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const OPEN = 1.92;

export class Loot {
  constructor(world) {
    this.w = world; const D = world.q.detail, q = world.q; this.chests = []; this.anim = new Map(); this.state = {}; this.seed = 1; this.opened = 0; this.trees = new Map(); this.ground = new Ground(world, world.pipe.water);
    const C = this.C = buildChests(D), far = [D ? 14 : 9, D ? 46 : 30, D ? 330 : 190];
    for (const k in C) { world.addProp(k, { name: C[k].name, cat: 'Chests', lods: C[k].body, R: 0.8, H: 0.6, ends: far, caps: [16, 24, 60], dirt: 0.7 }); world.addProp(k + '_lid', { name: '', cat: '', hidden: true, lods: C[k].lid, R: 1.0, H: 0.6, ends: far, caps: [16, 24, 60], dirt: 0.8 }); world.models[k].lid = C[k].lid; world.models[k].hinge = C[k].hinge; }
    for (const id of ITEM_MODELS) { const l = buildItem(id, D); world.addProp('it_' + id, { name: ITEMS[id].name, cat: 'Items', lods: l, R: 0.5, H: 0.2, ends: D ? [7, 34] : [4, 17], caps: [24, 40], shadowCap: 24, dirt: 0 }); }
    // défenses en réduction et sacs : ce qu'on voit au sol et dans les cases
    for (const id in DEF) { const P = DEF[id], mk = l => { const k = new Kit(l), h = helper(l === 0, 5); k.at(0, 0, 0, 0, 0, 0, P.mine ? 1 : 0.34); P.f(k, h, {}); if (P.head) { k.at(...P.at); P.head(k, h); k.pop(); } k.pop(); return k.geometry(); }; world.addProp('it_' + P.item, { name: P.name, cat: 'Items', lods: [mk(D ? 0 : 1), mk(1)], R: 0.6, H: 0.5, ends: D ? [9, 34] : [5, 17], caps: [10, 16], shadowCap: 8, dirt: 0 }); }
    for (const [lv, id] of [[1, 'sac_eclaireur'], [2, 'sac_baroudeur']]) { const mk = det => { const k = new Kit(det ? 0 : 1); k.at(0, -[0, 0.93, 0.90][lv], 0.27); buildPack(k, lv, det, packPut(k)); k.pop(); return k.geometry(); }; world.addProp('it_' + id, { name: ITEMS[id].name, cat: 'Items', lods: (l => [l, l])(mk(false)), R: 0.6, H: 0.7, ends: D ? [9, 34] : [5, 17], caps: [4, 6], shadowCap: 4, dirt: 0 }); }
    for (const id of LIST) { const m = WEAPONS[id].cls.startsWith('melee'); world.addProp('it_' + id, { name: WEAPONS[id].name, cat: 'Weapons', lods: [flatWeapon(id, D, true), flatWeapon(id, 0, true)], R: 0.8, H: 0.3, ends: D ? [9, 40] : [5, 20], caps: [12, 20], shadowCap: 12, dirt: 0, double: true }); world.models['it_' + id].pose = m ? 'blade' : 'gun'; world.models['it_' + id].gun = id; }
    const G = buildCave(D); world.addProp('grotte', { ...G.grotte, cat: 'Rocks', ends: D ? [60, 190, 700] : [44, 130, 330], caps: [4, 6, 10], dirt: 1 });
    this.place(); this.trees.clear(); for (const c of world.road.chunks.values()) for (const t in c.types) if (Array.isArray(c.types[t])) c.types[t] = new Float32Array(c.types[t]);
  }
  free(x, z, r) { const i = Math.floor((x - O) / 100), j = Math.floor((z - O) / 100); for (let b = j - (z - O - j * 100 < r ? 1 : 0); b <= j + (z - O - j * 100 > 100 - r ? 1 : 0); b++) for (let a = i - (x - O - i * 100 < r ? 1 : 0); a <= i + (x - O - i * 100 > 100 - r ? 1 : 0); a++) { const k = b * NC + a; let t = this.trees.get(k); if (!t) this.trees.set(k, t = placeTrees(this.w.map, a, b).col); for (const c of t) if (Math.hypot(c.x - x, c.z - z) < r) return false; const s = this.w.road.chunks.get(k); if (s) for (const c of s.col) if (Math.hypot(c.x - x, c.z - z) < c.R + r * 0.6) return false; } return true; }
  dry(x, z, m = 0.25) { const w = this.w.map.waterLevel(x, z); return w < -900 || this.w.map.height(x, z) > w + m; }
  ok(x, z, r = 1.2, sl = 0.42) { const M = this.w.map; return M.slope(x, z) < sl && this.dry(x, z) && M.roadDist(x, z) > 4.6 && M.pathDist(x, z) > 1.9 && this.free(x, z, r); }
  // premier endroit valable en s'éloignant en spirale
  near(x, z, max = 26, r = 1.2, sl = 0.42) { for (let i = 0; i < 140; i++) { const a = i * 2.39996, d = max * Math.sqrt(i / 140), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (this.ok(X, Z, r, sl)) return [X, Z]; } return null; }
  chunk(x, z) { const k = Math.floor((z - O) / 100) * NC + Math.floor((x - O) / 100), R = this.w.road.chunks; let c = R.get(k); if (!c) R.set(k, c = { types: {}, col: [] }); return c; }
  prop(t, x, y, z, s, yaw, tilt) { Q.setFromAxisAngle(UP, yaw); if (tilt) { this.w.map.normal(x, z, N, 0.6); Q2.setFromUnitVectors(UP, N.set(N.x * tilt, N.y, N.z * tilt).normalize()); Q.premultiply(Q2); } const c = this.chunk(x, z); if (!Array.isArray(c.types[t])) c.types[t] = Array.from(c.types[t] || []); c.types[t].push(x, y, z, s, Q.x, Q.y, Q.z, Q.w); return c; }
  chest(id, type, x, z, yaw, o = {}) {
    const M = this.w.map, y = o.y ?? M.height(x, z), c = { id, type, x, y: y - 0.012, z, yaw, taste: o.taste, name: this.C[type].name, q: new THREE.Quaternion().setFromAxisAngle(UP, yaw), flat: o.y !== undefined }; if (!c.flat) { M.normal(x, z, N, 0.7); Q2.setFromUnitVectors(UP, N.normalize()); c.q.premultiply(Q2); }
    c.h = hash(id); const [hx, hz, h] = this.C[type].half, bx = c.bx = Colliders.box(x, z, hx, hz, yaw, y - 0.5, y + h, 1); c.by = [bx.y0, bx.y1]; if (o.late) this.w.colliders.add('k' + id, [bx]); else this.chunk(x, z).col.push(bx); this.chests.push(c); return c;
  }
  // coffres d'un bâtiment qui vient d'être construit, puis rangé
  late(e) { if (this.chests.some(c => c.id === e.id)) return; const c = this.chest(e.id, e.type, e.x, e.z, e.yaw, { y: e.y, taste: e.taste, late: true }); c.a = this.state[c.id] ? OPEN : 0; this.show(c); }
  leave(pre) { for (let i = this.chests.length - 1; i >= 0; i--) { const c = this.chests[i]; if (!c.id.startsWith(pre)) continue; this.w.types[c.type].remove('k' + c.id); this.w.types[c.type + '_lid'].remove('k' + c.id); this.w.colliders.remove('k' + c.id); this.anim.delete(c.id); this.chests.splice(i, 1); } this.w.changed = true; }
  rockTop(k) { const p = this.w.models['rocher' + k].lods[0].attributes.position; let s = 0, n = 0; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) < 0.34 && p.getY(i) > 0.1) { s += p.getY(i); n++; } return s / Math.max(1, n); }

  place() {
    const w = this.w, M = w.map, H = hash2, far = (x, z, L, d) => L.every(t => Math.hypot(x - t.x, z - t.z) > (t.r || 0) + d);
    // grottes
    w.caves = CAVES.map((c, i) => { const y = M.height(c.x + Math.cos(c.yaw) * 1.5, c.z - Math.sin(c.yaw) * 1.5) - 0.06, g = placeCave(c, y); const k = this.prop('grotte', c.x, y, c.z, c.s, c.yaw); k.col.push(...g.solids); const big = i === 2 || i === 4 || i === 7 || i === 9; this.chest(c.id, big ? 'coffre' : i % 2 ? 'militaire' : 'malle', g.chest[0], g.chest[1], c.yaw + (H(i, 1, 9) - 0.5) * 0.4, { y: M.height(...g.chest), taste: 'grotte' }); if (i % 2 === 0) { const [x, z] = g.P(-2.7, 2.35); this.chest(c.id + 'b', 'caisse', x, z, c.yaw - 1.2, { y: M.height(x, z), taste: 'grotte' }); } return { ...c, y, room: g.room, door: g.door, well: g.well }; });
    // rochers à escalader, un coffre au sommet
    const T = this.rockTop(2), T0 = this.rockTop(0), L = []; for (let j = 0; j < 23; j++) for (let i = 0; i < 23; i++) { const x = -1470 + (i + 0.15 + 0.7 * H(i, j, 61)) * 128, z = -1470 + (j + 0.15 + 0.7 * H(i, j, 62)) * 128; if (Math.abs(x) > 1440 || Math.abs(z) > 1440 || !far(x, z, TOWNS, 26) || !far(x, z, CABINS, 34) || !far(x, z, PLACES, 26) || !far(x, z, CAVES, 40)) continue; if (M.slope(x, z) > 0.30 || !this.dry(x, z, 0.8) || M.roadDist(x, z) < 13 || M.pathDist(x, z) < 8 || !this.free(x, z, 4.6)) continue; L.push([H(i, j, 63) + (Math.min(M.roadDist(x, z), M.pathDist(x, z)) > 95 ? 0.35 : 0), x, z, i * 100 + j]); }
    L.sort((a, b) => a[0] - b[0]); for (const [, x, z, k] of L.slice(0, 38)) {
      const a = H(k, 1, 64) * 6.283, s = 2.45 + 0.35 * H(k, 2, 64), s1 = Math.min(1.5, 0.94 / T), y = M.height(x, z) - 0.10 * s, top = y + T * s - 0.02, yw = -a, d = 1.35 * s * 0.80 + 1.35 * s1 * 0.42, x1 = x + Math.cos(a) * d, z1 = z + Math.sin(a) * d, y1 = Math.min(M.height(x1, z1) - 0.05, top - T * s1 - 0.35), c = this.prop('rocher2', x, y, z, s, yw), t1 = y1 + T * s1;
      c.col.push(Colliders.box(x, z, 1.35 * s * 0.80, 1.05 * s * 0.80, yw, y - 1, top, 0)); this.prop('rocher2', x1, y1, z1, s1, yw + 0.5); c.col.push(Colliders.box(x1, z1, 1.35 * s1 * 0.8, 1.05 * s1 * 0.8, yw + 0.5, y1 - 1, t1, 0));
      if (top - t1 > 0.98) { const x2 = x + Math.cos(a + 0.85) * d * 0.96, z2 = z + Math.sin(a + 0.85) * d * 0.96, s2 = 1.0, y2 = top - 0.85 - T0 * s2; this.prop('rocher0', x2, y2, z2, s2, a); c.col.push(Colliders.cyl(x2, z2, 0.8 * s2, y2 - 2, y2 + T0 * s2, 0)); }
      for (let q = 0; q < 4; q++) { const b = a + 1.7 + q * 1.05 + H(k, q, 66) * 0.6, r = 1.25 * s + 0.6 + H(k, q, 67), sc = 0.35 + 0.65 * H(k, q, 68), X = x + Math.cos(b) * r, Z = z + Math.sin(b) * r; this.prop('rocher' + (q & 3), X, M.height(X, Z) - 0.12 * sc, Z, sc, b * 3, 0.7); if (sc > 0.45) c.col.push(Colliders.cyl(X, Z, 0.95 * sc, M.height(X, Z) - 1, M.height(X, Z) + 0.85 * sc, 0)); }
      const h = H(k, 3, 64); this.chest('ro' + k, h < 0.42 ? 'malle' : h < 0.68 ? 'militaire' : h < 0.93 ? 'caisse' : 'coffre', x - Math.cos(a) * 0.12 * s, z - Math.sin(a) * 0.12 * s, yw, { y: top, taste: M.height(x, z) > 60 ? 'montagne' : 'chasse' });
    }
    // cabanes, lieux isolés, villes : dehors tant que les maisons ne sont pas bâties
    for (const c of w.town.chests) this.chest(c.id, c.type, c.x, c.z, c.yaw, { y: c.y, taste: c.taste });
    // épaves
    let sc = 0; for (const s of w.road.scenes) { const h = H(s.x, s.z, 81); const t = s.kind === 'camion' ? 'caisse' : s.kind === 'barrage' ? 'militaire' : s.kind === 'autocar' ? 'malle' : (s.kind === 'garee' || s.kind === 'fosse' || s.kind === 'collision') && h < 0.42 ? (h < 0.18 ? 'malle' : 'caisse') : null; if (!t) continue; const p = this.near(s.x + (H(s.x, s.z, 82) - 0.5) * 6, s.z + (H(s.x, s.z, 83) - 0.5) * 6, 13, 0.9, 0.55); if (!p) continue; this.chest(`ro-${s.road}-${s.s}`, t, p[0], p[1], H(s.x, s.z, 84) * 6.28, { taste: s.kind === 'barrage' ? 'militaire' : 'camion' }); if (s.kind === 'camion' && ++sc) { const q = this.near(p[0] + 1.6, p[1] + 0.5, 4, 0.8, 0.55); if (q && Math.hypot(q[0] - p[0], q[1] - p[1]) > 1.1) this.chest(`ro-${s.road}-${s.s}b`, 'caisse', q[0], q[1], H(s.x, s.z, 85) * 6.28, { taste: 'camion' }); } }
    // sous les ponts, sommets, îlot du marais, plage
    for (const b of BRIDGES) { const q = w.bridges[b.id], cx = Math.cos(q.yaw), cz = -Math.sin(q.yaw); for (let d = b.len / 2 - 6; d < b.len / 2 + 20; d += 1.5) { const x = q.x + cx * d + cz * 6.5, z = q.z + cz * d - cx * 6.5; if (this.dry(x, z, 0.35) && M.slope(x, z) < 0.7 && this.free(x, z, 0.8)) { this.chest('po-' + b.id, 'malle', x, z, q.yaw + 1.57, { taste: 'peche' }); break; } } }
    [0, 1, 3].forEach(i => { const p = this.near(PEAKS[i][0], PEAKS[i][1], 40, 0.8, 0.36) || this.near(PEAKS[i][0], PEAKS[i][1], 60, 0.8, 0.6); if (p) this.chest('so' + i, 'coffre', p[0], p[1], 1.2 + i, { taste: 'sommet' }); });
    { let best = null; for (let i = 0; i < 400; i++) { const a = i * 2.4, r = Math.sqrt(i / 400) * 110, x = MARSH.x + Math.cos(a) * r, z = MARSH.z + Math.sin(a) * r, h = M.height(x, z); if (this.free(x, z, 0.8) && (!best || h > best[0])) best = [h, x, z]; } if (best) this.chest('ma1', 'coffre', best[1], best[2], 0.6, { taste: 'peche' }); } { const p = this.near(1010, 1292, 60, 1, 0.3); if (p) this.chest('pl1', 'militaire', p[0], p[1], 2.2, { taste: 'peche' }); }
  }

  // ---------------------------------------------------------------- partie en cours
  load(s, seed, items) { this.state = s && typeof s === 'object' ? s : {}; this.seed = seed || 1; this.anim.clear(); this.ground.clear(); this.opened = Object.keys(this.state).length; for (const c of this.chests) { c.a = this.state[c.id] ? OPEN : 0; this.show(c); } for (const d of Array.isArray(items) ? items : []) if (Array.isArray(d) && Array.isArray(d[3])) for (const q of Array.isArray(d[3][0]) ? d[3] : [d[3]]) if (ITEMS[q[0]] && q[1] > 0) this.ground.add(d[0], d[1], d[2], q); }
  // cassé : plus de modèle ni d'obstacle, jusqu'à ce qu'un autre coffre prenne sa place
  gone(c) { const w = this.w, key = 'k' + c.id; if (c.on) { w.types[c.type].remove(key); w.types[c.type + '_lid'].remove(key); c.on = false; } if (c.bx) c.bx.y0 = c.bx.y1 = -1e6; this.anim.delete(c.id); w.changed = true; }
  smash(c) { const s = this.state[c.id]; if (!s || s.b) return false; s.b = 1; this.gone(c); return true; }
  // coffre déjà ouvert, devant le joueur
  empty(x, y, z, fx, fz) { let b = null, bd = 2.0; for (const c of this.chests) { const s = this.state[c.id]; if (!s || s.b || this.anim.has(c.id)) continue; const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz); if (d > bd || Math.abs(c.y - y) > 1.4 || (d > 0.8 && (dx * fx + dz * fz) / d < 0.2)) continue; bd = d; b = c; } return b; }
  show(c) {
    if (this.state?.[c.id]?.b) { this.gone(c); return; } if (c.bx && c.bx.y0 < -9e5) [c.bx.y0, c.bx.y1] = c.by; const w = this.w, key = 'k' + c.id, h = this.C[c.type].hinge, a = [c.x, c.y, c.z, 1, c.q.x, c.q.y, c.q.z, c.q.w]; if (!c.on) { w.types[c.type].set(key, new Float32Array(a), c.x, c.z); c.on = true; } P.set(...h).applyQuaternion(c.q); Q.copy(c.q).multiply(Q2.setFromAxisAngle(Zx, c.a)); w.types[c.type + '_lid'].set(key, new Float32Array([c.x + P.x, c.y + P.y, c.z + P.z, 1, Q.x, Q.y, Q.z, Q.w]), c.x, c.z); w.changed = true;
  }
  // tirage du contenu
  roll(c, bag, day) {
    const R = mulberry((hash(c.id + '|' + this.seed + '|' + day) ^ 0x5bd1e995) >>> 0), D = CHESTS[c.type], T = TASTE[c.taste] || {}, n = D.n[0] + Math.floor(R() * (D.n[1] - D.n[0] + 1)), out = [], used = new Set(); this.opened++;
    // un sac finit toujours par arriver : Éclaireur au plus tard au 6e coffre, Baroudeur au 22e
    const want = bag.level === 0 ? (this.opened >= 6 || (this.opened >= 2 && R() < 0.24) ? 'sac_eclaireur' : null) : bag.level === 1 ? (this.opened >= 22 || (this.opened >= 9 && R() < (c.type === 'coffre' ? 0.35 : c.type === 'caisse' ? 0.03 : 0.10)) ? 'sac_baroudeur' : null) : null; if (want) { out.push([want, 1]); used.add(want); }
    // largage : une grosse arme, de quoi se soigner, souvent une tourelle
    if (c.taste === 'largage') { const top = R() < 0.42 ? 'legende' : 'epique', G = LIST.filter(id => WEAPONS[id].r === top), id = G[Math.floor(R() * G.length)] || 'fusil_assaut', a = WEAPONS[id].ammo, L = [[id, 1]]; if (a) L.push([a, ITEMS[a].pack[1] * 2]); L.push(R() < 0.45 ? ['serum', 1] : ['adrenaline', 2], ['trousse', 1 + Math.floor(R() * 2)], ['conserve', 2], ['tags', 140 + Math.round(R() * 180)], ['metal', 14 + Math.floor(R() * 12)], [R() < 0.34 ? 'baliste' : R() < 0.5 ? 'canon' : R() < 0.45 ? 'tourelle_laser' : 'mine', 1]); return [...out, ...L]; }
    const start = c.first; if (start) { out.push(['pistolet', 1], ['a9', 36], ['bandage', 3]); used.add('bandage'); used.add('pistolet'); used.add('a9'); }
    else if (R() < { caisse: 0.34, malle: 0.42, militaire: 0.85, coffre: 0.95 }[c.type]) { const G = LIST.filter(id => D.w[WEAPONS[id].r] > 0); let t = 0; const W = G.map(id => { const v = D.w[WEAPONS[id].r] * (T[id] || 1) * (WEAPONS[id].cls.startsWith('melee') ? 0.55 : 1.15) / LIST.filter(q => WEAPONS[q].r === WEAPONS[id].r).length; t += v; return v; }); let q = R() * t, id = G[0]; for (let i = 0; i < G.length; i++) { q -= W[i]; if (q <= 0) { id = G[i]; break; } } out.push([id, 1]); used.add(id); const a = WEAPONS[id].ammo; if (a && !used.has(a)) { const p = ITEMS[a].pack; out.push([a, p[0] + Math.floor(R() * (p[1] - p[0] + 1))]); used.add(a); } }
    for (const g of bag.guns) { const a = g && WEAPONS[g.id].ammo; if (a && !used.has(a) && R() < 0.55) { const p = ITEMS[a].pack; out.push([a, p[0] + Math.floor(R() * (p[1] - p[0] + 1))]); used.add(a); } }
    while (out.length < n + (start ? 2 : 1)) {
      let t = 0; for (const k in D.w) t += D.w[k]; let r = R() * t, rar = 'commun'; for (const k in D.w) { r -= D.w[k]; if (r <= 0) { rar = k; break; } }
      const L = Object.keys(ITEMS).filter(id => { const d = ITEMS[id]; return d.r === rar && (d.part === 1 || d.part === 2) && d.kind !== 'sac' && d.kind !== 'arme' && !used.has(id); }); if (!L.length) { if (used.size > 14) break; used.add('x' + used.size); continue; } let s = 0; const W = L.map(id => (T[id] || 1) * (ITEMS[id].kind === 'soin' ? 1.4 : ITEMS[id].kind === 'munition' ? 0.8 : 1)); for (const v of W) s += v; let q = R() * s, id = L[L.length - 1]; for (let i = 0; i < L.length; i++) { q -= W[i]; if (q <= 0) { id = L[i]; break; } } used.add(id);
      const d = ITEMS[id]; let k = 1; if (d.pack) k = d.pack[0] + Math.floor(R() * (d.pack[1] - d.pack[0] + 1)); else if (d.kind !== 'arme') k = rar === 'commun' ? 1 + Math.floor(R() * 3) : rar === 'peu' ? 1 + Math.floor(R() * 2) : 1; out.push([id, k]); if (d.kind === 'arme' && d.ammo && ITEMS[d.ammo]) { const p = ITEMS[d.ammo].pack; out.push([d.ammo, p[0] + Math.floor(R() * (p[1] - p[0]))]); used.add(d.ammo); }
    }
    // Tags : chance et montant selon le coffre ; une fois sur 25, le gros lot
    { const [p, a, b] = D.tags; if (R() < p) out.push(['tags', Math.round((a + (b - a) * R() * R()) * (R() < 0.04 ? 3 : 1))]); }
    // une défense à poser : rare, et les tourelles bien plus encore
    if (R() < { caisse: 0.05, malle: 0.05, militaire: 0.15, coffre: 0.24 }[c.type]) { const W = [['barricade', 24], ['pieux', 22], ['barbeles', 20], ['mur_tole', 12], ['mine', 14], ['baliste', 3.4], ['canon', 2.2], ['tourelle_laser', c.taste === 'militaire' || c.type === 'coffre' ? 1.1 : 0.3]]; let q = R() * W.reduce((x, y) => x + y[1], 0), i = 0; while (i < W.length - 1 && (q -= W[i][1]) > 0) i++; out.push([W[i][0], W[i][0] === 'mine' ? 2 : 1]); }
    // matériaux de construction, selon le lieu
    { const m = D.mats[0] + Math.floor(R() * (D.mats[1] - D.mats[0] + 1)), L = MATS.filter(id => ITEMS[id].part === 3); for (let i = 0; i < m && L.length; i++) { const W = L.map(id => (T[id] || 1) * (ITEMS[id].r === 'commun' ? 1.5 : 1)); let q = R() * W.reduce((x, y) => x + y, 0), k = 0; while (k < L.length - 1 && (q -= W[k]) > 0) k++; const id = L.splice(k, 1)[0], P = ITEMS[id].pack; out.push([id, P[0] + Math.floor(R() * (P[1] - P[0] + 1))]); } }
    return out;
  }
  // ouvre : le couvercle se lève et tout le contenu jaillit au sol
  open(c, bag, day, hour) { if (this.state[c.id]) return []; const L = this.roll(c, bag, Math.floor(day)); this.state[c.id] = { d: day + hour / 24 }; this.anim.set(c.id, { c, t: 0, from: c.a }); return this.ground.burst(c, L, c.yaw); }
  // coffre fermé le plus proche devant le joueur
  target(x, y, z, fx, fz) { let b = null, bd = 2.35; for (const c of this.chests) { if (this.state[c.id]) continue; const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz); if (d > bd || Math.abs(c.y - y) > 1.4) continue; if (d > 1.1 && (dx * fx + dz * fz) / d < -0.05) continue; bd = d; b = c; } return b; }

  update(dt, px, pz, day, hour) {
    for (const [id, a] of this.anim) { a.t += dt; const u = clamp((a.t - 0.18) / 0.72), e = 1 - Math.pow(1 - u, 3), b = u >= 1 ? 0.055 * Math.exp(-(a.t - 0.9) * 7) * Math.sin((a.t - 0.9) * 26) : 0; a.c.a = lerp(a.from, OPEN, e) + b; if (a.t > 1.7) { a.c.a = OPEN; this.anim.delete(id); } this.show(a.c); }
    // un coffre fouillé se remplit à nouveau après 3 jours de jeu, jamais près du joueur
    if ((this.tick = (this.tick || 0) + 1) % 240 === 0) { const now = day + hour / 24; for (const c of this.chests) { const s = this.state[c.id]; if (s && now - s.d > 3 && Math.hypot(c.x - px, c.z - pz) > 150) { delete this.state[c.id]; c.a = 0; this.show(c); } } }
  }
}
