export default [
  () => { const g = __rz; g.openMenu(); g.openGallery(); const b = [...document.querySelectorAll('.gal .cat .puce')].find(x => x.textContent === 'Animals'); b.click(); for (let i = 0; i < 20; i++) g.update(1 / 60); return [...document.querySelectorAll('.gal .mod .puce')].map(x => x.textContent); },
  () => { const g = __rz; const P = t => [...document.querySelectorAll('.gal .puce')].find(x => x.textContent === t).click(); P('Stag'); P('Run'); for (let i = 0; i < 40; i++) g.update(1 / 60); return g.err || 'ok'; },
  () => { const g = __rz; const P = t => [...document.querySelectorAll('.gal .puce')].find(x => x.textContent === t).click(); P('Dog'); P('Infected'); for (let i = 0; i < 40; i++) g.update(1 / 60); return g.err || 'ok'; },
  () => { const g = __rz; const P = t => [...document.querySelectorAll('.gal .puce')].find(x => x.textContent === t).click(); P('Cat'); P('Sit'); P('Next coat'); P('Next coat'); for (let i = 0; i < 90; i++) g.update(1 / 60); return g.err || 'ok'; },
];
