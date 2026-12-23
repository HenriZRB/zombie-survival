// largage : passage de l'avion, voile, arrivée au sol, ouverture
const st = `' | ' + g.air.s + ' t ' + g.air.t.toFixed(1) + ' à ' + (g.air.at ? Math.hypot(g.air.at.x - g.p.x, g.air.at.z - g.p.z).toFixed(0) + ' m' : '-') + ' ' + (g.err || '')`;
const look = (h) => `{ const S = g.air.S, y = ${h}, o = { x: g.p.x, y: g.p.y + 1.6, z: g.p.z }; g.cam.yaw = Math.atan2(-(S.x - o.x), -(S.z - o.z)); g.cam.pitch = -Math.atan2(y - o.y, Math.hypot(S.x - o.x, S.z - o.z)); g.cam.first = true; }`;
export default [
  new Function(`const g = __rz; g.fauna.max = 0; g.T.icons(); const ok = g.air.start(true); g.T.step(60 * 11.2 | 0); { const m = g.air.plane.matrix.elements, o = g.p; g.cam.yaw = Math.atan2(-(m[12] - o.x), -(m[14] - o.z)); g.cam.pitch = -Math.atan2(m[13] - o.y - 1.6, Math.hypot(m[12] - o.x, m[14] - o.z)); g.cam.first = true; g.T.step(2); } g.T.draw(2); return 'lancé ' + ok + ${st};`),
  new Function(`const g = __rz; g.T.step(60 * 6); ${look('g.air.y + 4')} g.T.step(2); g.T.draw(2); return 'voile ' + g.air.y.toFixed(0) + ${st};`),
  new Function(`const g = __rz; g.T.step(60 * 11); ${look('g.air.y + 4')} g.T.step(2); g.T.draw(2); return 'bas ' + (g.air.y - g.air.S.y).toFixed(0) + ${st};`),
  new Function(`const g = __rz; let n = 0; while (g.air.s === 'fall' && n++ < 1200) g.T.step(1); g.T.step(60 * 9); ${look('g.air.S.y + 6')} g.T.step(2); g.T.draw(2); return 'au sol ' + g.world.loot.chests.filter(c => c.id.startsWith('air-')).length + ${st};`),
  new Function(`const g = __rz; const S = g.air.S; g.body.place(S.x + 1.5, S.z + 3.6); g.T.step(10); ${look('g.air.S.y + 0.6')} g.cam.pitch = 0.2; g.T.step(30); g.T.draw(2); return 'près ' + (g.act0?.act?.join('/')) + ${st};`),
  new Function(`const g = __rz; const S = g.air.S; g.body.place(S.x + 0.4, S.z + 1.5); g.T.step(20); g.cam.yaw = Math.atan2(-(S.x - g.p.x), -(S.z - g.p.z)); g.body.yaw = g.cam.yaw + Math.PI; g.T.step(10); g.act(); g.T.step(110); g.T.icons(); g.T.draw(2); return 'ouvert ' + JSON.stringify([...g.world.loot.ground.items.values()].slice(-14).map(d => d.it.slice(0, 2).join('x'))) + ${st};`),
];
