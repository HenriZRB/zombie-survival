// Génère le relief et les cartes de matières à partir des données de src/data/map.js.
// Aucune dépendance à Three.js : ce fichier tourne aussi dans Node (outils de contrôle).
import { PLANS, STREETS, bare } from '../data/towns.js';
import { EXT, HALF, TOWNS, RIVER, ROADS, BRIDGES, MARSH, SEA, PLACES, CABINS, PEAKS, HILLS, JUNCTION } from '../data/map.js';
import { CAVES } from '../data/caves.js';
import { PATHS } from '../data/paths.js';
import { Noise, clamp, lerp, smooth, hash2 } from './noise.js';
import { sampleSpline, resample } from './spline.js';

const nA = new Noise(1871), nB = new Noise(4409), nC = new Noise(90217);
const FAR = 99;

function levelAtZ(z) {
  const L = RIVER.levels;
  if (z <= L[0][0]) return L[0][1];
  for (let i = 1; i < L.length; i++) if (z <= L[i][0]) { const t = (z - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); return lerp(L[i - 1][1], L[i][1], t); }
  return 0;
}

export function buildRiver() {
  const P = RIVER.points, c0 = sampleSpline([RIVER.before, ...P.slice(0, 6), RIVER.via, P[6], RIVER.after], 4);
  // légers méandres entre les points imposés, nuls sur les points et sous les ponts
  const keep = [...P, ...BRIDGES.map(b => [b.x, b.z])], poly = [];
  for (let i = 0; i < c0.n; i++) {
    let w = 1; for (const k of keep) w *= smooth(22, 130, Math.hypot(k[0] - c0.x[i], k[1] - c0.z[i]));
    const o = w * 13 * nA.n(c0.s[i] / 135, 91.3);
    poly.push([c0.x[i] - c0.tz[i] * o, c0.z[i] + c0.tx[i] * o]);
  }
  const c = resample(poly, 4);
  c.level = new Float64Array(c.n); c.hw = new Float64Array(c.n);
  for (let i = 0; i < c.n; i++) {
    c.level[i] = levelAtZ(c.z[i]);
    let hw = 15 + 2.9 * nA.n(c.s[i] / 170, 7.7) + 1.4 * nA.n(c.s[i] / 60, 3.3);
    for (const b of BRIDGES) { const d = Math.hypot(b.x - c.x[i], b.z - c.z[i]); hw = lerp(13.2, hw, smooth(24, 80, d)); }
    if (c.z[i] > 1200) hw += (c.z[i] - 1200) * 0.09;               // embouchure
    c.hw[i] = c.z[i] > 1200 ? hw : clamp(hw, RIVER.widthMin / 2, RIVER.widthMax / 2);
  }
  return c;
}

// bosses (sommets, collines) : hauteur du relief de base au centre, pour viser l'altitude voulue
let bumps = null;
function rolling(x, z) {
  const north = smooth(-430, -1240, z), west = smooth(-330, -820, x) * (1 - 0.4 * north), east = smooth(560, 1120, x) * (1 - north);
  const south = smooth(300, 760, z);
  let h = 11.5 + 5.2 * nA.fbm(x / 430 + 3.1, z / 430 - 1.7, 3) + 1.1 * nB.fbm(x / 95, z / 95, 2);
  h += west * (1 - 0.5 * south) * (13 + 17 * nA.fbm(x / 250 - 4, z / 250 + 9, 4));
  h += east * (1 - 0.75 * smooth(640, 1100, z)) * (7 + 10 * nB.fbm(x / 270, z / 270, 3));
  h += north * 24;
  return h;
}
function initBumps() {
  bumps = [];
  for (const [x, z, alt, r] of PEAKS) bumps.push({ x, z, r, a: alt - rolling(x, z) - 8, m: 1 });
  for (const [x, z, alt, r] of HILLS) bumps.push({ x, z, r, a: alt - rolling(x, z), m: 0.25 });
}

function coastDist(x, z) { // > 0 : terre, < 0 : mer
  const a = SEA.x - x, b = SEA.z - z;
  const r = 105, a2 = a + r, b2 = b + r;                      // coin arrondi
  const d = a > 0 && b > 0 ? Math.hypot(a, b) : a2 > 0 && b2 > 0 ? Math.max(Math.hypot(a2, b2) - r, Math.max(a, b)) : Math.max(a, b);
  return d + 17 * nB.fbm(x / 120 + 2, z / 120, 3) + 4 * nB.n(x / 23, z / 23);
}

