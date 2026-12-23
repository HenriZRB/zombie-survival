export default [
  () => { const g = __rz, L = g.world.loot, c = L.chests.find(c => c.id === 'ca-ch1'); c.first = true; const x = c.x + Math.cos(c.yaw) * 1.7, z = c.z - Math.sin(c.yaw) * 1.7; g.body.place(x, z); g.cam.yaw = Math.atan2(-(c.x - x), -(c.z - z)); g.cam.pitch = 0.24; g.body.yaw = g.cam.yaw + Math.PI; g.cam.first = true; g.actor.anim.first = true; g.T.step(30); g.T.draw(3); },
  () => { const g = __rz; g.act(); g.T.step(95); g.T.draw(3); },
  () => { const g = __rz; g.takeAll(); g.T.step(45); g.T.draw(2); g.T.joy(0.25, 1.35); g.T.step(60); g.T.draw(2); },
  () => { const g = __rz; g.T.joy(0, 0); for (const [i, n] of [['sac_eclaireur', 1], ['trousse', 4], ['adrenaline', 2], ['hache', 1], ['pompe', 1], ['a12', 30], ['arc', 1], ['serum', 1]]) g.gain([i, n], true); g.bag.cur = 0; g.cbt.sync(true); g.T.step(60); g.input.aim = true; g.T.step(50); g.T.icons(); g.T.draw(3); },
  () => { const g = __rz; g.input.aim = false; g.toggleBag(); },
  () => { const g = __rz; g.bui.sel = 's2'; g.bui.draw(); },
  () => { const g = __rz; g.closeBag(); g.openMenu(); },
  () => { const g = __rz; g.resume(); g.toggleMap(); },
];
