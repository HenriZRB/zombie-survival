// Le monde : terrain, végétation et objets chargés par chunks de 100 m autour du joueur.
import * as THREE from 'three';
import { Terrain } from './terrain.js';
import { InstanceType, ImpostorField, FarTrees, lodVec } from './instances.js';
import { placeTrees, placePlants } from './placement.js';
import { FloraTextures } from '../render/floratex.js';
import { floraMaterial, floraShadow, Impostors } from '../render/flora.js';
import { surfaceMaterial, surfaceShadow } from '../render/surface.js';
import { Grass } from '../render/grass.js';
import { Water } from '../render/water.js';
import { buildTree, SPECIES } from '../models/trees.js';
import { buildPlants } from '../models/plants.js';
import { buildRocks } from '../models/rocks.js';
import { buildProps } from './props.js';
import { layoutRoadside, wireGeometry } from './roadside.js';
import { Loot } from './loot.js';
import { Town } from './town.js';
import { Colliders } from '../game/collisions.js';
import { Kit } from '../models/kit.js';
import { LIB } from '../render/library.js';

const CS = 100, O = -1536, NC = 31;
const SWAY = { chene: 0.35, bouleau: 0.95, pin: 0.45, sapin: 0.40, saule: 0.55, mort: 0.16 };

export class World {
  constructor(pipe, map, q) { this.pipe = pipe; this.map = map; this.q = q; this.chunks = new Map(); this.queue = []; this.types = {}; this.models = {}; this.last = { x: 1e9, z: 1e9, dx: 0, dz: 0 }; this.mats = []; this.colliders = new Colliders(map); }

