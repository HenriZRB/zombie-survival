// Coiffes et gilet du jeu (formes à moi), exportés pour habiller les morts réalistes.
import fs from 'fs'; import { polygonize, simplify, smin, smax, len, noise3, ellip, cone, rbox } from '/home/claude/rpgz/src/models/sdf.js'; import { helmet, vest, dome } from '/home/claude/rpgz/src/models/soldier.js'; import { smooth } from '/home/claude/rpgz/src/world/noise.js';
const g = 0.004, gr = f => (x, y, z) => f(x / 1.03, (y - 1.70) / 1.03 + 1.70, (z + 0.004) / 1.05) ;
// forme pleine, ajustée au crâne : centre, demi-axes ; bord bas selon la profondeur
const fit = (f, kx, ky, kz, cz, cy = 1.700) => (x, y, z) => f(x / kx, (y - cy) / ky + 1.700, (z - cz) / kz - 0.014) * Math.min(kx, ky, kz);
const rim = z => 1.700 - 0.062 * smooth(0.055, -0.060, z);
const F = {
  casque: [fit((x, y, z) => { const o = dome(x, y, z) + 0.0012 * noise3(x * 26, y * 26, z * 26); let d = smax(o, rim(z) - y, 0.006); const lip = Math.max(Math.abs(y - rim(z) - 0.004) - 0.0055, o - 0.0055, -(o + 0.02)); return smin(d, lip, 0.004); }, 0.99, 1.0, 0.98, 0.014), [-0.17, 1.56, -0.21, 0.17, 1.90, 0.20], 0.0075, 1300], gilet: [vest, [-0.30, 0.90, -0.24, 0.30, 1.56, 0.28], 0.0095, 2600],
  chantier: [fit((x, y, z) => { const o = ellip(x, y, z, 0, 1.715, -0.014, 0.1120, 0.1060, 0.1300); let d = smax(o, 1.706 - y, 0.003); d = smin(d, Math.max(Math.abs(y - 1.7085) - 0.0040, o - 0.013 - 0.030 * smooth(0.05, 0.13, z)), 0.004); return smin(d, Math.max(rbox(x, y, z, 0, 1.79, -0.010, 0.012, 0.030, 0.10, 0.006), o - 0.007), 0.006); }, 0.95, 0.98, 0.96, 0.016, 1.706), [-0.17, 1.66, -0.21, 0.17, 1.90, 0.24], 0.0070, 1100],
  casquette: [fit((x, y, z) => { const o = dome(x, y, z) + 0.004; let d = smax(o, 1.698 - 0.10 * Math.max(0, -z) - y, 0.004); const v = Math.max(Math.abs(y - 1.706 + 0.27 * Math.max(0, z - 0.08) + x * x * 3.2) - 0.0040, len(x * 1.02, 0, z - 0.070) - 0.0830); return smin(d, v, 0.004); }, 0.86, 0.97, 0.90, 0.014, 1.704), [-0.17, 1.62, -0.21, 0.17, 1.90, 0.25], 0.0068, 1200],
};
for (const [n, [f, b, h, t]] of Object.entries(F)) { const m = simplify(polygonize(f, b, h), t); fs.writeFileSync(`shape_${n}.json`, JSON.stringify({ P: Array.from(m.pos).map(v => +v.toFixed(5)), T: Array.from(m.idx) })); console.log(n, m.pos.length / 3, m.idx.length / 3); }
