// Sous-bois et bords d'eau : buissons, fougères, ronces, roseaux, fleurs, souches et troncs couchés.
import { FloraGeo, v3 } from './florageo.js';
import { mulberry, lerp, smooth } from '../world/noise.js';
import { FL } from '../render/floratex.js';

const TAU = Math.PI * 2, UP = v3(0, 1, 0);

function bush(seed, n, size, R0, H, twigs) {
  const g = new FloraGeo(), R = mulberry(seed), r = (a, b) => a + (b - a) * R(), c = v3(0, H * 0.42, 0), rad = v3(R0, H * 0.62, R0);
  for (let i = 0; i < twigs; i++) { const a = i / twigs * TAU + r(-0.3, 0.3), e = v3(Math.cos(a) * R0 * 0.6, H * r(0.5, 0.8), Math.sin(a) * R0 * 0.6); g.tube([v3(Math.cos(a) * 0.06, -0.1, Math.sin(a) * 0.06), v3(e.x * 0.35, e.y * 0.45, e.z * 0.35), e], [0.024, 0.016, 0.006], 4, FL.ecMort, { ao: () => 0.45, sway: t => 0.3 * t }); }
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, y = lerp(-0.35, 1, u), a = i * 2.399 + r(-0.2, 0.2), s = Math.sqrt(1 - Math.max(0, y) ** 2), q = r(0.35, 0.68), o = v3(Math.cos(a) * s, y, Math.sin(a) * s), p = v3(o.x * R0 * q, Math.max(0.02, c.y + o.y * rad.y * q), o.z * R0 * q);
    const up = o.clone().addScaledVector(UP, 0.55).add(v3(r(-0.4, 0.4), 0, r(-0.4, 0.4))).normalize(), right = v3(r(-1, 1), r(-0.4, 0.4), r(-1, 1)); right.addScaledVector(up, -right.dot(up)).normalize();
    g.card(p, up, right, size * r(0.85, 1.15), size * r(0.85, 1.15), FL.buisson, { center: c, rad, round: 0.78, sway0: 0.2, sway1: 0.55, phase: R(), flut: 1, ao: (P, qq) => lerp(0.36, 1, smooth(0.3, 1.0, qq)) * lerp(0.62, 1, smooth(0, H * 0.5, P.y)) });
  }
  return g.geometry();
}
function fern(seed, n, segs, L) {
  const g = new FloraGeo(), R = mulberry(seed), r = (a, b) => a + (b - a) * R();
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + r(-0.25, 0.25), el = r(0.75, 1.5), d = v3(Math.cos(a), el, Math.sin(a)).normalize(), right = v3(-Math.sin(a), 0, Math.cos(a)), l = L * r(0.8, 1.15);
    g.card(v3(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03), d, right, l * 0.50, l, FL.fougere, { segs, bend: -r(1.0, 1.5), normal: v3(Math.cos(a) * 0.35, 0.94, Math.sin(a) * 0.35), sway0: 0, sway1: 0.55, phase: R(), flut: 0.6, ao: p => lerp(0.42, 1, smooth(0.05, 0.55, Math.hypot(p.x, p.z))) });
  }
  return g.geometry();
}
function bramble(seed, n, segs) {
  const g = new FloraGeo(), R = mulberry(seed), r = (a, b) => a + (b - a) * R();
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + r(-0.4, 0.4), o = v3(r(-0.35, 0.35), 0, r(-0.35, 0.35)), L = r(1.1, 1.8), h = r(0.5, 0.95), W = r(0.75, 1.0);
    // ruban arqué : u suit la tige
    const right = v3(-Math.sin(a), 0, Math.cos(a)), start = g.verts;
    for (let k = 0; k <= segs; k++) { const t = k / segs, y = Math.sin(t * 2.7) * h + 0.05, x = t * L; for (let q = 0; q < 2; q++) { const s = q - 0.5, p = v3(o.x + Math.cos(a) * x + right.x * s * W * 0.5, y + s * W * 0.72, o.z + Math.sin(a) * x + right.z * s * W * 0.5); const nn = v3(Math.cos(a) * 0.3 + right.x * -0.5, 0.8, Math.sin(a) * 0.3 + right.z * -0.5).normalize(); g.vert(p, nn, t, q, FL.ronce, 0.3 * t, i * 0.37, 0.8, lerp(0.45, 1, smooth(0.05, 0.8, p.y))); } }
    for (let k = 0; k < segs; k++) { const s = start + k * 2; g.i.push(s, s + 1, s + 2, s + 1, s + 3, s + 2); }
  }
  return g.geometry();
}
function reeds(seed, n, segs, plumes, wk) {
  const g = new FloraGeo(), R = mulberry(seed), r = (a, b) => a + (b - a) * R();
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, q = Math.sqrt(R()) * 0.5, b = v3(Math.cos(a) * q, -0.15, Math.sin(a) * q), h = r(1.3, 2.3), d = v3(r(-0.22, 0.22), 1, r(-0.22, 0.22)).normalize(), ra = R() * TAU, right = v3(Math.cos(ra), 0, Math.sin(ra));
    // feuille longue : bord de la carte « plumeau » (tige) étiré en lame
    g.card(b, d, right, r(0.011, 0.024) * wk, h, FL.plumeau, { uv: [0.497, 0.03, 0.503, 0.30], segs, bend: -r(0.05, 0.62), normal: v3(right.z * 0.6, 0.75, -right.x * 0.6), sway0: 0, sway1: 0.95, phase: R(), flut: 0.35, ao: p => lerp(0.32, 1, smooth(0, 1.3, p.y)) });
  }
  for (let i = 0; i < plumes; i++) { const a = R() * TAU, q = Math.sqrt(R()) * 0.35, h = r(2.0, 2.7), ra = R() * TAU, b = v3(Math.cos(a) * q, -0.1, Math.sin(a) * q); for (let k = 0; k < 2; k++) g.card(b, v3(r(-0.08, 0.08), 1, r(-0.08, 0.08)).normalize(), v3(Math.cos(ra + k * 1.57), 0, Math.sin(ra + k * 1.57)), h * 0.26, h, FL.plumeau, { segs: Math.max(1, segs - 1), bend: -0.12, normal: v3(0.1, 0.9, 0.3).normalize(), sway0: 0, sway1: 1, phase: R(), flut: 0.3, ao: p => lerp(0.35, 1, smooth(0, 1.2, p.y)) }); }
  return g.geometry();
}
function flowers(seed, n, kind) {
  const g = new FloraGeo(), R = mulberry(seed), r = (a, b) => a + (b - a) * R(), u = (kind & 1) * 0.5, v = (kind >> 1) * 0.5;
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r(-0.4, 0.4), q = Math.sqrt((i + 0.5) / n) * 0.62, ra = R() * TAU, h = (kind === 0 ? r(0.62, 0.95) : r(0.36, 0.58)); g.card(v3(Math.cos(a) * q, 0, Math.sin(a) * q), v3(r(-0.15, 0.15), 1, r(-0.15, 0.15)).normalize(), v3(Math.cos(ra), 0, Math.sin(ra)), h * 0.86, h, FL.fleurs, { uv: [u + 0.004, v + 0.004, u + 0.496, v + 0.496], normal: v3(0, 1, 0), sway0: 0, sway1: 0.7, phase: R(), flut: 0.4, ao: p => lerp(0.5, 1, smooth(0, 0.35, p.y)) }); }
  return g.geometry();
}
function log(seed, sides, rings) {
  const g = new FloraGeo(), R = mulberry(seed), r = (a, b) => a + (b - a) * R(), L = 5.2, pts = [], rad = [];
  for (let i = 0; i <= rings; i++) { const t = i / rings; pts.push(v3((t - 0.5) * L, 0.24 + 0.03 * Math.sin(t * 5) - 0.06 * t, 0.12 * Math.sin(t * 3.1))); rad.push(0.31 * (1 - 0.35 * t)); }
  g.tube(pts, rad, sides, FL.ecMort, { tile: 0.9, cap: true, capAo: 0.55, flare: (i, a) => 1 + 0.06 * Math.sin(a * 3 + i), ao: (t, p) => lerp(0.4, 1, smooth(0.05, 0.4, p.y)) });
  // extrémité cassée côté racines
  const c = g.vert(pts[0].clone().add(v3(0.12, 0, 0)), v3(-1, 0, 0), 0.5, 0, FL.ecMort, 0, 0, 0, 0.45); for (let k = 0; k < sides; k++) g.i.push(k + 1, k, c);
  for (let i = 0; i < 4; i++) { const t = r(0.35, 0.95), a = r(0.3, 2.8), b = v3((t - 0.5) * L, 0.26, 0), d = v3(r(0.2, 0.7), Math.sin(a), Math.cos(a)).normalize(), l = r(0.4, 1.2); g.tube([b, b.clone().addScaledVector(d, l * 0.5).add(v3(0, 0.04, 0)), b.clone().addScaledVector(d, l)], [0.06, 0.045, 0.018], Math.max(3, sides - 5), FL.ecMort, { tile: 0.6 }); }
  return g.geometry();
}
function stump(seed, sides) {
  const g = new FloraGeo(), R = mulberry(seed), a0 = R() * 6; const pts = [v3(0, -0.3, 0), v3(0, 0.02, 0), v3(0, 0.18, 0), v3(0.01, 0.42, 0)], rad = [0.34, 0.33, 0.30, 0.29];
  g.tube(pts, rad, sides, FL.ecChene, { tile: 0.9, cap: true, capAo: 0.9, flare: (i, a) => 1 + (i < 3 ? [0.75, 0.6, 0.18][i] : 0.03) * (0.5 + 0.5 * Math.cos(a * 5 + a0)), ao: (t, p) => lerp(0.45, 1, smooth(0, 0.3, p.y)) });
  return g.geometry();
}

