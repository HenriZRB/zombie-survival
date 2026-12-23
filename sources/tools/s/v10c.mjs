export default [
  () => { const g = __rz; g.T.w = () => { while (g.world.stream(g.body.x, g.body.z, 50) > 0); }; g.T.at = (x, z, y, yaw, pitch = 0.1, v = 4.2) => { g.body.place(x, z, y); g.cam.yaw = yaw; g.body.yaw = yaw + Math.PI; g.cam.pitch = pitch; g.cam.view = g.cam.want = g.cam.zd = v; g.cam.first = true; g.T.w(); }; g.T.map = z => { g.hud.mm.age = 9; if (z !== undefined) g.hud.mm.z = z; };
    const H = g.homes, B = window.B = H.byId.get('h2'); g.bag.add('tags', 9000); H.hh(B).s = 1; g.buyHome(B); const it = window.IT = B.items.find(i => i.kind === 'boards' && i.y < 2.5), w = B.wins[it.w], n = w.ax === 'x' ? [0, w.sg] : [w.sg, 0], q = H.world(B, it.x + n[0] * 1.3, 0, it.z + n[1] * 1.3), t = H.world(B, it.x, 1.4, it.z); g.T.at(q.x, q.z, undefined, Math.atan2(-(t.x - q.x), -(t.z - q.z)) + 0.35, 0.05, 3); g.T.step(40); g.T.map(0); g.T.draw(3); return g.err || JSON.stringify([g.act0?.act]); },
  () => { const g = __rz; g.act(); g.T.step(36); g.T.draw(2); return g.err || JSON.stringify([g.work?.k, g.work?.t, g.bag.mats]); },
  () => { const g = __rz; g.T.step(90); g.T.draw(3); return g.err || JSON.stringify([g.act0?.act, g.bag.mats, g.homes.clean(B), IT.off]); },
  // dedans : débris
  () => { const g = __rz, H = g.homes, it = B.items.find(i => i.kind === 'trash' && i.y < 0.5 && i.r === 0 && i.id !== 'toile') , p = H.world(B, it.x, 0.05, it.z), c = H.world(B, 0, 0, 1.5); const a = Math.atan2(c.x - p.x, c.z - p.z), x = p.x + Math.sin(a) * 1.0, z = p.z + Math.cos(a) * 1.0; g.T.at(x, z, B.Y + 0.05, Math.atan2(-(p.x - x), -(p.z - z)), 0.45, 2.2); g.T.step(40); g.T.map(1); g.T.draw(3); return g.err || JSON.stringify([it.id, g.act0?.act]); },
  () => { const g = __rz; g.act(); g.T.step(42); g.T.map(1); g.T.draw(2); return g.err || JSON.stringify([g.work?.k, g.act0?.act]); },
  () => { const g = __rz; g.T.step(80); g.T.map(1); g.T.draw(3); return g.err || JSON.stringify([g.bag.mats, g.homes.label(g.p)]); },
];
