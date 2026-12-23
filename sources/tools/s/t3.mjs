const S = g => ({ calls: g.pipe.r.info.render.calls, tris: g.pipe.r.info.render.triangles, x: +(g.p.x + 950).toFixed(1), z: +(g.p.z - 950).toFixed(1), k: +(g.world.grass.k || 0).toFixed(2), err: g.err || 0 });
export default [
  `(() => { const g = __rz; window.S = ${S}; window.vue = (x, z, yaw, pitch) => { g.body.place(-950 + x, 950 + z); g.body.yaw = yaw + Math.PI; g.cam.yaw = yaw; g.cam.pitch = pitch ?? 0.08; g.cam.first = true; g.actor.anim.first = true; for (let i = 0; i < 40; i++) g.world.stream(g.body.x, g.body.z, 40); g.T.step(20); g.T.draw(6); return S(g); }; g.T.step(30); g.T.draw(6); return S(g); })()`,
  `vue(-4, 15, 1.0)`, `vue(1, 9, 1.9)`, `vue(-7, -30, 0.1)`, `vue(19, 8.5, -1.25)`, `vue(-9.5, -68, 0.1)`, `vue(-55, 13, 0.5)`, `vue(8, -22, -0.6)`, `vue(16, 14, -2.5)`, `vue(72, 30, -2.2)`, `vue(-16, 24, 0.4)`, `vue(48, 14, 0.7)`,
];
