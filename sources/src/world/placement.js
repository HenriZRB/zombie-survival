// Où pousse quoi : règles de placement (biome, humidité, pente, bords de champs), identiques à chaque partie.
import { hash2, Noise, smooth, clamp } from './noise.js';
import { parcelAt, fieldMask } from './mapgen.js';
import { SPECIES } from '../models/trees.js';
import { PLANS } from '../data/towns.js';
import { TOWNS, CABINS, PLACES, MARSH, HALF } from '../data/map.js';
import { CAVES } from '../data/caves.js';

const N1 = new Noise(777), N2 = new Noise(3131);
const H = hash2;

function clearOf(x, z, m) { // rien sur les futures villes, cabanes et lieux isolés
  for (const t of TOWNS) if (Math.hypot(x - t.x, z - t.z) < t.r * 0.96) return false;
  for (const t of PLANS) if (t.clear) for (const [a, b, c, d] of t.clear) if (x > t.x + a - 3 && x < t.x + c + 3 && z > t.z + b - 3 && z < t.z + d + 3) return false;
  for (const c of CABINS) if (Math.hypot(x - c.x, z - c.z) < m) return false;
  for (const p of PLACES) if (Math.hypot(x - p.x, z - p.z) < p.r) return false;
  for (const c of CAVES) if (Math.hypot(x - c.x - Math.cos(c.yaw) * 1.5, z - c.z + Math.sin(c.yaw) * 1.5) < 13 * c.s) return false;
  return true;
}

function pickTree(map, x, z, h, wet, rd, r, k) {
  const pat = N1.fbm(x / 90, z / 90, 2), dm = Math.hypot(x - MARSH.x, z - MARSH.z);
  if (dm < MARSH.r * 1.3) return r < 0.45 ? 'mort' : r < 0.75 ? 'saule' : 'bouleau';
  if (rd < 24 || wet > 0.3) return r < 0.5 ? 'saule' : r < 0.86 ? 'bouleau' : 'chene';
  const mont = clamp(smooth(-420, -620, z) * 0.8 + smooth(40, 66, h) * 0.6);
  if (k < mont) return pat > 0.16 && r < 0.75 ? 'pin' : r < 0.70 ? 'sapin' : r < 0.88 ? 'pin' : r < 0.95 ? 'bouleau' : 'mort';
  if (x < -330) return pat > 0.2 && r < 0.7 ? 'pin' : pat < -0.22 && r < 0.6 ? 'bouleau' : r < 0.60 ? 'chene' : r < 0.78 ? 'bouleau' : r < 0.90 ? 'pin' : r < 0.96 ? 'sapin' : 'mort';
  return r < 0.62 ? 'chene' : r < 0.86 ? 'bouleau' : r < 0.96 ? 'pin' : 'mort';
}

// renvoie, pour le chunk (i, j) de 100 m, les listes d'objets et les obstacles
const BR = [[320, -1000], [300, 0], [731, 1057]];
export function placeTrees(map, i, j) {
  const x0 = -HALF - 36 + i * 100, z0 = -HALF - 36 + j * 100, trees = {}, imp = [], col = [], lim = HALF + 34;
  const add = (sp, x, z, s, k) => {
    const v = (k * 3) | 0, y = map.height(x, z) - 0.06, yaw = ((k * 7.13) % 1) * Math.PI * 2, id = SPECIES.indexOf(sp) * 3 + v;
    (trees[id] || (trees[id] = [])).push(x, y, z, s, 0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2));
    const hu = Math.sin(x * 39.3 + z * 11.1) * 4751.3; imp.push(x, y, z, s, yaw, hu - Math.floor(hu), id, 0); col.push({ x, z, id, s, y });
  };
  const G = 5.2, n = Math.floor(100 / G) + 1;
  const gx0 = Math.ceil(x0 / G), gz0 = Math.ceil(z0 / G);
  for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
    const gx = gx0 + a, gz = gz0 + b; if (gx * G >= x0 + 100 || gz * G >= z0 + 100) continue;
    const x = (gx + 0.12 + 0.76 * H(gx, gz, 1)) * G, z = (gz + 0.12 + 0.76 * H(gx, gz, 2)) * G; if (Math.abs(x) > lim || Math.abs(z) > lim) continue;
    const r = H(gx, gz, 3), f = map.forest(x, z), ru = map.roadDist(x, z); if (ru < 6.2 || map.pathDist(x, z) < 2.1) continue;
    const fm = fieldMask(x, z), rd = map.riverDist(x, z); let want = f * f * 0.35 + f * 0.6, sc = 0.82 + 0.36 * H(gx, gz, 5);
    let sp = null;
    if (f < 0.12) {
      if (rd > 2.5 && rd < 22) { if (N1.n(x / 31, z / 31) > -0.05 && r < 0.34) sp = H(gx, gz, 9) < 0.55 ? 'saule' : 'bouleau'; }
      else if (fm > 0.5) { const p = parcelAt(x, z); if (p.edge < 3 && p.edgeId < 0.62 && r < 0.13) { sp = H(gx, gz, 9) < 0.78 ? 'chene' : 'bouleau'; sc *= 0.86; } else if (p.type === 'pre' && r < 0.0035) sp = 'chene'; }
      else if (r < 0.006 && ru > 9) { sp = H(gx, gz, 9) < 0.7 ? 'chene' : 'pin'; sc *= 1.08; }
    } else if (r < want) sp = '*';
    if (!sp) continue;
    if (!clearOf(x, z, 9)) continue;
    const h = map.height(x, z), wl = map.waterLevel(x, z), wet = map.wet(x, z); if (wl > -900 && h < wl + 0.04) { if (!(sp === '*' && Math.hypot(x - MARSH.x, z - MARSH.z) < 210 && h > wl - 0.35 && r < 0.2)) continue; }
    if (map.slope(x, z) > 1.05) continue;
    if (sp === '*') { sp = pickTree(map, x, z, h, wet, rd, H(gx, gz, 7), H(gx, gz, 8)); sc *= 0.80 + 0.24 * f; }
    if (h > 88) sc *= 1 - 0.42 * smooth(88, 128, h);
    add(sp, x, z, sc, H(gx, gz, 11));
  }
  // arbres des places et des jardins des villes
  for (const T of PLANS) if (Math.abs(x0 + 50 - T.x) < 230 && Math.abs(z0 + 50 - T.z) < 230) T.trees.forEach(([tx, tz, sp, s], q) => { const x = T.x + tx, z = T.z + tz; if (x >= x0 && x < x0 + 100 && z >= z0 && z < z0 + 100) add(sp, x, z, s, H(q, 5, 7)); });
  const T = {}; for (const k in trees) T[k] = new Float32Array(trees[k]);
  return { trees: T, imp: new Float32Array(imp), col };
}