// relief avant rivière, villes et routes ; sert aussi au décor hors map
export function landBase(x, z) {
  if (!bumps) initBumps();
  let h = rolling(x, z);
  let rough = 0.05 + 0.18 * smooth(-430, -1240, z);
  let add = 0;
  for (const b of bumps) {
    const dx = (x - b.x) / b.r, dz = (z - b.z) / b.r, d2 = dx * dx + dz * dz;
    if (d2 < 5) {
      // les sommets sont pointus et déchirés, les collines rondes
      const g = b.m === 1 ? 0.62 * Math.exp(-Math.sqrt(d2) * 2.1) + 0.38 * Math.exp(-d2 * 1.9) : Math.exp(-d2 * 1.7);
      add += g * b.a; rough += b.m === 1 ? 1.35 * Math.exp(-d2 * 1.25) : g * b.m;
    }
  }
  h += add;
  if (rough > 0.02) {
    const r = Math.min(1.5, rough), rr = r * r / 1.2;
    h += r * 30 * nC.eroded(x / 210 + 1.3, z / 210 - 6.1, 5) + r * 13 * (nB.ridged(x / 118, z / 118, 4) - 0.55) + rr * 26 * (nA.ridged(x / 165 + 3, z / 165 + 5, 5) - 0.52);
  }
  // bords fermés : falaises au nord, à l'ouest et à l'est, escarpement boisé au sud
  const warp = 30 * nA.fbm(x / 190 + 8, z / 190, 2) + 13 * nA.fbm(x / 52, z / 52, 3);
  const rim = (d, top) => top * (0.55 * smooth(78, 52, d + warp) + 0.45 * smooth(54, 34, d + warp * 0.8)) * (0.84 + 0.5 * nB.fbm(x / 46, z / 46, 3));
  h += Math.max(rim(z + HALF, 46), rim(x + HALF, 40), rim(HALF - x, 36) * smooth(1262, 1130, z), rim(HALF - z, 21) * smooth(640, 540, x));
  return h;
}

// mer et plage (après l'aplatissement des villes)
function applySea(x, z, h, townW) {
  if (x < 380 || z < 960) return h;
  const sd = coastDist(x, z);
  if (sd > 190) return h;
  { const q = Math.abs(x - 1100), e = z - 1080; if (q < 132 && e > 165 && e < 262) { const w = smooth(128, 113, q); if (e < 191) h = Math.min(h, lerp(h, 4.15, w)); else return lerp(sd <= 0 ? Math.max(-9, -0.06 * -sd - 0.0002 * sd * sd) : Math.min(h, 0.02 + 0.042 * sd), -3.6, w * smooth(262, 232, e)); if (w > 0.98) return h; } } // le quai de Gallowtide : eau profonde au pied du mur
  if (sd <= 0) return Math.max(-9, -0.06 * -sd - 0.0002 * sd * sd);
  const w = lerp(150, 24, townW);
  const beach = 0.02 + 0.042 * sd + 0.5 * smooth(18, 40, sd) * (1 + nB.n(x / 14, z / 14));
  return lerp(Math.min(beach, h), h, smooth(townW > 0.3 ? 2 : 14, w, sd));
}

function applyTowns(x, z, h, out) {
  let tw = 0;
  for (const t of TOWNS) {
    const d = Math.hypot(x - t.x, z - t.z);
    if (d < t.r * 1.6) {
      const w = 1 - smooth(t.r * 0.94, t.r * 1.55, d);
      h = lerp(h, t.alt + (t.id === 'belrive' ? 0.05 : 0.18) * nB.n(x / 23, z / 23), w); if (w > tw) tw = w;
    }
  }
  out.tw = tw;
  return h;
}

function quarry(x, z, h, cAlt) {
  const q = PLACES[4], dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz) + 5 * nB.n(x / 17, z / 17);
  if (d > 120) return h;
  const west = smooth(0.62, 0.9, -dx / Math.max(1, d));
  const t = clamp((d - 28) / 38), k = t * 3, f = Math.floor(k), step = (Math.min(3, f + smooth(0.62, 1, k - f))) / 3;
  const pit = cAlt - 15 + 15 * step;
  const w = 1 - smooth(60, 78, d);
  const hp = lerp(h, Math.min(h, pit), w);
  const ramp = cAlt - 15 + 0.11 * Math.max(0, d - 24);
  return lerp(hp, Math.min(h, ramp), west * (1 - smooth(90, 120, d)));
}