  async build(tick) {
    const { pipe, q, map } = this, r = pipe.r, S = pipe.S, D = q.detail;
    this.terrain = new Terrain(r, map, q, S); this.terrain.mesh.renderOrder = 100; pipe.opaque.add(this.terrain.mesh);
    this.grass = new Grass(q, S, pipe.opaque);
    this.flora = new FloraTextures(r, q.floraSize, Math.min(q.anisotropy, 8)); await this.flora.build(tick);
    S.uFloraA.value = this.flora.A.texture; S.uFloraB.value = this.flora.B.texture;
    const [e0, e1] = q.trees, F = q.treeFade, sr = q.shadow.radius;
    // arbres
    this.trees = [];
    for (const sp of SPECIES) for (let v = 0; v < 3; v++) { this.trees.push(buildTree(sp, v, D)); if (v === 2) await tick('Trees', this.trees.length / 18); }
    this.imp = new Impostors(r, q, S, this.trees); this.imp.bake(); await tick('Trees', 1);
    this.trees.forEach((t, i) => {
      const kind = new THREE.Vector4(t.H, SWAY[t.sp], 0, 0), ends = [e0, e1], mats = [0, 1].map(l => floraMaterial(q, S, kind, lodVec(ends, F, l))), sm = floraShadow(q, S, kind); this.mats.push(...mats, sm);
      this.models['arbre' + i] = { name: t.name, cat: 'Trees', lods: t.lods, shadow: t.shadow, kind, flora: true, R: t.R, H: t.H };
      this.types['arbre' + i] = new InstanceType({ geos: t.lods, mats, shadowGeo: t.shadow, shadowMat: sm, R: t.R * 1.1, ends, fade: F, caps: D ? [260, 1200] : [90, 380], shadowCap: D ? 2600 : 260, order: 12 }, pipe.opaque, pipe.shadow);
    });
    this.impField = new ImpostorField(this.imp, pipe.opaque, e1, F, q.radius - 30, 30, D ? 60000 : 14000);
    this.far = new FarTrees(this.imp, pipe.opaque, q.radius - 30, 30, 1250, 250, D ? 1 : 0.6, (i, j) => this.treesOf(i, j).imp); this.cut = {};
    // plantes et rochers
    const P = buildPlants(D), pr = q.plants;
    for (const k in P) {
      const t = P[k], end = pr * t.range, ends = [end * 0.36, end], kind = new THREE.Vector4(t.H, k === 'tronc' || k === 'souche' ? 0 : 0.22, 0, 0), mats = [0, 1].map(l => floraMaterial(q, S, kind, lodVec(ends, 5, l), { push: k !== 'tronc' && k !== 'souche' })), sm = t.shadow ? floraShadow(q, S, kind) : null; this.mats.push(...mats); if (sm) this.mats.push(sm);
      this.models[k] = { name: t.name, cat: 'Plants', lods: t.lods, shadow: t.shadow || t.lods[1], kind, flora: true, R: t.R, H: t.H };
      this.types[k] = new InstanceType({ geos: t.lods, mats, shadowGeo: t.shadow, shadowMat: sm, R: t.R, ends, fade: 5, caps: D ? [900, 3500] : [220, 700], shadowCap: D ? 1200 : 160, order: 14 }, pipe.opaque, pipe.shadow);
    }
    await tick('Plants', 0.5);
    const K = buildRocks(D); for (const k in K) this.addProp(k, { ...K[k], cat: 'Rocks', caps: D ? [260, 700, 3000] : [60, 160, 700], ends: [q.props[0], q.props[1], q.radius * 0.55] });
    await tick('Plants', 1); buildProps(this); await tick('Objects', 0.6);
    // échantillons de matières pour la galerie : une boule et un pan de mur
    LIB.forEach(([id, name], i) => { const M = this.models; let g = null; M['mat_' + id] = { name, cat: 'Materials', R: 1, H: 1.4, get lods() { if (!g) { const k = new Kit(0); k.mat(id, { wear: 0.5 }); k.box(0, 0.8, -0.62, 2.2, 1.6, 0.12, { bevel: 0.01 }); k.mat(id, { wear: 0, tri: true }); const p = []; for (let j = 0; j <= 28; j++) { const a = -Math.PI / 2 + j / 28 * Math.PI; p.push([Math.cos(a) * 0.45, 0.45 + Math.sin(a) * 0.45]); } k.at(0, 0, 0.1).lathe(p, 48).pop(); g = [k.geometry()]; } return g; }, shadow: null }; });
    this.road = layoutRoadside(this); this.town = new Town(this); await this.town.build(tick); this.wireMat = surfaceMaterial(q, S, { dirt: 0, wire: true }); this.mats.push(this.wireMat); this.loot = new Loot(this); await tick('Chests', 0.9); this.piles = Object.values(this.bridges).flatMap(b => b.world);
    this.water = new Water(r, q, S, map, pipe.water, this.piles, pipe.ssrUniforms); await tick('Objects', 1);
  }
  // objet dur répété, 3 niveaux de détail
  addProp(k, t) {
    const { pipe, q } = this, S = pipe.S, F = 4, ends = t.ends || [q.props[0], q.props[1], q.radius * 0.8], n = Math.min(t.lods.length, ends.length), mats = []; for (let l = 0; l < n; l++) mats.push(surfaceMaterial(q, S, { instanced: true, lod: lodVec(ends, F, l), double: t.double, dirt: t.dirt }));
    const sm = this.propShadow || (this.propShadow = surfaceShadow(q, S, { instanced: true })); this.mats.push(...mats); this.models[k] = { name: t.name, cat: t.cat, lods: t.lods, shadow: t.shadow || t.lods[1], R: t.R, H: t.H, double: t.double, hidden: t.hidden };
    this.types[k] = new InstanceType({ geos: t.lods.slice(0, n), mats, shadowGeo: t.shadow || t.lods[1], shadowMat: sm, R: t.R, ends: ends.slice(0, n), fade: F, caps: t.caps || [40, 80, 200].slice(0, n), shadowCap: t.shadowCap || 200, order: 11 }, pipe.opaque, pipe.shadow);
  }

