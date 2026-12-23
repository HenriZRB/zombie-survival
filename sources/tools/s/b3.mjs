const shoot = (id, m, n0, n1) => `(() => { const g = __rz; g.input.fire = false; g.bag.guns[2] = { id: '${id}', n: 1, m: ${m} }; g.cbt.sync(true); g.bag.cur = 2; g.cbt.sync(true); g.T.step(60); g.input.aim = true; g.T.step(60); g.input.fire = true; g.input.tapF = true; g.input.poll0 = g.input.poll; const P = g.input.poll; let k = 1; g.input.poll = function () { const r = P.call(this); if (k) { r.tap = true; k = 0; } return r; }; g.T.step(${n0}); g.T.draw(1); return JSON.stringify(g.cbt.slot); })()`;
const later = n => `(() => { const g = __rz; g.input.fire = false; g.T.step(${n}); g.T.draw(1); return JSON.stringify(g.cbt.slot); })()`;
const f = s => new Function('return ' + s);
export default [
  () => { const g = __rz; g.T.step(30); g.dum.spawn(g.p, g.cam.yaw); g.cam.pitch = 0.02; const B = g.bag; for (const k of ['a12', 'a357', 'a762', 'boulet', 'fleche', 'carreau']) B.add(k, 30); g.T.draw(2); },
  f(shoot('canon_main', 1, 3)), f(later(14)), f(later(90)), f(shoot('pompe', 6, 2)), f(shoot('revolver', 6, 2)), f(shoot('arbalete', 1, 3)), f(shoot('carabine', 5, 2)),
];