export async function generateMap(step, tick = async () => {}) {
  const river = buildRiver();
  const BS = 4, BN = 2 * EXT / BS + 1;                     // grille de base : 4 m
  const base = new Float32Array(BN * BN);
  const out = { tw: 0 };
  const qAlt = landBase(PLACES[4].x, PLACES[4].z);
  // 1. relief de base
  for (let j = 0; j < BN; j++) {
    const z = -EXT + j * BS;
    for (let i = 0; i < BN; i++) {
      const x = -EXT + i * BS;
      let h = landBase(x, z);
      h = applyTowns(x, z, h, out);
      if (x > 1080 && x < 1400 && z > 290 && z < 570) h = quarry(x, z, h, qAlt);
      h = applySea(x, z, h, out.tw);
      base[j * BN + i] = h;
    }
    if ((j & 15) === 0) await tick('Terrain', 0.5 * j / BN);
  }
  // 2. vallée de la rivière (distance au lit sur la grille de base)
  const rd = new Float32Array(BN * BN).fill(999), rl = new Float32Array(BN * BN), rw = new Float32Array(BN * BN).fill(15);
  {
    const R = 210, k = Math.ceil(R / BS);
    for (let n = 0; n < river.n; n++) {
      const px = river.x[n], pz = river.z[n], tx = river.tx[n], tz = river.tz[n];
      const ci = Math.round((px + EXT) / BS), cj = Math.round((pz + EXT) / BS);
      // seules les cellules proches de la perpendiculaire à ce point
      for (let j = Math.max(0, cj - k); j <= Math.min(BN - 1, cj + k); j++) {
        const dz = -EXT + j * BS - pz;
        for (let i = Math.max(0, ci - k); i <= Math.min(BN - 1, ci + k); i++) {
          const dx = -EXT + i * BS - px, al = dx * tx + dz * tz;
          if (al > 5 || al < -5) continue;
          const d = Math.abs(dx * tz - dz * tx), q = j * BN + i;
          if (d < rd[q]) { rd[q] = d; rl[q] = river.level[n]; rw[q] = river.hw[n]; }
        }
      }
    }
    for (let q = 0; q < BN * BN; q++) {
      const d = rd[q]; if (d > 205) continue;
      const z = -EXT + ((q / BN) | 0) * BS, x = -EXT + (q % BN) * BS, hw = rw[q], lv = rl[q];
      if (z > 1290) continue;
      const gorge = smooth(-1380, -1452, z);
      const wide = lerp(lerp(120, 165, smooth(-1100, -500, z)), 12, gorge);
      const near = lv + 1.5 + 0.05 * (d - hw) + 0.5 * nB.n(x / 31, z / 31);
      base[q] = lerp(near, base[q], smooth(hw + 5, hw + wide, d));
    }
  }
  await tick('River', 0.52);
  // 3. marais
  for (let j = 0; j < BN; j++) {
    const z = -EXT + j * BS; if (Math.abs(z - MARSH.z) > 330) continue;
    for (let i = 0; i < BN; i++) {
      const x = -EXT + i * BS; if (Math.abs(x - MARSH.x) > 330) continue;
      const d = Math.hypot(x - MARSH.x, z - MARSH.z) + 34 * nA.fbm(x / 80, z / 80, 2), q = j * BN + i;
      const w = 1 - smooth(MARSH.r * 0.82, MARSH.r * 1.42, d);
      if (w <= 0) continue;
      const m = MARSH.level + 0.05 + 0.95 * nB.fbm(x / 34, z / 34, 3) + 0.3 * nC.n(x / 9, z / 9);
      base[q] = lerp(base[q], m, w);
    }
  }
  const baseAt = (x, z) => {
    const fx = clamp((x + EXT) / BS, 0, BN - 1.001), fz = clamp((z + EXT) / BS, 0, BN - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, q = j * BN + i;
    return (base[q] * (1 - u) + base[q + 1] * u) * (1 - v) + (base[q + BN] * (1 - u) + base[q + BN + 1] * u) * v;
  };
  // 4. routes : tracé lissé et profil en long
  const roads = [...ROADS, ...STREETS].map(r => {
    const c = sampleSpline(r.pts, 3);
    c.id = r.id; c.def = r; c.street = !!r.street; c.town = r.town;
    const y0 = new Float64Array(c.n), fix = new Float64Array(c.n).fill(NaN);
    for (let i = 0; i < c.n; i++) y0[i] = baseAt(c.x[i], c.z[i]);
    for (let i = 0; i < c.n; i++) {
      for (const t of TOWNS) if (Math.hypot(c.x[i] - t.x, c.z[i] - t.z) < t.r * 0.9) fix[i] = t.alt + 0.05;
      if (Math.hypot(c.x[i] - JUNCTION.x, c.z[i] - JUNCTION.z) < 14) fix[i] = JUNCTION.alt;
      for (const b of BRIDGES) if (b.road === r.id && Math.hypot(c.x[i] - b.x, c.z[i] - b.z) < b.len / 2 + 9) fix[i] = b.deck;
      // au-dessus du marais et loin de l'eau
      const dm = Math.hypot(c.x[i] - MARSH.x, c.z[i] - MARSH.z);
      if (dm < MARSH.r * 1.5) y0[i] = Math.max(y0[i], MARSH.level + 1.5);
    }
    const y = Float64Array.from(y0, (v, i) => Number.isNaN(fix[i]) ? v : fix[i]);
    for (let k = 0; k < 2600; k++) {
      let prev = y[0];
      for (let i = 0; i < c.n; i++) {
        const cur = y[i];
        if (Number.isNaN(fix[i])) { const a = prev, b = y[Math.min(c.n - 1, i + 1)]; y[i] = cur + 0.5 * ((a + b) / 2 - cur) + 0.0007 * (y0[i] - cur); }
        prev = cur;
      }
    }
    // pente limitée à 9 %, à partir des points imposés
    const m = 0.09 * c.ds;
    for (let i = 1; i < c.n; i++) if (Number.isNaN(fix[i])) y[i] = clamp(y[i], y[i - 1] - m, y[i - 1] + m);
    for (let i = c.n - 2; i >= 0; i--) if (Number.isNaN(fix[i])) y[i] = clamp(y[i], y[i + 1] - m, y[i + 1] + m);
    c.y = y;
    return c;
  });
  const paths = PATHS.map(p => {
    const c = sampleSpline(p.pts, 2);
    c.id = p.id;
    const y = new Float64Array(c.n);
    for (let i = 0; i < c.n; i++) y[i] = baseAt(c.x[i], c.z[i]);
    for (let k = 0; k < 60; k++) { let prev = y[0]; for (let i = 0; i < c.n; i++) { const cur = y[i]; y[i] = cur + 0.5 * ((prev + y[Math.min(c.n - 1, i + 1)]) / 2 - cur); prev = cur; } }
    c.y = y;
    return c;
  });
  await tick('Roads', 0.56);

  // 5. champs de distance à 2 m : routes et chemins
  const S2 = 2, N2 = 2 * EXT / S2 + 1, NN = N2 * N2;
  const roadS = new Float32Array(NN).fill(FAR), roadU = new Float32Array(NN).fill(FAR), roadH = new Float32Array(NN);
  const pathS = new Float32Array(NN).fill(FAR), pathU = new Float32Array(NN).fill(FAR), pathH = new Float32Array(NN);
  const raster = (c, R, S, U, Hh) => {
    const k = Math.ceil(R / S2);
    for (let n = 0; n < c.n - 1; n++) {
      const ax = c.x[n], az = c.z[n], bx = c.x[n + 1], bz = c.z[n + 1], L2 = (bx - ax) ** 2 + (bz - az) ** 2, L = Math.sqrt(L2);
      const mi = Math.round((ax + EXT) / S2), mj = Math.round((az + EXT) / S2);
      for (let j = Math.max(0, mj - k); j <= Math.min(N2 - 1, mj + k); j++) {
        const z = -EXT + j * S2;
        for (let i = Math.max(0, mi - k); i <= Math.min(N2 - 1, mi + k); i++) {
          const x = -EXT + i * S2;
          const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2);
          const dx = x - ax - (bx - ax) * t, dz = z - az - (bz - az) * t, d = Math.sqrt(dx * dx + dz * dz), q = j * N2 + i;
          if (d < U[q]) { U[q] = d; S[q] = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / L < 0 ? -d : d; Hh[q] = c.y[n] + (c.y[n + 1] - c.y[n]) * t; }
        }
      }
    }
  };
  for (const c of roads) raster(c, 26, roadS, roadU, roadH);
  await tick('Roads', 0.62);
  for (const c of paths) raster(c, 10, pathS, pathU, pathH);
  await tick('Paths', 0.66);

  // emplacements aplanis : cabanes et lieux isolés
  const pads = [...CABINS.map(c => ({ x: c.x, z: c.z, r: 9.5, b: 15 })), ...PLACES.slice(0, 4).map(p => ({ x: p.x, z: p.z, r: p.r * 0.75, b: p.r * 0.75 + 14 })), ...CAVES.map(c => ({ x: c.x + Math.cos(c.yaw) * 1.5, z: c.z - Math.sin(c.yaw) * 1.5, r: 8.5, b: 18 })), { x: 1253, z: 1240, r: 9, b: 21 }];
  for (const p of pads) { let s = 0; for (let a = 0; a < 8; a++) s += baseAt(p.x + 6 * Math.cos(a * 0.785), p.z + 6 * Math.sin(a * 0.785)); p.y = s / 8 + 0.06; const wl = Math.hypot(p.x - MARSH.x, p.z - MARSH.z) < 260 ? MARSH.level + 0.75 : -99; p.y = Math.max(p.y, wl); }

  // 6. relief final
  const N = 2 * EXT / step + 1, H = new Float32Array(N * N);
  const ratio = BS / step, cw = [];
  for (let k = 0; k < ratio; k++) { const t = k / ratio, t2 = t * t, t3 = t2 * t; cw.push([-0.5 * t3 + t2 - 0.5 * t, 1.5 * t3 - 2.5 * t2 + 1, -1.5 * t3 + 2 * t2 + 0.5 * t, 0.5 * t3 - 0.5 * t2]); }
  const row = new Float64Array(BN);
  const bil = (A, M, SS, x, z) => {
    const fx = Math.min((x + EXT) / SS, M - 1.0001), fz = Math.min((z + EXT) / SS, M - 1.0001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, q = j * M + i;
    return (A[q] * (1 - u) + A[q + 1] * u) * (1 - v) + (A[q + M] * (1 - u) + A[q + M + 1] * u) * v;
  };
  const same = step === S2, townFlat = (x, z) => { for (let q = 1; q < TOWNS.length; q++) { const t = TOWNS[q], dx = x - t.x, dz = z - t.z; if (dx * dx + dz * dz < t.r * t.r * 1.1) return 1 - smooth(t.r * 0.9, t.r * 1.04, Math.sqrt(dx * dx + dz * dz)); } return 0; }; // pas de fossés en ville
  for (let j = 0; j < N; j++) {
    const z = -EXT + j * step, bj = Math.min(BN - 1, (j / ratio) | 0), wv = cw[j % ratio] || cw[0];
    const r0 = Math.max(0, bj - 1) * BN, r1 = bj * BN, r2 = Math.min(BN - 1, bj + 1) * BN, r3 = Math.min(BN - 1, bj + 2) * BN;
    for (let i = 0; i < BN; i++) row[i] = base[r0 + i] * wv[0] + base[r1 + i] * wv[1] + base[r2 + i] * wv[2] + base[r3 + i] * wv[3];
    for (let i = 0; i < N; i++) {
      const x = -EXT + i * step, bi = Math.min(BN - 1, (i / ratio) | 0), wu = cw[i % ratio] || cw[0];
      let h = row[Math.max(0, bi - 1)] * wu[0] + row[bi] * wu[1] + row[Math.min(BN - 1, bi + 1)] * wu[2] + row[Math.min(BN - 1, bi + 2)] * wu[3];
      const q = same ? j * N + i : -1;
      const ru = same ? roadU[q] : bil(roadU, N2, S2, x, z), pu = same ? pathU[q] : bil(pathU, N2, S2, x, z);
      const rdv = bil(rd, BN, BS, x, z);
      // petit relief naturel, plus fort en montagne
      const amp = 0.1 + 0.5 * smooth(30, 110, h) ;
      if (h > 0.1) h += amp * (0.75 * nC.n(x / 11.3, z / 11.3) + 0.4 * nB.n(x / 4.9, z / 4.9)) * smooth(0, 1.2, Math.abs(h - MARSH.level) + 0.35);
      if (pu < 9) h = lerp(same ? pathH[q] : bil(pathH, N2, S2, x, z), h, smooth(1.7, 7, pu));
      if (ru < 24) {
        const rh = same ? roadH[q] : bil(roadH, N2, S2, x, z);
        const ditch = -0.42 * Math.exp(-(((ru - 6.6) / 1.15) ** 2));
        const near = rdv < 60 ? smooth(bil(rw, BN, BS, x, z) + 0.6, bil(rw, BN, BS, x, z) + 5.4, rdv) : 1;
        const inTown = near < 1 ? 0 : 1 - townFlat(x, z);
        h = lerp(h, rh + ditch * inTown - 0.02 * ru * (ru < 3.6 ? 1 : 0), (1 - smooth(5.4, 21, ru)) * near);
      }
      // lit de la rivière
      if (rdv < 70 && z < 1330) {
        const hw = bil(rw, BN, BS, x, z), lv = bil(rl, BN, BS, x, z);
        const bankN = 1.3 * nB.n(x / 13, z / 13), d = rdv + bankN;
        if (d < hw) { const t = d / hw; h = Math.min(h, lv - 2.7 * (1 - t * t * t) - 0.02); }
        else if (d < hw + 16 && ru > 6) h = lerp(lv + 0.2 * (d - hw), h, smooth(hw + 1.5, hw + 15, d));
        if (d >= hw && d < hw + 46) h = Math.max(h, lv + Math.min(0.8, 0.16 * (d - hw)));
      }
      H[j * N + i] = h;
    }
    if ((j & 31) === 0) await tick('Terrain', 0.66 + 0.18 * j / N);
  }
  for (const p of pads) {
    const R = p.b + step, i0 = Math.max(0, Math.floor((p.x - R + EXT) / step)), i1 = Math.min(N - 1, Math.ceil((p.x + R + EXT) / step)), j0 = Math.max(0, Math.floor((p.z - R + EXT) / step)), j1 = Math.min(N - 1, Math.ceil((p.z + R + EXT) / step));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(-EXT + i * step - p.x, -EXT + j * step - p.z), q = j * N + i;
      if (d < p.b) H[q] = lerp(p.y, H[q], smooth(p.r, p.b, d));
    }
  }

  const map = new MapData({ step, N, H, N2, river, roads, paths, roadS, roadU, pathS, pathU, rd, rl, rw, BN, BS, pads });
  await map.buildMasks(tick);
  return map;
}

