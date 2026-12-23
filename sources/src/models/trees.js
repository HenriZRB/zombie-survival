// 6 essences x 3 variantes. Un squelette par arbre, puis des maillages plus ou moins fins tirés du même squelette.
import * as THREE from 'three';
import { FloraGeo, v3 } from './florageo.js';
import { mulberry, clamp, lerp, smooth } from '../world/noise.js';
import { FL } from '../render/floratex.js';

export const SPECIES = ['chene', 'bouleau', 'pin', 'sapin', 'saule', 'mort'];
export const TREE_NAMES = { chene: 'Oak', bouleau: 'Birch', pin: 'Pine', sapin: 'Fir', saule: 'Willow', mort: 'Dead Tree' };
const TAU = Math.PI * 2, UP = v3(0, 1, 0);

// courbe avec petits coudes naturels
function path(a, b, bow, n, kink, R) {
  const pts = [], d = b.clone().sub(a), L = d.length();
  for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().addScaledVector(d, t).addScaledVector(bow, 4 * t * (1 - t)); if (i > 0 && i < n) p.add(v3((R() - 0.5), (R() - 0.5) * 0.7, (R() - 0.5)).multiplyScalar(kink * L)); pts.push(p); }
  return pts;
}
const at = (pts, t) => { const k = clamp(t) * (pts.length - 1), i = Math.min(pts.length - 2, k | 0); return pts[i].clone().lerp(pts[i + 1], k - i); };
const dirAt = (pts, t) => { const k = clamp(t) * (pts.length - 1), i = Math.min(pts.length - 2, k | 0); return pts[i + 1].clone().sub(pts[i]).normalize(); };
const sub = (pts, n) => { const o = []; for (let i = 0; i <= n; i++) o.push(at(pts, i / n)); return o; };

