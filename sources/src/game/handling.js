// État de l'arme en main : cadence, recharge étape par étape, frappe, corde tendue. Pilote les pièces mobiles et les bras.
import { WEAPONS } from '../data/weapons.js';
import { RELOAD, track } from './arms.js';
import { rest } from './gunparts.js';
import { clamp, smooth } from '../world/noise.js';

// rotation du buste selon la tenue : [repos, visée]
export const STANCE = { long: [-0.34, -0.74], pistol: [-0.14, -0.20], bow: [-0.55, -1.12], melee1: [-0.18, -0.30], melee2: [-0.30, -0.45] };
export class Handler {
  constructor() { this.g = null; this.clear(); }
  clear() { this.idle = false; this.cool = 0; this.rel = null; this.sw = null; this.cycle = 0; this.t = 0; this.draw = 0; this.drawing = false; this.combo = 0; this.recoil = 0; this.snds = []; this.trig = 0; this.empty = false; this.cocked = true; this.chamber = true; this.hold = { gun: null, aim: 0, pitch: 0, yaw: 0, speed: 0, run: false, phase: 0, reload: null, swing: null, hands: null, bolt: 0 }; }
  set(g) { this.clear(); this.g = g; if (g) { Object.assign(g.s, rest()); const id = g.id; if (id === 'arbalete') g.s.d = 1; if (id === 'canon_main' || id === 'revolver') g.s.h = 1; } }
  get D() { return this.g ? WEAPONS[this.g.id] : null; }
  get busy() { return !!this.rel || !!this.sw; }
  // début de recharge ; empty : chargeur vide
  reload(empty, loaded = 0) { if (!this.g || this.rel || this.sw || !this.D.mag) return false; const R = RELOAD[this.g.id]; this.rel = { u: 0, R, T: this.D.rl, empty, k: 0, w: 0 }; void loaded; return true; }
  cancel() { this.rel = null; const g = this.g; if (g) { g.s.m = 0; g.s.mv = null; g.s.o = 0; g.s.e = 0; g.s.g = 0; g.s.n = 0; g.s.v = 0; g.s.l = 0; } }
  // tir : anime la culasse, le barillet, la pompe, le verrou
  fire(last) { const g = this.g, id = g.id; this.cycle = 1e-3; this.trig = 1; this.cool = this.D.rate; if (id === 'revolver') this.rot = (g.s.r + Math.PI / 3); if (id === 'arbalete' || id === 'arc') { g.s.a = -1; g.s.d = id === 'arc' ? g.s.d : 0; this.snap = 1; this.draw = 0; this.drawing = false; } this.last = last; }
  // l'arme sort : on fait monter une cartouche, au bruit et au geste
  rack() { const id = this.g?.id; if (this.rel || this.sw || this.cycle > 0) return; if (id === 'pompe') { this.cycle = 0.21; this.cool = 0.46; this.idle = true; } else if (id === 'carabine') { this.cycle = 0.26; this.cool = 0.9; this.idle = true; } else if (id === 'pistolet' || id === 'mitraillette' || id === 'fusil_assaut') { this.cycle = 1e-3; this.last = false; this.cool = 0.12; } }
  swing() { const D = this.D; if (this.sw || this.rel) return null; let k = D.swing; if (k === 'slash' && this.combo++ % 2) k = 'back'; else if (k === 'stab') k = ['thrust', 'kslash', 'kback'][this.combo++ % 3]; const T = D.rate * 1.02; this.sw = { u: 0, k, T, hit: false }; this.cool = D.rate; return this.sw; }
  // renvoie les sons à jouer ; onStep(quoi) : 'loaded' quand la recharge aboutit, 'hit' au moment de l'impact
  step(dt, on) {
    const g = this.g; if (!g) return; const s = g.s, D = this.D, id = g.id; this.t += dt; this.cool = Math.max(0, this.cool - dt); this.trig *= Math.exp(-9 * dt); s.t = Math.max(this.trig, this.drawing ? 0.6 : 0);
    if (this.rel) { const r = this.rel, was = r.u; r.u = Math.min(1, r.u + dt / r.T); r.w = Math.min(1, r.w + dt * 7); for (const [t, n] of r.R.snd) if (was < t && r.u >= t) on('snd', n); for (const k in r.R.parts) { if (id === 'pistolet' && k === 's' && !r.empty) continue; s[k] = track(r.R.parts[k], r.u); } if (id === 'arc' && r.R.back) s.d = 0; if (r.u >= 1) { this.rel = null; s.e = 0; s.n = 0; s.m = 0; s.mv = null; on('loaded'); } }
    if (this.sw) { const w = this.sw; w.u += dt / w.T; const h = D.hit / D.rate; if (!w.hit && w.u >= h) { w.hit = true; on('hit'); } if (w.u >= 1) this.sw = null; }
    if (this.cycle > 0) { const c = this.cycle += dt; const q = (a, b) => clamp((c - a) / (b - a)), bump = (a, b, e) => c < b ? q(a, b) : 1 - q(b, e); let end = 0.2;
      if (id === 'pistolet') { s.s = this.last ? q(0, 0.03) : bump(0, 0.03, 0.10); end = 0.12; } else if (id === 'mitraillette') { s.s = bump(0, 0.022, 0.062); end = 0.07; } else if (id === 'fusil_assaut') { s.s = bump(0, 0.03, 0.085); end = 0.09; } else if (id === 'revolver') { s.h = c < 0.03 ? 1 - q(0, 0.02) : q(0.16, 0.34); s.r = c < 0.16 ? s.r : s.r + (this.rot - s.r) * Math.min(1, q(0.16, 0.34) + 0.02); end = 0.36; if (c >= end) { s.r = this.rot; s.h = 1; } }
      else if (id === 'pompe') { s.p = bump(0.24, 0.42, 0.64); end = 0.66; if (c - dt < 0.40 && c >= 0.40 && !this.idle) on('case'); if (c - dt < 0.26 && c >= 0.26) on('snd', 'pumpback'); if (c - dt < 0.60 && c >= 0.60) on('snd', 'pumpfwd'); } else if (id === 'carabine') { s.b = c < 0.8 ? q(0.28, 0.42) : 1 - q(1.02, 1.14); s.s = bump(0.42, 0.62, 0.98); s.s = c < 0.70 ? q(0.42, 0.60) : 1 - q(0.80, 1.0); end = 1.16; if (c - dt < 0.55 && c >= 0.55 && !this.idle) on('case'); if (c - dt < 0.32 && c >= 0.32) on('snd', 'boltup'); if (c - dt < 0.58 && c >= 0.58) on('snd', 'boltback'); if (c - dt < 0.98 && c >= 0.98) on('snd', 'boltin'); }
      else if (id === 'arc') { s.d = Math.max(0, s.d - dt / 0.03); end = 0.1; } else if (id === 'canon_main') { s.h = 1 - q(0, 0.03); end = 0.05; }
      if (c >= end) { this.cycle = 0; this.idle = false; if (id === 'pistolet' && !this.last) s.s = 0; } }
    if (id === 'arc' && !this.rel && !this.cycle) { this.draw = clamp(this.draw + (this.drawing ? dt / D.draw : -dt / 0.25)); s.d = smooth(0, 1, this.draw) * 0.98 + 0; if (this.drawing && this.draw >= 1) s.d = 0.98 + Math.sin(this.t * 19) * 0.004; }
    if (id === 'canon_laser') s.v = Math.max(s.v, 0);
    this.hold.bolt = id === 'carabine' && this.cycle > 0 ? smooth(0.16, 0.26, this.cycle) * (1 - smooth(1.06, 1.16, this.cycle)) : 0;
  }
  // décrit la pose à la classe Arms et règle le buste
  pose(s, o) {
    const g = o.hide ? null : this.g, h = this.hold; h.gun = g; h.fp = o.fp || 0; h.block = o.block || 0; h.left = null; h.tilt = null; h.using = null; if (!g) { s.stance = 0; s.wide = 0; s.aim = 0; s.long = 0; h.aim = 0; h.hands = o.hands || null; s.hold = h; return; } const D = this.D, A = STANCE[D.cls]; h.aim = o.want ?? o.aim; h.pitch = o.pitch; h.yaw = o.yaw; h.speed = o.speed; h.run = o.run; h.ax = o.ax; h.az = o.az; h.vy = o.vy; h.land = o.land; h.byaw = o.byaw; h.phase = o.phase; h.hands = null; h.reload = this.rel ? { u: this.rel.u, w: this.rel.w } : null; h.swing = this.sw ? { u: this.sw.u, k: this.sw.k } : null; const w = o.run ? 0.25 : 1; s.stance = ((1 - o.aim) * A[0] + o.aim * A[1]) * w + (o.twist || 0); s.wide = o.run ? 0 : 0.35 + 0.65 * o.aim; s.aim = o.aim; s.hold = h;
  }
  // démonstration de la galerie
  demo(dt, a, s, b) { const D = this.D, mel = D.cls.startsWith('melee'); this.dt0 = (this.dt0 || 0) + dt; const on = (k, v) => { void v; if (k === 'loaded') { this.pause = 0.6; if (this.g.id === 'arc') this.g.s.a = 1; } }; if (a !== this.was) { this.was = a; const g = this.g; this.set(g); this.pause = 0.7; this.n = 0; } this.pause -= dt; if (a === 'Aim and use') { if (mel) { if (this.pause < 0 && !this.sw) { this.swing(); this.pause = D.rate + 0.35; } } else if (this.g.id === 'arc') { if (this.rel) { /* on encoche */ } else if (this.g.s.a < 0) this.reload(true); else { this.drawing = this.pause < 0.2; if (this.draw >= 1 && this.pause < -1.4) { this.fire(true); this.kickArm = true; this.pause = 0.5; } } } else if (this.g.id === 'arbalete' || this.g.id === 'canon_main') { if (!this.rel && this.pause < 0) { if (this.n % 2) this.reload(true); else { this.fire(true); this.kickArm = true; this.pause = 0.7; } this.n++; } } else if (this.pause < 0 && this.cool <= 0 && !D.beam) { this.fire(false); this.kickArm = true; this.n++; if (D.auto ? this.n % 6 === 0 : this.n % 3 === 0) this.pause = 0.9; } } else if (a === 'Reload' && D.mag && !this.rel && this.pause < 0) { this.reload(true); if (D.each) this.pause = 0; }
    this.step(dt, on); this.pose(s, { aim: a === 'Aim and use' ? 1 : 0, pitch: 0, yaw: Math.PI, speed: Math.hypot(b.vx, b.vz), run: b.sprint, phase: this.ph || 0, twist: this.twist || 0 }); }
}
