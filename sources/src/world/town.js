// Les villes : bâtiments, ce qu'on y voit selon la distance, collisions, pièce où l'on se trouve.
// Rotfield est toujours là ; les cinq autres se construisent dans un fil à part quand on approche et se rangent quand on s'éloigne.
// De loin, une silhouette avec portes et volets ; de près, le vrai bâtiment ; l'ameublement seulement quand on approche.
import * as THREE from 'three';
import { buildHouse } from '../models/buildings.js';
import { canRaise } from '../models/house.js';
import { TOWN, SILO } from '../data/rotfield.js';
import { PLANS, SIZE } from '../data/towns.js';
import { BIG, buildBig } from '../models/decor.js';
import { Forge, gridAt } from './forge.js';
import { surfaceMaterial, surfaceShadow } from '../render/surface.js';
import { mat, COMMON, LIGHT, OUT } from '../render/shared.js';
import { Colliders } from '../game/collisions.js';
import { Kit, V } from '../models/kit.js';
import { buildStreet } from '../models/street.js';
import { treeOf, hasTree, growTree } from '../game/bvh.js';

const GLASS_VS = COMMON + /* glsl */`in vec3 position, normal; in vec2 uv; uniform mat4 modelMatrix; out vec3 vP, vN; out vec2 vU; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=mat3(modelMatrix)*normal; vU=uv; gl_Position=uVP*p; }`;
// vitre sale : on voit la pièce à travers, le ciel dedans en vue rasante, la poussière dans les coins
const GLASS_FS = COMMON + LIGHT + OUT + /* glsl */`in vec3 vP, vN; in vec2 vU; void main(){ vec3 V=normalize(uCam-vP), N=normalize(vN); if(dot(N,V)<0.) N=-N; float f=pow(1.-max(dot(N,V),0.),3.5); vec3 R=reflect(-V,N); float n=texture(uNoise,vU*.7).x*.6+texture(uNoise,vU*2.7+.3).y*.4, d=smoothstep(.42,.80,n); vec3 sky=ambient(normalize(R+vec3(0.,.35,0.))), g=pow(max(dot(R,uSunDir),0.),260.)*uSunCol*1.6; vec3 c=sky*mix(.55,1.05,f)+ambient(N)*vec3(.32,.29,.22)*d*.55+g; float a=clamp(.17+.60*f+.34*d,0.,.93); oCol=vec4(fogged(c,vP),a+min(1.,g.x)*.3); }`;

