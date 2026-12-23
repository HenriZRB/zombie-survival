// essais fonctionnels : deux doigts, clavier, pause, sauvegarde, export, import, recommencer, téléportation
import { start, shot } from './game.mjs';
const { b, p } = await start({ w: 844, h: 390, touch: true, build: true, q: 'tel' }); const log = (n, v) => console.log(n.padEnd(34), typeof v === 'string' ? v : JSON.stringify(v));
await p.evaluate(() => { const g = window.__rz; g.realDraw = g.draw; g.draw = () => {}; window.run = n => { for (let i = 0; i < n; i++) g.update(1 / 60); return { x: +g.body.x.toFixed(2), y: +g.body.y.toFixed(2), z: +g.body.z.toFixed(2), v: +g.body.speed.toFixed(2), yaw: +g.cam.yaw.toFixed(3), gr: g.body.grounded }; }; });
const c = await p.context().newCDPSession(p); const T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
const run = n => p.evaluate(n => window.run(n), n);
log('départ', await run(1));
const J = [120, 290], L = [560, 180], S = await p.evaluate(() => { const e = document.querySelector('.saut'); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; }); log('bouton Saut', S);
await T('touchStart', [{ x: J[0], y: J[1], id: 1 }]); await T('touchMove', [{ x: J[0], y: J[1] - 25, id: 1 }]); log('marche (joystick à moitié)', await run(90));
await T('touchMove', [{ x: J[0], y: J[1] - 90, id: 1 }]); log('course (joystick à fond)', await run(120));
await T('touchStart', [{ x: J[0], y: J[1] - 90, id: 1 }, { x: L[0], y: L[1], id: 2 }]); for (let i = 1; i <= 8; i++) { await T('touchMove', [{ x: J[0], y: J[1] - 90, id: 1 }, { x: L[0] + i * 14, y: L[1], id: 2 }]); await run(2); } log('course + regard', await run(30));
await T('touchStart', [{ x: J[0], y: J[1] - 90, id: 1 }, { x: L[0] + 112, y: L[1], id: 2 }, { x: S[0], y: S[1], id: 3 }]); let top = -1e9, y0 = (await run(1)).y, h = []; for (let i = 0; i < 14; i++) { const r = await run(4); h.push(+(r.y - y0).toFixed(2)); } log('course + regard + saut (hauteur)', h);
await T('touchEnd', [{ x: J[0], y: J[1] - 90, id: 1 }]); await T('touchEnd', []); log('doigts levés', await run(60));
await T('touchStart', [{ x: J[0], y: J[1], id: 5 }]); await T('touchMove', [{ x: J[0], y: J[1] - 90, id: 5 }]); await run(10); await T('touchCancel', []); log('après pointercancel', await run(60));
log('sauvegarde', await p.evaluate(() => { const g = window.__rz; g.save(); return (localStorage.getItem('rpg-zombie.save') || Object.keys(localStorage).join()).slice(0, 200); }));
// pause en touchant la boussole
await p.touchscreen.tap(422, 18); log('état après boussole', await p.evaluate(() => window.__rz.state)); await p.screenshot({ path: 'shots/f1.png' });
const btn = async t => { const r = await p.evaluate(t => { const e = [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.textContent.trim() === t)[0]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, t); if (!r) return log('ABSENT', t); await p.touchscreen.tap(r[0], r[1]); await p.waitForTimeout(120); };
await btn('Exporter'); await p.waitForTimeout(200); await p.screenshot({ path: 'shots/f2.png' }); const txt = await p.evaluate(() => document.querySelector('textarea')?.value || ''); log('export', txt.slice(0, 60) + '… ' + txt.length);
log('import refusé', await p.evaluate(() => window.__rz.ui.on.import('nimporte quoi')));
await p.evaluate(t => window.__rz.ui.on.import(t), txt); await p.waitForFunction('!window.__rz.busy', null, { timeout: 120000 }); log('après import', await run(1));
await p.evaluate(() => window.__rz.ui.on.teleport(700, -300)); await p.waitForFunction('!window.__rz.busy', null, { timeout: 120000 }); log('téléportation', await run(30));
await p.evaluate(() => window.__rz.ui.on.restart()); await p.waitForFunction('!window.__rz.busy', null, { timeout: 120000 }); log('recommencer', { ...(await run(30)), h: await p.evaluate(() => window.__rz.hour) });
// clavier et souris
await p.keyboard.down('KeyW'); log('Z tenu', await run(60)); await p.keyboard.down('ShiftLeft'); log('Z + Maj', await run(120)); await p.keyboard.down('Space'); h = []; y0 = (await run(1)).y; for (let i = 0; i < 12; i++) h.push(+((await run(4)).y - y0).toFixed(2)); log('Espace', h); await p.keyboard.up('Space'); await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW'); await p.keyboard.down('KeyD'); const a = await run(60); log('D tenu', a); await p.keyboard.up('KeyD'); log('mode', await p.evaluate(() => window.__rz.input.cur)); await p.keyboard.press('Escape'); log('Échap', await p.evaluate(() => window.__rz.state));
await b.close();
