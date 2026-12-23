// scénario réel d'une main d'iPhone : course, relâche, boutons pendant la course, doigts en désordre
import { open } from './browser.mjs';
const file = process.argv[2] || 'dist/index.html', W = +(process.env.VW || 852), H = +(process.env.VH || 283); const { b, p } = await open(process.cwd() + '/' + file, { width: W, height: H, touch: true, hash: '#banc', dsf: 1, wait: null }); await p.waitForFunction('window.__rz && window.__rz.ready', null, { timeout: 600000 });
const c = await p.context().newCDPSession(p), send = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id, radiusX: 12, radiusY: 12, force: 0.5 })) });
await p.evaluate(() => { const g = __rz; g.T = { step: (n, dt = 1 / 60) => { const D = g.draw; g.draw = () => {}; for (let i = 0; i < n; i++) g.update(dt); g.draw = D; } }; g.T.step(30); });
const box = k => p.evaluate(k => { const e = document.querySelector(`.hud [data-k="${k}"]`); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, k);
const st = () => p.evaluate(() => { const g = __rz; return JSON.stringify({ état: g.state, cur: g.bag.cur, m: g.cbt.slot?.m, sac: g.bui.open, carte: g.mapv.open, vis: g.input.aim, feu: g.input.fire, v: +(g.body.speed || 0).toFixed(1), y: +g.body.y.toFixed(2), auto: g.input.auto, joy: !!g.input.joy, btn: g.input.btn.size }); });
const step = n => p.evaluate(n => __rz.T.step(n), n), say = async t => console.log(t.padEnd(34), await st());
await say('départ'); const J = [120, H - 70];
await send('touchStart', [[...J, 1]]); await step(3); await send('touchMove', [[J[0], J[1] - 130, 1]]); await step(60); await say('joystick poussé à fond');
await send('touchEnd', []); await step(50); await say('lâché depuis 0,8 s');
for (const k of ['fire', 's1', 'fire', 's0', 'aim', 'aim']) { const q = await box(k); if (!q) { console.log(k, 'absent'); continue; } await send('touchStart', [[...q, 5]]); await step(14); await send('touchEnd', []); await step(30); await say('touche ' + k); }
{ const q = await box('bag'); await send('touchStart', [[...q, 5]]); await step(5); await send('touchEnd', []); await step(5); await say('touche bag'); await p.evaluate(() => { if (__rz.bui.open) __rz.closeBag(); }); await step(5); }
// pendant la course : tir, arme, sac, un doigt qui sort du bouton
await send('touchStart', [[...J, 1]]); await send('touchMove', [[J[0], J[1] - 130, 1]]); await step(40); const JJ = [J[0], J[1] - 130, 1];
for (const k of ['s1', 'fire', 's0', 'jump', 'aim', 'aim']) { const q = await box(k); await send('touchStart', [JJ, [...q, 7]]); await step(14); await send('touchEnd', [[...q, 7]]); await step(20); await say('en courant ' + k); }
{ const q = await box('fire'); await send('touchStart', [JJ, [...q, 7]]); await step(4); await send('touchMove', [JJ, [q[0] - 90, q[1] - 40, 7]]); await step(14); await say('tir + glisse vers la gauche'); await send('touchEnd', [[q[0] - 90, q[1] - 40, 7]]); await step(20); await say('doigt de tir levé'); }
{ const q = await box('bag'); await send('touchStart', [JJ, [...q, 8]]); await step(5); await send('touchEnd', [[...q, 8]]); await step(5); await say('en courant bag'); await send('touchEnd', []); await p.evaluate(() => { if (__rz.bui.open) __rz.closeBag(); }); await step(5); }
await send('touchCancel', []).catch(() => {}); await step(40); await say('tout levé'); await b.close();