function skeleton(sp, variant) {
  const R = mulberry(9100 + SPECIES.indexOf(sp) * 97 + variant * 13), r = (a, b) => a + (b - a) * R();
  const S = { sp, branches: [], cards: [], H: 0, c: v3(), rad: v3(1, 1, 1), trunkR: 0.3 };
  const addCard = (p, dir, size, o = {}) => S.cards.push({ p: p.clone(), d: dir.clone().normalize(), s: size, a: R() * TAU, ph: R(), k: R(), ...o });

  if (sp === 'chene' || sp === 'bouleau' || sp === 'mort') {
    const P = {
      chene: [{ H: 14.5, tr: 0.44, h0: 0.22, rx: 5.4, ry: 4.3, cy: 9.4, limbs: 9 }, { H: 12.2, tr: 0.36, h0: 0.24, rx: 4.6, ry: 3.6, cy: 7.9, limbs: 8 }, { H: 16.5, tr: 0.55, h0: 0.20, rx: 6.3, ry: 4.9, cy: 10.7, limbs: 11 }],
      bouleau: [{ H: 15, tr: 0.155, h0: 0.24, rx: 2.5, ry: 5.2, cy: 9.6, limbs: 17 }, { H: 12.4, tr: 0.125, h0: 0.20, rx: 2.1, ry: 4.3, cy: 7.9, limbs: 14 }, { H: 17, tr: 0.18, h0: 0.28, rx: 2.9, ry: 5.8, cy: 11, limbs: 19 }],
      mort: [{ H: 10.5, tr: 0.33, h0: 0.30, rx: 3.6, ry: 3.9, cy: 7, limbs: 8 }, { H: 8.2, tr: 0.28, h0: 0.36, rx: 2.8, ry: 3, cy: 5.7, limbs: 6 }, { H: 12.8, tr: 0.36, h0: 0.32, rx: 3.3, ry: 4.6, cy: 8.8, limbs: 9 }],
    }[sp][variant];
    S.H = P.H; S.trunkR = P.tr; S.c.set(0, P.cy, 0); S.rad.set(P.rx, P.ry, P.rx);
    const bir = sp === 'bouleau', dead = sp === 'mort', lean = v3(r(-1, 1), 0, r(-1, 1)).multiplyScalar(bir ? 0.9 : 0.55), topH = bir ? P.H * 0.97 : P.H * (dead ? 0.9 : 0.80);
    const trunk = path(v3(0, -0.45, 0), v3(lean.x, topH, lean.z), v3(r(-0.5, 0.5), 0, r(-0.5, 0.5)).multiplyScalar(bir ? 0.6 : 1), 9, bir ? 0.010 : 0.017, R); trunk[1].x *= 0.2; trunk[1].z *= 0.2;
    const tr = t => P.tr * (bir ? Math.pow(1 - t * 0.93, 0.95) : Math.pow(1 - t * 0.86, 0.85));
    S.branches.push({ pts: trunk, r: t => tr(t), lv: 0, ph: 0 });
    for (let i = 0; i < P.limbs; i++) {
      const u = (i + 0.5) / P.limbs, t = lerp(P.h0, bir ? 0.93 : 0.96, Math.pow(u, bir ? 0.9 : 0.8)), a = trunk && at(trunk, t), az = i * 2.399 + r(-0.35, 0.35) + variant;
      const e = lerp(-0.42, 0.95, Math.pow(u, 0.8)) + r(-0.1, 0.1), ce = Math.sqrt(Math.max(0.05, 1 - Math.min(0.98, e * e))), f = r(0.78, 0.98);
      const end = v3(S.c.x + lean.x * t + Math.cos(az) * P.rx * ce * f, P.cy + e * P.ry * f + (bir ? 0.2 : 0), S.c.z + lean.z * t + Math.sin(az) * P.rx * ce * f);
      if (dead && R() < 0.4) end.lerp(a, r(0.35, 0.7));
      const L = end.distanceTo(a), bow = v3(0, bir ? L * 0.16 : L * r(0.02, 0.16) * (e > 0.3 ? -0.5 : 1), 0), pts = path(a, end, bow, 6, bir ? 0.018 : dead ? 0.055 : 0.042, R), r0 = Math.min(tr(t) * 0.62, bir ? 0.055 : 0.24) * r(0.8, 1.05);
      const broken = dead && R() < 0.45; S.branches.push({ pts, r: q => r0 * (broken ? 1 - 0.55 * q : Math.pow(1 - q * 0.94, 0.9)) + 0.004, lv: 1, ph: R(), cap: broken });
      const m = bir ? 4 : dead ? 3 : 5;
      for (let j = 0; j < m; j++) {
        const s = lerp(0.36, 0.98, (j + R() * 0.7) / m), b = at(pts, s), d = dirAt(pts, s), sd = (j & 1) ? 1 : -1, ax = v3().crossVectors(d, UP).normalize();
        const nd = d.clone().multiplyScalar(0.72).addScaledVector(ax, sd * r(0.5, 0.95)).addScaledVector(UP, r(-0.12, 0.5) - (bir ? 0.35 : 0)).normalize(), l2 = L * r(0.28, 0.46) * (1.15 - s * 0.5) + 0.35;
        const e2 = b.clone().addScaledVector(nd, l2), p2 = path(b, e2, v3(0, bir ? -l2 * 0.1 : l2 * 0.07, 0), 4, dead ? 0.07 : 0.05, R), r1 = Math.max(0.010, r0 * (1 - s * 0.85) * 0.62);
        S.branches.push({ pts: p2, r: q => r1 * (1 - q * 0.88) + 0.003, lv: 2, ph: R() });
        const kk = dead ? 2 : bir ? 3 : 4;
        for (let k = 0; k < kk; k++) {
          const s3 = lerp(0.3, 1, (k + 0.6 * R()) / (kk - 0.4)), b3 = at(p2, s3), d3 = dirAt(p2, s3), out = b3.clone().sub(S.c).divide(S.rad).normalize();
          const nd3 = d3.multiplyScalar(0.7).addScaledVector(out, 0.55).add(v3(r(-0.6, 0.6), r(-0.35, 0.55), r(-0.6, 0.6))).normalize();
          if (bir) nd3.y -= 0.9; nd3.normalize(); const l3 = r(0.35, 0.8);
          if (dead) { S.branches.push({ pts: path(b3, b3.clone().addScaledVector(nd3, l3 * 1.7), v3(), 3, 0.09, R), r: q => r1 * 0.42 * (1 - q * 0.8) + 0.002, lv: 3, ph: R() }); continue; }
          const e3 = b3.clone().addScaledVector(nd3, l3 * 0.6); S.branches.push({ pts: [b3, b3.clone().lerp(e3, 0.5).add(v3(0, 0.03, 0)), e3], r: q => 0.010 * (1 - q * 0.6) + 0.003, lv: 3, ph: R() });
          addCard(b3.clone().lerp(e3, 0.25), nd3, 1); addCard(b3, nd3.clone().addScaledVector(out, 0.8).add(v3(r(-0.7, 0.7), r(-0.5, 0.5), r(-0.7, 0.7))), 0.94);
        }
        if (!dead) addCard(at(p2, 0.55), nd.clone().addScaledVector(UP, 0.4), 0.9);
      }
    }
    // comble les trous de la couronne
    if (!dead) for (let i = 0; i < (bir ? 60 : 110); i++) { const y = 1 - 2 * (i + 0.5) / (bir ? 60 : 110), az = i * 2.399, s = Math.sqrt(1 - y * y), q = r(0.62, 0.86), o = v3(Math.cos(az) * s, y, Math.sin(az) * s); if (y < -0.72) continue; addCard(v3(S.c.x + lean.x * 0.6 + o.x * P.rx * q, P.cy + o.y * P.ry * q, S.c.z + lean.z * 0.6 + o.z * P.rx * q), o.clone().add(v3(r(-0.5, 0.5), bir ? -0.7 : r(-0.2, 0.5), r(-0.5, 0.5))), 1.05, { fill: true }); }
    S.layer = bir ? FL.bouleau : FL.chene; S.bark = bir ? FL.ecBouleau : dead ? FL.ecMort : FL.ecChene; S.tile = bir ? 0.5 : 0.95; S.flip = bir;
  } else if (sp === 'sapin') {
    const P = [{ H: 19, R: 3.3, tr: 0.27 }, { H: 14.5, R: 2.9, tr: 0.22 }, { H: 23, R: 3.7, tr: 0.33 }][variant];
    S.H = P.H; S.trunkR = P.tr; S.c.set(0, P.H * 0.42, 0); S.rad.set(P.R, P.H * 0.6, P.R); S.bark = FL.ecSapin; S.layer = FL.sapin; S.tile = 0.8;
    const trunk = path(v3(0, -0.4, 0), v3(r(-0.2, 0.2), P.H, r(-0.2, 0.2)), v3(r(-0.1, 0.1), 0, r(-0.1, 0.1)), 9, 0.003, R); S.branches.push({ pts: trunk, r: t => P.tr * Math.pow(1 - t * 0.98, 0.9) + 0.006, lv: 0, ph: 0 });
    let y = P.H * r(0.05, 0.09), k = 0;
    while (y < P.H - 0.35) {
      const t = y / P.H, L = P.R * Math.pow(1 - t, 0.82) + 0.22, n = Math.round(lerp(8, 4, t));
      for (let i = 0; i < n; i++) {
        const az = i / n * TAU + k * 0.77 + r(-0.22, 0.22), l = L * r(0.80, 1.10), a = at(trunk, t).add(v3(0, r(-0.12, 0.12), 0)), el = lerp(-0.20, 0.55, t * t) + r(-0.17, 0.15), d = v3(Math.cos(az), el, Math.sin(az)).normalize();
        S.cards.push({ p: a, d, s: l, a: 0, ph: R(), k: R(), whorl: true, w: Math.min(l * 0.82, 1.9) * r(0.9, 1.1), bend: lerp(-0.34, -0.10, t), t });
        if (l > 0.8) S.branches.push({ pts: [a, a.clone().addScaledVector(d, l * 0.4).add(v3(0, -0.02 * l, 0)), a.clone().addScaledVector(d, l * 0.78).add(v3(0, -0.10 * l, 0))], r: q => 0.028 * (l / 3) * (1 - q * 0.8) + 0.004, lv: 2, ph: R() });
      }
      y += lerp(0.62, 0.36, t); k++;
    }
    for (let i = 0; i < 5; i++) { const az = i / 5 * TAU; S.cards.push({ p: v3(trunk[9].x, P.H - 0.75, trunk[9].z), d: v3(Math.cos(az) * 0.35, 1, Math.sin(az) * 0.35).normalize(), s: 1.0, a: 0, ph: R(), k: 0, whorl: true, w: 0.5, bend: 0, t: 1 }); }
  } else if (sp === 'pin') {
    const P = [{ H: 17, R: 3.4, tr: 0.27, n: 15 }, { H: 14, R: 2.9, tr: 0.22, n: 12 }, { H: 20, R: 3.8, tr: 0.32, n: 18 }][variant];
    S.H = P.H; S.trunkR = P.tr; S.c.set(0, P.H * 0.77, 0); S.rad.set(P.R, P.H * 0.26, P.R); S.bark = FL.ecPin; S.layer = FL.pin; S.tile = 0.75;
    const lean = v3(r(-1, 1), 0, r(-1, 1)), trunk = path(v3(0, -0.4, 0), v3(lean.x, P.H * 0.95, lean.z), v3(r(-0.35, 0.35), 0, r(-0.35, 0.35)), 10, 0.008, R); S.branches.push({ pts: trunk, r: t => P.tr * Math.pow(1 - t * 0.9, 0.8), lv: 0, ph: 0 });
    for (let i = 0; i < P.n; i++) {
      const u = (i + 0.5) / P.n, t = lerp(0.50, 0.985, u), az = i * 2.399 + r(-0.3, 0.3), a = at(trunk, t), l = P.R * (1 - 0.62 * Math.pow(u, 1.8)) * r(0.72, 1.08), d = v3(Math.cos(az), lerp(0.02, 0.8, u) + r(-0.08, 0.1), Math.sin(az)).normalize(), e = a.clone().addScaledVector(d, l), pts = path(a, e, v3(0, -l * 0.08, 0), 5, 0.05, R), r0 = 0.075 * (1 - u * 0.55);
      S.branches.push({ pts, r: q => r0 * (1 - q * 0.8) + 0.004, lv: 1, ph: R() });
      for (let j = 0; j < 4; j++) { const s = lerp(0.42, 1, j / 3), b = at(pts, s), dd = dirAt(pts, s), ax = v3().crossVectors(dd, UP).normalize(), nd = dd.clone().addScaledVector(ax, ((j & 1) ? 1 : -1) * r(0.4, 0.9) * (j === 3 ? 0.2 : 1)).addScaledVector(UP, r(0.25, 0.65)).normalize(), l2 = r(0.35, 0.75), e2 = b.clone().addScaledVector(nd, l2); S.branches.push({ pts: [b, b.clone().lerp(e2, 0.5), e2], r: q => 0.024 * (1 - q * 0.7) + 0.003, lv: 2, ph: R() }); for (let k = 0; k < 4; k++) addCard(b.clone().lerp(e2, 0.4), nd.clone().add(v3(r(-0.9, 0.9), r(-0.1, 0.9), r(-0.9, 0.9))), r(0.9, 1.1), { clump: e2 }); }
    }
    for (let i = 0; i < 7; i++) addCard(at(trunk, 0.98), v3(r(-0.8, 0.8), 1, r(-0.8, 0.8)), 1, { clump: at(trunk, 1) });
    // chicots secs sous la couronne
    for (let i = 0; i < 5; i++) { const t = r(0.22, 0.48), a = at(trunk, t), az = R() * TAU, e = a.clone().add(v3(Math.cos(az), r(-0.1, 0.25), Math.sin(az)).multiplyScalar(r(0.4, 1.1))); S.branches.push({ pts: [a, a.clone().lerp(e, 0.5).add(v3(0, 0.04, 0)), e], r: q => 0.02 * (1 - q * 0.6) + 0.003, lv: 2, ph: R(), dry: true }); }
  } else { // saule pleureur
    const P = [{ H: 10.5, R: 4.6, tr: 0.46 }, { H: 8.6, R: 3.9, tr: 0.38 }, { H: 12, R: 5.2, tr: 0.52 }][variant];
    S.H = P.H; S.trunkR = P.tr; S.c.set(0, P.H * 0.52, 0); S.rad.set(P.R, P.H * 0.52, P.R); S.bark = FL.ecSaule; S.layer = FL.saule; S.tile = 0.9;
    const th = P.H * 0.30, trunk = path(v3(0, -0.45, 0), v3(r(-0.5, 0.5), th, r(-0.5, 0.5)), v3(r(-0.2, 0.2), 0, r(-0.2, 0.2)), 5, 0.02, R), top = trunk[5]; S.branches.push({ pts: trunk, r: t => P.tr * (1 - 0.3 * t), lv: 0, ph: 0 });
    const nl = 8;
    for (let i = 0; i < nl; i++) {
      const az = i / nl * TAU + r(-0.25, 0.25), f = r(0.45, 0.72), hy = P.H * r(0.80, 0.97), mid = v3(top.x + Math.cos(az) * P.R * 0.32, lerp(th, hy, 0.72), top.z + Math.sin(az) * P.R * 0.32), end = v3(top.x + Math.cos(az) * P.R * f, hy, top.z + Math.sin(az) * P.R * f), tip = v3(top.x + Math.cos(az) * P.R * 0.98, hy - P.H * 0.16, top.z + Math.sin(az) * P.R * 0.98);
      const cv = new THREE.CatmullRomCurve3([top.clone().add(v3(0, -0.25, 0)), mid, end, tip]), pts = cv.getPoints(8), r0 = P.tr * 0.46; for (let q = 2; q < 8; q++) pts[q].add(v3(r(-0.14, 0.14), r(-0.1, 0.1), r(-0.14, 0.14)));
      S.branches.push({ pts, r: q => r0 * Math.pow(1 - q * 0.93, 0.85) + 0.006, lv: 1, ph: R() });
      for (let j = 0; j < 4; j++) { const s = lerp(0.42, 0.92, j / 3), b = at(pts, s), a2 = az + ((j & 1) ? 1 : -1) * r(0.5, 1.1), l2 = P.R * r(0.26, 0.44), e = b.clone().add(v3(Math.cos(a2) * l2, r(0, 0.5), Math.sin(a2) * l2)), p2 = path(b, e, v3(0, l2 * 0.2, 0), 4, 0.05, R); S.branches.push({ pts: p2, r: q => r0 * 0.3 * (1 - q * 0.85) + 0.004, lv: 2, ph: R() }); for (let k = 0; k < 5; k++) { const p = at(p2, lerp(0.2, 1, k / 4)); strand(p); } }
      for (let k = 0; k < 4; k++) strand(at(pts, lerp(0.55, 1, k / 3)));
    }
    function strand(p) { const o = p.clone().sub(S.c); o.y = 0; const q = o.length() / P.R, l = Math.min(p.y - r(0.5, 1.5), lerp(2.0, P.H * 0.62, q) * r(0.75, 1.1)); if (l < 0.7) return; S.cards.push({ p: p.clone().add(v3(r(-0.15, 0.15), 0.08, r(-0.15, 0.15))), d: v3(r(-0.10, 0.10), -1, r(-0.10, 0.10)).addScaledVector(o.normalize(), 0.12).normalize(), s: l, a: R() * TAU, ph: R(), k: R(), strand: true, w: r(1.0, 1.35) }); }
  }
  // ordre stable pour prendre un sous-ensemble régulier
  S.cards.forEach((c, i) => { c.o = (i * 0.61803398875) % 1; }); S.cards.sort((a, b) => a.o - b.o);
  return S;
}

