const S = g => ({ v: +g.body.speed.toFixed(2), cap: +(g.body.yaw * 57.3).toFixed(0), cam: +(g.cam.yaw * 57.3).toFixed(0), sprint: g.body.sprint, libre: g.body.free, err: g.err || 0 });
export default [
  `(() => { const g = __rz; window.S = ${S}; g.T.step(60); g.T.draw(2); return S(g); })()`,
  `(() => { const g = __rz; g.T.joy(0, 0.95); g.T.step(12); g.T.draw(1); return S(g); })()`,
  `(() => { const g = __rz; g.T.joy(0, 1.5); g.T.step(70); g.T.draw(1); return S(g); })()`,
  `(() => { const g = __rz; g.T.joy(-1.5, 0.1); g.T.step(16); g.T.draw(1); return S(g); })()`,
  `(() => { const g = __rz; g.T.step(40); g.T.draw(1); return S(g); })()`,
  `(() => { const g = __rz; g.T.joy(0, -1.5); g.T.step(22); g.T.draw(1); return S(g); })()`,
  `(() => { const g = __rz; g.T.step(40); g.T.draw(1); return S(g); })()`,
  `(() => { const g = __rz; g.T.joy(0, 0); g.T.step(12); g.T.draw(1); return S(g); })()`,
  `(() => { const g = __rz; g.T.step(50); g.T.draw(1); return S(g); })()`,
  `(() => { const g = __rz; g.T.joy(0.95, 0); g.T.step(40); g.input.fire = true; g.input.fireQ = 1; g.T.step(9); g.T.draw(1); return { ...S(g), m: g.cbt.slot.m }; })()`,
  `(() => { const g = __rz; g.T.step(6); g.input.fire = false; g.T.step(4); g.T.draw(1); return { ...S(g), m: g.cbt.slot.m }; })()`,
  `(() => { const g = __rz; g.cbt.select(0); g.T.step(100); g.T.joy(0.4, 1.5); g.T.step(60); g.T.draw(1); return S(g); })()`,
];
