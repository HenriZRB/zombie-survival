// Les morts : types, tenues par lieu, couleurs. Couleurs perçues (0 à 1), converties à l'usage.
export const TYPES = {
  marcheur: { name: 'Walker', part: 0.70, hp: 100, v: 1.2, walk: 0.55, dmg: 10, brk: 10, S: [0.95, 1.05], tags: [6, 16] },
  coureur: { name: 'Runner', part: 0.25, hp: 70, v: 5.2, walk: 0.8, dmg: 8, brk: 8, S: [0.94, 1.02], tags: [10, 24], wind: 8 },
  costaud: { name: 'Brute', part: 0.05, hp: 300, v: 2.0, walk: 0.7, dmg: 22, brk: 24, S: [1.09, 1.15], tags: [40, 90] },
};
export const BY_TOWN = { 'saint-aubin': ['villageois', 'villageoise', 'fermier', 'villageois', 'citadine'], 'port-sable': ['docker', 'docker', 'villageois', 'citadine', 'docker'], 'les-fourneaux': ['ouvrier', 'ouvrier', 'docker', 'ouvrier', 'villageoise'], belrive: ['citadin', 'citadine', 'soignant', 'citadin', 'villageoise', 'citadine'], 'val-noir': ['randonneur', 'randonneur', 'villageoise', 'villageois'], 'camp-delta': ['soldat', 'soldat', 'soldat', 'soignant', 'soldat'] };
export const WILD = ['villageois', 'randonneur', 'villageoise', 'fermier', 'randonneur'];
// part du nombre maximal, selon le danger du lieu
export const DANGER = { 'saint-aubin': 0.25, 'port-sable': 0.5, 'les-fourneaux': 0.5, 'val-noir': 0.5, belrive: 0.85, 'camp-delta': 1 }, OUT = 0.15;
const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
export const SKIN = ['#8d947f', '#9a937f', '#828d86', '#978c70', '#7d7966', '#6d5d50', '#54473e', '#91878a', '#a0997f'].map(h);
export const HAIR = ['#2b2420', '#1c1a19', '#4a3527', '#6d5136', '#8d8478', '#a48a5e', '#5b2f22', '#b9b3a6'].map(h);
const P = (...L) => L.map(l => l.map(h));
// [haut], [bas], [chaussures], [par-dessus ou coiffe]
export const CLOTH = {
  villageois: P(['#7d5a48', '#5a6672', '#6f7a58', '#8b7f6a', '#6a4040', '#99907c'], ['#3f4a5c', '#4c4638', '#5b5a55', '#39393b'], ['#3a2c22', '#2a2724', '#6a5b4a'], ['#5b4a3a']), villageoise: P(['#a08c7a', '#8a5a5e', '#5e6f73', '#b7ab93', '#6b5a78'], ['#455268', '#3d3d42', '#6b5b4b'], ['#4a3a30', '#2b2928', '#8a8072'], ['#6a4a4a', '#4f5a50', '#7a6a58', '#3f4456']),
  fermier: P(['#8a4038', '#4a5f78', '#7f7a5a', '#5f6e50'], ['#46566e', '#4f5a68', '#5c5342'], ['#33291f', '#40362b'], ['#6a5b3f', '#3f5038', '#7b3a30']), docker: P(['#39444f', '#5a5144', '#6b3c34', '#3c4a40'], ['#3f4550', '#4a463c', '#57564e'], ['#4a3626', '#2c2622'], ['#c06a26', '#b9a03a', '#8fa03a']),
  ouvrier: P(['#46607a', '#5a5f4a', '#6b6860', '#7a5a34'], ['#46607a', '#5a5f4a', '#6b6860', '#7a5a34'], ['#3a2d22', '#29251f'], ['#c9a636', '#c4bfae', '#b06030']), citadin: P(['#b9b6aa', '#a9b1b8', '#c2b7a4', '#8e9aa2'], ['#33353c', '#3c3630', '#474a50'], ['#221e1c', '#3a2a20'], ['#33353c', '#3c3630', '#474a50', '#5a5148']),
  citadine: P(['#a86a5c', '#6d8088', '#c0b49c', '#7a6a8a', '#8a8f6a'], ['#3b4557', '#2f3034', '#6a6458'], ['#4a3b34', '#8c8378', '#26242a'], ['#555555']), soignant: P(['#5f8f8a', '#6a86a8', '#8a9f8e'], ['#5f8f8a', '#6a86a8', '#8a9f8e'], ['#a9a59a', '#777f86'], ['#c6c4ba', '#bdbcb4']),
  randonneur: P(['#6a5a4a', '#4a5a60', '#7a4a3a'], ['#5a5445', '#3f454a', '#6b6350'], ['#4a3a2a', '#3a342e'], ['#8a3a2c', '#33566a', '#5a6a3c', '#a5702c', '#3f4a52']), soldat: P(['#c9c8bd'], ['#c9c8bd'], ['#5a4a38', '#3a332b'], ['#7a765c', '#6a6a55']),
};
export const SAME = new Set(['ouvrier', 'soignant', 'citadin']);