  key(i, j) { return j * NC + i; }
  // charge et décharge les chunks autour de (x, z)
  stream(x, z, budget) {
    const R = this.q.radius + 40, PR = this.q.plants * 1.3 + 75, ci = Math.floor((x - O) / CS), cj = Math.floor((z - O) / CS), k = Math.ceil(R / CS) + 1;
    if (ci !== this.ci || cj !== this.cj || this.dirty) {
      this.ci = ci; this.cj = cj; this.dirty = false; this.queue.length = 0;
      for (let j = Math.max(0, cj - k); j <= Math.min(NC - 1, cj + k); j++) for (let i = Math.max(0, ci - k); i <= Math.min(NC - 1, ci + k); i++) {
        const dx = O + (i + 0.5) * CS - x, dz = O + (j + 0.5) * CS - z, d = Math.hypot(dx, dz); if (d > R + 60) continue; const c = this.chunks.get(this.key(i, j));
        if (!c) this.queue.push({ i, j, d, t: 0 }); if ((!c || !c.plants) && d < PR + 60) this.queue.push({ i, j, d: d + 15, t: 1 });
      }
      this.queue.sort((a, b) => b.d - a.d);
      for (const [key, c] of this.chunks) { const d = Math.hypot(c.x - x, c.z - z); if (d > R + 170) this.unload(key, c); else if (c.plants && d > PR + 170) this.unloadPlants(key, c); }
    }
    const t0 = performance.now(); let done = 0;
    while (this.queue.length && (budget === Infinity || performance.now() - t0 < budget)) { const q = this.queue.pop(); q.t === 0 ? this.load(q.i, q.j) : this.loadPlants(q.i, q.j); done++; }
    if (!this.queue.length) { let n = 0; while (this.far.step(x, z)) { done++; if (++n > 3 && (budget !== Infinity && performance.now() - t0 > budget * 0.6)) break; } }
    if (done) this.changed = true; return this.queue.length;
  }
  // arbres d'un chunk, sans ceux qu'on a coupés ; chacun garde son numéro n
  treesOf(i, j, all) {
    const p = placeTrees(this.map, i, j); p.col.forEach((t, n) => { t.n = n; }); if (all) return p; const pre = i + ',' + j + ','; let any = false; for (const t of p.col) if (this.cut[pre + t.n]) { any = true; break; } if (!any) return p;
    const out = p.col.filter(t => this.cut[pre + t.n]), gone = (x, z) => out.some(t => Math.abs(t.x - x) < 0.01 && Math.abs(t.z - z) < 0.01), sift = a => { const o = []; for (let q = 0; q < a.length; q += 8) if (!gone(a[q], a[q + 2])) for (let w = 0; w < 8; w++) o.push(a[q + w]); return new Float32Array(o); }; for (const id in p.trees) p.trees[id] = sift(p.trees[id]); p.imp = sift(p.imp); p.col = p.col.filter(t => !this.cut[pre + t.n]); return p;
  }
  load(i, j) {
    const key = this.key(i, j); if (this.chunks.has(key)) return; const x = O + (i + 0.5) * CS, z = O + (j + 0.5) * CS, p = this.treesOf(i, j), c = { x, z, i, j, plants: false, trees: Object.keys(p.trees), col: p.col, hid: new Set() }; this.chunks.set(key, c);
    for (const id in p.trees) this.types['arbre' + id].set(key, p.trees[id], x, z); this.impField.set(key, p.imp, x, z);
    const st = this.road.chunks.get(key); if (st) { c.st = Object.keys(st.types); for (const t of c.st) this.types[t].set(key + '|', st.types[t], x, z); c.stc = st.col; }
    this.solid(c);
    const w = this.road.wires.get(key); if (w) { const g = wireGeometry(w, this.map); if (g) { c.wire = new THREE.Mesh(g, this.wireMat); c.wire.matrixAutoUpdate = false; c.wire.renderOrder = 13; this.pipe.opaque.add(c.wire); } }
  }
  // obstacles du chunk : troncs debout, souches des arbres coupés, objets
  solid(c) {
    const key = this.key(c.i, c.j), pre = c.i + ',' + c.j + ',', col = []; for (const t of c.col) { const r = this.trees[t.id].trunkR * t.s * 1.12; col.push(this.cut[pre + t.n] ? Colliders.cyl(t.x, t.z, r, t.y - 1, t.y + 0.40, 1) : Colliders.cyl(t.x, t.z, r, t.y - 1, t.y + this.trees[t.id].H * t.s * 0.5, 1)); } for (const k in this.cut) if (k.startsWith(pre) && !c.col.some(t => pre + t.n === k)) { const t = (c.all || (c.all = this.treesOf(c.i, c.j, true).col))[+k.slice(pre.length)]; if (t) col.push(Colliders.cyl(t.x, t.z, this.trees[t.id].trunkR * t.s * 1.05, t.y - 1, t.y + 0.40, 1)); } if (c.stc) col.push(...c.stc); this.colliders.add(key * 2, col);
  }
  // retire ou remet un arbre dans les listes d'affichage
  hideTree(c, n) { c.hid.add(n); this.sift(c); } showTree(c, n) { if (this.chunks.get(this.key(c.i, c.j)) !== c) return; c.hid.delete(n); this.sift(c); }
  sift(c) { const key = this.key(c.i, c.j), p = this.treesOf(c.i, c.j), H = p.col.filter(t => c.hid.has(t.n)), f = a => { const o = []; for (let q = 0; q < a.length; q += 8) if (!H.some(t => Math.abs(t.x - a[q]) < 0.01 && Math.abs(t.z - a[q + 2]) < 0.01)) for (let w = 0; w < 8; w++) o.push(a[q + w]); return new Float32Array(o); }; for (const id in p.trees) this.types['arbre' + id].set(key, f(p.trees[id]), c.x, c.z); this.impField.set(key, f(p.imp), c.x, c.z); this.changed = true; }
  reloadTrees(i, j) { const c = this.chunks.get(this.key(i, j)); if (!c) return; for (const id of c.trees) this.types['arbre' + id].remove(this.key(i, j)); const p = this.treesOf(i, j); c.trees = Object.keys(p.trees); c.col = p.col; c.hid.clear(); this.sift(c); this.solid(c); }
  loadPlants(i, j) {
    const key = this.key(i, j), c = this.chunks.get(key); if (!c || c.plants) return; const p = placePlants(this.map, i, j); c.plants = Object.keys(p.types);
    for (const t in p.types) this.types[t].set(key, p.types[t], c.x, c.z);
    const H = (x, z) => this.map.height(x, z); this.colliders.add(key * 2 + 1, p.col.map(o => { const y = H(o.x, o.z); return o.kind === 'log' ? Colliders.box(o.x, o.z, 2.6 * o.s, 0.28 * o.s, o.yaw, y - 1, y + 0.52 * o.s, 1) : o.kind === 'stump' ? Colliders.cyl(o.x, o.z, 0.31 * o.s, y - 1, y + 0.42 * o.s, 1) : Colliders.cyl(o.x, o.z, 0.98 * o.s, y - 1, y + [0.85, 1.25, 0.62, 0.95][o.t] * o.s, 0); }));
  }
  unloadPlants(key, c) { for (const t of c.plants || []) this.types[t].remove(key); c.plants = false; this.colliders.remove(key * 2 + 1); this.changed = true; }
  unload(key, c) { this.unloadPlants(key, c); for (const id of c.trees) this.types['arbre' + id].remove(key); for (const t of c.st || []) this.types[t].remove(key + '|'); if (c.wire) { this.pipe.opaque.remove(c.wire); c.wire.geometry.dispose(); } this.impField.remove(key); this.chunks.delete(key); this.colliders.remove(key * 2); this.changed = true; }

