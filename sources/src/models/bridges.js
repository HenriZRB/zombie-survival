// Les 3 ponts : pierre (3 arches), béton (poutres et piles), métal rouillé (treillis riveté).
// Repère local : X le long de la route, Z en travers, y = 0 au niveau du tablier.
import * as THREE from 'three';
import { Kit, V } from './kit.js';
import { mulberry, lerp, smooth } from '../world/noise.js';

const up = (x) => x;
const COL = { bitume: { wear: 0.4 }, };

// ------------------------------------------------------------------ pierre
function stone(q) {
  const k = new Kit(q > 1 ? 1 : 0), R = mulberry(71), r = (a, b) => a + (b - a) * R(), W = 8.4, hz = W / 2, X = 23, bot = -9.5;
  const arches = [-11.2, 0, 11.2], rx = 4.5, ry = 3.75, spr = -4.75, aoF = p => lerp(0.55, 1, smooth(-7, -3, p.y));
  const yb = x => { for (const c of arches) { const d = Math.abs(x - c); if (d < rx) return spr + ry * Math.sqrt(1 - (d / rx) ** 2); } return bot; };
  // abscisses : plus serrées sous les arches
  const xs = [-X]; const na = q === 0 ? 22 : q === 1 ? 12 : 7; for (const c of arches) { xs.push(c - rx - 0.0005); for (let i = 0; i <= na; i++) xs.push(c - rx * Math.cos(i / na * Math.PI)); xs.push(c + rx + 0.0005); } xs.push(X);
  k.mat('pierre', { wear: 0.6, aoFn: aoF, tint: [1, 0.985, 0.95] });
  for (const s of [1, -1]) for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1]; if (b - a < 1e-4) continue; const ya = yb(a + 1e-4), yc = yb(b - 1e-4), n = V(0, 0, s), z = s * hz, o = k.verts; for (const [x, y] of [[a, ya], [b, yc], [b, 0.02], [a, 0.02]]) k.vert(x, y, z, 0, 0, s, x + X, y - bot); s > 0 ? k.i.push(o, o + 1, o + 2, o, o + 2, o + 3) : k.i.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  // intrados et flancs des piles
  k.mat('pierre', { wear: 0.3, ao: 0.62, tint: [0.92, 0.9, 0.87] });
  for (const c of arches) { const N = na * 2; let len = 0; for (let i = 0; i < N; i++) { const p = a => [c - rx * Math.cos(a), spr + ry * Math.sin(a)], a0 = i / N * Math.PI, a1 = (i + 1) / N * Math.PI, A = p(a0), B = p(a1), l = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = c - (A[0] + B[0]) / 2, ny = spr - 1 - (A[1] + B[1]) / 2, m = Math.hypot(nx, ny), o = k.verts; for (const [P, z] of [[A, -hz], [B, -hz], [B, hz], [A, hz]]) k.vert(P[0], P[1], z, nx / m, ny / m, 0, z + hz, P === A ? len : len + l); k.i.push(o, o + 2, o + 1, o, o + 3, o + 2); len += l; } for (const sd of [-1, 1]) k.quad(...(sd < 0 ? [V(c - rx, bot, hz), V(c - rx, bot, -hz), V(c - rx, spr, -hz), V(c - rx, spr, hz)] : [V(c + rx, bot, -hz), V(c + rx, bot, hz), V(c + rx, spr, hz), V(c + rx, spr, -hz)]), { edge: false }); }
  // voussoirs en saillie
  if (q < 2) { const nv = q === 0 ? 19 : 11; k.mat('pierre', { wear: 0.7, aoFn: aoF, tint: [0.96, 0.93, 0.88] }); for (const c of arches) for (let i = 0; i < nv; i++) { const a = (i + 0.5) / nv * Math.PI, x = c - rx * Math.cos(a), y = spr + ry * Math.sin(a), tx = rx * Math.sin(a), ty = ry * Math.cos(a), tl = Math.hypot(tx, ty), key = i === (nv - 1) / 2, h = key ? 0.78 : r(0.52, 0.6), w = Math.PI * 4.1 / nv * (0.88 + 0.12 * tl / rx) - 0.018; for (const s of [-1, 1]) { k.at(x - ty / tl * h * 0.5, y + tx / tl * h * 0.5, s * (hz + 0.0), 0, 0, Math.atan2(ty, tx)); k.box(0, 0, 0, w, h, key ? 0.26 : r(0.12, 0.17), { bevel: 0.018, rnd: 1 }); k.pop(); } } }
  // avant-becs des piles et chaperons
  k.mat('pierre', { wear: 0.6, aoFn: aoF, tint: [0.97, 0.95, 0.9] });
  for (const c of [-5.6, 5.6]) for (const s of [-1, 1]) { const w = 1.12, L = 1.9, top = -2.9, A = V(c - w, bot, s * hz), B = V(c + w, bot, s * hz), P = V(c, bot, s * (hz + L)), t = p => p.clone().setY(top); if (s > 0) { k.quad(A, P, t(P), t(A), { edge: false }); k.quad(P, B, t(B), t(P), { edge: false }); } else { k.quad(P, A, t(A), t(P), { edge: false }); k.quad(B, P, t(P), t(B), { edge: false }); } const ap = V(c, top + 1.15, s * hz), o = 0.1, A2 = V(c - w - o, top, s * hz), B2 = V(c + w + o, top, s * hz), P2 = V(c, top, s * (hz + L + o * 1.8)); for (const [a, b] of s > 0 ? [[A2, P2], [P2, B2]] : [[P2, A2], [B2, P2]]) { const n = V().crossVectors(b.clone().sub(a), ap.clone().sub(a)).normalize(), i0 = k.verts; k.vert(a.x, a.y, a.z, n.x, n.y, n.z, 0, 0); k.vert(b.x, b.y, b.z, n.x, n.y, n.z, a.distanceTo(b), 0); k.vert(ap.x, ap.y, ap.z, n.x, n.y, n.z, a.distanceTo(b) / 2, 1.5); k.i.push(i0, i0 + 1, i0 + 2); } }
  // chaussée
  k.mat('bitume', { wear: 0.2 }); k.quad(V(-X, 0.045, 3.65), V(X, 0.045, 3.65), V(X, 0.045, -3.65), V(-X, 0.045, -3.65), { edge: false });
  // bordures et parapets avec pierres de couronnement ; une brèche dans le parapet aval
  for (const s of [-1, 1]) {
    const gap = s > 0 ? [6.4, 8.9] : [99, 99]; k.mat('pierre', { wear: 0.6, tint: [0.98, 0.96, 0.91] });
    for (const [a, b] of s > 0 ? [[-X, gap[0]], [gap[1], X]] : [[-X, X]]) k.box((a + b) / 2, 0.40, s * (hz - 0.19), b - a, 0.80, 0.38, { bevel: 0.01, aoY: [0.6, 1] });
    if (s > 0) { k.box(7.0, 0.14, s * (hz - 0.19), 1.2, 0.28, 0.36, { bevel: 0.03 }); k.box(8.45, 0.22, s * (hz - 0.2), 0.8, 0.44, 0.36, { bevel: 0.03 }); if (q < 2) { k.at(7.6, 0.2, s * (hz - 0.95), 0.7, 0.2, 0.1); k.box(0, 0, 0, 0.75, 0.3, 0.42, { bevel: 0.03 }); k.pop(); k.at(6.6, 0.16, s * (hz - 1.3), 0.2, 0, -0.1); k.box(0, 0, 0, 0.5, 0.26, 0.36, { bevel: 0.03 }); k.pop(); } }
    const nb = q === 0 ? 42 : q === 1 ? 20 : 6, w = 2 * X / nb; k.mat('pierre', { wear: 0.8, tint: [0.93, 0.915, 0.87] });
    for (let i = 0; i < nb; i++) { const x = -X + (i + 0.5) * w; if (x > gap[0] - w * 0.6 && x < gap[1] + w * 0.6) continue; if (q < 2 && R() < 0.05) continue; k.at(x + r(-0.01, 0.01), 0.875 + r(-0.012, 0.012), s * (hz - 0.19) + r(-0.015, 0.015), r(-0.012, 0.012), 0, r(-0.008, 0.008)); k.box(0, 0, 0, w - 0.02, 0.17, 0.52, { bevel: 0.022, rnd: 1 }); k.pop(); }
    if (q < 2) for (const e of [-1, 1]) { k.box(e * (X - 0.25), 0.62, s * (hz - 0.19), 0.62, 1.24, 0.62, { bevel: 0.03 }); k.box(e * (X - 0.25), 1.30, s * (hz - 0.19), 0.74, 0.14, 0.74, { bevel: 0.03 }); }
    // cordon sous le parapet
    if (q < 2) { k.mat('pierre', { wear: 0.6, tint: [0.9, 0.88, 0.83] }); k.box(0, -0.10, s * (hz + 0.04), 2 * X, 0.2, 0.2, { bevel: 0.02 }); }
  }
  // culées en aile
  k.mat('pierre', { wear: 0.5, aoFn: aoF, tint: [0.95, 0.93, 0.88] }); for (const e of [-1, 1]) for (const s of [-1, 1]) { k.at(e * 18.6, -4.4, s * (hz + 1.55), e * s * -0.62); k.box(0, 0, 0, 5.6, 8.6, 0.7, { bevel: 0.02 }); k.pop(); }
  return k.geometry();
}

