// Sac du joueur : 100, 200 ou 300 objets selon le sac porté, 4 ou 5 places d'armes.
// Munitions, matériaux et Tags sont rangés à part et ne comptent pas.
import { ITEMS, BAGS, FREE, MATS, sizeOf } from '../data/items.js';

const ORDER = { soin: 0, arme: 1, pose: 2, objet: 3 }, RANK = { legende: 0, epique: 1, rare: 2, peu: 3, commun: 4 }, MAX = 999999;
export class Bag {
  constructor() { this.level = 0; this.items = []; this.guns = Array(5).fill(null); this.ammo = {}; this.mats = {}; this.tags = 0; this.cur = -1; this.ver = 0; }
  get cap() { return BAGS[this.level].slots; }
  get gcap() { return BAGS[this.level].guns; }
  get used() { let n = 0; for (const s of this.items) n += s.n * sizeOf(s.id); return n; }
  get room() { return this.cap - this.used; }
  store(id) { const k = ITEMS[id]?.kind; return k === 'munition' ? this.ammo : k === 'materiau' ? this.mats : null; }
  count(id) { if (id === 'tags') return this.tags; const S = this.store(id); if (S) return S[id] || 0; let n = 0; for (const s of this.items) if (s.id === id) n += s.n; return n; }
  // range n objets ; renvoie ce qui n'entre pas
  add(id, n = 1, x = null) {
    const d = ITEMS[id]; if (!d || !(n > 0)) return 0; this.ver++; if (id === 'tags') { this.tags = Math.min(MAX, this.tags + Math.round(n)); return 0; } if (d.kind === 'outil') return 0;
    const S = this.store(id); if (S) { S[id] = Math.min(MAX, (S[id] || 0) + n); return 0; }
    if (d.kind === 'sac') { if (d.level > this.level) { this.level = d.level; return 0; } return n; }
    if (d.kind === 'arme') { for (let i = 0; i < this.gcap; i++) if (!this.guns[i]) { this.guns[i] = { id, n: 1, ...(x || {}) }; if (this.cur < 0) this.cur = i; return 0; } }
    const z = sizeOf(id), k = Math.min(n, Math.floor(this.room / z)); if (k <= 0) return n; if (d.kind === 'arme') for (let i = 0; i < k; i++) this.items.push({ id, n: 1, ...(x || {}) }); else { const s = this.items.find(q => q.id === id); if (s) s.n += k; else this.items.push({ id, n: k }); } return n - k;
  }
  // y a-t-il de la place pour au moins un exemplaire ?
  fits(id) { const d = ITEMS[id]; if (!d) return false; if (FREE.has(d.kind)) return true; if (d.kind === 'sac') return d.level > this.level; if (d.kind === 'arme') for (let i = 0; i < this.gcap; i++) if (!this.guns[i]) return true; return this.room >= sizeOf(id); }
  take(id, n) {
    this.ver++; if (id === 'tags') { const q = Math.min(n, this.tags); this.tags -= q; return q; } const S = this.store(id); if (S) { const q = Math.min(n, S[id] || 0); S[id] = (S[id] || 0) - q; if (S[id] <= 0) delete S[id]; return q; }
    let k = n; for (let i = this.items.length - 1; i >= 0 && k > 0; i--) { const s = this.items[i]; if (s.id !== id) continue; const q = Math.min(k, s.n); s.n -= q; k -= q; if (s.n <= 0) this.items.splice(i, 1); } return n - k;
  }
  // coût : { id: n } ; tags compris
  has(c) { for (const k in c) if (this.count(k) < c[k]) return false; return true; }
  pay(c) { if (!this.has(c)) return false; for (const k in c) this.take(k, c[k]); return true; }
  // adresses : s0, s1... dans le sac ; g0..g4 pour les armes portées
  get(a) { return a[0] === 'g' ? this.guns[+a.slice(1)] : this.items[+a.slice(1)] || null; }
  move(a, b) {
    if (a === b) return false; const i = +a.slice(1), j = +b.slice(1), p = this.get(a); if (!p) return false; const gun = ITEMS[p.id].kind === 'arme';
    if (a[0] === 'g' && b[0] === 'g') { if (j >= this.gcap) return false; this.guns[i] = this.guns[j]; this.guns[j] = p; if (this.cur === i) this.cur = j; else if (this.cur === j) this.cur = i; }
    else if (a[0] === 's' && b[0] === 'g') { if (!gun || j >= this.gcap) return false; const q = this.guns[j]; this.items.splice(i, 1); this.guns[j] = p; if (q) this.items.push(q); }
    else if (a[0] === 'g') { if (this.room < sizeOf(p.id)) return false; this.guns[i] = null; this.items.push(p); } else return false; this.fix(); return true;
  }
  drop(a, n = Infinity) { const i = +a.slice(1), p = this.get(a); if (!p) return null; if (a[0] === 'g') this.guns[i] = null; else if (n < p.n) { p.n -= n; this.ver++; return { ...p, n }; } else this.items.splice(i, 1); this.fix(); return p; }
  fix() { this.ver++; if (this.cur >= 0 && !this.guns[this.cur]) this.cur = this.guns.findIndex((g, i) => g && i < this.gcap); }
  sort() { const v = s => (ORDER[ITEMS[s.id].kind] ?? 9) * 10 + RANK[ITEMS[s.id].r]; this.items.sort((a, b) => v(a) - v(b) || (a.id < b.id ? -1 : 1)); this.ver++; }
  // meilleur soin à utiliser tout de suite : le plus petit qui suffit
  best(life) { const miss = life.max - life.hp; if (miss < 8 && life.food < 70) { let f = null, fv = 1e9; this.items.forEach((s, i) => { const d = s && ITEMS[s.id]; if (!d?.food) return; const v = Math.abs(100 - life.food - d.food) + (s.id === 'viande' ? 25 : 0); if (v < fv) { fv = v; f = { id: s.id, a: 's' + i, n: s.n }; } }); if (f) return f; } let b = null, bv = 1e9; this.items.forEach((s, i) => { const d = ITEMS[s.id]; if (d.kind !== 'soin' || d.max) return; const p = Math.min(200, d.heal || d.regen || 0), v = (miss > 0 ? (p >= miss ? p - miss : 300 + miss - p) : p) + (s.id === 'viande' ? 500 : 0); if (v < bv) { bv = v; b = { id: s.id, a: 's' + i, n: s.n }; } }); return b; }
  toJSON() { return { l: this.level, i: this.items, g: this.guns, c: this.cur, a: this.ammo, m: this.mats, t: this.tags }; }
  load(o) {
    this.level = 0; this.items = []; this.guns.fill(null); this.ammo = {}; this.mats = {}; this.tags = 0; this.cur = -1; this.ver++; if (!o) return; this.level = Math.max(0, Math.min(2, o.l | 0)); const num = v => Math.max(0, Math.min(MAX, Math.floor(+v || 0)));
    for (const k in o.a || {}) if (ITEMS[k]?.kind === 'munition' && num(o.a[k])) this.ammo[k] = num(o.a[k]); for (const k of MATS) if (num(o.m?.[k])) this.mats[k] = num(o.m[k]); this.tags = num(o.t);
    // sauvegardes d'avant la version 9 : cases séparées, planches devenues du bois
    const put = s => { if (!s || !(s.n > 0)) return; if (s.id === 'planche') { this.mats.bois = (this.mats.bois || 0) + num(s.n) * 3; return; } const d = ITEMS[s.id]; if (!d || d.kind === 'sac' || d.kind === 'outil') return; if (s.id === 'tags') { this.tags += num(s.n); return; } const S = this.store(s.id); if (S) { S[s.id] = (S[s.id] || 0) + num(s.n); return; } if (d.kind === 'arme') { this.items.push({ ...s, n: 1 }); return; } const q = this.items.find(e => e.id === s.id); if (q) q.n += num(s.n); else this.items.push({ id: s.id, n: num(s.n) }); };
    for (const s of Array.isArray(o.i) ? o.i : Array.isArray(o.s) ? o.s : []) put(s); for (let i = 0; i < 5; i++) { const s = o.g?.[i]; this.guns[i] = s && ITEMS[s.id]?.kind === 'arme' ? { ...s, n: 1 } : null; } this.cur = Number.isInteger(o.c) && this.guns[o.c] ? o.c : this.guns.findIndex(Boolean);
  }
}

