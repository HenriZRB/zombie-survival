// largage vu de près (caméra libre) : voile en descente, arrivée, voile tombée, caisse
const H = `window.__h || (window.__h = 1, (() => { const g = __rz, V = g.THREE.Vector3; const up = g.cam.update; g.T.free = (p, t, f) => { if (!p) { g.cam.update = up; return; } const m = new g.THREE.Matrix4().lookAt(new V(...p), new V(...t), new V(0, 1, 0)), q = new g.THREE.Quaternion().setFromRotationMatrix(m); g.cam.update = () => { g.cam.pos.set(...p); g.cam.quat.copy(q); g.cam.fov = f || 50; }; }; })());`;
const S = (body, p, t, f, tag) => new Function(H + `const g = __rz; ${body}; const S = g.air.S, y = Math.max(S.y, g.air.y); void y; g.T.free([S.x + ${p[0]}, ${p[3] || 'S.y'} + ${p[1]}, S.z + ${p[2]}], [S.x + ${t[0]}, ${t[3] || 'S.y'} + ${t[1]}, S.z + ${t[2]}], ${f}); g.T.step(1); g.T.draw(2); return '${tag} ' + g.air.s + ' h ' + (g.air.y - S.y).toFixed(1) + ' ' + (g.err || '');`);
export default [
  S('g.fauna.max = 0; g.air.start(true); g.T.step(60 * 17)', [7, 2, 11, 'y'], [0, 3, 0, 'y'], 55, 'voile'),
  S('while (g.air.s === "fall" && g.air.y - g.air.S.y > 6) g.T.step(1)', [8, 2.2, 13], [0, 5, 0], 60, 'arrive'),
  S('{ let n = 0; while (g.air.s === "fall" && n++ < 900) g.T.step(1); } g.T.step(66)', [7, 3, 10], [1, 1, 0], 55, 'tombe'),
  S('g.T.step(60 * 4)', [6, 3.2, 8], [1.4, 0.2, 0], 50, 'au sol'),
  S('g.T.step(60 * 6)', [14, 5, 20], [0, 4, 0], 55, 'fumée'),
  S('g.T.step(60)', [2.2, 1.6, 2.6], [0, 0.3, 0], 50, 'caisse'),
];
