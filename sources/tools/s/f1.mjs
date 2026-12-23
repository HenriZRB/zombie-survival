// faim : affichage, manger, mourir de faim ; objets dessinés (sacs, défenses)
export default [
  () => { const g = __rz; g.life.food = 30; g.life.foodT = 0; g.T.step(30); g.T.icons(); g.T.draw(2); return 'faim 30 : ' + g.life.food.toFixed(1) + ' soin proposé ' + JSON.stringify(g.bag.best(g.life)) + (g.err || ''); },
  () => { const g = __rz; g.life.food = 10; g.T.step(4); g.quickHeal(); g.T.step(150); g.T.draw(2); return 'mangé : ' + g.life.food.toFixed(1) + ' pv ' + g.life.hp.toFixed(1) + (g.err || ''); },
  () => { const g = __rz; g.life.food = 0; g.T.step(60 * 20); g.T.draw(2); return 'affamé 20 s : pv ' + g.life.hp.toFixed(1) + ' nourriture ' + g.life.food + (g.err || ''); },
  () => { const g = __rz; g.life.food = 90; g.life.hp = 60; for (const [k, n] of [['tissu', 60], ['peau', 40], ['metal', 60], ['bois', 80], ['a12', 12]]) g.bag.add(k, n); for (const k of ['baliste', 'canon', 'tourelle_laser', 'mine', 'barbeles', 'mur_tole', 'legume', 'grillade', 'carte']) g.gain([k, 1], true); g.T.step(60 * 12); g.openBag(); g.T.icons(); g.T.step(4); g.T.draw(2); return 'régénération : ' + g.life.hp.toFixed(1) + (g.err || ''); },
  async () => { const g = __rz; g.T.icons(); await new Promise(r => setTimeout(r, 900)); g.T.draw(2); return ''; },
  async () => { const g = __rz; g.closeBag(true); g.openBag({ tab: 'craft' }); g.bui.craft.cat = 'gear'; g.bui.craft.sel = null; g.bui.craft.draw(); g.T.icons(); await new Promise(r => setTimeout(r, 900)); g.T.draw(2); return ''; },
];
