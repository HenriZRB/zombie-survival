// La meute : qui apparaît, où et quand (la nuit seulement, hors de la vue), ce que chacun voit et entend, comment il se déplace, attaque et tombe.
import * as THREE from 'three';
import { Dead } from './dead.js';
import { Flow } from '../world/flow.js';
import { TYPES, BY_TOWN, WILD, DANGER, OUT, SKIN, HAIR, CLOTH, SAME } from '../data/undead.js';
import { planAt } from '../data/towns.js';
import { clamp, lerp, smooth } from '../world/noise.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 0, b = 1) => a + (b - a) * Math.random(), pick = L => L[Math.floor(Math.random() * L.length)], wrap = x => Math.atan2(Math.sin(x), Math.cos(x)), lin = (c, k = 1) => c.map(v => v * v * k);
const REACH = 1.15, HOLD = 0.92;
export const isNight = h => h >= 21 || h < 6;
export class Horde {
  constructor(g) {
    this.g = g; this.L = []; this.pool = []; this.geo = new Map(); this.wait = new Set(); this.t = 0; this.spT = 2; this.heard = null; this.flow = new Flow(g.world); this.hot = 0; this.way = { x: 0, y: 0, z: 0, n: 0 }; const q = g.q; this.cap = q.dead || (q.lite ? 16 : q.detail ? 22 : 12); this.bodies = q.lite || !q.detail ? 12 : 26; this.slow = 1; this.kills = 0; this.force = 0;
  }
  get alive() { let n = 0; for (const a of this.L) if (a.st !== 'dead') n++; return n; }
  // ---------------------------------------------------------------- modèles : fabriqués dans le fil à part, à la première demande
  lods(look) { const e = this.geo.get(look); if (e) return e; if (!this.wait.has(look)) { this.wait.add(look); const T = this.g.world.town; if (!T.forge) T.start?.(); T.forge.ask('dead', [look, this.g.q.detail ? 1 : 0]).then(r => { const l = r.lods; for (const g of l) g.boundingSphere = g.boundingSphere || new THREE.Sphere(V(0, 0.9, 0), 1.5); this.geo.set(look, l); this.wait.delete(look); }, e2 => { this.err = String(e2); }); } return null; }
  // habille un corps : taille, peau, cheveux, vêtements tirés au sort
  dress(b, look, kind, lods) {
    const K = TYPES[kind], C = CLOTH[look], tp = pick(C[0]), i = C[0].indexOf(tp), bt = SAME.has(look) ? C[1][i % C[1].length] : pick(C[1]), f = () => rnd(0.86, 1.10), sk = lin(pick(SKIN), rnd(0.80, 1.06)), pal = [sk, lin(pick(HAIR), f()), lin(tp, f()), lin(bt, f()), lin(pick(C[2]), f()), lin(look === 'citadin' ? C[3][C[1].indexOf(bt) % C[3].length] : pick(C[3]), f())];
    b.reset({ lods, S: rnd(...K.S), pal, pat: [Math.random() * 37, rnd(0.1, 1), rnd(-0.6, 1), rnd(0.1, 1)] }); return b;
  }
  make(kind, look, x, y, z, o = {}) {
    const lods = this.lods(look); if (!lods) return null; const K = TYPES[kind], b = this.dress(this.pool.pop() || new Dead(this.g.pipe, this.g.q), look, kind, lods); b.x = x; b.y = y; b.z = z; b.yaw = o.yaw ?? rnd(-3.14, 3.14); const m = rnd(0.86, 1.14);
    const a = { b, kind, look, K, hp: K.hp * rnd(0.92, 1.08), max: K.hp, st: 'wander', t: rnd(0, 3), tk: rnd(0, 0.3), goal: null, v: 0, vy: 0, m, cd: 0, d: 99, see: 0, last: null, wind: K.wind || 0, legs: 0, moan: rnd(1, 9), av: 0, avT: 0, stuck: 0, side: Math.random() < 0.5 ? 1 : -1, group: o.group || 0, vis: false, air: 0, pend: 0, kvx: 0, kvz: 0, still: 0 }; this.L.push(a); return a;
  }
  drop(a) { a.b.hide(); a.b.lods = null; if (this.pool.length < 10) this.pool.push(a.b); else a.b.dispose(); const i = this.L.indexOf(a); if (i >= 0) this.L.splice(i, 1); }
  clear() { while (this.L.length) this.drop(this.L[0]); this.flow.age = 9; }
  // ---------------------------------------------------------------- apparition
  quota() {
    const g = this.g, h = g.hour; if (this.force) return this.force; if (!isNight(h)) return 0; const n = h >= 21 ? h - 21 : h + 3, k = n < 4 ? lerp(0.35, 1, smooth(0, 3.6, n)) : lerp(1, 0.55, smooth(5.5, 9, n)), T = planAt(g.p.x, g.p.z, 40); return Math.max(1, Math.round(this.cap * (g.red ? Math.max(T ? 0.9 : 0.5, T ? DANGER[T.id] : 0) : T ? DANGER[T.id] : OUT) * k));
  }
  looks(x, z) { const T = planAt(x, z, 30); return T ? BY_TOWN[T.id] : WILD; }
  spawn() {
    const g = this.g, room = this.quota() - this.alive; if (room <= 0) return; const L = this.looks(g.p.x, g.p.z), look = pick(L); for (const k of L) if (!this.geo.has(k)) this.lods(k); if (!this.geo.has(look)) return; const S = g.fauna.spot(42, planAt(g.p.x, g.p.z, 0) ? 80 : 105); if (!S || Math.hypot(S.x - g.p.x, S.z - g.p.z) < 40) return; const C = g.world.colliders;
    const q = Math.random(), kind = q < (g.red ? 0.56 : 0.70) ? 'marcheur' : q < (g.red ? 0.90 : 0.95) ? 'coureur' : 'costaud', n = kind === 'marcheur' ? Math.min(room, Math.round(rnd(1, 4.4))) : 1, gr = Math.random(); for (let i = 0; i < n; i++) { const x = S.x + (i ? rnd(-3, 3) : 0), z = S.z + (i ? rnd(-3, 3) : 0), y = C.ground(x, z, g.map.height(x, z) + 0.4, 0.5, 0); const lk = i ? pick(L) : look; const a = this.make(kind, this.geo.has(lk) ? lk : look, x, y, z, { group: gr }); if (a) { a.st = 'wander'; a.t = rnd(1, 4); if (Math.random() < (g.red ? 0.9 : 0.55)) { a.goal = { x: g.p.x + rnd(-22, 22), z: g.p.z + rnd(-22, 22) }; a.t = rnd(12, 26); } } }
  }
  // un mort devant le joueur, depuis l'écran Test
  test(kind = 'marcheur', dist = 7) { const g = this.g, look = pick(this.looks(g.p.x, g.p.z)); if (!this.lods(look)) { this.pendT = { kind, dist, n: 0 }; return false; } const yaw = g.cam.yaw, x = g.p.x - Math.sin(yaw) * dist, z = g.p.z - Math.cos(yaw) * dist, y = g.world.colliders.ground(x, z, g.p.y + 0.6, 0.6, 0); const a = this.make(kind, look, x, y, z, { yaw: yaw }); if (a) { a.test = true; a.st = 'chase'; a.t = 20; } return !!a; }

