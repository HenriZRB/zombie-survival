export default [
  () => { const g = __rz; g.T.step(30); g.T.draw(3); },
  () => { const g = __rz; g.showTest = true; g.resume(); g.T.step(20); g.T.draw(2); },
  () => { const g = __rz; g.ui.on.testOff(); g.openMenu(); g.ui.on.gallery(); for (let i = 0; i < 30; i++) g.update(1 / 60); },
  () => { const g = __rz; g.ui.on.galleryOff(); g.ui.exporter('RPGZ1.abcdef'); },
];