// chaque entrée : [près, loin], rayon, hauteur, distance d'affichage relative
export function buildPlants(d) {
  return {
    buisson1: { name: 'Bush 1', lods: [bush(11, d ? 110 : 40, d ? 0.62 : 0.88, 1.15, 1.7, d ? 7 : 4), bush(11, d ? 26 : 9, d ? 1.12 : 1.65, 1.15, 1.7, 0)], shadow: bush(11, 8, 1.7, 1.15, 1.7, 0), R: 1.6, H: 1.9, range: 1 },
    buisson2: { name: 'Bush 2', lods: [bush(23, d ? 84 : 30, d ? 0.56 : 0.80, 0.95, 1.15, d ? 6 : 3), bush(23, d ? 20 : 8, d ? 1.0 : 1.35, 0.95, 1.15, 0)], shadow: bush(23, 6, 1.45, 0.95, 1.15, 0), R: 1.3, H: 1.35, range: 1 },
    fougere: { name: 'Fern', lods: [fern(5, d ? 13 : 8, d ? 6 : 3, 0.95), fern(5, d ? 8 : 5, d ? 3 : 2, 1.0)], R: 1.1, H: 0.8, range: 0.82 },
    ronce: { name: 'Bramble', lods: [bramble(7, d ? 12 : 6, d ? 8 : 4), bramble(7, d ? 6 : 3, 3)], shadow: bramble(7, 4, 3), R: 1.7, H: 1.1, range: 0.9 },
    roseau: { name: 'Reed', lods: [reeds(9, d ? 74 : 26, d ? 6 : 3, d ? 7 : 3, 1), reeds(9, d ? 26 : 12, 2, 3, 1.7)], shadow: reeds(9, 9, 2, 2, 2), R: 1.2, H: 2.7, range: 1.25 },
    fleur0: { name: 'Cow Parsley', lods: [flowers(31, d ? 11 : 6, 0), flowers(31, 4, 0)], R: 0.9, H: 0.9, range: 0.7 },
    fleur1: { name: 'Oxeye Daisy', lods: [flowers(32, d ? 15 : 8, 1), flowers(32, 5, 1)], R: 0.9, H: 0.6, range: 0.55 },
    fleur2: { name: 'Ragwort', lods: [flowers(33, d ? 13 : 7, 2), flowers(33, 5, 2)], R: 0.9, H: 0.6, range: 0.55 },
    fleur3: { name: 'Scabious', lods: [flowers(34, d ? 13 : 7, 3), flowers(34, 5, 3)], R: 0.9, H: 0.6, range: 0.55 },
    tronc: { name: 'Fallen Log', lods: [log(41, d ? 14 : 8, d ? 14 : 6), log(41, 6, 3)], shadow: log(41, 5, 3), R: 3, H: 0.8, range: 1.5 },
    souche: { name: 'Stump', lods: [stump(43, d ? 24 : 12), stump(43, 7)], shadow: stump(43, 6), R: 0.6, H: 0.5, range: 1 },
  };
}
