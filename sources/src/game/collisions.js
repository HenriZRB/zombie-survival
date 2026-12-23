// Obstacles simples rangés dans une grille : cylindres et boîtes orientées. Capsule du joueur, sol, rayon de caméra.
const C = 8;
export class Colliders {
  constructor(map) { this.map = map; this.grid = new Map(); this.sets = new Map(); this.stamp = 0; this.count = 0; this.brN = 0; this.ghost = false; }
  static cyl(x, z, r, y0, y1, mat = 0) { return { b: 0, x, z, r, y0, y1, R: r, mat, st: 0 }; }
  static box(x, z, hx, hz, yaw, y0, y1, mat = 0) { return { b: 1, x, z, hx, hz, c: Math.cos(yaw), s: Math.sin(yaw), y0, y1, R: Math.hypot(hx, hz), mat, st: 0 }; }
  add(set, list) {
    const cells = []; for (const o of list) {
      const i0 = Math.floor((o.x - o.R) / C), i1 = Math.floor((o.x + o.R) / C), j0 = Math.floor((o.z - o.R) / C), j1 = Math.floor((o.z + o.R) / C);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = (j + 512) * 1024 + i + 512; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(o); cells.push(k, o); }
    }
    this.remove(set); this.sets.set(set, cells); this.count += list.length; for (const o of list) if (o.br) this.brN++;
  }
  remove(set) { const c = this.sets.get(set); if (!c) return; const st = ++this.stamp; for (let i = 0; i < c.length; i += 2) { const o = c[i + 1]; if (o.br && o.st !== st) { o.st = st; this.brN--; } const a = this.grid.get(c[i]); if (!a) continue; const k = a.indexOf(c[i + 1]); if (k >= 0) { a[k] = a[a.length - 1]; a.pop(); } if (!a.length) this.grid.delete(c[i]); } this.sets.delete(set); }
  near(x, z, r, fn) { const st = ++this.stamp, i0 = Math.floor((x - r) / C), i1 = Math.floor((x + r) / C), j0 = Math.floor((z - r) / C), j1 = Math.floor((z + r) / C); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = this.grid.get((j + 512) * 1024 + i + 512); if (a) for (let q = 0; q < a.length; q++) { const o = a[q]; if (o.st !== st && !(this.ghost && o.br)) { o.st = st; fn(o); } } } }

  // pousse le cercle hors des obstacles ; p : { x, z }
  push(p, r, y0, y1, step) {
    let hit = null;
    for (let it = 0; it < 3; it++) {
      let moved = false;
      this.near(p.x, p.z, r + 0.05, o => {
        if (o.y1 <= y0 + step || o.y0 >= y1) return; const dx = p.x - o.x, dz = p.z - o.z;
        if (!o.b) { const d2 = dx * dx + dz * dz, R = o.r + r; if (d2 < R * R) { const d = Math.sqrt(d2) || 1e-4; p.x = o.x + dx / d * R; p.z = o.z + dz / d * R; moved = true; hit = o; } return; }
        const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, cx = Math.max(-o.hx, Math.min(o.hx, lx)), cz = Math.max(-o.hz, Math.min(o.hz, lz)); let ex = lx - cx, ez = lz - cz, d2 = ex * ex + ez * ez;
        if (d2 >= r * r) return; let nx, nz;
        if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (r - d) / d; nx = ex * k; nz = ez * k; } else { const px = o.hx - Math.abs(lx), pz = o.hz - Math.abs(lz); if (px < pz) { nx = (lx < 0 ? -1 : 1) * (px + r); nz = 0; } else { nx = 0; nz = (lz < 0 ? -1 : 1) * (pz + r); } }
        p.x += nx * o.c + nz * o.s; p.z += -nx * o.s + nz * o.c; moved = true; hit = o;
      });
      if (!moved) break;
    }
    return hit;
  }
  // altitude du sol praticable sous (x, z) : terrain ou dessus d'obstacle atteignable
  ground(x, z, feet, step, m = 0.1) {
    let g = this.map.height(x, z), o0 = null;
    this.near(x, z, 0.3, o => { if (o.y1 > feet + step || o.y1 <= g) return; const dx = x - o.x, dz = z - o.z; if (!o.b) { const q = o.r + m * 0.5; if (dx * dx + dz * dz < q * q) { g = o.y1; o0 = o; } return; } const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; if (Math.abs(lx) < o.hx + m && Math.abs(lz) < o.hz + m) { g = o.y1; o0 = o; } });
    this.last = o0; return g;
  }
  ceiling(x, z, feet, r) { let c = 1e9; this.near(x, z, r, o => { if (o.y0 < feet + 0.9 || o.y0 > c) return; const dx = x - o.x, dz = z - o.z; if (!o.b) { if (dx * dx + dz * dz < (o.r + r * 0.6) ** 2) c = o.y0; return; } const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; if (Math.abs(lx) < o.hx + r * 0.6 && Math.abs(lz) < o.hz + r * 0.6) c = o.y0; }); return c; }
  // y a-t-il quelque chose de cassable tout près ?
  frail(x, z, r, y) { if (!this.brN) return false; let k = false; this.near(x, z, r, o => { if (!o.br || k || o.y1 < y + 0.3 || o.y0 > y + 1.5) return; const dx = x - o.x, dz = z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; if (Math.abs(lx) < o.hx + r && Math.abs(lz) < o.hz + r) k = true; }); return k; }
  // premier obstacle cassable entre deux points, avec l'endroit où on le touche
  weak(ax, ay, az, bx, bz, out) { if (!this.brN) return null; let t = 1.001, b = null; const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); this.near((ax + bx) / 2, (az + bz) / 2, L / 2 + 0.4, o => { if (!o.br || o.y1 < ay + 0.3 || o.y0 > ay + 1.5) return; const x = ax - o.x, z = az - o.z, lx = x * o.c - z * o.s, lz = x * o.s + z * o.c, ex = dx * o.c - dz * o.s, ez = dx * o.s + dz * o.c; let t0 = 0, t1 = t; for (const [p, d, h] of [[lx, ex, o.hx + 0.16], [lz, ez, o.hz + 0.02]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p) > h) return; continue; } let u = (-h - p) / d, v = (h - p) / d; if (u > v) [u, v] = [v, u]; if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 >= t1) return; } t = t0; b = o; }); if (!b) return null; out.x = ax + dx * Math.min(1, t); out.z = az + dz * Math.min(1, t); return b; }
  // distance libre le long d'un segment pour une sphère de rayon r (caméra)
  sweep(ax, ay, az, bx, by, bz, r, minThin = 0) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1e-6; let t = 1;
    const n = Math.max(6, Math.ceil(L / 0.3)); for (let i = 1; i <= n; i++) { const k = i / n; if (ay + dy * k < this.map.height(ax + dx * k, az + dz * k) + r) { let lo = (i - 1) / n, hi = k; for (let q = 0; q < 6; q++) { const m = (lo + hi) / 2; ay + dy * m < this.map.height(ax + dx * m, az + dz * m) + r ? hi = m : lo = m; } t = lo; break; } }
    this.near((ax + bx) / 2, (az + bz) / 2, L / 2 + r + 0.5, o => {
      if (Math.max(ay, by) + r < o.y0 || Math.min(ay, by) - r > o.y1) return; if (!o.b && o.r < minThin) return; let t0 = 0, t1 = t; const slab = (p, d, lo, hi) => { if (Math.abs(d) < 1e-9) return p > lo && p < hi; let a = (lo - p) / d, b = (hi - p) / d; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; return t0 < t1; };
      if (!slab(ay, dy, o.y0 - r, o.y1 + r)) return;
      if (o.b) { const x = ax - o.x, z = az - o.z, lx = x * o.c - z * o.s, lz = x * o.s + z * o.c, ex = dx * o.c - dz * o.s, ez = dx * o.s + dz * o.c; if (Math.abs(lx) < o.hx + r * 0.5 && Math.abs(lz) < o.hz + r * 0.5 && ay > o.y0 && ay < o.y1) return; if (!slab(lx, ex, -o.hx - r, o.hx + r) || !slab(lz, ez, -o.hz - r, o.hz + r)) return; if (t0 < t) t = t0; }
      else { const x = ax - o.x, z = az - o.z, R = o.r + r, a = dx * dx + dz * dz, b = x * dx + z * dz, c = x * x + z * z - R * R; if (c < 0) return; const D = b * b - a * c; if (D <= 0 || a < 1e-9) return; const q = (-b - Math.sqrt(D)) / a; if (q > t0 - 1e-6 && q < t1 && q < t) t = Math.max(0, q); }
    });
    return Math.max(0, t) * L;
  }
}
