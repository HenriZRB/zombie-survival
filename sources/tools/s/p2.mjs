export default [
  () => { const g = __rz; g.T.step(60); g.T.draw(2); },
  () => { const g = __rz; g.T.joy(0.45, 1.45); g.T.step(70); g.T.draw(2); return g.body.speed; },
  () => { const g = __rz; g.T.joy(-1.5, 0.3); g.T.step(24); g.T.draw(2); },
  () => { const g = __rz, L = g.world.loot, c = L.chests.find(c => c.id === 'ca-ch1'); g.T.joy(0, 0); c.first = true; const x = c.x + Math.cos(c.yaw) * 1.7, z = c.z - Math.sin(c.yaw) * 1.7; g.body.place(x, z); g.cam.yaw = Math.atan2(-(c.x - x), -(c.z - z)); g.cam.pitch = 0.22; g.body.yaw = g.cam.yaw + Math.PI; g.cam.first = true; g.actor.anim.first = true; g.T.step(12); g.act(); for (const id of ['trousse', 'hache', 'revolver', 'eau']) L.ground.add(g.p.x + 0.5, g.p.y, g.p.z + 0.4 + Math.random() * 0.5, [id, 1]); g.T.step(110); g.T.icons(); g.T.draw(2); return g.nearL.length; },
  () => { const g = __rz; g.takeAll(); g.T.step(50); g.cbt.select(0); g.T.step(60); g.T.icons(); g.input.aim = true; g.T.step(40); g.T.draw(2); },
  () => { const g = __rz; g.input.aim = false; g.input.fire = true; g.T.step(40); g.T.draw(1); g.input.fire = false; },
];