// ------------------------------------------------------------------ béton
function concrete(q) {
  const k = new Kit(q > 0 ? 1 : 0), R = mulberry(72), r = (a, b) => a + (b - a) * R(), X = 24, hz = 5.1, bot = -9.5, sd = q === 0 ? 24 : q === 1 ? 14 : 8;
  k.mat('bitume', { wear: 0.2 }); k.quad(V(-X, 0.05, 3.55), V(X, 0.05, 3.55), V(X, 0.05, -3.55), V(-X, 0.05, -3.55), { edge: false });
  k.mat('beton', { wear: 0.7, tint: [0.98, 0.97, 0.94] }); k.box(0, -0.20, 0, 2 * X, 0.42, 2 * hz, { bevel: 0.02, skip: q ? '' : 'y+' });
  for (const s of [-1, 1]) { k.mat('beton', { wear: 0.8, tint: [0.92, 0.91, 0.88] }); k.box(0, 0.11, s * 4.28, 2 * X, 0.22, 1.42, { bevel: 0.025 }); k.mat('beton', { wear: 0.8, tint: [0.84, 0.83, 0.80] }); k.box(0, 0.10, s * 3.52, 2 * X, 0.26, 0.16, { bevel: 0.02 }); k.mat('beton', { wear: 0.6 }); k.box(0, -0.13, s * (hz + 0.05), 2 * X, 0.72, 0.16, { bevel: 0.02 }); }
  // poutres longitudinales en I
  const gz = q < 2 ? [-3.9, -1.95, 0, 1.95, 3.9] : [-3.9, 3.9]; k.mat('beton', { wear: 0.6, ao: 0.62, tint: [0.9, 0.89, 0.86] });
  for (const z of gz) { k.box(0, -0.95, z, 2 * X - 1, 1.1, 0.26, { bevel: 0.01 }); k.box(0, -1.50, z, 2 * X - 1, 0.24, 0.58, { bevel: 0.03 }); }
  if (q < 2) for (let i = -5; i <= 5; i++) k.box(i * 4.3, -0.98, 0, 0.24, 0.9, 7.8, { bevel: 0 });
  // piles : 3 colonnes et chevêtre
  for (const x of [-7.6, 7.6]) {
    k.mat('beton', { wear: 0.7, tint: [0.93, 0.92, 0.88] }); k.box(x, -2.12, 0, 1.45, 0.95, 9.2, { bevel: 0.05 }); k.box(x, -2.72, 0, 1.2, 0.3, 7.6, { bevel: 0.05 });
    for (const z of [-3.1, 0, 3.1]) k.cyl(V(x, bot, z), V(x, -2.6, z), 0.62, 0.58, sd, { cap1: false, segs: 3, ao: t => lerp(0.7, 0.85, t) });
    k.mat('beton', { wear: 0.8, tint: [0.80, 0.80, 0.76] }); k.box(x, -6.3, 0, 2.3, 1.1, 9.4, { bevel: 0.08 });
    if (q === 0) { k.mat('cuir', { tint: [0.22, 0.22, 0.22], wear: 0.2 }); for (const z of gz) k.box(x, -1.635, z, 0.7, 0.05, 0.5, { bevel: 0.005 }); }
  }
  // garde-corps : potelets béton et lisses métalliques, une partie arrachée côté sud
  for (const s of [-1, 1]) {
    const n = q < 2 ? 25 : 9, st = 2 * X / (n - 1);
    for (let i = 0; i < n; i++) { const x = -X + i * st, bad = s > 0 && x > -9 && x < -3.5; if (bad && q < 2 && i % 2) continue; k.mat('beton', { wear: 0.9, tint: [0.95, 0.94, 0.9] }); if (bad) { k.at(x, 0.34, s * 4.82, 0, s * 0.18, 0.12); k.box(0, 0, 0, 0.2, 0.4, 0.22, { bevel: 0.03 }); k.pop(); if (q === 0) { k.mat('rouille', { wear: 0.2 }); for (const o of [-0.05, 0.05]) k.tube([V(x + o, 0.5, s * 4.82), V(x + o + 0.03, 0.72, s * 4.86), V(x + o + 0.12, 0.86, s * 4.98)], 0.007, 5); } continue; } k.box(x, 0.72, s * 4.82, 0.2, 1.06, 0.24, { bevel: 0.025, aoY: [0.7, 1] }); }
    k.mat('metal_peint', { wear: 0.9, tint: [0.62, 0.64, 0.60] }); const m = q === 0 ? 8 : q === 1 ? 6 : 4;
    for (const y of [0.55, 0.85, 1.14]) { if (s < 0) k.cyl(V(-X, y, s * 4.82), V(X, y, s * 4.82), 0.036, 0.036, m, { swap: true }); else { k.cyl(V(-X, y, s * 4.82), V(-9.6, y, s * 4.82), 0.036, 0.036, m, { swap: true }); k.cyl(V(-3.4, y, s * 4.82), V(X, y, s * 4.82), 0.036, 0.036, m, { swap: true }); if (q < 2) { const a = V(-9.6, y, s * 4.82); k.tube([a, V(-8.9, y - 0.05, s * 4.95), V(-8.2, y - 0.35 - y * 0.2, s * 5.4), V(-7.7, y - 0.9, s * 5.75)], 0.036, m, { caps: true }); const b = V(-3.4, y, s * 4.82); k.tube([b, V(-3.9, y + 0.02, s * 4.9), V(-4.5, y - 0.12, s * 5.15 + y * 0.1)], 0.036, m, { caps: true }); } } }
  }
  // culées
  k.mat('beton', { wear: 0.6, tint: [0.92, 0.91, 0.88] }); for (const e of [-1, 1]) { k.box(e * 18.2, -4.7, 0, 1.4, 9, 11.2, { bevel: 0.04 }); for (const s of [-1, 1]) { k.at(e * 20.4, -4.2, s * 6.5, e * s * -0.5); k.box(0, 0, 0, 4.6, 8.0, 0.55, { bevel: 0.03 }); k.pop(); } k.mat('metal_peint', { wear: 0.8, tint: [0.4, 0.4, 0.38] }); k.box(e * (X - 0.1), 0.06, 0, 0.24, 0.05, 7.1, { bevel: 0.005 }); k.mat('beton', { wear: 0.6, tint: [0.92, 0.91, 0.88] }); }
  // éclat de béton avec fers apparents sous le trottoir
  if (q === 0) { k.mat('rouille', { wear: 0.1 }); for (let i = 0; i < 9; i++) k.tube([V(-9.5 + i * 0.7, -0.42, 5.15), V(-9.5 + i * 0.7 + r(-0.05, 0.05), -0.5 - r(0, 0.15), 5.24)], 0.009, 5); }
  // gargouilles
  if (q < 2) { k.mat('rouille', { wear: 0.3 }); for (const s of [-1, 1]) for (let x = -18; x <= 18; x += 9) k.cyl(V(x, -0.3, s * 5.05), V(x, -1.15, s * 5.35), 0.055, 0.055, 7, { cap1: false }); }
  return k.geometry();
}