export class MapData {
  constructor(o) { Object.assign(this, o); }

  // hauteur du terrain : exactement les triangles du maillage le plus fin
  height(x, z) {
    const N = this.N, s = this.step;
    let fx = (x + EXT) / s, fz = (z + EXT) / s;
    fx = fx < 0 ? 0 : fx > N - 1.0001 ? N - 1.0001 : fx; fz = fz < 0 ? 0 : fz > N - 1.0001 ? N - 1.0001 : fz;
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, q = j * N + i, H = this.H;
    const b = H[q + 1], c = H[q + N];
    if (u + v <= 1) { const a = H[q]; return a + (b - a) * u + (c - a) * v; }
    const d = H[q + N + 1]; return d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  normal(x, z, out, e = 1.2) {
    const hx = this.height(x + e, z) - this.height(x - e, z), hz = this.height(x, z + e) - this.height(x, z - e);
    const nx = -hx, ny = 2 * e, nz = -hz, l = Math.hypot(nx, ny, nz);
    out.x = nx / l; out.y = ny / l; out.z = nz / l; return out;
  }
  slope(x, z) { const e = 1.5; return Math.hypot(this.height(x + e, z) - this.height(x - e, z), this.height(x, z + e) - this.height(x, z - e)) / (2 * e); }
  _b(A, x, z) {
    const M = this.BN, SS = this.BS, fx = clamp((x + EXT) / SS, 0, M - 1.0001), fz = clamp((z + EXT) / SS, 0, M - 1.0001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, q = j * M + i;
    return (A[q] * (1 - u) + A[q + 1] * u) * (1 - v) + (A[q + M] * (1 - u) + A[q + M + 1] * u) * v;
  }
  riverDist(x, z) { return this._b(this.rd, x, z) - this._b(this.rw, x, z); }       // < 0 : dans le lit
  idx2(x, z) { const n = this.N2; const i = clamp(Math.round((x + EXT) / 2), 0, n - 1), j = clamp(Math.round((z + EXT) / 2), 0, n - 1); return j * n + i; }
  roadDist(x, z) { return this.roadU[this.idx2(x, z)]; }
  pathDist(x, z) { return this.pathU[this.idx2(x, z)]; }
  forest(x, z) { return this.T1[this.idx2(x, z) * 4] / 255; }
  field(x, z) { return this.T1[this.idx2(x, z) * 4 + 1] / 255; }
  wet(x, z) { return this.T1[this.idx2(x, z) * 4 + 2] / 255; }

  // niveau de l'eau à cet endroit, ou -1000 s'il n'y en a pas
  waterLevel(x, z) {
    const r = this._b(this.rd, x, z);
    if (z < 1325 && r < this._b(this.rw, x, z) + 5) { const l = this._b(this.rl, x, z); return z > 1240 ? Math.max(0, l) : l; }
    if (x > 520 && z > 1150 && coastDist(x, z) < 12) return SEA.level;
    if (Math.hypot(x - MARSH.x, z - MARSH.z) < MARSH.r * 1.5) return MARSH.level;
    return -1000;
  }

  async buildMasks(tick) {
    const { N2, N, H, step } = this, NN = N2 * N2, k2 = 2 / step;
    // sol nu de la ville : traité comme un large chemin, sans ornières ni herbe
for (const T of PLANS) { const R = T.now ? 136 : T.r, w = Math.ceil(R) + 1; for (let j = Math.max(0, Math.floor((T.z - R + EXT) / 2)), j1 = Math.min(N2, j + w); j < j1; j++) for (let i = Math.max(0, Math.floor((T.x - R + EXT) / 2)), i1 = Math.min(N2, i + w); i < i1; i++) { const d = bare(T, -EXT + i * 2 - T.x, -EXT + j * 2 - T.z), q = j * N2 + i; if (d < 4 && Math.max(0.5, d + 1.1) < this.pathU[q]) { this.pathU[q] = Math.max(0.5, d + 1.1); this.pathS[q] = FAR; } } }
    // cours et parkings goudronnés : même matière que la chaussée, sans marquage
    for (const T of PLANS) for (const [a, b, c, d] of T.pave || []) for (let j = Math.ceil((T.z + b + EXT) / 2); -EXT + j * 2 <= T.z + d; j++) for (let i = Math.ceil((T.x + a + EXT) / 2); -EXT + i * 2 <= T.x + c; i++) { const q = j * N2 + i; if (this.roadU[q] > 4.4) { this.roadU[q] = 1.7; this.roadS[q] = 1.9; } }
    const T1 = this.T1 = new Uint8Array(NN * 4);
    // densité de forêt et parcelles calculées à 8 m
    const FS = 8, FN = 2 * EXT / FS + 1, F = new Float32Array(FN * FN);
    for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) F[j * FN + i] = forestDensity(-EXT + i * FS, -EXT + j * FS, this);
    await tick('Forests', 0.86);
    const wood = new Uint8Array(NN);
    for (let j = 0; j < N2; j++) {
      const z = -EXT + j * 2, fz = Math.min(z + EXT, 2 * EXT - 0.01) / FS, fj = fz | 0, fv = fz - fj;
      for (let i = 0; i < N2; i++) {
        const x = -EXT + i * 2, q = j * N2 + i, fx = Math.min(x + EXT, 2 * EXT - 0.01) / FS, fi = fx | 0, fu = fx - fi, p = fj * FN + fi;
        let f = (F[p] * (1 - fu) + F[p + 1] * fu) * (1 - fv) + (F[p + FN] * (1 - fu) + F[p + FN + 1] * fu) * fv;
        const h = H[(j * k2) * N + i * k2], ru = this.roadU[q], pu = this.pathU[q];
        if (ru < 14) f *= smooth(6, 12, ru); if (pu < 6) f *= smooth(1.8, 4.5, pu);
        let wet = 0;
        const rdv = this._b(this.rd, x, z);
        if (rdv < 60 && z < 1330) { const hw = this._b(this.rw, x, z); if (rdv < hw + 3) f = 0; const lv = this._b(this.rl, x, z); wet = 1 - smooth(0.05, 1.1, h - lv); }
        const dm = Math.hypot(x - MARSH.x, z - MARSH.z);
        if (dm < MARSH.r * 1.5) wet = Math.max(wet, (1 - smooth(0.05, 1.0, h - MARSH.level)) * (1 - smooth(MARSH.r * 1.2, MARSH.r * 1.5, dm)) );
        let sand = 0;
        if (x > 500 && z > 1130) { const sd = coastDist(x, z); if (sd < 60) { sand = (1 - smooth(10, 44, sd + 6 * nB.n(x / 12, z / 12))); wet = Math.max(wet, 1 - smooth(0.1, 0.9, h)); f *= smooth(30, 60, sd); } }
        for (const c of CAVES) { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz < 400) { const co = Math.cos(c.yaw), si = Math.sin(c.yaw), lx = (dx * co - dz * si) / c.s, lz = (dx * si + dz * co) / c.s, d = Math.max(Math.abs(lz) - (lx < -1 ? 3.4 : 1.2), lx - 10, -9 - lx); sand = Math.max(sand, 1 - smooth(0, 2.4, d + 0.7 * nB.n(x / 3, z / 3))); f = 0; } }
        const fld = parcel(x, z, f);
        T1[q * 4] = f * 255; T1[q * 4 + 1] = fld * 255; T1[q * 4 + 2] = wet * 255; T1[q * 4 + 3] = sand * 255;
      }
      if ((j & 63) === 0) await tick('Forests', 0.86 + 0.07 * j / N2);
    }
    // T2 : distances aux routes et chemins (flottants 16 bits)
    const T2 = this.T2 = new Uint16Array(NN * 4), hf = halfTable();
    for (let q = 0; q < NN; q++) {
      T2[q * 4] = hf(this.roadS[q]); T2[q * 4 + 1] = hf(this.roadU[q]); T2[q * 4 + 2] = hf(this.pathS[q]); T2[q * 4 + 3] = hf(this.pathU[q]);
    }
    this.roadS = null; this.pathS = null;
    await tick('Ground', 0.95);
    // normales et creux
    const NR = this.NR = new Uint8Array(N * N * 4), R = Math.max(1, Math.round(8 / step));
    const blur = boxBlur(H, N, R);
    for (let j = 0; j < N; j++) {
      const ju = Math.max(0, j - 1) * N, jd = Math.min(N - 1, j + 1) * N, jj = j * N;
      for (let i = 0; i < N; i++) {
        const dx = H[jj + Math.min(N - 1, i + 1)] - H[jj + Math.max(0, i - 1)], dz = H[jd + i] - H[ju + i], il = 1 / Math.sqrt(dx * dx + dz * dz + 4 * step * step), q = (jj + i) * 4;
        NR[q] = 127.5 - dx * il * 127.5; NR[q + 1] = 127.5 - dz * il * 127.5;
        NR[q + 2] = clamp(0.5 + (H[jj + i] - blur[jj + i]) * 0.16) * 255; NR[q + 3] = 255;
      }
      if ((j & 255) === 0) await tick('Ground', 0.95 + 0.05 * j / N);
    }
  }
}

