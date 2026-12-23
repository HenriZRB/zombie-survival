// La forge : construit bâtiments et décors dans un fil à part, pour que l'image ne s'arrête jamais quand on approche d'une ville.
// Sans fil à part (navigateur qui le refuse), le même travail se fait ici, un morceau à la fois.
import * as THREE from 'three';
import { buildHouse } from '../models/buildings.js';
import { buildDecor, buildBig } from '../models/decor.js';
import { buildZombie } from '../models/zombie.js';

export const gridAt = g => (x, z) => { const u = Math.min(g.n - 1.001, Math.max(0, (x - g.x) / g.s)), v = Math.min(g.n - 1.001, Math.max(0, (z - g.z) / g.s)), i = u | 0, j = v | 0, a = u - i, c = v - j, q = j * g.n + i, A = g.a; return (A[q] * (1 - a) + A[q + 1] * a) * (1 - c) + (A[q + g.n] * (1 - a) + A[q + g.n + 1] * a) * c; };
const JOBS = { house: a => buildHouse(...a), decor: a => buildDecor(...a), dead: ([look, D]) => ({ lods: (D ? [[1, 0], [0, 0], [1, 1]] : [[0, 0], [1, 1]]).map(([d, l]) => buildZombie(look, d, l)) }), big: a => { const [id, i, D, grid] = a, h = gridAt(grid); return buildBig(id, i, D, false, h); } };
// géométries <-> tableaux transférables ; le reste (pièces, murs, collisions) passe tel quel
const pack = (g, tr) => { if (!g?.isBufferGeometry) return g; g.computeBoundingSphere(); const c = g.boundingSphere, o = { $g: 1, s: [c.center.x, c.center.y, c.center.z, c.radius], a: {}, i: g.index ? g.index.array : null, u: g.userData }; if (o.i) tr.push(o.i.buffer); for (const k in g.attributes) { const q = g.attributes[k]; o.a[k] = [q.array, q.itemSize, q.normalized]; tr.push(q.array.buffer); } return o; };
const open = o => { if (!o?.$g) return o; const g = new THREE.BufferGeometry(); for (const k in o.a) g.setAttribute(k, new THREE.BufferAttribute(...o.a[k])); if (o.i) g.setIndex(new THREE.BufferAttribute(o.i, 1)); g.userData = o.u || {}; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(o.s[0], o.s[1], o.s[2]), o.s[3]); return g; };
const each = (r, f) => { const o = { ...r }; for (const k in o) o[k] = f(o[k]); if (o.sectors) o.sectors = o.sectors.map(s => ({ ...s, g: f(s.g) })); if (o.lods) o.lods = o.lods.map(f); return o; };

// côté fil à part
export function forgeWorker(scope) { scope.onmessage = e => { const { id, kind, args } = e.data; try { const tr = [], r = each(JOBS[kind](args), g => pack(g, tr)); scope.postMessage({ id, r }, [...new Set(tr)]); } catch (x) { scope.postMessage({ id, err: String(x?.stack || x).slice(0, 300) }); } }; }

export class Forge {
  // src : texte du programme, pour le rejouer dans le fil à part
  constructor(src) { this.n = 0; this.wait = new Map(); this.w = null; if (src && typeof Worker !== 'undefined') try { this.url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); this.w = new Worker(this.url); this.w.onmessage = e => { const q = this.wait.get(e.data.id); if (!q) return; this.wait.delete(e.data.id); clearTimeout(q.t); if (e.data.err) this.local(q, e.data.err); else q.ok(each(e.data.r, open)); }; this.w.onerror = e => { e.preventDefault?.(); this.fall(); }; } catch { this.w = null; } }
  // le fil à part ne répond pas : on reprend tout ici
  fall() { this.w?.terminate(); this.w = null; const L = [...this.wait.values()]; this.wait.clear(); for (const q of L) { clearTimeout(q.t); this.local(q); } }
  local(q, why) { this.note = why || this.note; setTimeout(() => { try { q.ok(JOBS[q.kind](q.args)); } catch (e) { q.ko(e); } }, 60); }
  ask(kind, args) { return new Promise((ok, ko) => { const q = { kind, args, ok, ko }; if (!this.w) { this.local(q); return; } const id = ++this.n; this.wait.set(id, q); q.t = setTimeout(() => { if (this.wait.has(id)) this.fall(); }, 20000); try { this.w.postMessage({ id, kind, args }); } catch { this.wait.delete(id); clearTimeout(q.t); this.local(q); } }); }
  dispose() { this.w?.terminate(); this.w = null; if (this.url) URL.revokeObjectURL(this.url); for (const q of this.wait.values()) clearTimeout(q.t); this.wait.clear(); }
}
