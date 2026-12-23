export default [
  () => { const g = __rz, W = g.world; g.fauna.max = 0; for (const a of [...g.fauna.L]) g.fauna.drop(a); let b = null, bd = 1e9; for (const c of W.chunks.values()) for (const t of c.col) { const T = W.trees[t.id], d = Math.hypot(t.x - g.p.x, t.z - g.p.z); if (T.trunkR * t.s > 0.17 && T.trunkR * t.s < 0.3 && d < bd && d > 60) { bd = d; b = t; } } window.TR = b; g.body.place(b.x + 1.5, b.z + 0.3); while (W.stream(g.body.x, g.body.z, 50) > 0); g.cam.yaw = Math.atan2(g.body.x - b.x, g.body.z - b.z); g.body.yaw = g.cam.yaw + Math.PI; g.cam.pitch = 0.12; g.T.step(50); const s = JSON.stringify([g.act0?.act, b.id, W.trees[b.id].trunkR * b.s]); g.act(); g.T.step(24); g.cam.yaw += 1.2; g.T.draw(3); return s; },
  () => { const g = __rz; g.T.step(18); g.T.draw(1); return g.cbt.H.sw?.u; },
  () => { const g = __rz; g.T.step(8); g.T.draw(1); return g.cbt.H.sw?.u; },
  () => { const g = __rz; g.T.step(9); g.T.draw(1); return [g.cbt.H.sw?.u, JSON.stringify([...g.lumber.hp])]; },
  () => { const g = __rz; let n = 0; while (!g.world.cut[Object.keys(g.world.cut)[0]] && n++ < 900) g.T.step(1); g.T.step(70); g.cam.yaw += 0.5; g.T.draw(2); const L = [...g.lumber.live.values()][0]; return [n, L?.fall?.a, L?.fall?.end]; },
  () => { const g = __rz; g.T.step(40); g.T.draw(1); const L = [...g.lumber.live.values()][0]; return [L?.fall?.a, L?.fall?.b]; },
  () => { const g = __rz; g.T.step(75); g.T.draw(1); const L = [...g.lumber.live.values()][0]; return [L?.fall?.a, L?.fall?.b, L?.fall?.down]; },
  () => { const g = __rz; g.T.step(150); g.cam.yaw = g.body.yaw + Math.PI; g.T.draw(2); return [JSON.stringify(g.bag.mats), g.bag.tags, g.err || 'ok']; },
];
