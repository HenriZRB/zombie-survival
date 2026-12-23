export default [
  () => { const g = __rz; g.T.step(60); g.T.draw(3); return { q: g.qname, tris: g.pipe.r.info.render.triangles, calls: g.pipe.r.info.render.calls }; },
  () => { const g = __rz; const L = g.world.loot, c = L.chests.find(c => c.id === 'ca-ch1'); c.first = true; const x = c.x + Math.cos(c.yaw) * 1.7, z = c.z - Math.sin(c.yaw) * 1.7; g.body.place(x, z); g.cam.yaw = Math.atan2(-(c.x - x), -(c.z - z)); g.cam.pitch = 0.25; g.body.yaw = g.cam.yaw + Math.PI; g.cam.first = true; g.actor.anim.first = true; g.T.step(12); g.act(); g.T.step(90); g.T.draw(2); return document.querySelector('.act')?.textContent; },
  () => { const g = __rz; g.takeAll(); g.T.step(50); for (const [i, n] of [['sac_eclaireur', 1], ['carabine', 1], ['a762', 20], ['arc', 1], ['fleche', 12], ['canon_laser', 1], ['cellule', 40]]) g.gain([i, n], true); g.T.icons(); g.toggleBag(); return g.bag.toJSON().g; },
  () => { const g = __rz; g.closeBag(); g.dum.spawn(g.p, g.cam.yaw); g.bag.guns[2] = { id: 'canon_laser', n: 1, m: 40 }; g.cbt.sync(true); g.cbt.select(2); g.T.step(50); g.input.aim = true; g.cam.pitch = 0.02; g.T.step(50); g.input.fire = true; g.T.step(30); g.T.draw(1); return [g.cbt.slot, g.cbt.v.id]; },
  () => { const g = __rz; g.input.fire = false; g.input.aim = false; g.bag.guns[2] = { id: 'canon_main', n: 1, m: 1 }; g.cbt.sync(true); g.cbt.select(2); g.T.step(60); g.input.aim = true; g.T.step(45); g.input.fire = true; g.T.step(3); g.T.draw(1); g.input.fire = false; return g.cbt.slot; },
  () => { const g = __rz; g.T.step(22); g.T.draw(1); },
  () => { const g = __rz; g.input.aim = false; g.bag.guns[2] = { id: 'carabine', n: 1, m: 5 }; g.cbt.sync(true); g.cbt.select(2); g.T.step(60); g.input.aim = true; g.T.step(60); g.T.draw(2); return g.scoped; },
  () => { const g = __rz; g.input.aim = false; g.T.step(30); g.hit(500, 'fall'); g.T.step(60); g.T.draw(2); return { hp: g.life.hp, dead: g.dead }; },
];