  // ---------------------------------------------------------------- sens
  sight(a) {
    const g = this.g, b = a.b, p = g.p, dx = p.x - b.x, dz = p.z - b.z, d = a.d; if (g.dead) return false; const dark = isNight(g.hour) && !g.lamp?.on ? 0.55 : 1, R = 35 * dark * (g.body.speed > 5 ? 1.25 : 1); if (d < 3 && Math.abs(p.y - b.y) < 2.2) return true; if (d > R) return false; const an = Math.abs(wrap(Math.atan2(dx, dz) - b.yaw)); if (an > 0.96 && a.st !== 'chase') return false; const y0 = b.y + (a.crawl ? 0.4 : 1.55), y1 = p.y + 1.2; return g.world.colliders.sweep(b.x, y0, b.z, p.x, y1, p.z, 0.06, 0) > Math.hypot(d, y1 - y0) - 0.6;
  }
  hear(a, N) { if (a.st === 'dead' || a.st === 'flee') return; const d = Math.hypot(a.b.x - N.x, a.b.z - N.z); if (d > N.r) return; if (a.st === 'chase' && a.see > 0) return; a.last = { x: N.x + rnd(-2, 2), z: N.z + rnd(-2, 2), y: N.y ?? a.b.y }; if (a.st !== 'seek' && a.st !== 'chase' && d > 8) { a.st = 'listen'; a.t = rnd(0.4, 1.3); } else { a.st = 'seek'; a.t = 16; } }
  alert(a) { if (a.st === 'chase') return; const was = a.st; a.st = 'chase'; a.t = 12; if (was !== 'listen' || Math.random() < 0.6) this.say(a, a.kind === 'coureur' ? 'scream' : 'growl'); for (const o of this.L) if (o !== a && o.st !== 'dead' && o.st !== 'chase' && o.st !== 'flee' && Math.hypot(o.b.x - a.b.x, o.b.z - a.b.z) < 13) { o.st = 'listen'; o.t = rnd(0.3, 0.9); o.last = { x: this.g.p.x, z: this.g.p.z, y: this.g.p.y }; } }
  say(a, what) { const g = this.g, b = a.b; if (g.snd.dead && a.d < 60) g.snd.dead(what, a.kind, a.d, b.x - g.p.x, b.z - g.p.z, g.cam.yaw, b.p.roll); }

