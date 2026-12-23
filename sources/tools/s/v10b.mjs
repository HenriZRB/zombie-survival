const go = `(() => { const g = __rz; g.T.w = () => { while (g.world.stream(g.body.x, g.body.z, 50) > 0); }; g.T.at = (x, z, y, yaw, pitch = 0.1) => { g.body.place(x, z, y); g.cam.yaw = yaw; g.body.yaw = yaw + Math.PI; g.cam.pitch = pitch; g.cam.first = true; g.T.w(); }; })()`;
export default [
  () => { const g = __rz; g.T.w = () => { while (g.world.stream(g.body.x, g.body.z, 50) > 0); }; g.T.at = (x, z, y, yaw, pitch = 0.1) => { g.body.place(x, z, y); g.cam.yaw = yaw; g.body.yaw = yaw + Math.PI; g.cam.pitch = pitch; g.cam.first = true; g.T.w(); }; g.T.step(40); g.hud.mm.age = 9; g.T.draw(3); return g.err || 'ok'; },
  // fenêtre condamnée de la maison de brique
  () => { const g = __rz, H = g.homes, B = H.byId.get('h2'); g.bag.add('tags', 9000); H.hh(B).s = 31; g.buyHome(B); const it = B.items.find(i => i.kind === 'boards' && i.y < 2.5), w = B.wins[it.w]; window.B = B; const n = w.ax === 'x' ? [0, -w.sg] : [-w.sg, 0], q = H.world(B, it.x + n[0] * 1.25, 0.05, it.z + n[1] * 1.25), t = H.world(B, it.x, 1.4, it.z); g.T.at(q.x, q.z, q.y, Math.atan2(-(t.x - q.x), -(t.z - q.z)), 0.05); g.cam.view = 2.0; g.cam.want = g.cam.zd = 2.0; g.T.step(40); g.hud.mm.age = 9; g.T.draw(3); window.IT = it; return g.err || JSON.stringify([g.act0?.act, it.r, w.boards]); },
  () => { const g = __rz; g.act(); g.T.step(48); g.T.draw(2); return g.err || JSON.stringify([g.work?.k, g.work?.t]); },
  () => { const g = __rz; g.T.step(100); g.T.draw(3); return g.err || JSON.stringify([g.act0?.act, g.bag.mats, g.homes.clean(B)]); },
  // tout nettoyer
  () => { const g = __rz, H = g.homes; for (const it of B.items) if (it.kind !== 'furn') { H.set(B, it, true); H.open(B, it, 1); H.hh(B).c = (H.hh(B).c || []).concat(it.k); } for (const r of B.rooms) H.light(B, r.i); for (const w of B.wins) g.world.town.mend(B, w); B.age = 0; H.age(B); g.T.step(30); g.T.draw(3); return g.err || JSON.stringify([H.clean(B), g.act0?.act]); },
  () => { const g = __rz, H = g.homes, q = H.spot(B); g.T.at(q[0], q[2], q[1], q[3] + Math.PI); g.cam.view = 3; g.cam.want = g.cam.zd = 3; g.T.step(40); g.T.draw(3); return g.err || JSON.stringify([g.homes.label(g.p)]); },
];