// lod : { cards: fraction, scale, sides: [tronc, limb, sub, twig] (0 = absent), segs }
function mesh(S, L) {
  const g = new FloraGeo(), H = S.H, sp = S.sp, c = S.c, rad = S.rad;
  const sway = (t, p) => 0.02 + 0 * p.y, hAo = p => 0.62 + 0.38 * smooth(-0.1, 0.9, p.y);
  const crownAo = p => { const q = Math.hypot((p.x - c.x) / rad.x, (p.y - c.y) / rad.y, (p.z - c.z) / rad.z); return sp === 'mort' ? 1 : lerp(0.42, 1, smooth(0.45, 1.15, q)); };
  for (const b of S.branches) {
    const sd = L.sides[b.lv]; if (!sd) continue;
    const n = b.lv === 0 ? L.rings : b.lv === 1 ? Math.max(2, Math.round(L.rings * 0.55)) : b.lv === 2 ? L.r2 || 2 : 2;
    const pts = sub(b.pts, n), rr = pts.map((_, i) => b.r(i / n)); let flare = null;
    if (b.lv === 0) { const f = 5, a0 = S.cards.length % 6; // empattement des racines
      pts.splice(1, 0, at(b.pts, 0.45 / (H + 0.45)), at(b.pts, 0.95 / (H + 0.45))); rr.splice(1, 0, b.r(0.03), b.r(0.06)); pts[0].y = -0.35;
      flare = (i, a) => { const h = Math.max(0, pts[i].y); return 1 + (sp === 'bouleau' ? 0.7 : 0.85) * Math.exp(-h / 0.33) * (0.55 + 0.45 * Math.cos(a * f + a0)) + 0.05 * Math.cos(a * 3 + pts[i].y * 1.3); }; }
    g.tube(pts, rr, sd, S.bark, { tile: S.tile, phase: b.ph, flare, sway: (t, p) => b.lv === 0 ? 0 : (b.lv === 1 ? 0.35 * t : b.lv === 2 ? 0.35 + 0.35 * t : 0.7), ao: (t, p) => b.lv === 0 ? hAo(p) * crownAo(p) : crownAo(p), cap: b.cap });
  }
  const nC = Math.round(S.cards.length * L.cards), q = new THREE.Quaternion(), right = v3(), up = v3(), side = v3();
  const lyr = S.layer;
  for (let i = 0; i < nC; i++) {
    const k = S.cards[i];
    if (k.whorl) { // branche de sapin : plan principal + plan vertical retombant
      right.crossVectors(k.d, UP).normalize(); const ao = (p) => lerp(0.34, 1, smooth(0.15, 0.95, Math.hypot(p.x, p.z) / (k.s + 0.01))) * lerp(0.72, 1, smooth(0, 0.5, k.t));
      const nn = k.d.clone().multiplyScalar(0.55).addScaledVector(UP, 0.85).normalize(), W = k.w * L.scale; right.addScaledVector(UP, (k.k - 0.5) * 0.95).normalize();
      g.card(k.p, k.d, right, W, k.s, lyr, { segs: L.segs, bend: k.bend, normal: nn, ao, sway0: 0.15, sway1: 0.85, phase: k.ph, flut: 0.6 });
      if (L.cross) { side.crossVectors(right, k.d).normalize(); const r2 = side.clone().addScaledVector(right, 0.75 * (k.k > 0.5 ? 1 : -1)).normalize(); g.card(k.p.clone().addScaledVector(k.d, k.s * 0.04), k.d.clone().add(v3(0, -0.06, 0)).normalize(), r2, W * 0.72, k.s * 0.92, lyr, { segs: L.segs, bend: k.bend, normal: nn, ao, sway0: 0.15, sway1: 0.85, phase: k.ph, flut: 0.6 }); }
    } else if (k.strand) {
      const o = v3(k.p.x - c.x, 0, k.p.z - c.z).normalize(); right.set(Math.cos(k.a), 0, Math.sin(k.a)).addScaledVector(k.d, -k.d.dot(right)).normalize(); const w = k.w * L.scale;
      g.card(k.p, k.d, right, w, k.s, lyr, { segs: Math.max(1, L.segs), flip: true, center: c, rad, round: 0.82, sway0: 0.4, sway1: 1, phase: k.ph, flut: 1, ao: (p, qq) => lerp(0.38, 1, smooth(0.4, 1.0, qq)) });
    } else {
      const size = L.size * k.s * L.scale; up.copy(k.d); right.set(Math.cos(k.a), Math.sin(k.a * 1.7) * 0.5, Math.sin(k.a)); right.addScaledVector(up, -right.dot(up)).normalize();
      const o = { center: k.clump ? k.clump.clone().add(v3(0, -0.25, 0)) : c, rad: k.clump ? v3(1, 1, 1) : rad, round: 0.80, sway: 0.75, phase: k.ph, flut: 1, segs: 1 };
      if (k.clump) { const ck = crownAo(k.clump); o.ao = (p) => ck * lerp(0.45, 1, smooth(-0.35, 0.55, p.y - k.clump.y)); } else o.ao = (p, qq) => lerp(0.34, 1, smooth(0.35, 1.0, qq)) * lerp(0.70, 1, smooth(-1, 0.5, (p.y - c.y) / rad.y));
      o.flip = S.flip; g.card(k.p.clone().addScaledVector(up, -size * 0.12), up, right, size, size, lyr, o);
    }
  }
  return g.geometry();
}