// sous-bois, rochers et herbes hautes en touffes
export function placePlants(map, i, j) {
  const x0 = -HALF - 36 + i * 100, z0 = -HALF - 36 + j * 100, out = {}, col = [];
  const add = (t, x, z, s, k, dy = 0, tilt = null) => { const yaw = k * Math.PI * 2, y = map.height(x, z) + dy; let q = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; if (tilt) q = align(map, x, z, yaw, tilt); (out[t] || (out[t] = [])).push(x, y, z, s, q[0], q[1], q[2], q[3]); };
  const scan = (G, seed, fn) => { const gx0 = Math.ceil(x0 / G), gz0 = Math.ceil(z0 / G), gx1 = Math.ceil((x0 + 100) / G), gz1 = Math.ceil((z0 + 100) / G); for (let gz = gz0; gz < gz1; gz++) for (let gx = gx0; gx < gx1; gx++) { const x = (gx + H(gx, gz, seed)) * G, z = (gz + H(gx, gz, seed + 1)) * G; if (Math.abs(x) < HALF + 20 && Math.abs(z) < HALF + 20) fn(x, z, H(gx, gz, seed + 2), H(gx, gz, seed + 3)); } };
  const onWay = (x, z, m) => map.roadDist(x, z) < 4.6 + m || map.pathDist(x, z) < 1.5 + m;
  const dry = (x, z) => { const w = map.waterLevel(x, z); return w < -900 || map.height(x, z) > w + 0.05; };
  // buissons et haies
  scan(2.4, 21, (x, z, r, k) => {
    const f = map.forest(x, z), fm = fieldMask(x, z); let p = 0, big = k > 0.45;
    if (fm > 0.5 && f < 0.2) { const q = parcelAt(x, z); if (q.edge < 1.7 && q.edgeId < 0.62) p = 0.80; }
    else if (f > 0.08 && f < 0.72) p = 0.10 * smooth(-0.1, 0.3, N2.n(x / 19, z / 19)); else if (f >= 0.72) p = 0.022;
    const rd = map.riverDist(x, z); if (rd > 1.5 && rd < 12) p = Math.max(p, 0.07 * smooth(-0.2, 0.3, N2.n(x / 14, z / 14)));
    if (r < p && !onWay(x, z, 0.8) && dry(x, z) && clearOf(x, z, 7) && map.height(x, z) < 104 && map.slope(x, z) < 0.9) add(big ? 'buisson1' : 'buisson2', x, z, 0.72 + 0.55 * ((k * 5.3) % 1), (k * 11.7) % 1, -0.05);
  });
  // fougères en nappes dans les bois
  scan(1.75, 31, (x, z, r, k) => { const f = map.forest(x, z); if (f < 0.4) return; const p = 0.46 * smooth(0.02, 0.34, N2.fbm(x / 23, z / 23, 2)) * smooth(0.4, 0.7, f); if (r < p && !onWay(x, z, 0.2) && dry(x, z) && clearOf(x, z, 6) && map.height(x, z) < 96) add('fougere', x, z, 0.65 + 0.6 * k, (k * 13.1) % 1, -0.02); });
  // ronces en lisière et au bord des chemins
  scan(3.1, 41, (x, z, r, k) => { const f = map.forest(x, z), pd = map.pathDist(x, z), rd = map.roadDist(x, z); let p = f > 0.1 && f < 0.6 ? 0.10 : 0; if (pd > 2 && pd < 5 && f > 0.1) p += 0.12; if (rd > 5.6 && rd < 9) p += 0.05; p *= smooth(-0.15, 0.3, N1.n(x / 17 + 5, z / 17)); if (r < p && !onWay(x, z, 0.7) && dry(x, z) && clearOf(x, z, 7)) add('ronce', x, z, 0.7 + 0.55 * k, (k * 9.7) % 1, -0.04); });
  // roseaux au bord de l'eau
  scan(1.35, 51, (x, z, r, k) => { const w = map.waterLevel(x, z); if (w < -900) return; const h = map.height(x, z) - w; if (h < -0.75 || h > 0.42) return; const marsh = Math.hypot(x - MARSH.x, z - MARSH.z) < MARSH.r * 1.35; if (!marsh && z > 1230) return; const p = (marsh ? 0.42 : 0.5) * smooth(-0.02, 0.3, N1.fbm(x / 15, z / 15 + 9, 2)); if (r < p && !onWay(x, z, 0.4) && clearOf(x, z, 7)) add('roseau', x, z, 0.75 + 0.4 * k, (k * 17.3) % 1, 0); });
  // fleurs : nappes discrètes dans les prés
  scan(1.9, 61, (x, z, r, k) => { if (map.forest(x, z) > 0.25) return; const fl = map.field(x, z); if (fl > 0.5) return; const n = N2.fbm(x / 34 + 3, z / 34, 2), sp = (H(Math.floor(x / 26), Math.floor(z / 26), 5) * 4) | 0; if (r < 0.20 * smooth(0.12, 0.4, n) && !onWay(x, z, 0.3) && dry(x, z) && map.height(x, z) < 90 && map.T1[map.idx2(x, z) * 4 + 3] < 40) add('fleur' + sp, x, z, 0.75 + 0.5 * k, (k * 7.7) % 1, 0); });
  // bois mort
  scan(13, 71, (x, z, r, k) => { const f = map.forest(x, z); if (f < 0.45 || onWay(x, z, 3) || !dry(x, z) || !clearOf(x, z, 10) || map.slope(x, z) > 0.55) return; if (r < 0.05) { add('tronc', x, z, 0.8 + 0.4 * k, k, -0.05, 1); col.push({ kind: 'log', x, z, yaw: k * Math.PI * 2, s: 0.8 + 0.4 * k }); } else if (r < 0.11) { add('souche', x, z, 0.8 + 0.6 * k, k); col.push({ kind: 'stump', x, z, s: 0.8 + 0.6 * k }); } });
  // rochers : éboulis en pente, berges, côte
  scan(5.6, 81, (x, z, r, k) => {
    const sl = map.slope(x, z), h = map.height(x, z), rd = map.riverDist(x, z); let p = 0.004 + 0.16 * smooth(0.42, 0.85, sl) * smooth(1.6, 1.1, sl) + 0.06 * smooth(60, 110, h);
    const n = N1.fbm(x / 27 - 8, z / 27, 2); p *= smooth(-0.15, 0.35, n) * 1.6; if (rd > -5 && rd < 5 && z < 1200) p = 0.17 * smooth(-0.05, 0.3, n); const sand = map.T1[map.idx2(x, z) * 4 + 3]; if (sand > 60) p = 0.05 * smooth(0, 0.35, n);
    if (map.field(x, z) > 0.2) p = 0; if (r > p || onWay(x, z, 2) || !clearOf(x, z, 9)) return;
    for (const b of BR) if (Math.hypot(x - b[0], z - b[1]) < 34) return;
    const t = (k * 4) | 0, u = (k * 23.7) % 1, s = 0.35 + 1.5 * u * u * u + 0.5 * smooth(0.5, 1, sl); add('rocher' + t, x, z, s, (k * 3.3) % 1, -0.16 * s, 0.6); if (s > 0.42) col.push({ kind: 'rock', t, x, z, s });
    // petits cailloux autour des gros
    if (s > 0.8) for (let q = 0; q < 3; q++) { const a = (k * 40 + q * 2.1), d = s * (1.1 + 0.5 * q * 0.4), xx = x + Math.cos(a) * d, zz = z + Math.sin(a) * d; add('rocher' + ((t + q + 1) & 3), xx, zz, s * (0.18 + 0.08 * q), (k * 9.1 + q * 0.3) % 1, -0.03, 0.8); }
  });
  for (const k in out) out[k] = new Float32Array(out[k]);
  return { types: out, col };
}

const nn = { x: 0, y: 1, z: 0 };
// orientation : posé sur la pente (k = 1) puis tourné
function align(map, x, z, yaw, k) {
  map.normal(x, z, nn, 1);
  const ax = nn.z * k, az = -nn.x * k, l = Math.hypot(ax, 2, az), qx = ax / l, qz = az / l, w = 2 / l, s = Math.sin(yaw / 2), c = Math.cos(yaw / 2);
  return [qx * c - qz * s, w * s, qx * s + qz * c, w * c];
}
