// Les morts : types, tenues par lieu, couleurs. Couleurs perçues (0 à 1), converties à l'usage.
export const TYPES = {
  marcheur: { name: 'Walker', part: 0.70, hp: 100, v: 1.2, walk: 0.55, dmg: 10, brk: 10, S: [0.95, 1.05], tags: [6, 16] },
  coureur: { name: 'Runner', part: 0.25, hp: 70, v: 5.2, walk: 0.8, dmg: 8, brk: 8, S: [0.94, 1.02], tags: [10, 24], wind: 8 },
  costaud: { name: 'Brute', part: 0.05, hp: 300, v: 2.0, walk: 0.7, dmg: 22, brk: 24, S: [1.09, 1.15], tags: [40, 90] },
};
export const BY_TOWN = { 'saint-aubin': ['villageois', 'villageoise', 'fermier', 'malade', 'coureuse'], 'port-sable': ['docker', 'villageois', 'coureuse', 'docker', 'malade'], 'les-fourneaux': ['ouvrier', 'docker', 'ouvrier', 'malade', 'villageoise'], belrive: ['citadin', 'citadine', 'soignant', 'malade', 'coureuse', 'citadin'], 'val-noir': ['randonneur', 'villageoise', 'villageois', 'malade'], 'camp-delta': ['soldat', 'soldat', 'soignant', 'malade', 'soldat'] };
export const WILD = ['randonneur', 'villageois', 'coureuse', 'fermier', 'malade'];
// part du nombre maximal, selon le danger du lieu
export const DANGER = { 'saint-aubin': 0.25, 'port-sable': 0.5, 'les-fourneaux': 0.5, 'val-noir': 0.5, belrive: 0.85, 'camp-delta': 1 }, OUT = 0.15;
// largeur d'épaules de chaque corps (décalage de l'articulation, en mètres), doit suivre tools/human/looks.py
export const DX = { villageois: -0.014, villageoise: 0.014, fermier: -0.020, docker: -0.022, ouvrier: -0.012, citadin: -0.012, citadine: 0.016, soignant: 0.012, randonneur: -0.012, malade: -0.006, costaud: -0.040, coureuse: 0.012, soldat: -0.016 };
// nuances multipliées sur les vêtements : le même corps ne revient jamais tout à fait pareil
export const TINT = { tous: [[1, 1, 1], [0.86, 0.94, 1.06], [1.08, 0.94, 0.82], [0.80, 0.80, 0.80], [0.92, 1.04, 0.86], [1.05, 0.86, 0.86]], soignant: [[1, 1, 1], [0.86, 0.92, 1.16]], soldat: [[1, 1, 1], [0.92, 0.92, 0.88]], citadin: [[1, 1, 1], [1.12, 1.04, 0.96], [0.94, 1.0, 1.14]] };
export const BRUTES = ['costaud'], RUNNERS = ['coureuse', 'malade'];
