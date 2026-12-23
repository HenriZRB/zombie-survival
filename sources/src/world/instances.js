// Affichage des objets répétés : une liste par chunk, triée par distance et par champ de vision,
// puis envoyée dans un tampon par niveau de détail. Fondu par tramage entre les niveaux.
import * as THREE from 'three';

const BIG = new THREE.Sphere(new THREE.Vector3(), 1e5);

export function instanced(geo, cap, second = 'iQ') {
  const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index);
  const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * 8), 8).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iA', new THREE.InterleavedBufferAttribute(ib, 4, 0)); g.setAttribute(second, new THREE.InterleavedBufferAttribute(ib, 4, 4));
  g.boundingSphere = BIG; g.instanceCount = 0; g.userData = { ib, cap }; return g;
}
export function drawable(geo, mat, order) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = order; return m; }
function flush(mesh, n) { const g = mesh.geometry, ib = g.userData.ib; g.instanceCount = n; mesh.visible = n > 0; if (n > 0) { ib.clearUpdateRanges(); ib.addUpdateRange(0, n * 8); ib.needsUpdate = true; } }

export class InstanceType {
  // o : { name, geos, mats, shadowGeo, shadowMat, R, ends:[fin du niveau 0, fin du niveau 1...], fade, caps, far }
  constructor(o, scene, shadowScene) {
    Object.assign(this, o); this.chunks = new Map(); this.scene = scene; this.shadowScene = shadowScene;
    this.meshes = o.geos.map((g, i) => { const m = drawable(instanced(g, o.caps[i]), o.mats[i], o.order ?? 10); scene.add(m); return m; });
    if (o.shadowGeo) { this.sm = drawable(instanced(o.shadowGeo, o.shadowCap || 512), o.shadowMat, 0); shadowScene.add(this.sm); }
    this.max = o.ends[o.ends.length - 1] + o.fade;
  }
  set(key, arr, cx, cz) { if (arr && arr.length) this.chunks.set(key, { a: arr, x: cx, z: cz }); else this.chunks.delete(key); }
  remove(key) { this.chunks.delete(key); }
  // pl : plans gauche et droite ; sh : { x, z, r } zone d'ombre
  rebuild(cx, cz, pl, sh) {
    const L = this.meshes.length, out = [], cap = [], cnt = [], F = this.fade, E = this.ends, max = this.max; for (let l = 0; l < L; l++) { out.push(this.meshes[l].geometry.userData.ib.array); cap.push(this.meshes[l].geometry.userData.cap); cnt.push(0); }
    const so = this.sm && this.sm.geometry.userData.ib.array, sc = this.sm ? this.sm.geometry.userData.cap : 0; let sn = 0;
    const half = 71 + this.R;
    for (const c of this.chunks.values()) {
      const ddx = c.x - cx, ddz = c.z - cz, cd = Math.sqrt(ddx * ddx + ddz * ddz), nearView = cd - half < max, inSh = so && Math.hypot(c.x - sh.x, c.z - sh.z) - half < sh.r;
      if (!nearView && !inSh) continue;
      const vis = nearView && pl[0] * c.x + pl[1] * c.z + pl[2] > -half && pl[3] * c.x + pl[4] * c.z + pl[5] > -half; if (!vis && !inSh) continue;
      const a = c.a;
      for (let i = 0; i < a.length; i += 8) {
        const x = a[i], z = a[i + 2], r = this.R * a[i + 3] + 0.8;
        if (vis) {
          const dx = x - cx, dz = z - cz, d = Math.sqrt(dx * dx + dz * dz);
          if (d < max && pl[0] * x + pl[1] * z + pl[2] > -r && pl[3] * x + pl[4] * z + pl[5] > -r) {
            let s = 0; // un objet peut être dans deux niveaux pendant le fondu
            for (let l = 0; l < L; l++) { const e = E[l]; if (d < e + F && d > s - 0.01) { if (cnt[l] < cap[l]) { const o = out[l], k = cnt[l]++ * 8; for (let q = 0; q < 8; q++) o[k + q] = a[i + q]; } } s = e; }
          }
        }
        if (inSh && sn < sc) { const dx = x - sh.x, dz = z - sh.z, q = sh.r + r; if (dx * dx + dz * dz < q * q) { const k = sn++ * 8; for (let w = 0; w < 8; w++) so[k + w] = a[i + w]; } }
      }
    }
    for (let l = 0; l < L; l++) flush(this.meshes[l], cnt[l]);
    if (so) flush(this.sm, sn);
    this.count = cnt;
  }
  // resserre ou relâche les distances de détail (k <= 1)
  scale(k) { if (!this.ends0) { this.ends0 = this.ends.slice(); this.last = this.ends.length - 1; } this.ends = this.ends0.map((e, i) => i === this.last && this.keepLast ? e : e * k); this.max = this.ends[this.last] + this.fade; this.mats.forEach((m, l) => m.uniforms.uLod.value.copy(lodVec(this.ends, this.fade, l))); }
  dispose() { for (const m of this.meshes) { this.scene.remove(m); m.geometry.dispose(); } if (this.sm) { this.shadowScene.remove(this.sm); this.sm.geometry.dispose(); } }
}
// début et fin d'apparition, début et fin de disparition
export function lodVec(ends, fade, l) { const v = new THREE.Vector4(0, 0, ends[l], ends[l] + fade); if (l > 0) { v.x = ends[l - 1]; v.y = ends[l - 1] + fade; } return v; }