// ------------------------------------------------------------------ métal
function metal(q) {
  const k = new Kit(q > 0 ? 1 : 0), R = mulberry(73), r = (a, b) => a + (b - a) * R(), X = 25, hz = 4.35, H = 5.3, n = 10, st = 2 * X / n;
  const steel = (o = {}) => k.mat('metal_peint', { wear: 1, tint: [0.50, 0.545, 0.50], ...o }), rust = (o = {}) => k.mat('rouille', { wear: 0.6, ...o });
  // membrure en caisson : 2 ailes et 2 âmes si proche, simple boîte au loin
  const beam = (a, b, w, h, lat = V(0, 0, 1)) => {
    const d = b.clone().sub(a), L = d.length(); d.normalize(); const z = lat.clone().addScaledVector(d, -lat.dot(d)).normalize(), y = V().crossVectors(z, d); k.push(new THREE.Matrix4().makeBasis(d, y, z).setPosition(a.clone().add(b).multiplyScalar(0.5)));
    if (q === 0) { k.box(0, h / 2 - 0.012, 0, L, 0.024, w, { bevel: 0.004 }); k.box(0, -h / 2 + 0.012, 0, L, 0.024, w, { bevel: 0.004 }); k.box(0, 0, w * 0.36, L, h - 0.05, 0.02, { bevel: 0.003 }); k.box(0, 0, -w * 0.36, L, h - 0.05, 0.02, { bevel: 0.003 }); } else k.box(0, 0, 0, L, h, w); k.pop();
  };
  const rivets = (c, nx, ny, sx, sy, zs) => { if (q > 0) return; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (nx > 2 && ny > 2 && i > 0 && i < nx - 1 && j > 0 && j < ny - 1) continue; k.at(c.x + (i / Math.max(1, nx - 1) - 0.5) * sx, c.y + (j / Math.max(1, ny - 1) - 0.5) * sy, c.z, 0, zs * Math.PI / 2, 0); k.lathe([[0.021, 0], [0.019, 0.010], [0.010, 0.017], [0, 0.019]], 6); k.pop(); } };
  for (const s of [-1, 1]) {
    const z = s * hz; steel(); beam(V(-X, -0.25, z), V(X, -0.25, z), 0.40, 0.46); beam(V(-X + st, H, z), V(X - st, H, z), 0.42, 0.40);
    beam(V(-X, -0.1, z), V(-X + st, H, z), 0.40, 0.36); beam(V(X, -0.1, z), V(X - st, H, z), 0.40, 0.36);
    for (let i = 1; i < n; i++) { const x = -X + i * st; steel({ tint: [0.48, 0.52, 0.475] }); beam(V(x, -0.1, z), V(x, H - 0.1, z), 0.26, 0.22, V(0, 0, 1)); if (i < n - 1) { const L = i < n / 2; for (const o of q === 0 ? [-0.11, 0.11] : [0]) beam(V(L ? x : x + st, H - 0.1, z + o), V(L ? x + st : x, 0, z + o), q === 0 ? 0.07 : 0.2, 0.17); }
      // goussets rivetés
      if (q < 2) { rust({ tint: [0.9, 0.9, 0.9] }); for (const y of [0.05, H - 0.05]) for (const f of [-1, 1]) { k.at(x, y, z + f * 0.225); k.extrude(y < 1 ? [[-0.55, -0.3], [0.55, -0.3], [0.55, 0.12], [0.2, 0.52], [-0.2, 0.52], [-0.55, 0.12]] : [[-0.55, -0.12], [-0.2, -0.52], [0.2, -0.52], [0.55, -0.12], [0.55, 0.24], [-0.55, 0.24]], 0.022); k.pop(); steel(); rivets(V(x, y + (y < 1 ? 0.08 : -0.1), z + f * 0.237), 6, 4, 0.9, 0.5, f); rust(); } } }
    // garde-corps
    steel({ tint: [0.55, 0.56, 0.50] }); for (const y of [0.55, 1.05]) k.box(0, y, s * (hz - 0.42), 2 * X, 0.07, 0.05, { bevel: 0.005 }); if (q < 2) for (let x = -X; x <= X; x += 2.5) k.box(x, 0.52, s * (hz - 0.42), 0.06, 1.06, 0.06, { bevel: 0.005 });
  }
  // contreventement supérieur et portiques
  steel({ tint: [0.46, 0.50, 0.455] }); for (let i = 1; i < n; i++) { const x = -X + i * st; beam(V(x, H + 0.02, -hz), V(x, H + 0.02, hz), 0.24, 0.26, V(1, 0, 0)); if (i < n - 1 && q < 2) { beam(V(x, H + 0.06, -hz), V(x + st, H + 0.06, hz), 0.1, 0.1, V(1, 0, 0)); beam(V(x, H - 0.02, hz), V(x + st, H - 0.02, -hz), 0.1, 0.1, V(1, 0, 0)); } }
  for (const e of [-1, 1]) { const x = e * (X - st); beam(V(x, H - 0.75, -hz), V(x, H - 0.75, hz), 0.2, 0.2, V(1, 0, 0)); if (q < 2) for (let i = -4; i < 4; i++) beam(V(x, H - 0.7, i * hz / 4), V(x, H - 0.1, (i + (i % 2 ? 0 : 1)) * hz / 4), 0.07, 0.07, V(1, 0, 0)); if (q < 2) for (const s of [-1, 1]) beam(V(x, H - 1.9, s * hz), V(x, H - 0.75, s * (hz - 1.2)), 0.12, 0.12, V(1, 0, 0)); }
  // tablier : entretoises, longerons et platelage bois
  rust({ ao: 0.7 }); for (let i = 0; i <= n; i++) beam(V(-X + i * st, -0.42, -hz), V(-X + i * st, -0.42, hz), 0.3, 0.55, V(1, 0, 0)); if (q < 2) for (const z of [-2.8, -1.4, 0, 1.4, 2.8]) beam(V(-X, -0.24, z), V(X, -0.24, z), 0.16, 0.24);
  const np = q === 0 ? 170 : q === 1 ? 64 : 1, pw = 2 * X / np; if (np === 1) { k.mat('planches', { wear: 0.4 }); k.push(new THREE.Matrix4().makeRotationY(Math.PI / 2)); k.box(0, -0.02, 0, 7.6, 0.12, 2 * X); k.pop(); } else for (let i = 0; i < np; i++) { const x = -X + (i + 0.5) * pw, t = r(0.72, 1); k.mat('planches', { wear: 0.8, tint: [t, t * r(0.94, 1), t * r(0.88, 0.98)] }); if (q === 0 && (i === 61 || i === 118)) continue; const o = i === 62 ? 1.1 : 0; k.at(x, -0.02 + r(-0.008, 0.008), o * 0.5 + r(-0.03, 0.03), r(-0.004, 0.004), r(-0.004, 0.004), r(-0.015, 0.015)); k.box(0, 0, 0, pw - 0.014, 0.10, 7.5 - o, { bevel: 0.008, grain: 2, rnd: 1 }); k.pop(); }
  rust({ tint: [0.8, 0.8, 0.8] }); for (const s of [-1, 1]) k.box(0, 0.07, s * 3.62, 2 * X, 0.12, 0.10, { bevel: 0.01 });
  // piles : caissons ronds rivetés
  for (const x of [-9, 9]) { for (const z of [-3.6, 3.6]) { k.mat('rouille', { wear: 0.5, tint: [0.85, 0.85, 0.85], aoFn: p => lerp(0.6, 1, smooth(-6.5, -2, p.y)) }); k.cyl(V(x, -10, z), V(x, -1.35, z), 1.0, 1.0, q === 0 ? 26 : q === 1 ? 14 : 8, { cap1: true, segs: 3 }); if (q < 2) for (const y of [-6.2, -4.2, -2.2]) k.cyl(V(x, y, z), V(x, y + 0.14, z), 1.04, 1.04, q === 0 ? 26 : 14, { cap0: true, cap1: true }); k.box(x, -1.05, z, 1.5, 0.6, 1.5, { bevel: 0.03 }); } steel(); beam(V(x, -2.4, -3.6), V(x, -2.4, 3.6), 0.3, 0.4, V(1, 0, 0)); if (q < 2) { beam(V(x, -5.6, -3), V(x, -2.5, 3), 0.12, 0.12, V(1, 0, 0)); beam(V(x, -5.6, 3), V(x, -2.5, -3), 0.12, 0.12, V(1, 0, 0)); } }
  // culées en maçonnerie
  k.mat('pierre', { wear: 0.5, tint: [0.88, 0.86, 0.82] }); for (const e of [-1, 1]) { k.box(e * 19.6, -4.75, 0, 2.2, 8.6, 10.4, { bevel: 0.03 }); for (const s of [-1, 1]) { k.at(e * 21.8, -4.3, s * 6.2, e * s * -0.55); k.box(0, 0, 0, 4.4, 7.6, 0.6, { bevel: 0.03 }); k.pop(); } }
  return k.geometry();
}

