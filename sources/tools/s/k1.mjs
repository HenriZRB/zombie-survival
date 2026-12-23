// état des lieux : marcher arme en main, tirer (images successives), sang de près
const pre = `const g = __rz; g.fauna.max = 0; g.horde.cap = 0; g.cam.first = true;`;
const s = (b) => new Function(`const g = __rz; return (async () => { ${b}; g.T.draw(1); return (g.err || 'ok'); })();`);
export default [
  s(`g.fauna.max = 0; g.cbt.select(0); g.cam.pitch = 0.05; g.T.step(60); g.input.aim = true; g.T.step(40); g.T.icons()`),
  s(`g.cbt.want = 0.2; g.T.step(1)`), s(`g.T.step(1)`), s(`g.T.step(2)`), s(`g.T.step(3)`), s(`g.T.step(8)`),
  s(`const h = g.horde; h.cap = 0; const L = h.looks(g.p.x, g.p.z); h.lods(L[0]); while (h.wait.size) await new Promise(r => setTimeout(r, 30)); const f = g.cam.dir, x = g.p.x + f.x * 4, z = g.p.z + f.z * 4; const a = h.make('costaud', L[0], x, g.world.colliders.ground(x, z, g.p.y + 1, 1, 0), z, { yaw: Math.atan2(-f.x, -f.z) }); a.test = true; a.st = 'wander'; a.t = 99; window.__a = a; g.T.step(30); g.cbt.want = 0.2; g.T.step(3)`),
  s(`g.T.step(2)`), s(`g.T.step(3)`), s(`g.T.step(5)`), s(`for (let i = 0; i < 5; i++) { g.cbt.want = 0.2; g.T.step(8); }`), s(`g.T.step(10)`),
];
