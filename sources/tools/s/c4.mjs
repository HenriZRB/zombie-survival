export default [
  () => { const g = __rz, L = g.world.loot, c = L.chests.find(c => c.id === 'ca-ch1'); c.first = true; const x = c.x + Math.cos(c.yaw) * 1.7, z = c.z - Math.sin(c.yaw) * 1.7; g.body.place(x, z); g.cam.yaw = Math.atan2(-(c.x - x), -(c.z - z)); g.cam.pitch = 0.24; g.body.yaw = g.cam.yaw + Math.PI; g.cam.first = true; g.actor.anim.first = true; g.T.step(30); g.T.draw(3); },
  () => { const g = __rz; for (const [i, n] of [['hache', 1], ['machette', 1]]) g.gain([i, n], true); g.act(); g.T.step(140); g.T.draw(3); },
  () => { const g = __rz; for (const [i, n] of [['sac_eclaireur', 1], ['trousse', 4], ['adrenaline', 2], ['pompe', 1], ['a12', 30], ['arc', 1], ['serum', 1]]) g.gain([i, n], true); g.bag.cur = 0; g.cbt.sync(true); g.dum.spawn(g.p, g.cam.yaw); g.T.step(240); g.input.aim = true; g.cam.pitch = 0.03; g.T.step(50); g.input.fire = true; g.T.step(9); g.T.icons(); g.T.draw(1); g.input.fire = false; },
  () => { const g = __rz; g.input.aim = false; g.T.step(100); g.toggleBag(); },
  () => { const g = __rz; g.closeBag(); g.T.step(20); g.openMenu(); },
  () => { const g = __rz; g.resume(); g.T.joy(0.25, 1.35); g.T.step(70); g.T.draw(2); },
];