  // ---------------------------------------------------------------- boucle
  update(dt0) {
    const g = this.g, dt = dt0 * this.slow, p = g.p, day = !isNight(g.hour) && !this.force; this.t += dt; if (this.pendT && (this.pendT.n += dt) < 20) { const q = this.pendT; if (this.test(q.kind, q.dist)) this.pendT = null; } else this.pendT = null;
    if ((this.preT = (this.preT || 0) - dt) <= 0) { this.preT = 1.5; if (g.hour > 19 || g.hour < 5.5) { const k = this.wait.size ? null : this.looks(p.x, p.z).find(k => !this.geo.has(k)); if (k) this.lods(k); } } if ((this.spT -= dt) <= 0) { this.spT = rnd(0.8, 2.2); if (!g.dead) this.spawn(); } const N = g.cbt?.noise; if (N && N !== this.heard) { this.heard = N; for (const a of this.L) this.hear(a, N); }
    // pas de course et chocs s'entendent aussi
    if (g.body.speed > 5.2 && (this.stT = (this.stT || 0) - dt) <= 0) { this.stT = 0.6; for (const a of this.L) if (a.d < 13) this.hear(a, { x: p.x, z: p.z, y: p.y, r: 13 }); }
    const cam = g.cam.pos, fx = -Math.sin(g.cam.yaw), fz = -Math.cos(g.cam.yaw); let chase = 0, bodies = 0; if (this.L.some(a => a.st !== 'dead' && a.d < 26)) this.flow.update(p, dt, g.q.detail ? 1.1 : 0.7); const C = g.world.colliders;
    for (let i = this.L.length - 1; i >= 0; i--) {
      const a = this.L[i], b = a.b; a.d = Math.hypot(p.x - b.x, p.z - b.z); const cx = b.x - cam.x, cz = b.z - cam.z, dc = Math.hypot(cx, cz); a.vis = dc < 4 || (cx * fx + cz * fz) / Math.max(0.1, dc) > 0.42; if (!Number.isFinite(b.x + b.y + b.z)) { this.drop(a); continue; }
      if (a.st === 'dead') { bodies++; if ((bodies > this.bodies || a.d > 110) && !a.vis) { this.drop(a); continue; } if (b.rag && !b.rag.sleep) b.fall(dt, C); b.show(dc, dc < 90 && (a.vis || dc < 12)); continue; }
      if ((a.d > 135 && !a.vis) || (day && !a.vis && a.d > 24 && !a.test) || (day && a.d > 70 && !a.test)) { this.drop(a); continue; }
      if (day && a.st !== 'flee' && !a.test && g.hour < 20) { a.st = 'flee'; a.t = 60; const an = Math.atan2(b.x - p.x, b.z - p.z); a.goal = { x: b.x + Math.sin(an) * 90, z: b.z + Math.cos(an) * 90 }; }
      a.tk -= dt; if (a.tk <= 0) { a.tk = a.d < 14 ? 0.16 : a.d < 40 ? 0.35 : 0.8; this.think(a); } this.move(a, dt); if (a.st === 'chase') chase++;
      // l'image : fluide de près, une image sur deux ou trois au loin
      a.pend += dt; const ev = dc < 18 ? 1 : dc < 40 ? 2 : 3; if (a.vis || dc < 10) { if ((g.frameN + i) % ev === 0 || dc < 18) { b.reach = a.st === 'chase' && a.d < 9 ? 1 : a.st === 'chase' ? 0.45 : 0; b.crawl = a.crawl ? 1 : 0; b.v = a.v; const ty = Math.atan2(p.x - b.x, p.z - b.z); b.lookY = a.st === 'chase' || a.d < 6 ? wrap(ty - b.yaw) : a.gz || 0; b.lookP = a.st === 'chase' && a.d < 12 ? clamp(-(p.y + 1.45 - b.y - (a.crawl ? 0.35 : 1.5)) / Math.max(1, a.d), -0.5, 0.5) : 0; b.pose(a.pend, (x, z) => C.ground(x, z, b.y + 0.05, 0.36, 0), dc > 22); a.pend = 0; } b.show(dc, true); } else { b.show(dc, false); b.fresh = true; if (a.pend > 0.4) a.pend = 0; }
      if ((a.moan -= dt) <= 0) { a.moan = rnd(4, 11) * (a.st === 'chase' ? 0.55 : 1); this.say(a, a.st === 'chase' ? 'growl' : 'moan'); }
      if (a.bleed > 0) { a.bleed -= dt; if ((a.blT = (a.blT || 0) - dt) <= 0) { a.blT = rnd(0.25, 0.7); g.cbt?.drip?.(b.x + rnd(-0.2, 0.2), b.z + rnd(-0.2, 0.2), b.y + 0.4, rnd(0.04, 0.10)); } }
    }
    this.hot += ((chase ? 1 : 0) - this.hot) * (1 - Math.exp(-dt * 0.8)); this.crowd(dt);
  }
  think(a) {
    const g = this.g, b = a.b, p = g.p; a.t -= a.d < 14 ? 0.16 : a.d < 40 ? 0.35 : 0.8; if (a.st === 'flee') { if (a.t <= 0) a.t = 5; return; } const s = this.sight(a); if (s) { a.see = 1.6; a.last = { x: p.x, z: p.z, y: p.y }; this.alert(a); a.t = 9; a.stay = 0; } else a.see = Math.max(0, a.see - 0.3);
    if (a.st === 'chase' && !s) { if (g.dead) { a.st = 'wander'; a.goal = null; a.t = 2; } else if (a.t <= 0) { if (a.tgt || (a.flowed && a.d < 16 && (a.stay = (a.stay || 0) + 1) < 4)) a.t = 9; else { a.st = 'seek'; a.t = 14; a.stay = 0; } } } else if (a.st === 'listen') { if (a.last) a.gz = clamp(wrap(Math.atan2(a.last.x - b.x, a.last.z - b.z) - b.yaw), -1, 1); if (a.t <= 0) { a.st = a.last ? 'seek' : 'wander'; a.t = 16; a.gz = 0; } }
    else if (a.st === 'seek') { if (!a.last || Math.hypot(a.last.x - b.x, a.last.z - b.z) < 1.6 || a.t <= 0) { a.st = 'wander'; a.t = rnd(2, 5); a.goal = null; a.last = null; } }
    else if (a.st === 'wander' && a.t <= 0) { if (a.goal || Math.random() < 0.4) { a.goal = null; a.t = rnd(2, 6); a.gz = rnd(-0.8, 0.8); } else { const m = a.group ? this.L.find(o => o !== a && o.group === a.group && o.st !== 'dead' && o.goal) : null, an = rnd(0, 6.28), d = rnd(4, 13); a.goal = m ? { x: m.goal.x + rnd(-2, 2), z: m.goal.z + rnd(-2, 2) } : { x: b.x + Math.sin(an) * d, z: b.z + Math.cos(an) * d }; a.t = rnd(6, 14); a.gz = 0; } }
  }
  move(a, dt) {
    const g = this.g, b = a.b, K = a.K, p = g.p, C = g.world.colliders, M = g.map; let want = 0, yaw = b.yaw, tr = 2.4; const car = g.cars.cur, foe = Math.abs(p.y - b.y) > 1.25 ? Math.max(a.d, 3) : a.d;
    if (b.atk >= 0) { // attaque : 0,4 s de préparation, donc on peut l'esquiver
      const T = 0.98, was = b.atk, W = a.tgt; b.atk += dt / T; yaw = W ? Math.atan2(W.x - b.x, W.z - b.z) : Math.atan2(p.x - b.x, p.z - b.z); tr = b.atk < 0.40 ? 5 : 1.2; want = !W && b.atk > 0.38 && b.atk < 0.56 ? 1.5 : 0; if (W && was < 0.47 && b.atk >= 0.47) { if (g.sites.hurt(W.p, K.brk * rnd(0.8, 1.2), W.x, b.y + 1.2, W.z)) this.flow.age = 9; } else if (was < 0.47 && b.atk >= 0.47) { const an = Math.abs(wrap(yaw - b.yaw)); if (foe < REACH + (car ? 0.9 : 0.42) && an < 0.85 && Math.abs(p.y - b.y) < 1.5 && !g.dead && (car || this.bare(a))) { g.hit(K.dmg * rnd(0.85, 1.15), 'bite', b); this.say(a, 'bite'); } else this.say(a, 'miss'); } if (b.atk >= 1) { b.atk = -1; a.tgt = null; a.cd = rnd(0.25, 0.9); }
    } else {
      a.cd -= dt; let goal = null; if (a.st === 'chase') { if (a.strict > 0) a.strict -= dt; const w = this.flow.next(b.x, b.y, b.z, this.way, a.strict > 0 ? 1 : 4); a.flowed = !!w; goal = w && (w.n > 2.2 || w.br) ? w : p; const wall = w && w.br && Math.hypot(w.x - b.x, w.z - b.z) < 0.72 ? w.br : null; const top = a.crawl ? 0.55 : K.v * a.m * (a.legs > 0.5 ? 0.6 : 1); want = top; if (K.wind) { if (a.wind > 0) { a.wind -= dt; if (a.wind <= 0) a.rest = rnd(3.5, 5.5); } else { want = Math.min(want, 1.9); a.rest -= dt; if (a.rest <= 0) a.wind = K.wind; } } if (wall) { want = 0; if (a.cd <= 0 && b.dead === 0) { b.atk = 0; a.tgt = { p: wall.p, x: w.x, z: w.z }; if (Math.random() < 0.4) this.say(a, 'attack'); } } else if (foe < HOLD + 0.25) want = foe < HOLD ? 0 : Math.min(want, 1); const dy = Math.abs(p.y - b.y); if (foe < REACH + (car ? 0.8 : 0) + (K.wind && a.wind > 0 ? 0.55 : 0) && dy < 1.3 && a.cd <= 0 && !g.dead && b.dead === 0 && b.atk < 0 && (car || this.bare(a))) { b.atk = 0; a.tgt = null; this.say(a, 'attack'); } }
      else if (a.st === 'seek') { goal = a.last; want = a.crawl ? 0.5 : K.v * a.m * (K.wind ? 0.45 : 0.9); } else if (a.st === 'flee') { goal = a.goal; want = a.crawl ? 0.5 : Math.max(1.6, K.v * 0.8); } else if (a.goal) { goal = a.goal; want = a.crawl ? 0.35 : K.walk * a.m; if (Math.hypot(goal.x - b.x, goal.z - b.z) < 0.9) { a.goal = null; a.t = rnd(2, 6); want = 0; goal = null; } } if (a.st === 'listen') want = 0;
      if (goal) { yaw = Math.atan2(goal.x - b.x, goal.z - b.z); tr = K.wind && a.st === 'chase' ? 6 : 3; // sans carte de chemins : il contourne ce qui barre la route
        if (!(a.st === 'chase' && a.flowed) && want > 0) { a.avT -= dt; if (a.avT <= 0) { a.avT = 0.22; const L = clamp(a.v * 0.7 + 1.2, 1.3, 4), y = b.y + 0.62, f = o => { const x = b.x + Math.sin(yaw + o) * L, z = b.z + Math.cos(yaw + o) * L; if (M.waterLevel(x, z) > M.height(x, z) + 0.8) return 0; return C.sweep(b.x, y, b.z, x, y, z, 0.27, 0) / L; }; let best = 0, bs = f(0); if (bs < 0.97) for (const o of [0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.4, -2.4]) { const s = f(o * a.side) - Math.abs(o) * 0.12; if (s > bs + 0.04) { bs = s; best = o * a.side; } } a.av = best; } yaw += a.av; } }
    }
    const st = 1 - 0.85 * smooth(0.03, 0.5, Math.abs(b.o.p) + b.o.k * 1.4); want *= st; const dy = wrap(yaw - b.yaw); if (want > 0.05 || b.atk >= 0 || a.st === 'chase') b.yaw = wrap(b.yaw + clamp(dy * 5, -tr, tr) * dt); if (Math.abs(dy) > 1.1) want *= 0.35; a.v += clamp(want - a.v, -7 * dt, (K.wind ? 7 : 2.6) * dt); a.kvx *= Math.exp(-6 * dt); a.kvz *= Math.exp(-6 * dt);
    const q = this.pp || (this.pp = { x: 0, z: 0 }), sx = Math.sin(b.yaw), sz = Math.cos(b.yaw), vx = sx * a.v + a.kvx, vz = sz * a.v + a.kvz; q.x = b.x + vx * dt; q.z = b.z + vz * dt; const far = a.d > 45 && !a.vis; if (!far) C.push(q, a.crawl ? 0.30 : 0.27, b.y, b.y + (a.crawl ? 0.5 : 1.55), 0.44); const wl = M.waterLevel(q.x, q.z); if (wl > -900 && wl - M.height(q.x, q.z) > 1.15) { q.x = b.x; q.z = b.z; a.side = -a.side; a.avT = 0; }
    const got = Math.hypot(q.x - b.x, q.z - b.z), exp = Math.abs(a.v) * dt; if (exp > 0.004 && got < exp * 0.35) { a.stuck += dt; if (a.stuck > 0.9) { a.stuck = 0; a.strict = 1.6; a.side = -a.side; a.av = rnd(-2, 2); a.avT = 0.9; if (a.st === 'wander') a.goal = null; } } else a.stuck = Math.max(0, a.stuck - dt * 2); b.x = q.x; b.z = q.z;
    const gr = far ? M.height(b.x, b.z) : C.ground(b.x, b.z, b.y + 0.02, 0.44, 0.05); if (b.y - gr > 0.55) { a.vy -= 16 * dt; b.y += a.vy * dt; if (b.y <= gr) { b.y = gr; if (a.vy < -9) { this.kill(a, V(sx * 0.3, -0.4, sz * 0.3), null, 1); return; } b.o.vk += -a.vy * 0.8; a.vy = 0; } } else { a.vy = 0; b.y += (gr - b.y) * (1 - Math.exp(-18 * dt)); if (Math.abs(gr - b.y) > 0.5) b.y = gr; }
    if (car && a.d < 6) this.ram(a, car);
  }
  // ils ne se superposent pas, ni avec le joueur
  // rien entre lui et le joueur : on ne mord pas à travers un mur
  bare(a) { const b = a.b, p = this.g.p, y = Math.max(b.y, p.y) + 1.05; return this.g.world.colliders.sweep(b.x, y, b.z, p.x, y, p.z, 0.03, 0) > a.d - 0.04; }
  crowd() { const L = this.L, p = this.g.p; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.st === 'dead' || a.d > 45) continue; const b = a.b; for (let j = i + 1; j < L.length; j++) { const c = L[j]; if (c.st === 'dead') continue; const o = c.b, dx = o.x - b.x, dz = o.z - b.z, d2 = dx * dx + dz * dz, R = 0.60; if (d2 > R * R || Math.abs(o.y - b.y) > 1.2) continue; const d = Math.sqrt(d2) || 1e-3, k = (R - d) / d * 0.30; b.x -= dx * k; b.z -= dz * k; o.x += dx * k; o.z += dz * k; } if (!this.g.cars.cur && a.d < 0.62 && Math.abs(p.y - b.y) < 1.4) { const d = Math.max(0.05, a.d), k = (0.62 - d) / d * 0.6; b.x -= (p.x - b.x) * k; b.z -= (p.z - b.z) * k; } } }

  // ---------------------------------------------------------------- tirs et coups (même forme que les animaux)
  cast(o, d, max) { let best = null; for (const a of this.L) { if (!a.b.lods) continue; const h = a.b.cast(o, d, best ? best.t : max); if (h) { const p = V().copy(d).multiplyScalar(h.t).add(o), A = a.b.bone(h.i, V()), n = p.clone().sub(A); n.addScaledVector(d, -n.dot(d)).addScaledVector(d, -0.6 * (n.length() + 0.02)).normalize(); best = { t: h.t, n, kind: 'flesh', part: h.part, obj: a, side: h.side }; a.side0 = h.side; } } return best; }
  aim(o, d, p) { let best = null, bs = 1; for (const a of this.L) { if (a.st === 'dead') continue; const b = a.b, c = b.bone(2, V()); if (a.crawl) c.copy(b.bone(4, V())); const dp = Math.hypot(b.x - p.x, b.z - p.z); if (dp > 45) continue; const v = V().subVectors(c, o), l = v.length(), an = Math.acos(clamp(v.dot(d) / l, -1, 1)), lim = clamp(0.62 / Math.max(0.6, dp) + 0.030, 0.045, 0.50), s = an / lim; if (s < bs) { bs = s; best = { a, c, s, dp }; } } return best; }
  damage(a, n, dir, part, p, D, imp = 3) {
    const b = a.b, melee = D?.cls?.startsWith('melee'); if (a.st === 'dead') { b.push(p, dir, imp); b.wound(p, 0.045); return { crit: false }; } const crit = part === 'head', q = n * (crit ? 3 : part === 'legs' ? 0.7 : part === 'arm' ? 0.6 : 1); a.hp -= q; a.bleed = Math.min(9, (a.bleed || 0) + 2); b.wound(p, clamp(0.028 + q * 0.0006, 0.03, 0.085)); if (part === 'legs') { a.legs += q / a.max; if (a.legs > 0.62 && !a.crawl && a.kind !== 'costaud') { a.crawl = true; a.hp = Math.max(a.hp, 8); } }
    if (a.hp <= 0) { this.kill(a, dir, p, imp * (melee ? 1.3 : 1)); return { crit, kill: true }; } const k = clamp(q / 34, 0.35, 1.7) / (a.kind === 'costaud' ? 2.6 : 1); b.flinch(dir, part, a.side0 || 'L', k); a.v *= clamp(1 - k * 0.55, 0, 1); if (b.atk >= 0 && b.atk < 0.45 && k > 0.55) { b.atk = -1; a.cd = rnd(0.3, 0.7); } const kn = clamp(imp * 0.22 * k, 0, 2.4); a.kvx += dir.x * kn; a.kvz += dir.z * kn; if (Math.random() < 0.6) this.say(a, 'hurt'); if (a.st !== 'chase') { a.last = { x: this.g.p.x, z: this.g.p.z, y: this.g.p.y }; this.alert(a); } a.t = 14; return { crit };
  }
  kill(a, dir, p, imp, car = false) { const g = this.g, b = a.b; if (a.st === 'dead') return; if (b.lods && b.fresh) { b.pose(1 / 60, (x, z) => g.world.colliders.ground(x, z, b.y + 0.05, 0.36, 0), true); b.fresh = false; } a.st = 'dead'; a.goal = null; this.kills++; this.say(a, 'die'); b.collapse(p, dir, clamp(imp * 0.62, 0.7, car ? 13 : 7)); a.tags = Math.round(rnd(...a.K.tags)); g.onUndead?.(a); }
  blast(p, R, n) { for (const a of [...this.L]) { const b = a.b, c = V(b.x, b.y + (a.crawl || a.st === 'dead' ? 0.3 : 0.95), b.z), d = c.distanceTo(p); if (d < R * 1.4) { const v = c.clone().sub(p).setY(0.6).normalize(); a.side0 = 'L'; this.damage(a, n * (1 - d / (R * 1.5)), v, 'body', c.addScaledVector(v, -0.12), null, 11); } } }
  // renversé par la voiture du joueur : poussé au pas, projeté dès que ça va vite
  ram(a, c) {
    const g = this.g, b = a.b, y = c.yaw, cs = Math.cos(y), s = Math.sin(y), dx = b.x - c.p.x, dz = b.z - c.p.z, lx = dx * cs - dz * s, lz = dx * s + dz * cs, ex = c.B.hx + 0.26 - Math.abs(lx), ez = c.B.hz + 0.26 - Math.abs(lz); if (ex <= 0 || ez <= 0 || Math.abs(b.y - c.p.y) > 1.5) return; const sp = c.v.length();
    if (sp < 3 || (a.hitT || 0) > this.t) { const ux = ex < ez ? Math.sign(lx || 1) * ex : 0, uz = ex < ez ? 0 : Math.sign(lz || 1) * ez; b.x += ux * cs + uz * s; b.z += -ux * s + uz * cs; return; } a.hitT = this.t + 0.5; const big = a.kind === 'costaud', q = V(c.v.x, 0, c.v.z).normalize(), P = V(b.x - q.x * 0.22, b.y + (a.crawl ? 0.25 : 0.85), b.z - q.z * 0.22), side = clamp(lz / c.B.hz, -1, 1) * 0.35, d = V(q.x + s * side, 0.34 + rnd(0, 0.16), q.z + cs * side).normalize(); a.hp -= sp * 13; g.cbt.blood(P, d, 60); b.wound(P, 0.09);
    if (a.hp <= 0) this.kill(a, d, P, clamp(sp * 0.95, 4, 17), true); else { a.kvx += q.x * sp * 0.8; a.kvz += q.z * sp * 0.8; a.side0 = 'L'; b.flinch(d, 'body', 'L', 1.6); b.atk = -1; } g.cars.bang(c, Math.min(7, sp * 0.42), P, true); c.hp = Math.max(0, c.hp - sp * (big ? 0.35 : 0.12)); c.v.multiplyScalar(big ? 0.80 : 0.94);
  }
  // fouille d'un corps
  near(p, fx, fz) { let best = null, bd = 1.9; for (const a of this.L) { if (a.st !== 'dead' || a.done || a.b.dead < 0.9) continue; const b = a.b, d = Math.hypot(b.x - p.x, b.z - p.z); if (d > bd || Math.abs(b.r.root.y - p.y) > 1.4 || ((b.x - p.x) * fx + (b.z - p.z) * fz) / Math.max(0.3, d) < -0.2) continue; bd = d; best = { a, act: ['Search', a.K.name, 'bagIn'] }; } return best; }
  dispose() { for (const a of this.L) a.b.dispose(); for (const b of this.pool) b.dispose(); this.L.length = this.pool.length = 0; for (const l of this.geo.values()) for (const g of l) g.dispose(); this.geo.clear(); }
}