function boxBlur(A, N, R) {
  const T = new Float32Array(N * N), O = new Float32Array(N * N), k = 1 / (2 * R + 1);
  for (let j = 0; j < N; j++) { let s = 0; const o = j * N; for (let i = -R; i <= R; i++) s += A[o + clamp(i, 0, N - 1)]; for (let i = 0; i < N; i++) { T[o + i] = s * k; s += A[o + Math.min(N - 1, i + R + 1)] - A[o + Math.max(0, i - R)]; } }
  const s = new Float64Array(N);
  for (let j = -R; j <= R; j++) { const o = clamp(j, 0, N - 1) * N; for (let i = 0; i < N; i++) s[i] += T[o + i]; }
  for (let j = 0; j < N; j++) { const a = Math.min(N - 1, j + R + 1) * N, b = Math.max(0, j - R) * N, o = j * N; for (let i = 0; i < N; i++) { O[o + i] = s[i] * k; s[i] += T[a + i] - T[b + i]; } }
  return O;
}

function halfTable() {
  const f = new Float32Array(1), u = new Uint32Array(f.buffer);
  return v => { f[0] = v; const x = u[0], e = (x >>> 23) & 255, s = (x >>> 16) & 0x8000; if (e < 103) return s; if (e < 113) return s | (((x & 0x7fffff) | 0x800000) >> (126 - e)); return s | ((e - 112) << 10) | ((x >>> 13) & 0x3ff); };
}

