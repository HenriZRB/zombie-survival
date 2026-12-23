export default [
  () => { const g = __rz; g.T.step(40); g.T.draw(); return g.err || 'ok'; },
  // coffre le plus proche, ouvert : objets en l'air
  () => { const g = __rz, L = g.world.loot, p = g.p, c = L.chests.filter(q => q.type === 'malle').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; window.CH = c; g.body.place(c.x + Math.cos(c.yaw) * 2.1, c.z - Math.sin(c.yaw) * 2.1, c.y + 0.1); g.cam.yaw = Math.atan2(Math.cos(c.yaw), -Math.sin(c.yaw)); g.body.yaw = g.cam.yaw + Math.PI; while (g.world.stream(g.body.x, g.body.z, 50) > 0); g.T.step(30); const a = JSON.stringify(g.act0?.act); g.act(); g.T.step(38); g.T.draw(); return a; },
  () => { const g = __rz; g.T.step(70); g.T.draw(); return JSON.stringify([...g.world.loot.ground.items.values()].map(d => [d.it[0], d.it[1], d.fly ? d.fly.k : 'pose'])); },
  () => { const g = __rz; g.takeAll(); g.T.step(13); g.T.draw(); return g.nearL.length; },
  () => { const g = __rz; g.T.step(60); g.T.draw(); return JSON.stringify(g.bag.toJSON()).slice(0, 700); },
  () => { const g = __rz; g.bag.add('viande', 6); g.bag.add('trousse', 2); g.bag.add('bois', 34); g.bag.add('pierre', 12); g.bag.add('brique', 40); g.bag.add('metal', 9); g.bag.add('verre', 5); g.bag.add('tissu', 14); g.bag.add('peau', 3); g.bag.add('grillade', 2); g.bag.add('tags', 1240); g.bag.add('machette', 1); g.bag.add('pompe', 1); g.bag.add('carabine', 1); g.T.icons(); g.toggleBag(); return g.err || 'ok'; },
  () => { const g = __rz; g.bui.sel = 's0'; g.bui.draw(); return g.err || 'ok'; },
  () => { const g = __rz; g.closeBag(); g.T.step(60); g.cam.yaw = g.body.yaw + 0.5; g.T.step(40); g.T.draw(); return g.err || 'ok'; },
];
