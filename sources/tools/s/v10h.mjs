export default [
  () => { const g = __rz; g.zones.add('wheat'); g.zones.add('saint'); g.bag.add('tags', 1500); g.openMenu(); return g.err || 'pause'; },
  () => { const g = __rz; g.ui.on.shop(); const H = g.homes; for (const k of ['cafe', 'h4', 'h5', 'hall', 'f1', 'church']) H.hh(H.byId.get(k)).s = 255; while (g.wm.step(0, 200)); g.mapv.draw(); return g.err || 'boutique'; },
  () => new Promise(r => { const g = __rz; g.mapv.pick(g.homes.byId.get('cafe')); setTimeout(() => r(g.err || JSON.stringify(g.homes.info(g.homes.byId.get('cafe')))), 500); }),
  () => new Promise(r => { const g = __rz; g.mapv.pick(null); g.mapv.pick(g.homes.byId.get('hall')); setTimeout(() => { g.mapv.k = 9; g.mapv.draw(); r(g.err || 'mairie'); }, 500); }),
  () => new Promise(r => { const g = __rz; g.closeMap(); g.openMap(false); g.mapv.k = 0.30; g.mapv.x = -500; g.mapv.z = 500; g.mapv.draw(); r(g.err || 'monde'); }),
  () => new Promise(r => { const g = __rz; g.mapv.k = 1.4; g.mapv.x = -930; g.mapv.z = 945; g.mapv.pick(g.homes.byId.get('h3')); setTimeout(() => r(g.err || 'inconnue'), 500); }),
];