// --- biomes ------------------------------------------------------------

export function forestDensity(x, z, map) {
  const west = smooth(-300, -640, x), north = smooth(-380, -760, z), south = smooth(280, 620, z);
  const patch = nA.fbm(x / 205 + 40, z / 205 - 21, 3), fine = nB.fbm(x / 48, z / 48, 2);
  const w2 = west * (1 - 0.72 * smooth(620, 900, z));
  let f = -0.2 + 0.66 * Math.max(w2, north) + 0.16 * Math.min(w2, north) + 1.15 * patch + 0.25 * fine;
  f -= south * 0.4 * (1 - west * 0.6);
  // bosquets au centre et à l'est
  f = Math.max(f, 1.2 * smooth(0.2, 0.36, nC.fbm(x / 115 + 7, z / 115 + 3, 2)) * (1 - 0.85 * south) - 0.1 + 0.3 * fine);
  // bords : forêt dense
  const e = Math.min(z + HALF, x + HALF, HALF - z, HALF - x);
  f += 1.25 * smooth(150, 60, e) * (z > 1150 && x > 560 ? 0 : 1);
  f = smooth(0.05, 0.5, f);
  // altitude : la forêt s'arrête vers 125 m
  const h = map ? map.height(clamp(x, -EXT, EXT), clamp(z, -EXT, EXT)) : 0;
  f *= 1 - smooth(104, 134, h + 8 * fine);
  if (map) f *= 1 - smooth(0.85, 1.25, map.slope(x, z));
  for (const t of TOWNS) f *= smooth(t.r * 1.0, t.r * 1.28, Math.hypot(x - t.x, z - t.z) * (1 + 0.16 * patch) );
  for (const c of CABINS) { const d = Math.hypot(x - c.x, z - c.z); if (d < 40) f *= smooth(c.kind === 'ferme' ? 20 : 12, c.kind === 'ferme' ? 38 : 21, d + 4 * fine); }
  for (const p of PLACES) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 40) f *= smooth(p.r, p.r + 16, d); }
  for (const p of CAVES) { const d = Math.hypot(x - p.x - Math.cos(p.yaw) * 3, z - p.z + Math.sin(p.yaw) * 3); if (d < 30) f *= smooth(12, 22, d + 3 * fine); }
  const dm = Math.hypot(x - MARSH.x, z - MARSH.z);
  f = Math.max(f * smooth(MARSH.r, MARSH.r * 1.3, dm), dm < MARSH.r * 1.2 ? 0.22 * smooth(0.05, 0.4, patch + 0.3) : 0);
  return f;
}

