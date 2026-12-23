// Les maisons : pièces explorées, achat, nettoyage (planches, débris, vitres), lumière qui rentre, réserve, lit, revenus.
import * as THREE from 'three';
import { HOME_TYPES, homePrice, LOOT, TRASH_NAME, FURN_NAME } from '../data/homes.js';
import { zoneAt } from '../data/zones.js';
import { ITEMS, sizeOf, FREE } from '../data/items.js';
import { PT } from '../render/particles.js';
import { L as LAYER } from '../render/library.js';
import { PARTS } from '../models/parts.js';
import { exits, levels, levelAt, levelName } from '../ui/minimap.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a = 0, b = 1) => a + (b - a) * Math.random(), CODE = { boards: 'b', trash: 't', furn: 'f' }, BEDS = new Set(['lit', 'matelas']), FIRES = new Set(['cuisiniere', 'poele', 'cheminee']);
export class Homes {
  constructor(g) {
    this.g = g; this.T = g.world.town; this.ver = 1; this.o = { main: null, list: {} }; this.room = null; this.anim = []; this.byId = new Map();
    for (const B of this.T.houses) { this.byId.set(B.b.id, B); this.index(B); }
    // les bâtiments arrivent et repartent selon la distance : on leur rend chaque fois ce que le joueur y a changé
    this.T.extraOf = B => { const h = this.h(B); return h?.own && h.x ? h.x : null; }; this.T.onSleep = B => { if (this.h(B)?.s) this.note(B); }; this.T.onFur = B => this.refur(B); this.T.onLive = B => { if (this.h(B)?.own) this.T.own(B); this.index(B); this.apply(B); if (this.h(B)?.s) this.note(B); this.ver++; };
  }
  // ce qu'on sait d'une maison explorée, même quand elle n'est plus construite
  note(B) { const h = this.hh(B); if (B.live) h.m = [Math.round(B.area), B.rooms.length, levels(B).length, B.items.some(i => BEDS.has(i.id)) ? 1 : 0, Math.round(this.clean(B) * 1000) / 1000, this.left(B)]; }
  // meubles revenus : ceux qui ont été enlevés le restent
  refur(B) { for (const it of B.items) if (it.off) it.R.forEach(([j, i0, i1], q) => { if (j !== 2) return; const I = B.fur.geometry.index; if (!it.was) it.was = []; it.was[q] = I.array.slice(i0, i1); I.array.fill(I.array[i0], i0, i1); }); if (B.lit) for (const R of B.rooms) this.light(B, R.i); }
  index(B) { const n = {}; B.key = new Map(); B.items.forEach((it, i) => { it.i = i; it.k = CODE[it.kind] + (n[it.kind] = (n[it.kind] ?? -1) + 1); B.key.set(it.k, it); }); B.area = B.rooms.reduce((s, r) => s + (r.x1 - r.x0) * (r.z1 - r.z0), 0); }
  get main() { return this.o.main; }
  h(B) { return this.o.list[B.b.id]; }
  hh(B) { return this.o.list[B.b.id] || (this.o.list[B.b.id] = { s: 0 }); }
  seen(B) { return this.h(B)?.s || 0; }
  state(B) { const h = this.h(B); return !h ? 0 : h.own ? 2 : h.s ? 1 : 0; }
  owned() { return this.T.houses.filter(B => this.state(B) === 2); }
  bump() { this.ver++; }
  // ---------------------------------------------------------------- partie chargée
  load(o) {
    this.o = o && o.list ? o : { main: null, list: {} }; this.anim.length = 0; this.room = null; for (const B of this.T.houses) { if (!B.out) { const h = this.h(B), x = h?.own && h.x ? h.x : null; if (h?.own) this.T.own(B); else this.T.disown(B); if (B.live && JSON.stringify(B.extra || null) !== JSON.stringify(x)) B.stale = true; if (B.live) { for (const it of B.items) it.off = false; this.apply(B); } else { B.age = this.wish(B); this.age(B); } continue; } const h = this.h(B), x = h?.own && h.x ? h.x : null; if (JSON.stringify(B.extra || null) !== JSON.stringify(x)) { this.T.make(B, x); this.index(B); } else { for (const it of B.items) this.set(B, it, false); for (const R of B.rooms) for (const L of R.L) L.v = undefined; } if (h?.own) this.T.own(B); else this.T.disown(B); this.apply(B); } this.bump(); if (!this.o.list[this.o.main]?.own) this.o.main = this.owned()[0]?.b.id || null;
  }
  // remet une maison dans l'état gardé : éléments enlevés, vitres, couleurs, lumière
  apply(B) { const h = this.h(B); if (B.pt0) { for (const n in B.pt0) this.tint(B, n, null); } if (h?.own) { for (const k of h.c || []) { const it = B.key.get(k); if (it) { this.set(B, it, true); this.open(B, it, 1); } } if (B.glass) for (const i of h.w || []) if (B.wins[i]) this.T.mend(B, B.wins[i]); for (const n in h.pt || {}) this.tint(B, n, h.pt[n]); } if (B.lit || h?.own) for (const R of B.rooms) this.light(B, R.i); B.lit = !!h?.own; B.age = this.wish(B); this.age(B); }
  // ---------------------------------------------------------------- peinture : f = [matière ou rien, r, v, b], rien pour l'origine
  tint(B, n, f) {
    B.pt0 = B.pt0 || {}; const M = [B.out, B.inn, B.far], first = !B.pt0[n]; if (first) B.pt0[n] = []; const keep = B.pt0[n]; let q = 0; for (const m of M) for (const t of m?.geometry.userData.tags || []) { if (t.n !== n) continue; const A = m.geometry.attributes, C = A.aC.array, L = A.aM.array; if (first) keep.push([C.slice(t.v0 * 4, t.v1 * 4), L.slice(t.v0 * 4, t.v1 * 4)]); const [c0, l0] = keep[q++]; for (let v = t.v0; v < t.v1; v++) { const i = v * 4, j = (v - t.v0) * 4; if (!f) { C[i] = c0[j]; C[i + 1] = c0[j + 1]; C[i + 2] = c0[j + 2]; L[i] = l0[j]; } else { C[i] = f[1] * 255; C[i + 1] = f[2] * 255; C[i + 2] = f[3] * 255; L[i] = f[0] ? LAYER[f[0]] : l0[j] === LAYER.papier_peint || l0[j] === LAYER.brique || l0[j] === LAYER.pierre ? (n[0] === 'f' || n === 'xr' ? l0[j] : LAYER.crepi) : l0[j]; } } A.aC.needsUpdate = A.aM.needsUpdate = true; } if (!f) delete B.pt0[n];
  }
  paint(B, n, f) { const h = this.hh(B); if (!h.pt) h.pt = {}; if (f) h.pt[n] = f.map(v => typeof v === 'number' ? Math.round(v * 100) / 100 : v); else delete h.pt[n]; this.tint(B, n, null); if (f) this.tint(B, n, f); }
  // ---------------------------------------------------------------- surélever : m = matière du nouvel étage, null pour l'enlever ; flat = toit plat ou non
  remake(B, x) { const h = this.hh(B); if (x && !x.up && !x.flat) x = null; h.x = x || undefined; B.pt0 = null; this.T.make(B, x); this.index(B); this.apply(B); this.note(B); B.B = null; this.g.world.sites?.frames.delete(B.b.id); this.g.world.sites?.reframe(B); this.g.world.changed = true; this.bump(); }
  canRaise(B) { return B.raise; }
  storeys(B) { return this.h(B)?.x?.up || 0; }
  // montre ou cache un élément : ses triangles, ses collisions, et ce qui est posé dessus
  set(B, it, off) {
    if (!!it.off === off) return; it.off = off; const M = [B.out, B.inn, B.fur]; it.R.forEach(([j, i0, i1], q) => { const I = M[j]?.geometry.index; if (!I) return; if (off) { if (!it.was) it.was = []; if (!it.was[q]) it.was[q] = I.array.slice(i0, i1); I.array.fill(I.array[i0], i0, i1); } else if (it.was?.[q]) I.array.set(it.was[q], i0); I.addUpdateRange(i0, i1 - i0); I.needsUpdate = true; });
    for (let i = it.c[0]; i < it.c[1]; i++) { const o = B.cols[i]; if (!o) continue; if (off) { if (!o.on) o.on = [o.y0, o.y1]; o.y0 = o.y1 = -1e6; } else if (o.on) [o.y0, o.y1] = o.on; } if (it.kind === 'furn') for (const q of B.items) if (q.up === it.i) this.set(B, q, off);
  }
  // une planche sur n en moins
  part(B, it, k, n) { const M = [B.out, B.inn, B.fur]; it.R.forEach(([j, i0, i1], q) => { const I = M[j]?.geometry.index; if (!I) return; const s = (i1 - i0) / n; if (!it.was) it.was = []; if (!it.was[q]) it.was[q] = I.array.slice(i0, i1); const a = i0 + Math.round(s * k); I.array.fill(I.array[i0], a, a + Math.round(s)); I.addUpdateRange(a, Math.round(s)); I.needsUpdate = true; }); }
  // ---------------------------------------------------------------- lumière : les planches enlevées laissent entrer le jour
  open(B, it, u) { if (it.kind !== 'boards') return; for (const R of B.rooms) for (const L of R.L) if (L.h && L.h.wi === it.w) L.v = 0.30 + 0.65 * u; }
  lit(R, x, y, z, nx, ny, nz, now) { let e = R.base; for (const s of R.L) { const dx = s.x - x, dy = s.y - y, dz = s.z - z, d2 = dx * dx + dy * dy + dz * dz + 1e-3, d = Math.sqrt(d2), c2 = -(s.nx * dx + s.nz * dz + (s.ny || 0) * dy) / d; if (c2 <= 0) continue; e += (now ? s.v ?? s.k : s.k) * s.A * Math.max(0.10, (nx * dx + ny * dy + nz * dz) / d * 0.80 + 0.20) * c2 / (d2 + 0.70) * 2.5; } return Math.min(0.95, e); }
  shadeAt(B, R, x, z, now) { let o = 1; for (const it of B.items) { if (it.kind !== 'furn' || !it.b || it.up >= 0 || it.b[2] < 0.05 || (now && it.off) || Math.abs(it.y - R.y) > 0.5) continue; const c = Math.abs(Math.cos(it.yaw)), s = Math.abs(Math.sin(it.yaw)), hx = it.b[0] * c + it.b[1] * s, hz = it.b[0] * s + it.b[1] * c, d = Math.hypot(Math.max(Math.abs(x - it.x) - hx, 0), Math.max(Math.abs(z - it.z) - hz, 0)); if (d < 0.35) o *= 0.5 + 0.5 * d / 0.35; } return o; }
  light(B, ri) {
    const R = B.rooms[ri], C = B.vr || (B.vr = {}), key = m => ri + m; for (const [n, m] of [['i', B.inn], ['f', B.fur]]) {
      if (!m) continue; const G = m.geometry.attributes, P = G.position.array, A = G.aM.array, N = G.normal.array; let q = C[key(n)]; if (!q) { const l = []; for (let i = 0; i < P.length / 3; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (x > R.x0 - 0.03 && x < R.x1 + 0.03 && z > R.z0 - 0.03 && z < R.z1 + 0.03 && y > R.y - 0.05 && y < R.y + R.h + 0.03) l.push(i); } q = C[key(n)] = { v: new Uint32Array(l), a: new Uint8Array(l.length), f: new Float32Array(l.length) }; l.forEach((i, k) => { const ny = N[i * 4 + 1] / 127, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; q.a[k] = A[i * 4 + 3]; q.f[k] = this.lit(R, x, y, z, N[i * 4] / 127, ny, N[i * 4 + 2] / 127) * (ny > 0.9 && y < R.y + 0.02 && n === 'i' ? this.shadeAt(B, R, x, z) : 1); }); }
      for (let k = 0; k < q.v.length; k++) { const i = q.v[k], ny = N[i * 4 + 1] / 127, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], f = this.lit(R, x, y, z, N[i * 4] / 127, ny, N[i * 4 + 2] / 127, true) * (ny > 0.9 && y < R.y + 0.02 && n === 'i' ? this.shadeAt(B, R, x, z, true) : 1); A[i * 4 + 3] = Math.min(255, q.a[k] * f / Math.max(0.02, q.f[k])); } G.aM.needsUpdate = true;
    }
  }
  // ---------------------------------------------------------------- propreté
  clean(B) { if (!B.live) return this.h(B)?.m?.[4] ?? 1; let n = 0, d = 0; for (const it of B.items) if (it.kind !== 'furn') { n++; if (it.off) d++; } return n ? d / n : 1; }
  left(B) { if (!B.live) return this.h(B)?.m?.[5] ?? 0; let n = 0; for (const it of B.items) if (it.kind !== 'furn' && !it.off) n++; return n; }
  wish(B) { if (this.state(B) !== 2) return 1; const c = this.clean(B); return c >= 1 ? 0 : 1 - 0.72 * c; }
  age(B) { if (B.mO) B.mO.uniforms.uAge.value = B.mI.uniforms.uAge.value = B.age; }
  // ---------------------------------------------------------------- fiche et achat
  info(B) {
    if (!B.live && !this.h(B)?.m && this.state(B)) this.T.ensure(B);
    const M = this.h(B)?.m || [0, 0, 1, 0], t = HOME_TYPES[B.b.type], z = zoneAt(B.X, B.Z), L = B.live ? levels(B).length : M[2], p = this.g.p || this.g.body, st = this.state(B), bed = B.live ? B.items.some(i => BEDS.has(i.id) && !i.off) : M[3], D = Math.hypot(B.X - p.x, B.Z - p.z), plus = [...t.plus]; if (bed) plus.push('Bed to sleep in'); plus.push(`Storage for ${t.stash}`); let n = 0; for (let i = 0; i < (B.live ? B.rooms.length : M[1]); i++) if ((this.seen(B) >> i) & 1) n++;
    return { id: B.b.id, name: B.b.name, kind: t.kind, price: homePrice(B.b), area: B.live ? Math.round(B.area) : M[0], rooms: B.live ? B.rooms.length : M[1], seen: n, floors: L, where: z ? z.name : 'Rotfield', dist: Math.round(D), plus, st, main: this.o.main === B.b.id, clean: this.clean(B), left: this.left(B), day: t.day };
  }
  buy(B) { const G = this.g, c = homePrice(B.b); if (this.state(B) !== 1 || !G.bag.pay({ tags: c })) return false; this.T.ensure(B); const h = this.hh(B); h.own = G.day; h.d = G.day; if (!this.o.main) this.o.main = B.b.id; this.T.own(B); B.age = this.wish(B); this.age(B); B.lit = true; this.bump(); return true; }
  setMain(B) { if (this.state(B) === 2) { this.o.main = B.b.id; this.bump(); } }
  // à l'intérieur, près de la porte d'entrée : [x, y, z, yaw]
  spot(B) { this.T.ensure(B); const e = exits(B)[0] || [0, 0, 0, 1], q = B.b.type === 'eglise' ? 2.6 : 1.15, lx = e[0] - e[2] * q, lz = e[1] - e[3] * q; return [B.X + lx * B.c + lz * B.s, B.Y + 0.05, B.Z - lx * B.s + lz * B.c, Math.atan2(-(e[2] * B.c + e[3] * B.s), -(-e[2] * B.s + e[3] * B.c))]; }
  local(B, x, z) { const dx = x - B.X, dz = z - B.Z; return [dx * B.c - dz * B.s, dx * B.s + dz * B.c]; }
  world(B, x, y, z) { return V(B.X + x * B.c + z * B.s, B.Y + y, B.Z - x * B.s + z * B.c); }
  // maison où l'on est, ou dont on touche les murs
  around(p) { if (this.T.room) return this.T.near; for (const B of this.T.houses) { const [x, z] = this.local(B, p.x, p.z); if (Math.abs(x) < B.W / 2 + 1.7 && Math.abs(z) < B.P / 2 + 1.7) return B; } return null; }
  // ---------------------------------------------------------------- ce qu'on peut faire ici : { k, act, j }
  near(p, fx, fz) {
    const B = this.around(p), G = this.g; if (!B || this.state(B) !== 2) return null; const [x, z] = this.local(B, p.x, p.z), lx = fx * B.c - fz * B.s, lz = fx * B.s + fz * B.c, y = p.y - B.Y; let b = null, bs = 1.9;
    const test = (X, Z, Y0, Y1, r, o, w = 0) => { if (y < Y0 || y > Y1) return; const dx = X - x, dz = Z - z, d = Math.hypot(dx, dz), f = d > 0.05 ? (dx * lx + dz * lz) / d : 1; if (d > r || (d > 0.55 && f < 0.15)) return; const s = d * (1.35 - 0.45 * f) + w; if (s < bs) { bs = s; b = { ...o, B, d }; } };
    for (const it of B.items) { if (it.off) continue;
      if (it.kind === 'boards') { const w = B.wins[it.w], sd = (it.ax === 'x' ? z - w.pos : x - w.pos) > 0 ? 1 : -1; test(it.x, it.z, it.y - 2.1, it.y + 0.4, 2.15, { j: 'boards', it, sd }, -0.35); }
      else if (it.kind === 'trash') it.id === 'toile' ? test(it.x + Math.sin(it.yaw + Math.PI / 4) * 0.3, it.z + Math.cos(it.yaw + Math.PI / 4) * 0.3, it.y - 3, it.y - 1.6, 1.6, { j: 'web', it }, 0.25) : test(it.x, it.z, it.y - 0.6, it.y + 0.7, 1.7, { j: 'trash', it });
      else if (it.b && (BEDS.has(it.id) || FIRES.has(it.id))) { const c = Math.cos(it.yaw), s = Math.sin(it.yaw), dx = x - it.x, dz = z - it.z, u = Math.max(-it.b[0], Math.min(it.b[0], dx * c - dz * s)), v = Math.max(-it.b[1], Math.min(it.b[1], dx * s + dz * c)), X = it.x + u * c + v * s, Z = it.z - u * s + v * c; if (BEDS.has(it.id)) test(X, Z, it.y - 0.5, it.y + 1, 1.2, { j: 'sleep', it }, 0.15); else if (G.bag.count('viande') > 0) test(X, Z, it.y - 0.5, it.y + 1, 1.3, { j: 'cook', it }, 0.1); } }
    for (const c of G.world.loot.chests) if (c.id.startsWith('rf-' + B.b.id + '-') && G.world.loot.state[c.id]) { const [X, Z] = this.local(B, c.x, c.z); test(X, Z, c.y - B.Y - 0.6, c.y - B.Y + 1, 1.8, { j: 'stash', c }, 0.1); }
    if (!b || bs > 1.2) B.wins.forEach((w, i) => { if (w.boards && !B.items.find(q => q.kind === 'boards' && q.w === i)?.off) return; const X = w.ax === 'x' ? w.a : w.pos, Z = w.ax === 'x' ? w.pos : w.a, dx = X - x, dz = Z - z; if (dx * dx + dz * dz > 2.6 || !this.T.brokenWin(B, w)) return; test(X, Z, (w.y0 + w.y1) / 2 - 2.1, (w.y0 + w.y1) / 2 + 0.4, 1.5, { j: 'window', w, wi: i, sd: (w.ax === 'x' ? z - w.pos : x - w.pos) > 0 ? 1 : -1 }, 0.5); });
    if (!b) return null; const n = G.bag.count('viande'); b.act = b.j === 'boards' ? ['Remove', 'Planks', 'hammer'] : b.j === 'web' ? ['Clear', 'Cobweb', 'broom'] : b.j === 'trash' ? ['Clean up', TRASH_NAME[b.it.id] || 'Trash', 'broom'] : b.j === 'window' ? ['Fix', G.bag.count('verre') < 2 ? 'Window: 2 Glass' : 'Window', 'pane'] : b.j === 'sleep' ? G.hour > 6 && G.hour < 18 ? ['Rest', 'Until nightfall', 'bed'] : ['Sleep', 'Until morning', 'bed'] : b.j === 'cook' ? ['Cook', n > 1 ? `${Math.min(n, 5)} Raw Meat` : 'Raw Meat', 'flame'] : ['Open', 'Home storage', 'stash']; return b;
  }
  // point visé par les mains, distance, durée, posture
  plan(b) {
    const B = b.B, G = this.g; if (b.j === 'boards' || b.j === 'window') { const w = b.w || B.wins[b.it.w], off = b.sd * (w.t / 2 + 0.02), y = Math.min((w.y0 + w.y1) / 2, w.y0 + 0.75), P = w.ax === 'x' ? this.world(B, w.a, y, w.pos + off) : this.world(B, w.pos + off, y, w.a), n = b.it ? B.wins[b.it.w].boards : 0; return { at: P, d: 0.58, T: b.j === 'boards' ? 0.62 * n + 0.15 : 1.7, pose: 'pull', n, w: w.w * 0.32 }; }
    if (b.j === 'web') { const a = b.it.yaw + Math.PI / 4; return { at: this.world(B, b.it.x + Math.sin(a) * 0.34, b.it.y - 0.42, b.it.z + Math.cos(a) * 0.34), d: 0.5, T: 0.75, pose: 'reach' }; } if (b.j === 'trash') return { at: this.world(B, b.it.x, b.it.y, b.it.z), d: 0.55, T: 1.2, pose: 'sweep' };
    const q = b.it, d = Math.max(q.b[1], 0.3) + 0.42; return { at: this.world(B, q.x, q.y + Math.min(0.95, q.b[2]), q.z), d, T: 1.4 + 0.25 * Math.min(5, G.bag.count('viande')), pose: 'pull', w: 0.18 };
  }
  // gestes au fil du travail : une planche après l'autre
  tick(w, dt) {
    const b = w.b, G = this.g; if (b.j === 'boards') { const n = w.pl.n, k = Math.min(n, Math.floor(w.t / 0.62)); while ((w.k2 || 0) < k) { const i = w.k2 = (w.k2 || 0) + 1, it = b.it; this.part(b.B, it, i - 1, n); this.open(b.B, it, i / n); this.relit = [b.B, it, i / n]; G.snd.chop?.(0.8, 1); G.snd.crash?.(0.25, 3); const P = w.pl.at, o = this.dir(b); this.puff(P.x + o.x * 0.1, P.y + rnd(-0.3, 0.3), P.z + o.z * 0.1, 5, 0.3); for (let q = 0; q < 6; q++) G.cbt.pt.add({ k: PT.chip, p: V(P.x + rnd(-0.3, 0.3), P.y + rnd(-0.3, 0.3), P.z + rnd(-0.3, 0.3)), v: V(-o.x * rnd(0.5, 2) + rnd(-0.6, 0.6), rnd(0.6, 2.2), -o.z * rnd(0.5, 2) + rnd(-0.6, 0.6)), s: rnd(0.008, 0.022), e: 0.01, T: rnd(0.6, 1.1), g: 9, c: [0.42, 0.31, 0.20], vr: rnd(-9, 9), b: 0.2 }); this.give('bois', 1 + (Math.random() < 0.6 ? 1 : 0), P, i * 0.02); if (it.r >= 0) this.lightSoon(b.B, it.r); } }
    else if (b.j === 'trash' && (w.pt = (w.pt || 0) - dt) <= 0) { w.pt = 0.16; const P = w.pl.at; this.puff(P.x + rnd(-0.3, 0.3), P.y + 0.05, P.z + rnd(-0.3, 0.3), 1, 0.35); }
    else if (b.j === 'cook' && (w.pt = (w.pt || 0) - dt) <= 0) { w.pt = 0.12; const P = w.pl.at; G.cbt.pt.add({ k: PT.smoke, p: V(P.x, P.y + 0.1, P.z), v: V(0, 0.5, 0), s: 0.05, e: 0.28, T: 1.4, c: [0.7, 0.68, 0.64], a: 0.30, d: 0.6, low: true }); }
  }
  dir(b) { const w = b.w || b.B.wins[b.it.w], n = w.ax === 'x' ? [0, -b.sd] : [-b.sd, 0]; return V(n[0] * b.B.c + n[1] * b.B.s, 0, -n[0] * b.B.s + n[1] * b.B.c); }
  puff(x, y, z, n, s) { for (let i = 0; i < n; i++) this.g.cbt.pt.add({ k: PT.smoke, p: V(x + rnd(-0.12, 0.12), y + rnd(0, 0.08), z + rnd(-0.12, 0.12)), v: V(rnd(-0.4, 0.4), rnd(0.1, 0.5), rnd(-0.4, 0.4)), s: 0.08, e: s + rnd(0, 0.25), T: rnd(0.8, 1.6), c: [0.52, 0.47, 0.38], a: 0.30, d: 2.2, low: true }); }
  lightSoon(B, r) { (this.q || (this.q = new Map())).set(B.b.id + '|' + r, [B, r]); }
  give(id, n, P, delay = 0) { if (n <= 0) return; const G = this.g, a = rnd(0, 6.28), p = G.p, x = P.x + (p.x - P.x) * 0.6 + Math.cos(a) * 0.3, z = P.z + (p.z - P.z) * 0.6 + Math.sin(a) * 0.3, d = G.world.loot.ground.add(x, G.world.colliders.ground(x, z, p.y + 0.2, 0.4, 0), z, [id, n], { from: [P.x, Math.max(P.y, p.y + 0.15), P.z], h: 0.35, delay }); d.auto = true; }
  // travail terminé
  done(w) {
    const b = w.b, G = this.g, B = b.B, h = this.hh(B); if (B && !B.out) return; if (b.j === 'window') { if (!G.bag.pay({ verre: 2 })) { G.hud.toast('You need 2 Glass', '#D4714A'); return; } this.T.mend(B, b.w); (h.w || (h.w = [])).push(b.wi); G.snd.play('tick'); G.hud.toast('Window fixed'); this.bump(); G.save(); return; }
    if (b.j === 'cook') { const n = Math.min(5, G.bag.take('viande', Math.min(5, G.bag.count('viande')))); if (n) { G.gain(['grillade', n]); G.save(); } return; }
    const it = b.it; if (it.off) return; this.set(B, it, true); this.open(B, it, 1); (h.c || (h.c = [])).push(it.k); if (it.r >= 0) this.lightSoon(B, it.r); if (it.kind === 'trash') { const P = w.pl.at; this.puff(P.x, P.y, P.z, 7, 0.45); G.snd.fall?.('materiau', 2.2, 2); (LOOT[it.id] || []).forEach(([id, a, c], i) => this.give(id, Math.round(rnd(a, c)), P, i * 0.06)); if (Math.random() < 0.22) this.give('tags', Math.round(rnd(2, 9)), P, 0.12); }
    this.bump(); if (this.clean(B) >= 1 && !h.done) { h.done = 1; G.gain(['tags', 60]); G.hud.zone(B.b.name, 'Good as new'); G.snd.play('healed'); } G.save();
  }
  // ---------------------------------------------------------------- réserve de la maison
  stash(B) { const h = this.hh(B); return h.st || (h.st = []); }
  stashCap(B) { return HOME_TYPES[B.b.type].stash; }
  stashUsed(B) { return this.stash(B).reduce((s, q) => s + q[1] * sizeOf(q[0]), 0); }
  put(B, id, n, x) { const S = this.stash(B), z = sizeOf(id), k = z ? Math.min(n, Math.floor((this.stashCap(B) - this.stashUsed(B)) / z)) : n; if (k <= 0) return 0; const q = ITEMS[id].kind === 'arme' ? null : S.find(e => e[0] === id); if (q) q[1] += k; else S.push([id, k, ...(x && Object.keys(x).length ? [x] : [])]); return k; }
  // ---------------------------------------------------------------- à chaque image
  update(dt) {
    const G = this.g, T = this.T, B = T.room ? T.near : null, p = G.p; if (this.q?.size) { const [k, v] = this.q.entries().next().value; this.q.delete(k); this.light(...v); } for (const H of T.houses) { if (!H.mO) continue; const w = this.wish(H); if (Math.abs(H.age - w) > 0.002) { H.age += (w - H.age) * (1 - Math.exp(-1.5 * dt)); this.age(H); } }
    if (T.room === this.room) return; this.room = T.room; if (!B) return; const h = this.h(B), bit = 1 << T.room.i; if (!h || !(h.s & bit)) { const q = this.hh(B), first = !q.s; q.s |= bit; this.note(B); this.bump(); if (first && !q.own) { G.hud.zone(B.b.name, `Explored. For sale: ${homePrice(B.b).toLocaleString('en-US')} Tags`); G.snd.play('tick'); G.save(); } }
    if (h?.own && h.d < G.day) { const D = HOME_TYPES[B.b.type].day, n = Math.min(7, G.day - h.d); h.d = G.day; if (D) { const c = G.world.loot.chests.find(q => q.id.startsWith('rf-' + B.b.id + '-')), P = c ? V(c.x, c.y + 0.5, c.z) : V(p.x, p.y + 1, p.z); let i = 0; for (const id in D) { if (Math.hypot(P.x - p.x, P.z - p.z) < 15) this.give(id, D[id] * n, P, 0.3 + 0.12 * i++); else G.gain([id, D[id] * n]); } G.hud.toast(`${B.b.name}: ${Object.entries(D).map(([id, k]) => `${k * n} ${ITEMS[id].name}`).join(', ')}`, '#E9B95B'); G.save(); } }
  }
  // cheminées et lampadaires d'origine d'une maison à moi, allumés le soir
  lights(cam, night) { const o = []; if (!night) return o; for (const B of this.owned()) { if (Math.hypot(B.X - cam.x, B.Z - cam.z) > 34) continue; for (const it of B.items) { if (it.off || (it.id !== 'lampadaire' && it.id !== 'cheminee' && it.id !== 'lanterne')) continue; const q = it.lamp || (it.lamp = { id: it.id === 'cheminee' ? 'm_cheminee' : 'm_lampadaire', a: B.b.yaw + it.yaw }), P = this.world(B, it.x, it.y, it.z); q.x = P.x; q.y = P.y; q.z = P.z; q.co = Math.cos(q.a); q.si = Math.sin(q.a); const L = it.id === 'lanterne' ? [0, 0.12, 0, 6, 1.7, 1, 0.68, 0.34] : PARTS[q.id].light, x = q.x + L[0] * q.co + L[2] * q.si, y = q.y + L[1], z = q.z - L[0] * q.si + L[2] * q.co, d = Math.hypot(x - cam.x, y - cam.y, z - cam.z); if (d < 34) o.push([L[4] / (6 + d * d * 0.05), q, x, y, z, L, it.id === 'cheminee', d]); } } return o; }
  // texte sous la mini-carte
  label(p) { const T = this.T, B = T.room ? T.near : null; if (!B) return null; const st = this.state(B), c = this.clean(B); return [B.b.name, st === 2 ? (c < 1 ? `${Math.round(c * 100)}% clean` : levelName(B, levelAt(B, p.y)) || 'Home') : levelName(B, levelAt(B, p.y)) || T.room.id]; }
}
void FREE; void FURN_NAME;
