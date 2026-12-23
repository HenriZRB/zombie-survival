export default [
  () => { const g = __rz; for (const [i, n] of [['sac_baroudeur', 1], ['trousse', 4], ['adrenaline', 2], ['pompe', 1], ['a12', 30], ['arc', 1], ['serum', 1], ['revolver', 1], ['carabine', 1], ['mitraillette', 1], ['arbalete', 1], ['canon_main', 1], ['canon_laser', 1], ['batte', 1], ['machette', 1], ['hache', 1], ['pied_de_biche', 1], ['antidouleur', 2], ['eau', 3], ['carte', 1], ['cellule', 50], ['boulet', 5], ['a762', 20], ['a357', 12], ['carreau', 8], ['fleche', 9]]) g.gain([i, n], true); g.T.step(10); g.T.icons(); g.toggleBag(); },
  () => { const g = __rz; g.closeBag(); g.bag.cur = 0; g.cbt.sync(true); g.T.step(150); g.T.draw(3); },
];
