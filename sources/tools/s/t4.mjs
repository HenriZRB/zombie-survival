const S = g => ({ calls: g.pipe.r.info.render.calls, tris: g.pipe.r.info.render.triangles, pièce: g.world.town.room?.id || null, err: g.err || 0 });
const V = (id, x, z, yaw, y = 0, pitch = 0.10) => `dans(${JSON.stringify(id)},${x},${z},${yaw},${y},${pitch})`;
export default [
  `(() => { const g = __rz; window.S = ${S}; window.dans = (id, x, z, yaw, y, pitch) => { const B = g.world.town.L.find(b => b.b && b.b.id === id), X = B.X + x * B.c + z * B.s, Z = B.Z - x * B.s + z * B.c; g.body.place(X, Z, B.Y + y + 0.02); g.body.yaw = yaw + B.b.yaw; g.cam.yaw = g.body.yaw + Math.PI; g.cam.pitch = pitch; g.cam.first = true; g.actor.anim.first = true; for (let i = 0; i < 40; i++) g.world.stream(g.body.x, g.body.z, 40); g.T.step(45); g.T.draw(8); return S(g); }; g.T.step(40); g.T.draw(8); return S(g); })()`,
  V('h1', -0.4, 2.4, -2.2), V('h1', 2.4, 2.6, 2.3), V('h2', 1.4, 3.0, -2.2), V('h2', 2.2, 1.6, 3.0, 2.92), V('h2', -0.2, 2.4, -2.4, 2.92), V('shop', 0.6, 2.8, -2.4), V('cafe', -2.2, 2.2, 2.1), V('hall', -2.7, -0.6, -1.9), V('church', 0, 5.6, 3.14), V('g1', 2.8, 2.6, -2.5), V('f1', -1.8, 2.2, -2.2),
];
