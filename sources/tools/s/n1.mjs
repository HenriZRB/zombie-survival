// entrer et sortir d'une voiture, image par image, caméra du jeu
const f = k => new Function(`const g = __rz; g.T.step(${k}); g.T.draw(1); return g.frameN + ' ' + (g.cars.cur ? 'dedans' : 'dehors') + ' ' + (g.err || '');`);
export default [
  new Function(`const g = __rz; const K = g.cars; let c = null, d = 1e9; for (const q of K.L) { const e = Math.hypot(q.p.x - g.p.x, q.p.z - g.p.z); if (e < d && q.hp > 0) { d = e; c = q; } } const s = Math.sin(c.yaw), cs = Math.cos(c.yaw); g.fauna.max = 0; g.body.place(c.p.x - s * 0 + cs * 0 + (-0.05) * cs + (-(c.B.hz + 0.7)) * s, c.p.z - (-0.05) * s + (-(c.B.hz + 0.7)) * cs); g.T.step(20); g.cam.yaw = c.yaw + 0.9; g.cam.pitch = 0.16; g.cam.first = true; g.T.step(20); g.T.icons(); g.T.draw(2); window.__c = c; return c.kind + ' ' + d.toFixed(1) + ' ' + (g.act0?.act || []).join('/') + ' ' + (g.err || '');`),
  new Function(`const g = __rz; g.act(); g.T.step(3); g.T.draw(1); return g.cars.cur ? 'dedans' : 'pas dedans';`), f(5), f(6), f(8), f(12), f(20), f(40),
  new Function(`const g = __rz; g.leaveCar(); g.T.step(3); g.T.draw(1); return g.cars.cur ? 'dedans' : 'sorti';`), f(6), f(8), f(16),
];
