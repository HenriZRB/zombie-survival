export default [
  () => { const g = __rz; g.ui.show = () => {}; g.hud.el.hidden = true; const B = g.bag; B.level = 1; B.guns[3] = { id: 'pompe', n: 1, m: 6 }; B.slots[4] = { id: 'hache', n: 1 }; B.cur = 0; g.cbt.sync(true); g.gear.key = ''; g.gear.sync(B, 0); g.hour = 9.4; g.T.step(60); g.T.view(0.42, 2.5, 1.45, 1.28, 34); g.T.draw(3); },
  () => { const g = __rz; const B = g.bag; B.cur = 1; g.cbt.sync(true); g.gear.sync(B, 1); g.T.step(60); g.T.view(Math.PI + 0.5, 3.3, 1.6, 1.10, 34); g.T.draw(3); },
];
