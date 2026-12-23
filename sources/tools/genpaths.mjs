// Trace les chemins de terre vers les cabanes et lieux isolés (A* sur le relief), une fois pour toutes,
// et écrit src/data/paths.js. À relancer seulement si les cabanes ou les routes changent.
import fs from 'fs';
fs.writeFileSync(new URL('../src/data/paths.js', import.meta.url), 'export const PATHS = [];\n');
const { generateMap } = await import('../src/world/mapgen.js');
const { CABINS, PLACES, TOWNS, EXT, HALF, MARSH } = await import('../src/data/map.js');
const { Noise, smooth } = await import('../src/world/noise.js');
const m = await generateMap(2), nz = new Noise(5501);
const C = 10, N = Math.floor(2 * HALF / C) + 1, id = (i, j) => j * N + i, X = i => -HALF + i * C;
const cost = new Float32Array(N * N), goal = new Uint8Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = X(i), z = X(j), s = m.slope(x, z), rd = m.riverDist(x, z), wl = m.waterLevel(x, z), h = m.height(x, z);
  let c = 1 + 14 * s * s + 2.2 * Math.max(0, nz.fbm(x / 70, z / 70, 2) + 0.15);
  if (s > 0.75) c += 60;
  if (rd < 9) c = 1e6; else if (rd < 20) c += 3;
  if (wl > -900 && h < wl + 0.12) c += 26;
  if (Math.min(x + HALF, z + HALF, HALF - x, HALF - z) < 95) c += 80;
  if (x > 480 && z > 1240 && h < 0.9) c += 200;
  for (const t of TOWNS) if (Math.hypot(x - t.x, z - t.z) < t.r) c += 6;
  cost[id(i, j)] = c;
  if (m.roadDist(x, z) < 6) goal[id(i, j)] = 1;
}
const spots = [...CABINS.map(c => ({ id: c.id, x: c.x, z: c.z, off: 6.5 })), ...PLACES.slice(1).map(p => ({ id: p.id, x: p.x, z: p.z, off: p.r * 0.7 }))];
// on commence par les plus proches d'une route pour que les autres puissent se raccorder
for (const s of spots) { let b = 1e9; for (let a = 0; a < N * N; a++) if (goal[a]) b = Math.min(b, Math.hypot(X(a % N) - s.x, X((a / N) | 0) - s.z)); s.d = b; }
spots.sort((a, b) => a.d - b.d);
const out = [];
for (const s of spots) {
  const si = Math.round((s.x + HALF) / C), sj = Math.round((s.z + HALF) / C);
  const g = new Float32Array(N * N).fill(1e12), from = new Int32Array(N * N).fill(-1), heap = [[0, id(si, sj)]];
  g[id(si, sj)] = 0; let end = -1;
  const push = e => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break;[heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let a = 2 * i + 1; if (a >= heap.length) break; if (a + 1 < heap.length && heap[a + 1][0] < heap[a][0]) a++; if (heap[a][0] >= heap[i][0]) break;[heap[a], heap[i]] = [heap[i], heap[a]]; i = a; } } return r; };
  while (heap.length) {
    const [d, a] = pop(); if (d > g[a] + 1e-3) continue;
    if (goal[a]) { end = a; break; }
    const i = a % N, j = (a / N) | 0;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      if (!di && !dj || (Math.abs(di) === 2 && Math.abs(dj) !== 1 && dj) || (Math.abs(dj) === 2 && Math.abs(di) !== 1 && di)) continue;
      if ((Math.abs(di) === 2 && !dj) || (Math.abs(dj) === 2 && !di)) continue;
      const ni = i + di, nj = j + dj; if (ni < 1 || nj < 1 || ni >= N - 1 || nj >= N - 1) continue;
      const b = id(ni, nj), l = Math.hypot(di, dj), sl = Math.abs(m.height(X(ni), X(nj)) - m.height(X(i), X(j))) / (l * C);
      const c = g[a] + l * (0.5 * (cost[a] + cost[b]) + 40 * sl * sl * (sl > 0.18 ? 4 : 1));
      if (c < g[b]) { g[b] = c; from[b] = a; push([c, b]); }
    }
  }
  if (end < 0) { console.log('PAS DE CHEMIN', s.id); continue; }
  let pts = []; for (let a = end; a >= 0; a = from[a]) pts.push([X(a % N), X((a / N) | 0)]);
  for (const p of pts) goal[id(Math.round((p[0] + HALF) / C), Math.round((p[1] + HALF) / C))] = 1;
  // raccord exact sur la route la plus proche
  let best = 1e9, bp = null;
  for (const r of m.roads) for (let i = 0; i < r.n; i++) { const d = Math.hypot(r.x[i] - pts[0][0], r.z[i] - pts[0][1]); if (d < best) { best = d; bp = [r.x[i], r.z[i]]; } }
  if (best < 9) pts[0] = bp; else { // raccord sur un autre chemin
    for (const o of out) for (const q of o.dense) { const d = Math.hypot(q[0] - pts[0][0], q[1] - pts[0][1]); if (d < best) { best = d; bp = q; } }
    pts[0] = bp;
  }
  // lissage puis allègement
  for (let k = 0; k < 3; k++) pts = pts.map((p, i) => i === 0 || i === pts.length - 1 ? p : [(pts[i - 1][0] + 2 * p[0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * p[1] + pts[i + 1][1]) / 4]);
  const dense = pts.slice();
  const last = pts.length - 1, keep = [pts[0]]; let acc = 0;
  for (let i = 1; i < last; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc > 34 && i < last - 1) { keep.push(pts[i]); acc = 0; } }
  const prev = keep[keep.length - 1], dx = prev[0] - s.x, dz = prev[1] - s.z, l = Math.hypot(dx, dz);
  if (l < s.off + 6 && keep.length > 1) keep.pop();
  const pv = keep[keep.length - 1], ex = pv[0] - s.x, ez = pv[1] - s.z, el = Math.hypot(ex, ez);
  keep.push([s.x + ex / el * s.off, s.z + ez / el * s.off]);
  out.push({ id: s.id, pts: keep.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]), dense });
  console.log(s.id, 'longueur ~', Math.round(pts.length * 11), 'points', keep.length);
}
let js = '// Chemins de terre, tracés une fois pour toutes par tools/genpaths.mjs (route ou autre chemin -> lieu).\nexport const PATHS = [\n';
for (const o of out) js += `  { id: '${o.id}', pts: ${JSON.stringify(o.pts)} },\n`;
fs.writeFileSync(new URL('../src/data/paths.js', import.meta.url), js + '];\n');
