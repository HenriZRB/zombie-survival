export default [
  () => { const g = __rz, L = g.world.loot, c = L.chests.find(c => c.id === 'ca-ch1'); c.first = true; const x = c.x + Math.cos(c.yaw) * 1.7, z = c.z - Math.sin(c.yaw) * 1.7; g.body.place(x, z); g.cam.yaw = Math.atan2(-(c.x - x), -(c.z - z)); g.cam.pitch = 0.32; g.body.yaw = g.cam.yaw + Math.PI; g.cam.first = true; g.actor.anim.first = true; g.T.step(12); g.T.draw(2); return document.querySelector('.act').textContent; },
  () => { const g = __rz; g.act(); g.T.step(34); g.T.draw(1); return [...g.world.loot.ground.items.values()].map(d => d.it[0] + ' x' + d.it[1]); },
  () => { const g = __rz; g.T.step(60); g.T.draw(2); return { near: g.nearL.map(d => d.it[0]), ammo: g.bag.ammo }; },
  () => { const g = __rz; g.takeAll(); g.T.step(12); g.T.draw(1); },
  () => { const g = __rz; g.T.step(40); g.T.draw(2); return g.bag.toJSON(); },
  () => { const g = __rz; const B = g.bag; for (const [i, n] of [['sac_eclaireur', 1], ['trousse', 4], ['adrenaline', 2], ['antidouleur', 9], ['carte', 1], ['serum', 1], ['hache', 1], ['pompe', 1], ['a12', 30], ['cellule', 8]]) g.gain([i, n], true); g.T.step(20); g.T.icons(); g.toggleBag(); },
  () => { const g = __rz; g.bui.sel = 's1'; g.bui.draw(); return g.bag.slots.filter(Boolean).map(s => s.id + s.n).join(' '); },
  () => { const g = __rz; g.closeBag(); g.T.step(30); g.T.draw(2); },
  () => { const g = __rz; g.toggleMap(); },
  () => { const g = __rz; g.closeMap(); g.dum.spawn(g.p, g.cam.yaw); g.cam.pitch = 0.02; g.T.step(5); g.cbt.select(0); g.input.aim = true; g.T.step(50); g.input.fire = true; g.T.step(9); g.T.draw(1); g.input.fire = false; },
];
