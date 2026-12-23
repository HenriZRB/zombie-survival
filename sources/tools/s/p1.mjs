export default [
  () => { const g = __rz; g.T.step(60); g.T.draw(2); },
  () => { const g = __rz; g.T.joy(0.2, 1.5); g.T.step(70); g.T.draw(2); return g.body.speed; },
  () => { const g = __rz; g.T.joy(-1.5, 0.3); g.T.step(20); g.T.draw(2); },
  () => { const g = __rz; g.T.joy(0, 0); g.T.step(40); g.cbt.select(0); g.T.step(60); g.input.aim = true; g.T.step(40); g.T.draw(2); },
];