// images d'arbres : un seul tampon pour toutes les essences, chunks entiers copiés d'un bloc
export class ImpostorField {
  constructor(imp, scene, start, fade, end, endFade, cap) {
    this.imp = imp; this.scene = scene; this.chunks = new Map(); this.start = start; this.end = end + endFade; this.R = 8;
    const v = this.v = new THREE.Vector4(start, start + fade, end, end + endFade); this.start0 = start; this.fade = fade; this.mat = imp.mat(v); this.mesh = drawable(instanced(imp.geo, cap, 'iB'), this.mat, 20); scene.add(this.mesh);
  }
  set(key, arr, cx, cz) { if (arr && arr.length) this.chunks.set(key, { a: arr, x: cx, z: cz }); else this.chunks.delete(key); }
  remove(key) { this.chunks.delete(key); }
  scale(k) { this.start = this.start0 * k; this.v.x = this.start; this.v.y = this.start + this.fade; }
  rebuild(cx, cz, pl) {
    const o = this.mesh.geometry.userData.ib.array, cap = this.mesh.geometry.userData.cap; let n = 0; const half = 71 + this.R;
    for (const c of this.chunks.values()) {
      const d = Math.hypot(c.x - cx, c.z - cz); if (d - half > this.end || d + half < this.start) continue;
      if (pl[0] * c.x + pl[1] * c.z + pl[2] < -half || pl[3] * c.x + pl[4] * c.z + pl[5] < -half) continue;
      const a = c.a, k = a.length / 8; if (n + k > cap) break;
      if (d - half > this.start && d + half < this.end) { o.set(a, n * 8); n += k; } else for (let i = 0; i < a.length; i += 8) { const q = Math.hypot(a[i] - cx, a[i + 2] - cz); if (q > this.start - 1 && q < this.end) { for (let w = 0; w < 8; w++) o[n * 8 + w] = a[i + w]; n++; } }
    }
    flush(this.mesh, n); this.count = n;
  }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); }
}

// arbres au-delà du rayon détaillé : toute la carte, en cellules fixes de 400 m remplies petit à petit
const CELL = 4, NCELL = 8;
export class FarTrees {
  constructor(imp, scene, start, fade, end, endFade, keep, load) {
    this.imp = imp; this.scene = scene; this.keep = keep; this.load = load; this.end = end + endFade; this.start = start; this.mat = imp.mat(new THREE.Vector4(start, start + fade, end, end + endFade)); this.cells = []; this.todo = [];
    for (let j = 0; j < NCELL; j++) for (let i = 0; i < NCELL; i++) this.cells.push({ i, j, x: -1536 + (i + 0.5) * CELL * 100, z: -1536 + (j + 0.5) * CELL * 100, k: 0, parts: [], n: 0, mesh: null });
  }
  // remplit une petite partie de la cellule la plus proche ; renvoie faux quand tout est fait
  step(x, z) {
    let c = this.cur; if (!c || c.mesh || c.done) { let b = 1e9; c = null; for (const q of this.cells) { if (q.mesh || q.done) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < b) { b = d; c = q; } } this.cur = c; if (!c) return false; }
    const i = c.i * CELL + (c.k % CELL), j = c.j * CELL + ((c.k / CELL) | 0); c.k++; if (i < 31 && j < 31) { const a = this.load(i, j); if (a.length) { c.parts.push(a); c.n += a.length / 8; } }
    if (c.k === CELL * CELL) { c.done = true; if (c.n) this.make(c); c.parts = null; } return true;
  }
  make(c) {
    const o = new Float32Array(Math.ceil(c.n) * 8); let n = 0; for (const a of c.parts) for (let i = 0; i < a.length; i += 8) { const h = Math.abs(Math.sin(a[i] * 12.9898 + a[i + 2] * 78.233) * 43758.5453) % 1; if (h > this.keep) continue; for (let w = 0; w < 8; w++) o[n * 8 + w] = a[i + w]; if (this.keep < 1) o[n * 8 + 3] *= 1.14; n++; }
    if (!n) return; const g = new THREE.InstancedBufferGeometry(), s = this.imp.geo; for (const k in s.attributes) g.setAttribute(k, s.attributes[k]); g.setIndex(s.index); const ib = new THREE.InstancedInterleavedBuffer(o.slice(0, n * 8), 8); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(ib, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(ib, 4, 4)); g.instanceCount = n; g.boundingSphere = BIG; c.mesh = drawable(g, this.mat, 21); this.scene.add(c.mesh);
  }
  cull(cx, cz, pl) { const h = CELL * 71 + 10; for (const c of this.cells) { if (!c.mesh) continue; const dx = Math.max(Math.abs(c.x - cx) - CELL * 50, 0), dz = Math.max(Math.abs(c.z - cz) - CELL * 50, 0), fx = Math.abs(c.x - cx) + CELL * 50, fz = Math.abs(c.z - cz) + CELL * 50; c.mesh.visible = Math.hypot(dx, dz) < this.end && Math.hypot(fx, fz) > this.start && pl[0] * c.x + pl[1] * c.z + pl[2] > -h && pl[3] * c.x + pl[4] * c.z + pl[5] > -h; } }
  dispose() { for (const c of this.cells) if (c.mesh) { this.scene.remove(c.mesh); c.mesh.geometry.dispose(); } this.mat.dispose(); }
}
