// soins, chien, coffre cassé, marteau
const st = `(g.err || '')`;
const sh = b => new Function(`const g = __rz; return (async () => { ${b}; g.T.draw(1); return ${st} || 'ok'; })();`);
const front = `g.cam.yaw = g.p.yaw + 0.55; g.cam.pitch = 0.06; g.cam.view = 2.1; g.cam.want = 2.1;`;
const heal = (id, f) => `g.using = null; g.gain(['${id}', 2], true); g.life.hp = 30; g.life.food = 20; g.useItem('s1', { id: '${id}' }); const T = g.using.d.t; g.T.step(Math.round(T * ${f} * 60)); ${front} g.cam.first = true; g.T.step(2)`;
export default [
  sh(`g.fauna.max = 0; g.fauna.gift = false; g.T.icons(); ` + heal('bandage', 0.45)), sh(heal('trousse', 0.10)), sh(heal('trousse', 0.36)), sh(heal('trousse', 0.50)), sh(heal('conserve', 0.62)), sh(heal('grillade', 0.40)), sh(heal('eau', 0.6)), sh(heal('adrenaline', 0.65)), sh(heal('carte', 0.5)),
  sh(`g.using = null; const f = g.p.yaw, a = g.fauna.make('chien', g.p.x + Math.sin(f) * 4.5, g.p.z + Math.cos(f) * 4.5); window.__d = a; a.mood = 0.1; g.cam.yaw = f + Math.PI + 0.9; g.cam.view = 4; g.cam.pitch = 0.12; g.cam.first = true; g.T.step(30); g.gain(['viande', 2], true); g.act0 = { k: 'feed', a, act: ['Throw meat', 'x', 'paw'] }; g.act(); g.T.step(22)`),
  sh(`g.T.step(12)`), sh(`g.T.step(14)`), sh(`g.T.step(10)`), sh(`g.T.step(8)`), sh(`g.T.step(30)`), sh(`g.T.step(120)`),
  sh(`const c = g.world.loot.chests.find(c => Math.hypot(c.x - g.p.x, c.z - g.p.z) < 60 && c.type === 'caisse') || g.world.loot.chests[0]; g.body.place(c.x + 0.1, c.z + 1.0); g.cam.yaw = 0; g.T.step(20); g.world.loot.open(c, g.bag, g.day, g.hour); g.T.step(130); g.act0 = null; g.T.step(5); window.__c = c; const a = g.act0; g.act0 = { k: 'break', c, act: ['Break', c.name, 'smash'] }; g.act(); g.T.step(12); g.cam.yaw = g.p.yaw + 2.2; g.cam.pitch = 0.3; g.cam.first = true; g.T.step(2)`),
  sh(`g.T.step(24)`), sh(`g.T.step(70)`),
  sh(`for (const k of ['bois', 'pierre']) g.bag.add(k, 300); g.startBuild(); g.builder.pick('wall'); g.cam.pitch = 0.3; g.T.step(20); g.tap('b:place'); g.T.step(12); g.cam.first = true; g.T.step(1)`), sh(`g.T.step(14)`),
];
