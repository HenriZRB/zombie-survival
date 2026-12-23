// à-coups : temps de calcul (JavaScript) de chaque partie d'une image, en courant dans la ville puis dehors
import { open } from './browser.mjs';
const file = process.argv[2] || 'dist/index.html', { b, p } = await open(process.cwd() + '/' + file, { width: 852, height: 393, touch: true, hash: '#banc', dsf: 1, wait: null, quiet: true }); await p.waitForFunction('window.__rz && window.__rz.ready', null, { timeout: 600000 });
const r = await p.evaluate(async routes => {
  const g = __rz, W = g.world, P = g.pipe, T = {}, wrap = (o, k, n) => { const f = o[k].bind(o); T[n] = 0; o[k] = (...a) => { const t = performance.now(); try { return f(...a); } finally { T[n] += performance.now() - t; } }; };
  g.input.mode('tel'); g.resize(); wrap(W, 'stream', 'chargement'); wrap(W, 'before', 'avant image'); wrap(W.town, 'update', 'ville'); wrap(W.grass, 'update', 'herbe'); wrap(W.terrain, 'select', 'terrain'); wrap(W.terrain, 'shadowStep', 'ombre relief'); wrap(W.impField, 'rebuild', 'arbres lointains'); wrap(W.far, 'cull', 'forêt'); wrap(P, 'render', 'image'); wrap(g, 'systems', 'coffres et interface'); wrap(g.actor.anim, 'update', 'animation'); wrap(g, 'save', 'sauvegarde'); wrap(g.icons, 'step', 'icônes'); wrap(g.hud, 'minimap', 'mini-carte'); wrap(g.wm, 'step', 'carte'); wrap(P, 'setHour', 'heure'); wrap(P.shadows, 'update', 'ombres'); wrap(P.atmo, 'update', 'ciel'); wrap(g.cbt, 'post', 'armes'); wrap(g.body, 'step', 'physique');
  const R = P.r.render.bind(P.r); let gl = 0; P.r.render = (...a) => { const t = performance.now(); R(...a); gl += performance.now() - t; }; const out = [];
  for (const [nom, x, z, yaw, n, run] of routes) {
    g.body.place(x, z); g.cam.yaw = yaw; g.cam.first = true; W.dirty = true; while (W.stream(x, z, 50) > 0); g.input.joy = null; for (let i = 0; i < 5; i++) g.update(1 / 60);
    const J = { x0: 120, y0: 300, x: 120, y: 300 - (run ? g.ui.joyR * 1.6 : 0) }; g.input.joy = run ? J : null; const L = []; for (let i = 0; i < n; i++) { for (const k in T) T[k] = 0; gl = 0; const t = performance.now(); g.update(1 / 60); const d = performance.now() - t; L.push([d - gl, { ...T, gl }]); if (i % 20 === 0) await new Promise(r => setTimeout(r, 0)); }
    const S = [...L].sort((a, b) => a[0] - b[0]), q = f => S[Math.floor(f * (n - 1))][0].toFixed(1), M = {}; for (const [, t] of L) for (const k in t) M[k] = (M[k] || 0) + t[k] / n;
    out.push(`${nom} : médiane ${q(0.5)} ms, 95 % ${q(0.95)}, 99 % ${q(0.99)}, pire ${q(1)} ; arrivé en ${g.body.x.toFixed(0)}, ${g.body.z.toFixed(0)}`, '   moyenne : ' + Object.entries(M).filter(e => e[1] > 0.02).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
    for (const [d, t] of S.slice(-4).reverse()) out.push('   ' + d.toFixed(1) + ' ms : ' + Object.entries(t).filter(e => e[1] > 0.8).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));
  } return out.join('\n');
}, [['ville, arrêt', -953.6, 965.4, 1, 200, 0], ['ville, course', -953.6, 965.4, 1.0, 400, 1], ['route, course', -760, 900, -1.4, 500, 1], ['campagne, course', -700, 1100, 2.4, 500, 1]]);
console.log(r); await b.close();
