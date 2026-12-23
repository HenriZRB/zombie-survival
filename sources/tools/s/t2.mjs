const S = g => ({ calls: g.pipe.r.info.render.calls, tris: g.pipe.r.info.render.triangles, pièce: g.world.town.room?.id || null, y: +(g.p.y - (g.world.town.near?.Y || 0)).toFixed(2), err: g.err || 0 });
const V = (id, x, z, yaw, y = 0, pitch = 0.10) => `dans(${JSON.stringify(id)},${x},${z},${yaw},${y},${pitch})`;
export default [
  `(() => { const g = __rz; window.S = ${S}; window.dans = (id, x, z, yaw, y, pitch) => { const B = g.world.town.L.find(b => b.b && b.b.id === id), X = B.X + x * B.c + z * B.s, Z = B.Z - x * B.s + z * B.c; g.body.place(X, Z, B.Y + y + 0.02); g.body.yaw = yaw + B.b.yaw; g.cam.yaw = g.body.yaw + Math.PI; g.cam.pitch = pitch; g.cam.first = true; g.actor.anim.first = true; for (let i = 0; i < 40; i++) g.world.stream(g.body.x, g.body.z, 40); g.T.step(45); g.T.draw(2); return S(g); }; return dans('h1', -1.4, 6.5, Math.PI, 0, 0.08); })()`,
  V('h1', -1.0, 2.6, -1.9), V('h1', -1.2, -1.6, -2.2), V('h2', 0.6, 2.9, -2.4), V('h2', 2.2, 0.4, -1.8, 2.92), V('shop', -1.0, 3.6, 2.6), V('cafe', -3.2, 3.2, 1.9), V('hall', -2.8, 3.0, -2.3), V('church', 0, 6.6, 3.14), V('g1', 0.5, 3.0, -2.6), V('f1', -1.4, 2.4, -1.9), V('church', 0, 21, 3.14, 0, -0.18),
];