export function buildBridges(d) {
  const mk = f => d ? [f(0), f(1), f(2)] : [f(1), f(1), f(2)], o = {};
  const S = { stone: [stone, 'pont-pierre'], concrete: [concrete, 'pont-beton'], metal: [metal, 'pont-metal'] };
  for (const k in S) { const l = mk(S[k][0]); o[S[k][1]] = { kind: k, lods: d ? l : [l[0], l[2]], shadow: l[1], R: 27, H: 12 }; }
  // obstacles en repère local : [x, y0, y1, z, demi-longueur x, demi-largeur z, rotation]
  o['pont-pierre'].solids = [[0, -1.0, 0.045, 0, 23, 4.2], [-8.3, -0.5, 0.96, 4.01, 14.7, 0.26], [15.95, -0.5, 0.96, 4.01, 7.05, 0.26], [7.0, 0, 0.28, 4.01, 0.6, 0.2], [8.45, 0, 0.44, 4.01, 0.4, 0.2], [0, -0.5, 0.96, -4.01, 23, 0.26], ...[-1, 1].flatMap(e => [-1, 1].map(s => [e * 22.75, 0, 1.36, s * 4.01, 0.36, 0.36])), ...[-5.6, 5.6].map(x => [x, -9, -1, 0, 1.12, 5.6]), ...[-1, 1].map(e => [e * 19.3, -9, -0.2, 0, 3.7, 4.2])];
  o['pont-beton'].solids = [[0, -1.5, 0.05, 0, 24, 5.1], ...[-1, 1].map(s => [0, -0.3, 0.22, s * 4.28, 24, 0.72]), [0, 0, 1.2, -4.82, 24, 0.12], [-16.8, 0, 1.2, 4.82, 7.2, 0.12], [10.3, 0, 1.2, 4.82, 13.7, 0.12], [-6.5, 0, 0.55, 4.82, 3.1, 0.12], ...[-7.6, 7.6].map(x => [x, -9, -1.6, 0, 0.75, 4.7]), ...[-1, 1].map(e => [e * 20.6, -9, -0.2, 0, 3, 5.5])];
  o['pont-metal'].solids = [[0, -0.8, 0.03, 0, 25, 3.8], ...[-1, 1].flatMap(s => [[0, 0, 1.1, s * 3.93, 25, 0.10], [0, -0.5, 0.02, s * 4.35, 25, 0.22], ...Array.from({ length: 9 }, (_, i) => [-20 + i * 5, 0, 5.3, s * 4.35, 0.16, 0.16])]), ...[-9, 9].flatMap(x => [-3.6, 3.6].map(z => [x, -10, -0.8, z, 0.95, 0.95])), ...[-1, 1].map(e => [e * 21.7, -9, -0.6, 0, 3.2, 5.2])];
  // piles dans le courant : [x, z, demi-largeur, demi-longueur]
  o['pont-pierre'].piles = [[-5.6, 0, 1.15, 6.0], [5.6, 0, 1.15, 6.0]]; o['pont-beton'].piles = [[-7.6, 0, 1.15, 4.8], [7.6, 0, 1.15, 4.8]]; o['pont-metal'].piles = [[-9, -3.6, 1, 1], [-9, 3.6, 1, 1], [9, -3.6, 1, 1], [9, 3.6, 1, 1]];
  return o;
}
