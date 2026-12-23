import S from './v11a.mjs';
const H = 'const g = __rz;';
export default [
  () => { const g = __rz; g.T.icons(); g.T.step(20); g.T.draw(3); return (g.err || '') + JSON.stringify(g.cars.L.slice(0, 6).map(c => [c.kind, c.ok, c.bad, +(c.p.x + 950).toFixed(1), +(c.p.z - 950).toFixed(1)])); },
  S[0], S[1],
  new Function(H + `const c = g.cars.cur; g.cam.fp = false; g.cam.cr = 1; const P = g.pipe, d = g.draw; const V = g.THREE.Vector3; g.T.shot = (lx, ly, lz, tx, ty, tz, f = 50) => { const p = new V(lx, ly, lz).applyQuaternion(c.vq).add(c.vp), t = new V(tx, ty, tz).applyQuaternion(c.vq).add(c.vp), m = new g.THREE.Matrix4().lookAt(p, t, new V(0, 1, 0)), q = new g.THREE.Quaternion().setFromRotationMatrix(m); g.cam.pos.copy(p); g.cam.quat.copy(q); const up = g.cam.update; g.cam.update = () => { g.cam.pos.copy(p); g.cam.quat.copy(q); g.cam.fov = f; g.cam.hide = false; g.cam.head = true; g.cam.near = 0.05; }; g.pipe.snapExpo = true; g.T.draw(3); g.cam.update = up; }; g.T.shot(0.95, 1.15, 0.75, -0.05, 0.85, -0.30, 60); return g.err || '';`),
  new Function(H + `g.T.shot(0.2, 1.1, -1.9, 0.05, 0.85, -0.36, 45); return g.err || '';`),
  new Function(H + `g.T.shot(2.6, 1.35, -0.9, 0.0, 0.9, -0.36, 40); return g.err || '';`),
  new Function(H + `g.cars.cur.st = 0.5; g.actor.anim.look = 0; g.T.draw(4); g.cars.cur.st = 0.5; g.T.shot(-0.55, 1.28, 0.10, 0.6, 0.75, -0.30, 70); return g.err || '';`),
  new Function(H + `g.cars.cur.st = 0; g.cam.fp = true; g.cam.zd = 0.9; g.cam.fv = 1; g.cam.pitch = 0.32; g.cam.yaw = Math.atan2(-g.cars.cur.fwd.x, -g.cars.cur.fwd.z); g.T.step(20); g.T.draw(3); return g.err || '';`),
];