// Vie : soins, régénération, dégâts
export class Life {
  constructor() { this.reset(); }
  reset() { this.max = 100; this.hp = 100; this.regen = 0; this.regT = 0; this.boost = 1; this.boostT = 0; this.shown = 0; this.hurt = 0; this.food = 100; this.foodT = 0; this.calm = 0; }
  damage(n) { if (n <= 0 || this.hp <= 0) return; this.hp = Math.max(0, this.hp - n); this.calm = 0; this.shown = 5; this.hurt = Math.min(1, 0.35 + n / 60); }
  heal(d) { if (d.max) this.max = Math.min(200, this.max + d.max); if (d.heal) this.hp = Math.min(this.max, this.hp + d.heal); if (d.regen) { this.regen = d.regen / d.over; this.regT = Math.min(24, this.regT + d.over); } if (d.speed) { this.boost = d.speed; this.boostT = d.last; } if (d.food) { this.food = Math.min(100, this.food + d.food); this.foodT = 5; } this.shown = 5; }
  // la faim baisse en 40 min ; bien nourri, on se remet doucement ; à zéro, la vie descend, sans tuer
  step(dt, k = 1) { this.food = Math.max(0, this.food - dt * k / 24); this.foodT = Math.max(0, this.foodT - dt); this.calm += dt; if (this.food <= 0 && this.hp > 8) { this.hp = Math.max(8, this.hp - dt * 0.28); this.shown = 2; } else if (this.food > 65 && this.calm > 8 && this.hp > 0 && this.hp < this.max) this.hp = Math.min(this.max, this.hp + dt * 0.35); if (this.regT > 0) { this.regT -= dt; this.hp = Math.min(this.max, this.hp + this.regen * dt); this.shown = Math.max(this.shown, 1); } if (this.boostT > 0) { this.boostT -= dt; if (this.boostT <= 0) this.boost = 1; } this.shown = Math.max(0, this.shown - dt); this.hurt *= Math.exp(-2.6 * dt); }
  get visible() { return this.shown > 0 || this.hp < this.max * 0.5; }
  toJSON() { return { hp: Math.round(this.hp * 10) / 10, max: this.max, food: Math.round(this.food) }; }
  load(o) { this.reset(); if (!o) return; this.max = Math.max(100, Math.min(200, +o.max || 100)); this.hp = Math.max(1, Math.min(this.max, +o.hp || this.max)); if (o.food >= 0) this.food = Math.min(100, +o.food); }
}