  // garde le nombre de triangles sous le plafond du mode graphique
  budget(tris) {
    const m = this.q.maxTris; if (!this.lodK) this.lodK = 1; let k = this.lodK; if (tris > m * 0.94) k = Math.max(0.42, k * (tris > m ? 0.93 : 0.975)); else if (tris < m * 0.80) k = Math.min(1, k * 1.012); if (Math.abs(k - this.lodK) < 1e-4) return;
    this.lodK = k; for (const t in this.types) this.types[t].scale(t.startsWith('pont-') ? 1 : k); this.impField.scale(k); this.changed = true;
  }
  // appelé avant chaque image
  before(pipe) {
    { const c = pipe.cam.position, S = pipe.S; let b = null, d = 60; for (const q of this.caves) { const e = Math.hypot(q.x - c.x, q.z - c.z); if (e < d) { d = e; b = q; } } if (b !== this.cave) { this.cave = b; if (b) { S.uCvA.value.set(b.room[0], b.y + 1.5, b.room[1], 4.3 * b.s); S.uCvB.value.set(b.door[0], b.y + 1.2, b.door[1], 1.8 * b.s); S.uCvL.value.set(b.well[0], b.y, b.well[1], 0.42); } else { S.uCvA.value.set(1e6, 0, 0, 1); S.uCvB.value.set(1e6, 0, 9, 1); S.uCvL.value.w = 0; } } { // l'oeil s'habitue à l'obscurité
      let k = 1; if (b) { const A = S.uCvA.value, B = S.uCvB.value, ax = B.x - A.x, ay = B.y - A.y, az = B.z - A.z, qx = c.x - A.x, qy = c.y - A.y, qz = c.z - A.z, t = Math.max(0, Math.min(1, (qx * ax + qy * ay + qz * az) / (ax * ax + ay * ay + az * az))), dd = Math.hypot(qx - ax * t, qy - ay * t, qz - az * t), r = A.w + (B.w - A.w) * Math.min(1, t * 2); if (dd < r * 1.1) k = 1 + 1.7 * (1 - t); } if (this.town?.inside) k = Math.max(k, 1.85); const e = pipe.expo || 1; pipe.expo = Math.abs(k - e) < 0.004 ? k : e + (k - e) * (pipe.snapExpo ? 1 : 0.035); pipe.snapExpo = false; } }
    const cam = pipe.cam.position, f = pipe.frustum.planes, L = this.last; this.terrain.select(cam, pipe.frustum); this.terrain.shadowStep(pipe.light.dir, false); this.grass.update(cam, f, this.map); this.water.update(cam);
    pipe.cam.getWorldDirection(pipe.fwd); const fx = pipe.fwd.x, fz = pipe.fwd.z, moved = Math.hypot(cam.x - L.x, cam.z - L.z), turned = Math.abs(fx - L.dx) + Math.abs(fz - L.dz) + Math.abs(pipe.cam.fov - (L.f || 0)) * 0.1;
    if (moved > 0.6 || turned > 0.03 || this.changed) {
      L.x = cam.x; L.z = cam.z; L.dx = fx; L.dz = fz; L.f = pipe.cam.fov; this.changed = false;
      // plans gauche et droite ramenés à l'horizontale (hauteur moyenne des arbres)
      const pl = []; for (const p of [f[0], f[1]]) { const h = Math.hypot(p.normal.x, p.normal.z) || 1, y = cam.y + 2; pl.push(p.normal.x / h, p.normal.z / h, (p.constant + p.normal.y * y) / h + Math.abs(p.normal.y / h) * 14); }
      const s = pipe.shadows, R = s.R[s.n - 1], off = s.n === 1 ? R * 0.42 : 0, sh = { x: cam.x + fx * off, z: cam.z + fz * off, r: Math.min(R * 1.25 + 12, 340) };
      for (const k in this.types) this.types[k].rebuild(cam.x, cam.z, pl, sh); this.impField.rebuild(cam.x, cam.z, pl); this.far.cull(cam.x, cam.z, pl);
    }
  }
  dispose() { for (const k in this.types) this.types[k].dispose(); this.impField?.dispose(); this.far?.dispose(); this.imp?.dispose(); this.flora?.dispose(); this.terrain?.dispose(); this.grass?.dispose(); this.water?.dispose(); for (const m of this.mats) m.dispose(); for (const k in this.models) { if (!k.startsWith('mat_')) for (const g of this.models[k].lods) g.dispose(); } }
}
