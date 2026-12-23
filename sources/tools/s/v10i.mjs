export default [
  () => { const g = __rz; g.zones.add('r-square'); g.openGallery(); const b = [...document.querySelectorAll('.gal button')].map(x => x.textContent); g.gal.show('part_shutwin'); g.gal.hour = 10; for (let i = 0; i < 4; i++) g.drawGallery(0.016); return g.err || b.filter(t => /Build/.test(t)).join(); },
  () => { const g = __rz; g.gal.show('part_potager'); for (let i = 0; i < 4; i++) g.drawGallery(0.016); return g.err || 'ok'; },
  () => { const g = __rz; g.gal.show('part_piscine'); for (let i = 0; i < 4; i++) g.drawGallery(0.016); return g.err || 'ok'; },
  () => { const g = __rz; g.gal.show('part_parterre'); for (let i = 0; i < 4; i++) g.drawGallery(0.016); return g.err || 'ok'; },
];
