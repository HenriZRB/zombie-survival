const S = g => ({ calls: g.pipe.r.info.render.calls, tris: g.pipe.r.info.render.triangles, pièce: g.world.town.room?.id || null, x: +(g.p.x + 950).toFixed(1), z: +(g.p.z - 950).toFixed(1), err: g.err || 0, fautes: g.faults || 0 });
export default [
  `(() => { const g = __rz; window.S = ${S}; window.vue = (x, z, yaw, pitch) => { g.body.place(-950 + x, 950 + z); g.body.yaw = yaw + Math.PI; g.cam.yaw = yaw; g.cam.pitch = pitch ?? 0.08; g.cam.first = true; g.actor.anim.first = true; for (let i = 0; i < 40; i++) g.world.stream(g.body.x, g.body.z, 40); g.T.step(20); g.T.draw(2); return S(g); }; g.T.step(30); g.T.draw(2); return S(g); })()`,
  `vue(-6, 12, 1.2)`, `vue(4, 10, 2.6)`, `vue(8, 6, -1.7)`, `vue(-5, -30, 0.1)`, `vue(18, 9, -1.2)`,
];
