// une ville vue du ciel puis à hauteur d'homme : VILLE=<id>
const V = process.env.VILLE || 'port-sable';
const H = `window.__h || (window.__h = 1, (() => { const g = __rz; g.T.w = () => { while (g.world.stream(g.body.x, g.body.z, 50) > 0); }; g.T.town = async (x, z) => { const T = g.world.town, t0 = performance.now(); g.body.place(x, z); g.T.w(); let n = 0; while (!T.settled(g.body, 400) && performance.now() - t0 < 60000) { T.stream(g.body); await new Promise(r => setTimeout(r, 2)); n++; } return Math.round(performance.now() - t0) + ' ms ' + n + ' ' + (T.err || '') + (T.forge?.note || '') + ' fil ' + !!T.forge?.w; }; g.T.eye = (x, y, z, yaw, pitch, fov = 60) => { const c = g.pipe.camera; g.freeCam = { x, y, z, yaw, pitch, fov }; }; })())`;
export default [
  new Function(H + `; const g = __rz, T = g.world.town.towns.find(t => t.T.id === '${V}'); return (async () => { const s = await g.T.town(T.T.x + 6, T.T.z + 6); g.T.step(6); g.T.icons(); g.T.draw(3); return s + ' vivants ' + T.L.filter(B => B.live).length + '/' + T.L.length + ' ' + (g.err || ''); })();`),
];
