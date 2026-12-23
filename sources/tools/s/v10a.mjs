export default [
  () => { const g = __rz; g.T.step(60); g.T.draw(3); return g.err || 'ok ' + g.homes.label(g.p) + ' ' + g.zone?.name; },
  // dans la maison de pierre
  () => { const g = __rz, H = g.homes, B = H.byId.get('h5'), q = H.spot(B); g.body.place(q[0], q[2], q[1]); g.body.yaw = q[3]; g.cam.yaw = q[3] + Math.PI; g.cam.first = true; while (g.world.stream(g.body.x, g.body.z, 50) > 0); g.T.step(50); g.T.draw(3); return g.err || JSON.stringify([H.label(g.p), H.seen(B), g.act0?.act]); },
  // achat depuis la boutique
  () => { const g = __rz; g.bag.add('tags', 5000); g.T.step(20); g.openMap(true); g.mapv.wm.step(0, 2000); g.mapv.draw(); return g.err || 'carte'; },
  () => { const g = __rz, B = g.homes.byId.get('h5'); g.mapv.pick(B); return g.err || 'fiche'; },
  () => { const g = __rz; return new Promise(r => setTimeout(() => { g.mapv.x = g.homes.byId.get('h5').X; g.mapv.z = g.homes.byId.get('h5').Z; g.mapv.k = 11; g.buyHome(g.homes.byId.get('h5')); g.mapv.head(); g.mapv.fill(g.homes.byId.get('h5')); g.mapv.draw(); r(g.err || 'achat ' + g.bag.tags); }, 400)); },
  () => { const g = __rz; g.closeMap(); g.T.step(40); g.T.draw(3); return g.err || JSON.stringify([g.homes.label(g.p), g.act0?.act, g.homes.near(g.p, -Math.sin(g.cam.yaw), -Math.cos(g.cam.yaw))?.act]); },
];
