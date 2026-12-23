import { landBase } from '../src/world/mapgen.js';
import { TOWNS, CABINS, PLACES, JUNCTION } from '../src/data/map.js';
for (const t of [...TOWNS, { ...JUNCTION, name: 'jonction', r: 30 }]) { let s = 0, mn = 1e9, mx = -1e9, n = 0; for (let a = 0; a < 24; a++) for (const k of [0.3, 0.7, 1, 1.3]) { const h = landBase(t.x + t.r * k * Math.cos(a * .2618), t.z + t.r * k * Math.sin(a * .2618)); s += h; n++; mn = Math.min(mn, h); mx = Math.max(mx, h); } console.log(t.name, 'moyenne', (s / n).toFixed(1), 'min', mn.toFixed(1), 'max', mx.toFixed(1), 'visée', t.alt); }
