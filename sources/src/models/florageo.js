// Constructeur de géométrie végétale : tubes (tronc, branches) et plans feuillus.
import * as THREE from 'three';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const T1 = v3(), T2 = v3(), T3 = v3(), N1 = v3();

export class FloraGeo {
  constructor() { this.p = []; this.n = []; this.u = []; this.w = []; this.i = []; }
  get verts() { return this.p.length / 3; }
  vert(p, n, u, v, layer, sway, phase, flut, ao) {
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z, 0); this.u.push(u, v, layer);
    this.w.push(sway, phase - Math.floor(phase), flut, ao); return this.verts - 1;
  }
  // pts : points, rad : rayons ; tile = largeur d'un motif d'écorce en mètres
  tube(pts, rad, sides, layer, o = {}) {
    const n = pts.length, tile = o.tile || 0.7, reps = Math.max(1, Math.round(2 * Math.PI * rad[0] / tile)), start = this.verts;
    let along = o.v0 || 0; const ref = v3(1, 0, 0), tan = v3(), bi = v3();
    for (let i = 0; i < n; i++) {
      tan.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      if (i === 0) { ref.set(1, 0, 0); if (Math.abs(tan.x) > 0.8) ref.set(0, 0, 1); }
      ref.addScaledVector(tan, -ref.dot(tan)).normalize(); bi.crossVectors(tan, ref);
      if (i > 0) along += pts[i].distanceTo(pts[i - 1]) / tile;
      for (let k = 0; k <= sides; k++) {
        const a = k / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = rad[i] * (o.flare ? o.flare(i, a) : 1);
        N1.copy(ref).multiplyScalar(c).addScaledVector(bi, s); T1.copy(pts[i]).addScaledVector(N1, r);
        const t = i / (n - 1), sw = o.sway ? o.sway(t, pts[i]) : 0, ao = o.ao ? o.ao(t, pts[i]) : 1;
        this.vert(T1, N1, k / sides * reps, along, layer, sw, o.phase || 0, 0, ao);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const a = start + i * (sides + 1) + k, b = a + sides + 1; this.i.push(a, a + 1, b, a + 1, b + 1, b); }
    if (o.cap) { const c = this.vert(pts[n - 1], tan, 0.5, along, layer, 0, 0, 0, o.capAo ?? 0.8); const s0 = start + (n - 1) * (sides + 1); for (let k = 0; k < sides; k++) this.i.push(s0 + k, s0 + k + 1, c); }
  }
  // plan feuillu : base, direction de pousse, axe latéral ; bend = courbure ; segs = nombre de plis le long de v
  card(base, up, right, w, h, layer, o) {
    const segs = o.segs || 1, uv = o.uv || [0, 0, 1, 1], nrm = T3.crossVectors(right, up).normalize().clone(), start = this.verts, c = o.center, bend = o.bend || 0;
    const P = v3().copy(base), d = v3().copy(up), step = h / segs;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      for (let k = 0; k < 2; k++) {
        T1.copy(P).addScaledVector(right, (k - 0.5) * w);
        if (c) { T2.set((T1.x - c.x) / o.rad.x, (T1.y - c.y) / o.rad.y, (T1.z - c.z) / o.rad.z); const q = T2.length(); T2.normalize(); const sg = T2.dot(nrm) < 0 ? -1 : 1; N1.copy(nrm).multiplyScalar(sg * (1 - o.round)).addScaledVector(T2, o.round).normalize(); o._q = q; } else N1.copy(o.normal || nrm);
        const ao = o.ao ? o.ao(T1, o._q ?? 1) : 1;
        this.vert(T1, N1, uv[0] + (uv[2] - uv[0]) * k, uv[1] + (uv[3] - uv[1]) * (o.flip ? 1 - t : t), layer, o.sway0 !== undefined ? o.sway0 + (o.sway1 - o.sway0) * t : (o.sway || 0), o.phase || 0, (o.flut ?? 1) * (0.25 + 0.75 * t), ao);
      }
      if (i < segs) { P.addScaledVector(d, step); if (bend) { d.y += bend / segs; d.normalize(); } }
    }
    for (let i = 0; i < segs; i++) { const a = start + i * 2; this.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  geometry() {
    const g = new THREE.BufferGeometry(), n8 = new Int8Array(this.n.length), w8 = new Uint8Array(this.w.length);
    for (let i = 0; i < this.n.length; i++) n8[i] = Math.max(-127, Math.min(127, Math.round(this.n[i] * 127)));
    for (let i = 0; i < this.w.length; i++) w8[i] = Math.max(0, Math.min(255, Math.round(this.w[i] * 255)));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(n8, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 3)); g.setAttribute('wind', new THREE.BufferAttribute(w8, 4, true));
    g.setIndex(this.verts > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    let R = 0; for (let i = 0; i < this.p.length; i += 3) R = Math.max(R, Math.hypot(this.p[i], this.p[i + 1], this.p[i + 2])); g.boundingSphere = new THREE.Sphere(v3(), R);
    return g;
  }
}
export { v3 };
