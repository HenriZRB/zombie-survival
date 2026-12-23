// aperçu de la map vue de dessus (outil de contrôle, hors jeu)
import { createRequire } from 'module';
import { generateMap, parcelAt, fieldMask } from '../src/world/mapgen.js';
import { CABINS, TOWNS, PLACES, BRIDGES, EXT } from '../src/data/map.js';
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp');
const t0 = performance.now();
const step = +(process.argv[2] || 2);
const m = await generateMap(step);
console.log('génération', (performance.now() - t0).toFixed(0), 'ms');
const S = 1000, buf = Buffer.alloc(S * S * 3);
let hmax = -99, hmin = 99;
for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
  const x = -EXT + (i + .5) * 2 * EXT / S, z = -EXT + (j + .5) * 2 * EXT / S;
  const h = m.height(x, z); hmax = Math.max(hmax, h); hmin = Math.min(hmin, h);
  const e = 3, sx = (m.height(x + e, z) - m.height(x - e, z)) / (2 * e), sz = (m.height(x, z + e) - m.height(x, z - e)) / (2 * e);
  let l = (0.75 - 0.62 * sx - 0.62 * sz) / Math.hypot(1, sx, sz); l = Math.max(0.12, Math.min(1.35, l));
  const f = m.forest(x, z), fl = m.field(x, z), wl = m.waterLevel(x, z);
  let c = [128, 132, 92];
  if (fl > 0.9) c = [180, 150, 90]; else if (fl > 0.6) c = [130, 104, 74]; else if (fl > 0.3) c = [140, 140, 88];
  if (h > 60) { const k = Math.min(1, (h - 60) / 40); c = c.map((v, q) => v * (1 - k) + [120, 116, 108][q] * k); }
  if (h > 112) { const k = Math.min(1, (h - 112) / 18); c = c.map((v, q) => v * (1 - k) + 235 * k); }
  c = c.map((v, q) => v * (1 - f * .8) + [52, 70, 44][q] * f * .8);
  if (Math.hypot(sx, sz) > .95) c = [104, 98, 90];
  if (m.T1[m.idx2(x, z) * 4 + 3] > 100) c = [200, 184, 146];
  if (m.pathDist(x, z) < 2.5) c = [190, 160, 110];
  if (m.roadDist(x, z) < 4) c = [70, 70, 74];
  if (wl > -900 && h < wl) { const d = Math.min(1, (wl - h) / 3); c = [90 - 40 * d, 120 - 40 * d, 130 - 30 * d]; l = 1; }
  for (let k = 0; k < 3; k++) buf[(j * S + i) * 3 + k] = Math.max(0, Math.min(255, c[k] * l));
}
const px = v => ((v + EXT) / (2 * EXT) * S).toFixed(0);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" font-family="sans-serif" font-size="11">`;
for (const t of TOWNS) svg += `<circle cx="${px(t.x)}" cy="${px(t.z)}" r="${t.r / 3.07}" fill="none" stroke="#fff"/><text x="${px(t.x)}" y="${px(t.z)}" fill="#fff" stroke="#000" stroke-width=".3">${t.name}</text>`;
for (const c of CABINS) svg += `<circle cx="${px(c.x)}" cy="${px(c.z)}" r="3" fill="#f33"/><text x="${+px(c.x) + 4}" y="${px(c.z)}" fill="#ff8">${c.id}</text>`;
for (const c of PLACES) svg += `<circle cx="${px(c.x)}" cy="${px(c.z)}" r="4" fill="#3cf"/><text x="${+px(c.x) + 4}" y="${px(c.z)}" fill="#6ef">${c.id}</text>`;
for (const c of BRIDGES) svg += `<circle cx="${px(c.x)}" cy="${px(c.z)}" r="6" fill="none" stroke="#f0f" stroke-width="2"/>`;
svg += '</svg>';
await sharp(buf, { raw: { width: S, height: S, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).jpeg({ quality: 88 }).toFile('shots/map.jpg');
console.log('altitudes', hmin.toFixed(1), hmax.toFixed(1));
for (const b of BRIDGES) { const r = m.river; let best = 1e9, k = 0; for (let i = 0; i < r.n; i++) { const d = Math.hypot(r.x[i] - b.x, r.z[i] - b.z); if (d < best) { best = d; k = i; } } console.log(b.id, 'écart axe rivière', best.toFixed(1), 'niveau', r.level[k].toFixed(2), 'largeur', (2 * r.hw[k]).toFixed(1)); }
for (const r of m.roads) { let ms = 0; for (let i = 1; i < r.n; i++) ms = Math.max(ms, Math.abs(r.y[i] - r.y[i - 1]) / r.ds); console.log(r.id, 'long', r.length.toFixed(0), 'pente max', (ms * 100).toFixed(1) + '%', 'alt', Math.min(...r.y).toFixed(0), Math.max(...r.y).toFixed(0)); }