const freed = function () { this.array = null; };
export class Town {
  constructor(world) { this.w = world; this.L = []; this.chests = []; this.room = null; this.near = null; this.plans = []; this.houses = []; this.towns = []; this.lifts = []; this.gl = {}; this.ready = []; this.job = null; this.tk = 0; this.onLive = null; }
  async build(tick) {
    const { w } = this, { q, pipe, map } = w, S = pipe.S, D = q.detail; this.mOut = surfaceMaterial(q, S, { dirt: 0.30, double: true, home: true }); this.mIn = surfaceMaterial(q, S, { dirt: 0, room: true, double: true, home: true }); this.mSh = surfaceShadow(q, S, { double: true });
    this.mGl = mat(q, S, {}, GLASS_VS, GLASS_FS, { transparent: true, depthWrite: false, side: THREE.DoubleSide }); w.mats.push(this.mOut, this.mIn, this.mSh, this.mGl); const col = [];
    const N = PLANS[0].buildings.length + 1; let n = 0; for (const T of PLANS) {
      const t = { T, L: [], big: [], secs: [], on: false, grid: null }; this.towns.push(t); for (const [k, b] of T.buildings.entries()) { const B = this.entry(T, b, T.now ? k : T.seed ?? (k * 7 + T.id.charCodeAt(0)) % 61); t.L.push(B); this.L.push(B); this.houses.push(B); this.plans.push({ x: B.X, z: B.Z, hx: B.W / 2, hz: B.P / 2, yaw: b.yaw }); if (B.zs) this.plans.push({ x: B.X + 10.85 * B.s, z: B.Z + 10.85 * B.c, hx: 2.5, hz: 2.35, yaw: b.yaw }); }
      T.chests.forEach((c, i) => { this.chests.push({ id: (T.now ? 'rf-r' : T.id + '-r') + i, type: c[0], x: T.x + c[1], z: T.z + c[2], yaw: c[3], y: undefined, taste: c[4] ? c[4] : c[0] === 'militaire' || T.decor === 'base' ? 'militaire' : T.decor === 'port' ? 'peche' : T.decor === 'usine' ? 'camion' : T.decor === 'montagne' ? 'montagne' : 'maison' }); }); if (T.now) for (const B of t.L) { const h = this.make(B, null); h.chests.forEach((e, i) => this.chests.push(this.box(B, e, i))); await tick('Rotfield', ++n / N); }
      // grands repères, visibles de très loin
      for (const [i, q] of (BIG[T.id] || []).entries()) { const f = buildBig(T.id, i, D, true, (x, z) => map.height(T.x + x, T.z + z)), M = new THREE.Matrix4().makeTranslation(T.x + q.x, f.y, T.z + q.z), e = { big: q, far: this.mesh(f.g, this.mOut, pipe.opaque, M), near: null, sh: null, X: T.x + q.x, Z: T.z + q.z, R: 8, M, i, t }; t.big.push(e); this.L.push(e); if (q.loot) { const [k, x, h, z, yaw] = q.loot; this.chests.push({ id: T.id + '-top' + i, type: k, x: e.X + x, z: e.Z + z, y: f.y + h, yaw, taste: 'militaire' }); } if (q.top) { const H = q.top * 3.3; this.lifts.push({ name: q.name, X: e.X, Z: e.Z, lo: [e.X, f.y + 0.04, e.Z - 1.7, 0], hi: [e.X - 3.2, f.y + H + 0.02, e.Z - 0.9, 0] }); } this.plans.push({ x: e.X, z: e.Z, hx: q.id === 'pylones' ? 0.1 : 4.5, hz: q.id === 'pylones' ? 0.1 : 4.5, yaw: 0 }); }
    }
    this.street(col); this.silo(col); w.colliders.add('rotfield', col); w.plans = this.plans; this.update({ x: 1e6, y: 0, z: 1e6 });
  }
  mesh(g, m, sc, M, o = 9) { if (!g) return null; if (!g.boundingSphere) g.computeBoundingSphere(); g.attributes.aF?.onUpload(freed); const a = new THREE.Mesh(g, m); a.matrixAutoUpdate = false; a.matrix.copy(M); a.matrixWorld.copy(M); a.renderOrder = o; a.visible = false; a.frustumCulled = sc !== this.w.pipe.shadow; sc.add(a); return a; }
  // fiche d'un bâtiment, avant même qu'il soit construit
  entry(T, b, n) {
    const { map } = this.w, [W, P] = SIZE[b.type], X = T.x + b.x, Z = T.z + b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw), at = (x, z) => [X + x * c + z * s, Z - x * s + z * c]; let y0 = -1e9; for (const ex of [-1, 0, 1]) for (const ez of [-1, 0, 1]) { const p = at(ex * W / 2, ez * P / 2); y0 = Math.max(y0, map.height(p[0], p[1])); } if (b.type === 'eglise') { const p = at(0, 13.2); y0 = Math.max(y0, map.height(p[0], p[1])); } const zs = b.type === 'eglise' ? 5 : 0, big = b.type === 'entrepot' || b.type === 'fonderie' || b.type === 'hangar';
    return { b, n, T, X, Y: y0 + (b.type === 'grange' || big ? 0.05 : 0.14), Z, c, s, W, P, zs, R: Math.hypot(W, P + zs * 2) / 2, raise: canRaise(b.type), live: false, rooms: [], walls: [], items: [], wins: [], steps: [], occ: [], cols: [], y1: 3, ridge: 5, flat: false };
  }
  box(B, e, i) { return { id: `rf-${B.b.id}-${i}`, type: e.type, x: B.X + e.x * B.c + e.z * B.s, z: B.Z - e.x * B.s + e.z * B.c, y: B.Y + e.y, yaw: B.b.yaw + e.yaw, taste: e.taste }; }
  // ascenseur de secours des tours : { l, up } si on est devant une porte
  lift(p) { for (const l of this.lifts) if (Math.abs(p.x - l.X) < 9 && Math.abs(p.z - l.Z) < 9) for (const [up, q] of [[true, l.lo], [false, l.hi]]) if (Math.abs(p.y - q[1]) < 1.2 && Math.hypot(p.x - q[0], (p.z - q[2]) * 1.2) < (up ? 2.5 : 1.7)) return { l, up, to: up ? l.hi : l.lo, act: up ? ['Ride up', l.name + ' roof', 'liftup'] : ['Ride down', 'Lobby', 'liftdown'] }; return null; }
  // ---------------------------------------------------------------- chargement au fil du trajet
  grid(t) { if (t.grid) return { ...t.grid, a: t.grid.a.slice() }; const n = t.T.wild ? 80 : 240, s = 2, x0 = -n, a = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = this.w.map.height(t.T.x + x0 + i * s, t.T.z + x0 + j * s); t.grid = { x: x0, z: x0, s, n, a }; return { ...t.grid, a: a.slice() }; }
  // p : joueur ; un seul travail à la fois, un seul bâtiment posé par image
  // trois états : silhouette lointaine, murs (dehors et dedans), meubles
  stream(p) {
    this.pp = p; if (this.ready.length) { const f = this.ready.shift(); f(); this.w.changed = true; return; } if (++this.tk % 5) return; let best = null, bd = 1e9;
    for (const t of this.towns) {
      const T = t.T, d = Math.hypot(p.x - T.x, p.z - T.z) - T.r; if (d > 640 && !T.now) { if (t.on || t.L.some(B => B.far)) this.unload(t); continue; } if (d > 480 && T.now) { for (const B of t.L) if (B.out) { this.sleep(B); break; } continue; } if (!t.on && T.wild && !T.deco) t.on = true; if (!t.on && !T.now && d < 330 && Math.max(0, d) + 20 < bd) { bd = Math.max(0, d) + 20; best = ['decor', t]; } const [r1, r2] = this.reach(T);
      for (const B of t.L) { const e = Math.hypot(p.x - B.X, p.z - B.Z) - B.R; if (B.out && e > r1 + 62) { this.sleep(B); return; } if (B.fur && e > r2 + 58) { this.strip(B); return; } if (B.bad) continue; const w = !B.far || B.stale ? (e < 420 ? e + 40 : 1e9) : !B.out ? (e < r1 + 26 ? e : 1e9) : !B.fur && B.nf ? (e < r2 + 26 ? e - 30 : 1e9) : 1e9; if (w < bd) { bd = w; best = ['house', t, B]; } }
      if (t.on) for (const e of t.big) if (!e.near) { const q = Math.hypot(p.x - e.X, p.z - e.Z); if (q < 330 && q * 0.6 < bd) { bd = q * 0.6; best = ['big', t, e]; } }
    }
    if (!best || this.job) return; this.start(); const [k, t, o] = best, D = this.w.q.detail, job = this.job = {}, done = f => r => { if (this.job !== job) return; this.job = null; this.ready.push(() => f(r)); }, bad = e => { if (this.job === job) this.job = null; this.err = String(e?.message || e); if (o) o.bad = true; };
    if (k === 'house') { const x = this.extraOf?.(o) || null; this.forge.ask('house', [D, o.b.type, o.b.style, o.n + 2, x, o.b.opt]).then(done(h => this.take(o, h, x)), bad); } else if (k === 'decor') this.forge.ask('decor', [t.T.id, D, this.grid(t)]).then(done(r => this.dress(t, r)), bad); else this.forge.ask('big', [t.T.id, o.i, D, this.grid(t)]).then(done(r => this.stand(o, r)), bad);
  }
  start() { if (!this.forge) this.forge = new Forge(this.w.src); }
  // distances : murs détaillés, meubles
  reach(T) { const D = this.w.q.detail, q = this.w.q.town, r = q ? q[0] : D ? 150 : 56; return [T.decor === 'cite' ? Math.min(r, 95) : r, q ? q[1] : D ? 46 : 14]; }
  // reçoit un bâtiment de la forge et n'en garde que ce que la distance demande
  take(B, h, x) { const e = Math.hypot(this.pp.x - B.X, this.pp.z - B.Z) - B.R, [r1, r2] = this.reach(B.T); if (B.out && !B.fur && !B.stale && h.fur) { B.fur = this.mesh(h.fur, B.mI || this.mIn, this.w.pipe.opaque, B.out.matrix, 10); this.onFur?.(B); return; } this.raise(B, h, x, e < r1 + 50, e < r2 + 50); }
  // pose un bâtiment, avec ses coffres et ce que le joueur y a changé
  raise(B, h, extra, shell = true, fur = true) { const g = this.gl[B.b.id] || this.shards(B); this.install(B, h, extra, shell, fur); for (const [i, e] of h.chests.entries()) this.w.loot?.late(this.box(B, e, i)); this.onLive?.(B); if (B.glass) for (const k of g) this.smash(B, k); }
  ensure(B) { if (B.out && (B.fur || !B.nf) && !B.stale) return; const x = this.extraOf?.(B) || null; this.raise(B, buildHouse(this.w.q.detail, B.b.type, B.b.style, B.n + 2, x, B.b.opt), x); }
  drop(B, ...L) { for (const k of L) { const m = B[k]; if (!m) continue; m.parent?.remove(m); if (k !== 'sh') m.geometry.dispose(); B[k] = null; } }
  strip(B) { this.drop(B, 'fur'); if (B.vr) for (const k in B.vr) if (k.endsWith('f')) delete B.vr[k]; }
  sleep(B) { const l = this.shards(B); if (l.length) this.gl[B.b.id] = l; else if (B.pn) delete this.gl[B.b.id]; this.onSleep?.(B); this.drop(B, 'out', 'inn', 'fur', 'glass'); B.pn = B.vr = B.pt0 = null; }
  dress(t, r) { const M = new THREE.Matrix4().makeTranslation(t.T.x, 0, t.T.z), P = this.w.pipe; t.on = true; for (const e of r.sectors) { const q = { sec: this.mesh(e.g, this.mOut, P.opaque, M), sh: this.mesh(e.g, this.mSh, P.shadow, M), X: t.T.x + e.x, Z: t.T.z + e.z, R: 40, t }; t.secs.push(q); this.L.push(q); } this.w.colliders.add('decor-' + t.T.id, r.col.map(k => { const o = Colliders.box(t.T.x + k[0], t.T.z + k[1], k[2], k[3], k[4], k[5], k[6], k[7]); if (k[2] > 8) o.hs = 1; return o; })); }
  stand(e, r) { const P = this.w.pipe, T = e.t.T; e.near = this.mesh(r.g, this.mOut, P.opaque, e.M); e.sh = this.mesh(r.g, this.mSh, P.shadow, e.M); this.w.colliders.add('big-' + T.id + e.i, r.col.map(k => { const o = Colliders.box(T.x + k[0], T.z + k[1], k[2], k[3], k[4], k[5], k[6], k[7]); o.hs = 1; return o; })); }
  unload(t) {
    const drop = m => { if (m) { m.parent?.remove(m); m.geometry.dispose(); } }; for (const B of t.L) { if (!B.far) continue; if (B.out) this.sleep(B); this.drop(B, 'far', 'sh'); this.w.colliders.remove('mais-' + B.b.id); this.w.loot?.leave('rf-' + B.b.id + '-'); }
    for (const q of t.secs) { drop(q.sec); q.sh?.parent?.remove(q.sh); } for (const e of t.big) { drop(e.near); e.sh?.parent?.remove(e.sh); e.near = e.sh = null; this.w.colliders.remove('big-' + t.T.id + e.i); } if (t.on) { const G = new Set(t.secs); this.L = this.L.filter(q => !G.has(q)); this.w.colliders.remove('decor-' + t.T.id); } t.secs = []; t.on = false; this.w.changed = true;
  }
  // tout ce qui est à moins de r mètres est-il en place ? (téléportation, reprise de partie)
  settled(p, r = 90) { if (this.job || this.ready.length) return false; for (const t of this.towns) { if (t.T.now) continue; const d = Math.hypot(p.x - t.T.x, p.z - t.T.z) - t.T.r; if (d < 300 && !t.on) return false; } for (const t of this.towns) { const q = Math.min(r, this.reach(t.T)[0]); for (const B of t.L) if (!B.out && !B.bad && Math.hypot(p.x - B.X, p.z - B.Z) - B.R < q) return false; } return true; }
  // (re)construit un bâtiment ; extra : étages ajoutés, toit plat
  make(B, extra) { const h = buildHouse(this.w.q.detail, B.b.type, B.b.style, B.n + 2, extra, B.b.opt); this.install(B, h, extra); return h; }
  install(B, h, extra, shell = true, fur = true) {
    const { w } = this, { pipe } = w, b = B.b, M = new THREE.Matrix4().makeRotationY(b.yaw).setPosition(B.X, B.Y, B.Z), was = ['out', 'inn', 'fur', 'far', 'sh', 'glass'].map(k => B[k]), at = (x, z) => [B.X + x * B.c + z * B.s, B.Z - x * B.s + z * B.c]; B.extra = extra; B.live = true;
    const mesh = (g, m, sc, o = 9) => this.mesh(g, m, sc, M, o), mo = B.mO || this.mOut, mi = B.mI || this.mIn;
    Object.assign(B, { stale: false, fl: h.fl, nf: !!h.fur, pt0: null, rooms: h.rooms, out: shell ? mesh(h.out, mo, pipe.opaque) : null, inn: shell ? mesh(h.inn, mi, pipe.opaque, 10) : null, fur: shell && fur ? mesh(h.fur, mi, pipe.opaque, 10) : null, far: mesh(h.far, mo, pipe.opaque), sh: mesh(h.far, this.mSh, pipe.shadow), glass: shell ? mesh(h.glass, this.mGl, pipe.water, 3) : null, items: h.items, wins: h.wins, walls: h.walls, steps: h.steps, occ: h.occ, y1: h.y1 ?? 3, ridge: h.ridge > 0 ? h.ridge : (h.y1 ?? 3) + 0.5, flat: !!extra?.flat, pn: null, vr: null, lv: null, ex: null }); if (B.glass) this.hidePanes(B);
    const col = B.cols = h.col.map(k => { const p = at(k[0], k[1]), o = Colliders.box(p[0], p[1], k[2], k[3], b.yaw + (k[7] || 0), B.Y + k[4], B.Y + k[5], k[6]); o.hs = 1; return o; }), all = col.slice(); for (const r of h.rooms) if (r.y < 0.5) { const p = at((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2), o = Colliders.box(p[0], p[1], (r.x1 - r.x0) / 2 + 0.38, (r.z1 - r.z0) / 2 + 0.38, b.yaw, B.Y - 1, B.Y, r.m === 'planches' ? 1 : 0); o.hs = 1; all.push(o); } w.colliders.add('mais-' + b.id, all);
    was.forEach((m, i) => { if (!m) return; m.parent?.remove(m); if (i !== 4) m.geometry.dispose(); });
  }
  // décor des rues, par secteurs ; véhicules abandonnés
  street(col) {
    const { w } = this, M0 = w.map, X = TOWN.x, Z = TOWN.z, T = buildStreet(w.q.detail, (x, z) => M0.height(X + x, Z + z), (x, z) => M0.roadDist(X + x, Z + z) - 3.5); for (const e of T.sectors) { const M = new THREE.Matrix4().makeTranslation(X, 0, Z); e.g.computeBoundingSphere(); const on = (m, sc) => { const a = new THREE.Mesh(e.g, m); a.matrixAutoUpdate = false; a.matrix.copy(M); a.matrixWorld.copy(M); a.renderOrder = 9; a.visible = false; a.frustumCulled = sc !== w.pipe.shadow; sc.add(a); return a; }; this.L.push({ sec: on(this.mOut, w.pipe.opaque), sh: on(this.mSh, w.pipe.shadow), X: X + e.x, Z: Z + e.z, R: 40 }); }
    for (const k of T.col) col.push(Colliders.box(X + k[0], Z + k[1], k[2], k[3], k[4], k[5], k[6], k[7]));
  }
  // silo en tôle avec son échelle
  silo(col) {
    const { w } = this, D = w.q.detail, X = TOWN.x + SILO.x, Z = TOWN.z + SILO.z, Y = w.map.height(X, Z) - 0.05, k = new Kit(D ? 0 : 1), n = D ? 36 : 16; k.mat('beton', { wear: 0.8 }); k.cyl(V(0, -0.4, 0), V(0, 0.25, 0), 2.35, 2.35, n, { cap1: true }); k.mat('tole', { tint: [0.92, 0.92, 0.90], wear: 0.9 }); const P = []; for (let i = 0; i <= (D ? 28 : 7); i++) { const t = i / (D ? 28 : 7); P.push([2.05 + (D ? 0.018 * (i % 2) : 0), 0.25 + 10.2 * t]); } P.push([2.18, 10.5], [2.18, 10.62], [1.2, 11.75], [0.30, 12.2], [0, 12.25]); k.lathe(P, n);
    k.mat('acier', { tint: [0.40, 0.38, 0.35], wear: 0.8 }); for (const s of [-1, 1]) k.box(s * 0.21, 5.5, 2.22, 0.045, 10.9, 0.045, { bevel: 0 }); for (let y = 0.6; y < 10.9; y += D ? 0.32 : 0.64) k.cyl(V(-0.21, y, 2.22), V(0.21, y, 2.22), 0.014, 0.014, 4); const g = k.geometry(), M = new THREE.Matrix4().makeRotationY(2.6).setPosition(X, Y, Z); g.computeBoundingSphere(); for (const [m, sc] of [[this.mOut, w.pipe.opaque], [this.mSh, w.pipe.shadow]]) { const a = new THREE.Mesh(g, m); a.matrixAutoUpdate = false; a.matrix.copy(M); a.matrixWorld.copy(M); a.renderOrder = 9; a.frustumCulled = sc !== w.pipe.shadow; sc.add(a); this.L.push({ silo: a, X, Z, R: 3, sh: sc === w.pipe.shadow }); } col.push(Colliders.cyl(X, Z, 2.2, Y - 1, Y + 12, 2)); this.plans.push({ x: X, z: Z, hx: 2.1, hz: 2.1, yaw: 0.785 });
  }
  // matières propres à une maison, pour la nettoyer sans toucher aux autres
  own(B) { if (B.mO) return; const { q, pipe } = this.w; B.mO = surfaceMaterial(q, pipe.S, { dirt: 0.30, double: true, home: true }); B.mI = surfaceMaterial(q, pipe.S, { dirt: 0, room: true, double: true, home: true }); this.w.mats.push(B.mO, B.mI); this.dye(B, B.mO, B.mI); }
  dye(B, o, i) { for (const k of ['out', 'far']) if (B[k]) B[k].material = o; for (const k of ['inn', 'fur']) if (B[k]) B[k].material = i; }
  disown(B) { if (!B.mO) return; this.dye(B, this.mOut, this.mIn); B.mO.uniforms.uAge.value = B.mI.uniforms.uAge.value = 1; B.mO = B.mI = null; }
  // p : joueur ; on allume ce qui est proche, on repère la pièce
  update(p) {
    const D = this.w.q.detail, S = this.w.pipe.S, T = this.w.q.town, r1 = T ? T[0] : D ? 150 : 56, r2 = T ? T[1] : D ? 46 : 14, rs = this.w.q.shadow.radius + 14, rI = Math.max(r2 + 6, r1 * 0.34); let room = null, nb = null; this.stream(p); if (!D) { let t = 1e9; for (const q of this.towns) if (!q.T.wild) t = Math.min(t, Math.hypot(p.x - q.T.x, p.z - q.T.z) - q.T.r + 150); const k = 0.68 + 0.32 * Math.max(0, Math.min(1, (t - 105) / 60)), g = this.w.grass; g.tk = Math.abs(k - g.tk) < 0.01 ? k : g.tk + (k - g.tk) * 0.06; }
    for (const B of this.L) {
      const dx = p.x - B.X, dz = p.z - B.Z, d = Math.hypot(dx, dz) - B.R; if (B.sec) { B.sec.visible = d < (D ? 260 : 78); B.sh.visible = d < rs - 14; continue; } if (B.silo) { B.silo.visible = d < (B.sh ? rs : 700); continue; } if (B.big) { const n = !!B.near && d < (D ? 300 : 150); if (B.near) { B.near.visible = n; B.sh.visible = d < rs + 20; } B.far.visible = !n && d < 1700; continue; } if (!B.far) continue; const near = !!B.out && d < (B.T.decor === 'cite' ? Math.min(r1, 95) : r1), x = dx * B.c - dz * B.s, z = dx * B.s + dz * B.c; if (B.out) { B.out.visible = near; B.inn.visible = near && d < rI; } if (B.glass) B.glass.visible = near; B.far.visible = !near && d < 900; B.sh.visible = d < rs; if (B.fur) { const F = B.fl, q = F && F.length > 3 ? Math.min(r2, 20) : r2; B.fur.visible = d < q; if (F && d < q) { const l = Math.max(0, Math.min(F.length - 1, Math.floor((p.y - B.Y + 0.4) / 2.92))), st = d < 0 && this.near === B && this.room && !this.room.shut && this.room.x1 - this.room.x0 < 3.2, a = Math.max(0, d < 0 ? st ? l - 1 : l : l), b = Math.min(F.length - 1, d < 0 ? st || F.length < 4 ? l + 1 : l : l + 1), k0 = F.length < 4 && d < 0 ? F[Math.max(0, l - 1)][0] : F[a][0]; B.fur.geometry.setDrawRange(k0, F[b][1] - k0); } }
      if (d < 3) for (const r of B.rooms) if (x > r.x0 - 0.12 && x < r.x1 + 0.12 && z > r.z0 - 0.12 && z < r.z1 + 0.12 && p.y > B.Y + r.y - 0.6 && p.y < B.Y + r.y + r.h - 0.4) { room = r; nb = B; if (p.y > B.Y + r.y - 0.1) break; }
    }
    if (room !== this.room) { this.room = room; this.near = nb; if (nb) { S.uRmA.value.set(nb.X + nb.s * nb.zs * 0.5, nb.Z + nb.c * nb.zs * 0.5, nb.c, nb.s); S.uRmB.value.set(nb.W / 2 - 0.15, nb.P / 2 - 0.15 + nb.zs * 0.5, nb.Y - 0.5, nb.Y + Math.max(12, nb.y1 + 0.5)); } else { S.uRmA.value.set(1e6, 1e6, 1, 0); } }
  }
  // ---------------------------------------------------------------- tirs : murs, meubles, vitres, décor des rues
  parts(B) { return B.sec ? [B.sec] : B.silo ? (B.sh ? [] : [B.silo]) : B.big ? [B.near] : [B.out, B.inn, B.fur, B.glass]; }
  cast(o, d, max) {
    const R = this.hitR || (this.hitR = { t: 0, n: new THREE.Vector3(), layer: 0, back: false, glass: false, B: null, pane: -1 }); let best = max, any = false; const inv = this.im || (this.im = new THREE.Matrix4()), O = this.io || (this.io = new THREE.Vector3()), D = this.id || (this.id = new THREE.Vector3());
    for (const B of this.L) for (const m of this.parts(B)) {
      if (!m) continue; const s = m.geometry.boundingSphere, c = O.copy(s.center).applyMatrix4(m.matrixWorld).sub(o), u = Math.max(0, Math.min(best, c.dot(d))), e = c.addScaledVector(d, -u); if (e.lengthSq() > s.radius * s.radius) continue; const gl = m === B.glass; inv.copy(m.matrixWorld).invert(); O.copy(o).applyMatrix4(inv); D.copy(d).transformDirection(inv); const t = treeOf(m.geometry), P = gl ? this.panes(B) : null, h = t.cast(O.x, O.y, O.z, D.x, D.y, D.z, best, gl ? i => P.list[P.of[i]].gone : null); if (h < 0) continue;
      best = t.t; any = true; R.t = best; R.glass = gl; R.B = B; R.m = m; R.tri = h; R.layer = t.layer(h); R.back = t.back(h, D.x, D.y, D.z); R.pane = gl ? P.of[h] : -1; t.normal(h, R.n).transformDirection(m.matrixWorld); if (R.n.dot(d) > 0) R.n.negate();
    } return any ? R : null;
  }
  // chaque vitre est un groupe de triangles reliés entre eux
  panes(B) {
    if (B.pn) return B.pn; const g = B.glass.geometry, I = g.index.array, P = g.attributes.position.array, n = P.length / 3, par = new Int32Array(n).map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { const a = find(I[i]); par[find(I[i + 1])] = a; par[find(I[i + 2])] = a; } const ids = new Map(), of = new Int32Array(I.length / 3), list = [];
    for (let i = 0; i < I.length; i += 3) { const r = find(I[i]); if (!ids.has(r)) { ids.set(r, list.length); list.push({ tri: [], hits: 0, gone: false, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); } const k = ids.get(r), p = list[k]; of[i / 3] = k; p.tri.push(i); for (let q = 0; q < 3; q++) for (let a = 0; a < 3; a++) { const v = P[I[i + q] * 3 + a]; if (v < p.lo[a]) p.lo[a] = v; if (v > p.hi[a]) p.hi[a] = v; } } return B.pn = { of, list };
  }
  hidePanes(B) { const { of, list } = this.panes(B), I = B.glass.geometry.index; for (const w of B.wins) for (let i = w.f[0]; i < w.f[1]; i += 3) { const p = list[of[i / 3]]; if (p.full) continue; p.full = true; p.gone = true; p.was = p.tri.map(t => [I.array[t], I.array[t + 1], I.array[t + 2]]); for (const t of p.tri) I.array[t + 1] = I.array[t + 2] = I.array[t]; } I.needsUpdate = true; }
  // remet ou retire une vitre
  pane(B, k, on) { const p = this.panes(B).list[k], I = B.glass.geometry.index; if (!p || p.gone === !on) return; if (on) { p.tri.forEach((t, n) => I.array.set(p.was[n], t)); p.gone = false; p.hits = 0; I.needsUpdate = true; } else this.smash(B, k); }
  // fenêtre à réparer : il manque du verre
  brokenWin(B, w) { if (!B.out) return false; const { of, list } = this.panes(B); let full = 0, n = 0; for (let i = w.f[0]; i < w.f[1]; i += 3) { n++; if (!list[of[i / 3]].gone) full++; } if (full === n) return false; if (full) return true; if (w.whole === undefined) { let a = 0, b = 0; for (let i = w.g[0]; i < w.g[1]; i += 3) { a += this.triArea(B, i, true); } for (let i = w.f[0]; i < w.f[1]; i += 3) b += this.triArea(B, i, true); w.whole = a > b * 0.93; } if (!w.whole) return true; for (let i = w.g[0]; i < w.g[1]; i += 3) if (list[of[i / 3]].gone) return true; return false; }
  triArea(B, i) { const p = this.panes(B), q = p.list[p.of[i / 3]], I = B.glass.geometry.index.array, P = B.glass.geometry.attributes.position.array, t = q.was ? q.was[q.tri.indexOf(i)] : [I[i], I[i + 1], I[i + 2]], v = k => [P[t[k] * 3], P[t[k] * 3 + 1], P[t[k] * 3 + 2]], a = v(0), b = v(1), c = v(2), u = [0, 1, 2].map(k => b[k] - a[k]), w = [0, 1, 2].map(k => c[k] - a[k]); return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; }
  mend(B, w) { const { of } = this.panes(B); for (let i = w.g[0]; i < w.g[1]; i += 3) this.pane(B, of[i / 3], false); for (let i = w.f[0]; i < w.f[1]; i += 3) this.pane(B, of[i / 3], true); }
  // retire la vitre et renvoie son centre et ses dimensions dans le monde
  smash(B, k) { const p = this.panes(B).list[k]; if (!p || p.gone) return null; p.gone = true; const g = B.glass.geometry, I = g.index; p.was = p.tri.map(i => [I.array[i], I.array[i + 1], I.array[i + 2]]); for (const i of p.tri) I.array[i + 1] = I.array[i + 2] = I.array[i]; I.needsUpdate = true; const c = new THREE.Vector3((p.lo[0] + p.hi[0]) / 2, (p.lo[1] + p.hi[1]) / 2, (p.lo[2] + p.hi[2]) / 2).applyMatrix4(B.glass.matrixWorld), w = [p.hi[0] - p.lo[0], p.hi[1] - p.lo[1], p.hi[2] - p.lo[2]]; return { c, w, ax: new THREE.Vector3(1, 0, 0).transformDirection(B.glass.matrixWorld), az: new THREE.Vector3(0, 0, 1).transformDirection(B.glass.matrixWorld) }; }
  // vitres cassées, gardées dans la sauvegarde
  shards(B) { const l = []; B.pn?.list.forEach((p, i) => { if (p.gone && !p.full) l.push(i); }); return l; }
  broken() { const o = { ...this.gl }; for (const B of this.houses) if (B.pn && B.glass) { const l = this.shards(B); if (l.length) o[B.b.id] = l; else delete o[B.b.id]; } return o; }
  restore(o) { this.gl = {}; for (const B of this.houses) if (!B.glass && o?.[B.b.id]) this.gl[B.b.id] = o[B.b.id]; for (const B of this.L) { if (B.pn) for (const [k, p] of B.pn.list.entries()) { if (p.full) { if (!p.gone) this.smash(B, k); continue; } if (p.gone) p.tri.forEach((i, n) => B.glass.geometry.index.array.set(p.was[n], i)); p.gone = false; p.hits = 0; } if (B.glass) B.glass.geometry.index.needsUpdate = true; const l = B.b && o?.[B.b.id]; if (l && B.glass) for (const k of l) this.smash(B, k); } }
  // prépare les arbres de tir des bâtiments proches, un peu à chaque image
  prepare(p, ms) { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (this.grow) { if (this.grow()) this.grow = null; continue; } let g = null, d = 110; for (const B of this.L) { const e = Math.hypot(B.X - p.x, B.Z - p.z) - B.R; if (e >= d) continue; for (const m of this.parts(B)) if (m && !hasTree(m.geometry)) { g = m.geometry; d = e; break; } } if (!g) return false; this.grow = growTree(g); } return true; }
  get inside() { return !!this.room; }
  dispose() { this.forge?.dispose(); this.ready.length = 0; this.job = null; for (const B of this.L) { if (B.big) { for (const m of [B.far, B.near]) if (m) { m.parent?.remove(m); m.geometry.dispose(); } B.sh?.parent?.remove(B.sh); continue; } if (B.sec) { B.sec.parent?.remove(B.sec); B.sh.parent?.remove(B.sh); B.sec.geometry.dispose(); continue; } if (B.silo) { B.silo.parent?.remove(B.silo); if (!B.sh) B.silo.geometry.dispose(); continue; } for (const k of ['out', 'inn', 'fur', 'far', 'sh', 'glass']) { const m = B[k]; if (!m) continue; m.parent?.remove(m); if (k !== 'sh') m.geometry.dispose(); } } this.L = []; }
}
