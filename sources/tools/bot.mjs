// bot : traverse les 3 ponts en courant, dans les deux sens et au bord, puis passe dessous
import { start } from './game.mjs';
const { b, p } = await start({ w: 640, h: 360, touch: false, build: !process.env.NOBUILD, q: process.argv[2] || 'tel' });
const r = await p.evaluate(async () => {
  const g = window.__rz; g.draw = () => {}; const out = [], K = g.input.keys, W = g.world; const B = W.bridges || []; const wait = () => new Promise(r => setTimeout(r, 0));
  const go = async (x, z) => { g.body.x = x; g.body.z = z; W.dirty = true; while (W.stream(x, z, 50) > 0) await wait(); g.body.place(x, z); g.cam.first = true; };
  for (const id in W.bridges) { const q = W.bridges[id], r = g.map.roads.find(r => r.id === q.def.road); let k = 0, best = 1e9; for (let i = 0; i < r.n; i++) { const d = Math.hypot(r.x[i] - q.x, r.z[i] - q.z); if (d < best) { best = d; k = i; } }
    for (const s of [1, -1]) for (const off of [0, 2.7]) { const pts = []; let L = 0, i0 = k, i1 = k; const D = (i, j) => Math.hypot(r.x[i] - r.x[j], r.z[i] - r.z[j]); while (i0 > 0 && L < 90) { L += D(i0, i0 - 1); i0--; } L = 0; while (i1 < r.n - 1 && L < 90) { L += D(i1, i1 + 1); i1++; }
      for (let i = i0 + 1; i < i1; i += 2) { const tx = r.x[i + 1] - r.x[i - 1], tz = r.z[i + 1] - r.z[i - 1], l = Math.hypot(tx, tz); pts.push([r.x[i] - tz / l * off, r.z[i] + tx / l * off]); } if (s < 0) pts.reverse();
      await go(...pts[0]); let t = 0, n = 1, minY = 1e9, maxY = -1e9, ung = 0, stuck = 0, lx = g.body.x, lz = g.body.z, jmp = 0, py = g.body.y; K.add('KeyW'); K.add('ShiftLeft');
      while (t < 90 && n < pts.length) { const dx = pts[n][0] - g.body.x, dz = pts[n][1] - g.body.z; if (Math.hypot(dx, dz) < 1.6) { n++; continue; } g.cam.yaw = Math.atan2(-dx, -dz); g.update(1 / 60); t += 1 / 60; minY = Math.min(minY, g.body.y); maxY = Math.max(maxY, g.body.y); if (!g.body.grounded) ung++; jmp = Math.max(jmp, Math.abs(g.body.y - py)); py = g.body.y; if ((Math.round(t * 60) % 60) === 0) { if (Math.hypot(g.body.x - lx, g.body.z - lz) < 1.5) { stuck++; if (stuck < 4) out.push(`   bloqué vers ${g.body.x.toFixed(1)}, ${g.body.y.toFixed(1)}, ${g.body.z.toFixed(1)}`); } lx = g.body.x; lz = g.body.z; } }
      K.clear(); out.push(`${id} sens ${s} décalage ${off} : ${t.toFixed(1)} s, y ${minY.toFixed(1)} à ${maxY.toFixed(1)} (tablier ${q.y.toFixed(1)}), en l'air ${ung}, saut max ${jmp.toFixed(3)}, blocages ${stuck}, points ${n}/${pts.length}`); } }
  return out;
}); console.log(r.join('\n')); await b.close();
