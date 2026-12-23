// Lancer de rayon précis : relief, eau, troncs, et triangles réels des objets (voitures, rochers, ponts, coffres...).
import * as THREE from 'three';
import { treeOf } from './bvh.js';
const Q = new THREE.Quaternion(), A = new THREE.Vector3(), D = new THREE.Vector3();
const SOLID = { Vehicles: 2, Bridges: 3, Rocks: 0, Roadside: 2, Signs: 2, Chests: 1, Defenses: 1 };

export class Caster {
  constructor(world) { this.w = world; this.map = world.map; this.res = { t: 0, p: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0), kind: null, mat: 0, layer: 0, back: false, thin: false, B: null, tri: -1 }; }
  // o : origine, d : direction unitaire ; renvoie { t, p, n, kind, mat, layer } ou null
  cast(o, d, max, skipWater) {
    const M = this.map, R = this.res; let best = max, kind = null, mat = 0, layer = 0; const n = R.n; n.set(0, 1, 0); R.back = R.thin = false; R.B = null; R.tri = -1;
    // relief et eau
    let t = 0, st = 0.5, last = 0; while (t < best) { t = Math.min(best, t + st); const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (Math.abs(x) > 1530 || Math.abs(z) > 1530) { best = Math.min(best, t); break; } if (y > 185 && d.y >= 0) break; const wl = skipWater ? -999 : M.waterLevel(x, z), h = M.height(x, z), wet = wl > h && y < wl; if (y < h || wet) { let lo = last, hi = t; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2, X = o.x + d.x * m, Yy = o.y + d.y * m, Zz = o.z + d.z * m; (Yy < M.height(X, Zz) || (wet && Yy < wl)) ? hi = m : lo = m; } best = hi; const X = o.x + d.x * hi, Zz = o.z + d.z * hi; if (wet && o.y + d.y * hi > M.height(X, Zz) + 0.02) { kind = 'water'; n.set(0, 1, 0); } else { kind = 'ground'; M.normal(X, Zz, n, 0.5); n.normalize(); } break; } last = t; st = Math.min(2.2, 0.35 + Math.abs(y - h) * 0.4); }
    // troncs et poteaux
    const C = this.w.colliders; for (let s = 0; s < best; s += 7) { const m = Math.min(best, s + 3.5); C.near(o.x + d.x * m, o.z + d.z * m, 4.2, q => { if (q.b || q.mat !== 1) return; const x = o.x - q.x, z = o.z - q.z, a = d.x * d.x + d.z * d.z; if (a < 1e-8) return; const b = x * d.x + z * d.z, c = x * x + z * z - q.r * q.r * 0.80, D2 = b * b - a * c; if (D2 <= 0) return; const u = (-b - Math.sqrt(D2)) / a; if (u <= 0.01 || u >= best) return; const y = o.y + d.y * u; if (y < q.y0 || y > q.y1) return; best = u; kind = 'wood'; mat = 1; n.set((x + d.x * u), 0, (z + d.z * u)).normalize(); }); }
    // objets : sphère englobante puis triangles
    const W = this.w; for (const k in W.types) { const T = W.types[k], mo = W.models[k]; if (!mo) continue; const cat = k.endsWith('_lid') ? 'Chests' : mo.cat; if (!(cat in SOLID) || k.startsWith('it_')) continue; const g = mo.lods[0]; const rb = (g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere)), rad = rb.radius + rb.center.length();
      for (const c of T.chunks.values()) { const cx = c.x - o.x, cz = c.z - o.z, tm = Math.max(0, Math.min(best, cx * d.x + cz * d.z)), ex = cx - d.x * tm, ez = cz - d.z * tm, lim = (c.a.length > 8 ? 72 : 0.5) + rad * 1.2; if (ex * ex + ez * ez > lim * lim) continue; const a = c.a; for (let i = 0; i < a.length; i += 8) { const s = a[i + 3], r = rad * s; const px = a[i] - o.x, py = a[i + 1] - o.y, pz = a[i + 2] - o.z, u = px * d.x + py * d.y + pz * d.z; if (u < -r || u > best + r) continue; const q = px * px + py * py + pz * pz - u * u; if (q > r * r) continue; Q.set(-a[i + 4], -a[i + 5], -a[i + 6], a[i + 7]); A.set(-px, -py, -pz).applyQuaternion(Q).divideScalar(s); const oo = A.clone(); D.copy(d).applyQuaternion(Q); const bt = treeOf(g), h = bt.cast(oo.x, oo.y, oo.z, D.x, D.y, D.z, best / s); if (h >= 0) { best = bt.t * s; kind = cat === 'Rocks' ? 'stone' : cat === 'Bridges' ? 'stone' : 'prop'; layer = bt.layer(h); mat = SOLID[cat]; R.back = bt.back(h, D.x, D.y, D.z); R.thin = cat === 'Vehicles' || cat === 'Signs' || cat === 'Roadside'; R.B = null; Q.conjugate(); bt.normal(h, n).applyQuaternion(Q); if (n.dot(d) > 0) n.negate(); } } } }
    // maisons, meubles, vitres, décor des rues
    const H = W.town?.cast(o, d, best); if (H) { best = H.t; kind = H.glass ? 'glass' : 'prop'; layer = H.layer; mat = 0; n.copy(H.n); R.back = H.back; R.thin = false; R.B = H.B; R.tri = H.pane; }
    // ce que le joueur a bâti
    const Z = W.sites?.cast(o, d, best); if (Z) { best = Z.t; kind = 'prop'; layer = Z.layer; mat = 1; n.copy(Z.n); R.back = Z.back; R.thin = false; R.B = null; R.tri = -1; R.S = Z; } else R.S = null;
    if (!kind) return null; R.t = best; R.kind = kind; R.mat = mat; R.layer = layer; R.p.copy(o).addScaledVector(d, best); return R;
  }
}
