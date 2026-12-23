export default [
  () => { const g = __rz; g.ui.show = () => {}; g.hud.el.hidden = true; const B = g.bag; B.level = 1; B.guns[3] = { id: 'pompe', n: 1, m: 6 }; B.slots[4] = { id: 'hache', n: 1 }; B.cur = 1; g.cbt.sync(true); g.gear.key = ''; g.gear.sync(B, 1); g.hour = 9.4; g.T.step(60); g.T.view(0.55, 3.6, 1.35, 0.98, 34); g.T.draw(3); },
  () => { const g = __rz; g.T.view(Math.PI + 0.55, 3.6, 1.6, 1.02, 34); g.T.draw(3); },
  () => { const g = __rz; g.bag.cur = 0; g.cbt.sync(true); g.gear.sync(g.bag, 0); g.T.step(60); g.T.view(-0.5, 1.9, 1.5, 1.42, 32); g.T.draw(3); },
  () => { const g = __rz; g.hour = 18.6; g.T.view(0.9, 2.2, 1.45, 1.32, 34); g.T.draw(3); },
];