const PA = 0.21, PC = Math.cos(PA), PS = Math.sin(PA), PW = 148, PH = 104;
// parcelles agricoles du sud : renvoie { id, type, edge } ; edge = distance au bord en mètres
export function parcelAt(x, z) {
  const wx = x + 14 * nA.n(x / 160, z / 160), wz = z + 14 * nB.n(x / 160, z / 160);
  const u = wx * PC + wz * PS, v = -wx * PS + wz * PC;
  const r = Math.floor(v / PH), off = hash2(r, 5, 11) * PW, c = Math.floor((u + off) / PW);
  const fu = (u + off) / PW - c, fv = v / PH - r;
  const eu = Math.min(fu, 1 - fu) * PW, ev = Math.min(fv, 1 - fv) * PH;
  const t = hash2(c, r, 77);
  return { c, r, type: t < 0.3 ? 'ble' : t < 0.43 ? 'labour' : t < 0.7 ? 'friche' : 'pre', edge: Math.min(eu, ev), eu, ev, h: t, edgeId: eu < ev ? hash2(c + (fu > 0.5 ? 1 : 0), r, 31) : hash2(c, r + (fv > 0.5 ? 1 : 0), 57) };
}
export function fieldMask(x, z) {
  let m = smooth(420, 560, z) * smooth(-1010, -880, x + 0.35 * (z - 900)) * smooth(560, 420, x) * smooth(1420, 1330, z);
  m = Math.max(m, smooth(-420, -300, x) * smooth(250, 180, x) * smooth(230, 300, z));
  for (const t of TOWNS) m *= smooth(t.r * 0.95, t.r * 1.15, Math.hypot(x - t.x, z - t.z));
  for (const t of PLACES) m *= smooth(t.r * 0.95, t.r * 1.25, Math.hypot(x - t.x, z - t.z));
  return m;
}
function parcel(x, z, f) { // 0 prairie, 0.33 friche, 0.66 labour, 1 blé
  const m = fieldMask(x, z) * (1 - smooth(0.1, 0.4, f));
  if (m < 0.5) return 0;
  const p = parcelAt(x, z);
  if (p.edge < 4) return 0;
  return p.type === 'ble' ? 1 : p.type === 'labour' ? 0.66 : p.type === 'friche' ? 0.33 : 0;
}

// distance signée à la côte, pour la mer
export { coastDist };