// detail 0 = téléphone, 1 = PC
export function buildTree(sp, variant, detail) {
  const S = skeleton(sp, variant), A = {
    chene: { tel: [{ cards: 0.44, size: 1.62, sides: [7, 4, 3, 0], rings: 6 }, { cards: 0.34, size: 1.85, sides: [5, 3, 0, 0], rings: 4 }, { cards: 0.07, size: 3.9, sides: [4, 0, 0, 0], rings: 2 }], pc: [{ cards: 1, size: 1.20, sides: [14, 8, 5, 3], rings: 12, r2: 4 }, { cards: 0.42, size: 1.75, sides: [7, 4, 3, 0], rings: 6 }, { cards: 0.12, size: 3.0, sides: [5, 3, 0, 0], rings: 3 }] },
    bouleau: { tel: [{ cards: 0.50, size: 1.30, sides: [6, 3, 0, 0], rings: 7 }, { cards: 0.34, size: 1.55, sides: [4, 0, 0, 0], rings: 4 }, { cards: 0.09, size: 2.8, sides: [3, 0, 0, 0], rings: 2 }], pc: [{ cards: 1, size: 1.02, sides: [12, 6, 4, 3], rings: 14, r2: 3 }, { cards: 0.45, size: 1.4, sides: [6, 3, 0, 0], rings: 6 }, { cards: 0.15, size: 2.3, sides: [4, 0, 0, 0], rings: 3 }] },
    pin: { tel: [{ cards: 0.85, size: 1.22, sides: [7, 4, 0, 0], rings: 7 }, { cards: 0.32, size: 1.75, sides: [4, 3, 0, 0], rings: 4 }, { cards: 0.15, size: 2.4, sides: [3, 0, 0, 0], rings: 2 }], pc: [{ cards: 1, size: 1.16, sides: [14, 7, 5, 0], rings: 14, r2: 3 }, { cards: 0.75, size: 1.3, sides: [6, 4, 0, 0], rings: 6 }, { cards: 0.25, size: 2.0, sides: [4, 0, 0, 0], rings: 3 }] },
    sapin: { tel: [{ cards: 1, segs: 2, cross: true, sides: [6, 0, 0, 0], rings: 5 }, { cards: 0.80, scale: 1.2, segs: 1, cross: true, sides: [4, 0, 0, 0], rings: 3 }, { cards: 0.30, scale: 2.1, segs: 1, sides: [3, 0, 0, 0], rings: 2 }], pc: [{ cards: 1, segs: 4, cross: true, sides: [12, 0, 4, 0], rings: 12, r2: 2 }, { cards: 1, segs: 2, sides: [6, 0, 0, 0], rings: 5 }, { cards: 0.4, scale: 1.9, segs: 1, sides: [4, 0, 0, 0], rings: 2 }] },
    saule: { tel: [{ cards: 1, size: 1, segs: 2, sides: [7, 4, 3, 0], rings: 5 }, { cards: 0.45, scale: 1.55, size: 1, segs: 1, sides: [5, 3, 0, 0], rings: 3 }, { cards: 0.22, scale: 2.3, size: 1, segs: 1, sides: [4, 0, 0, 0], rings: 2 }], pc: [{ cards: 1, size: 1, segs: 4, sides: [14, 9, 5, 0], rings: 10, r2: 4 }, { cards: 0.8, scale: 1.15, size: 1, segs: 2, sides: [7, 4, 0, 0], rings: 5 }, { cards: 0.3, scale: 2, size: 1, segs: 1, sides: [4, 0, 0, 0], rings: 2 }] },
    mort: { tel: [{ cards: 0, sides: [8, 5, 4, 3], rings: 8 }, { cards: 0, sides: [5, 3, 3, 0], rings: 4 }, { cards: 0, sides: [4, 3, 0, 0], rings: 3 }], pc: [{ cards: 0, sides: [18, 11, 7, 5], rings: 18, r2: 5 }, { cards: 0, sides: [7, 5, 3, 0], rings: 6 }, { cards: 0, sides: [5, 3, 0, 0], rings: 3 }] },
  }[sp][detail ? 'pc' : 'tel'];
  const lods = A.map(l => mesh(S, { size: 1, scale: 1, segs: 1, ...l }));
  // la 3e version sert aux ombres ; au loin on affiche une image de l'arbre (impostor.js)
  return { sp, variant, name: TREE_NAMES[sp] + ' ' + (variant + 1), lods: [lods[0], lods[1]], shadow: lods[2], H: S.H, trunkR: S.trunkR, R: Math.max(S.rad.x, 1.2) * 1.25 };
}
