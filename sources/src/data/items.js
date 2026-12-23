// Objets, raretés, piles et tables de butin.
export const RARITY = {
  commun: { name: 'Common', c: '#A9A79C', stack: 20 }, peu: { name: 'Uncommon', c: '#93A067', stack: 10 }, rare: { name: 'Rare', c: '#7296A6', stack: 5 },
  epique: { name: 'Epic', c: '#BC6B41', stack: 3 }, legende: { name: 'Legendary', c: '#D6A84F', stack: 1 },
};
export const BAGS = [
  { id: 'besace', name: 'Assault Pack', slots: 100, guns: 4, r: 'commun' }, { id: 'sac_eclaireur', name: 'Patrol Pack', slots: 200, guns: 4, r: 'rare' }, { id: 'sac_baroudeur', name: 'Ranger Rucksack', slots: 300, guns: 5, r: 'epique' },
];
// monnaie : les Tags, plaques d'identité militaires. Ni eux, ni les munitions, ni les matériaux ne prennent de place dans le sac.
// part : 1 = soins et sacs, 2 = armes et munitions, 3 = défenses à poser
export const ITEMS = {
  bandage: { name: 'Bandage', kind: 'soin', r: 'commun', part: 1, desc: 'Restores 20 health.', heal: 20, t: 1.8 },
  conserve: { name: 'Canned Ravioli', kind: 'soin', r: 'commun', part: 1, desc: 'Cold, but filling. Restores 14 health and 40 food.', heal: 14, food: 40, t: 2.0, act: 'Eat' },
  eau: { name: 'Water Canteen', kind: 'soin', r: 'commun', part: 1, desc: 'Restores 10 health and 12 food. The quickest to use.', heal: 10, food: 12, t: 0.9, act: 'Drink' },
  viande: { name: 'Raw Meat', kind: 'soin', r: 'commun', part: 0, desc: 'Restores 6 health and 14 food. Much better once cooked on a campfire.', heal: 6, food: 14, t: 1.7, act: 'Eat' },
  grillade: { name: 'Cooked Meat', kind: 'soin', r: 'peu', part: 0, desc: 'Restores 38 health and 55 food.', heal: 38, food: 55, t: 1.9, act: 'Eat' },
  legume: { name: 'Vegetables', kind: 'soin', r: 'commun', part: 0, desc: 'Fresh from your garden. Restores 16 health and 28 food.', heal: 16, food: 28, t: 1.3, act: 'Eat' },
  antidouleur: { name: 'Painkillers', kind: 'soin', r: 'peu', part: 1, desc: 'Restores 45 health over 12 seconds.', regen: 45, over: 12, t: 1.4, act: 'Take' },
  trousse: { name: 'First Aid Kit', kind: 'soin', r: 'rare', part: 1, desc: 'Restores 75 health.', heal: 75, t: 3.2 },
  adrenaline: { name: 'Adrenaline', kind: 'soin', r: 'epique', part: 1, desc: 'Full health and faster running for 25 seconds.', heal: 999, t: 1.1, speed: 1.28, last: 25, act: 'Inject' },
  serum: { name: 'Experimental Serum', kind: 'soin', r: 'legende', part: 1, desc: 'Adds 25 maximum health, forever.', max: 25, heal: 999, t: 1.6, act: 'Inject' },
  carte: { name: 'Treasure Map', kind: 'objet', r: 'rare', part: 1, desc: 'Marks a strongbox on your compass.', t: 0.9, act: 'Read' },
  sac_eclaireur: { name: 'Patrol Pack', kind: 'sac', r: 'rare', part: 1, desc: 'Holds 200.', level: 1 },
  sac_baroudeur: { name: 'Ranger Rucksack', kind: 'sac', r: 'epique', part: 1, desc: 'Holds 300, and adds a 5th weapon slot.', level: 2 },
  a9: { name: '9 mm Rounds', kind: 'munition', r: 'commun', part: 2, desc: 'For the pistol and the SMG.', pack: [18, 36] },
  a357: { name: '.357 Rounds', kind: 'munition', r: 'peu', part: 2, desc: 'For the revolver.', pack: [6, 14] },
  a12: { name: '12 Gauge Shells', kind: 'munition', r: 'commun', part: 2, desc: 'For the pump shotgun.', pack: [6, 14] },
  a762: { name: '7.62 Rounds', kind: 'munition', r: 'peu', part: 2, desc: 'For the bolt-action rifle.', pack: [5, 12] },
  a556: { name: '5.56 Rounds', kind: 'munition', r: 'peu', part: 2, desc: 'For the assault rifle.', pack: [20, 45] },
  carreau: { name: 'Bolts', kind: 'munition', r: 'peu', part: 2, desc: 'For the crossbow and the ballista. You can pick them up again.', pack: [4, 9] },
  fleche: { name: 'Arrows', kind: 'munition', r: 'peu', part: 2, desc: 'For the compound bow. You can pick them up again.', pack: [5, 11] },
  boulet: { name: 'Cannonballs', kind: 'munition', r: 'rare', part: 2, desc: 'For the hand cannon and the cannon.', pack: [2, 4] },
  cellule: { name: 'Energy Cells', kind: 'munition', r: 'epique', part: 2, desc: 'For the laser cannon and the laser turret.', pack: [6, 14] },
tags: { name: 'Tags', kind: 'monnaie', r: 'legende', part: 0, desc: 'Metal dog tags. The only money that is still worth something.' },
  bois: { name: 'Wood', kind: 'materiau', r: 'commun', part: 3, desc: 'For floors, walls, roofs and campfires. Cut trees to get more.', pack: [8, 20] },
  pierre: { name: 'Stone', kind: 'materiau', r: 'commun', part: 3, desc: 'Heavy and solid. For walls and foundations.', pack: [6, 16] },
  brique: { name: 'Bricks', kind: 'materiau', r: 'peu', part: 3, desc: 'For clean, strong walls.', pack: [8, 20] },
  metal: { name: 'Metal', kind: 'materiau', r: 'peu', part: 3, desc: 'For reinforced walls, tools and roofs.', pack: [5, 14] },
  cuivre: { name: 'Copper', kind: 'materiau', r: 'peu', part: 3, desc: 'Break opened chests to get it. For energy cells, mines and turrets.', pack: [3, 8] },
  verre: { name: 'Glass', kind: 'materiau', r: 'peu', part: 3, desc: 'For windows.', pack: [3, 8] },
  tissu: { name: 'Cloth', kind: 'materiau', r: 'commun', part: 3, desc: 'For bandages, beds and rugs.', pack: [4, 10] },
  peau: { name: 'Hide', kind: 'materiau', r: 'peu', part: 0, desc: 'Taken from animals. For gear and rugs.', pack: [1, 3] },
  cognee: { name: 'Woodcutting Axe', kind: 'outil', r: 'commun', part: 0, desc: 'Fells trees. Always with you, takes no weapon slot.' },
  barricade: { name: 'Wooden Barricade', kind: 'pose', r: 'commun', part: 3, desc: 'Blocks the way. Place it from your bag. Strength 420.' },
  pieux: { name: 'Sharpened Stakes', kind: 'pose', r: 'peu', part: 3, desc: 'Hurt anything that charges them. Strength 260.' },
  barbeles: { name: 'Barbed Wire', kind: 'pose', r: 'peu', part: 3, desc: 'Slows and hurts. Strength 180.' },
  mur_tole: { name: 'Sheet Metal Wall', kind: 'pose', r: 'rare', part: 3, desc: 'Tall, wide and tough. Strength 900.' },
  mine: { name: 'Homemade Mine', kind: 'pose', r: 'rare', part: 3, desc: 'Blows up when stepped on.' },
  baliste: { name: 'Ballista', kind: 'pose', r: 'epique', part: 3, desc: 'Fires bolts by itself at anything that gets close.' },
  canon: { name: 'Cannon', kind: 'pose', r: 'epique', part: 3, desc: 'Fires cannonballs by itself. Very slow, devastating.' },
  tourelle_laser: { name: 'Laser Turret', kind: 'pose', r: 'legende', part: 3, desc: 'Camp Cerberus prototype. Burns anything that gets close.' },
};
// place prise dans le sac : 1 par objet, plus pour ce qui est encombrant ; rien pour les munitions, les matériaux et les Tags
export const FREE = new Set(['munition', 'materiau', 'monnaie', 'outil']);
export const sizeOf = id => { const d = ITEMS[id]; return !d || FREE.has(d.kind) ? 0 : d.kind === 'arme' ? 10 : d.kind === 'pose' ? 5 : 1; };
export const MATS = ['bois', 'pierre', 'brique', 'metal', 'cuivre', 'verre', 'tissu', 'peau'];

// coffres : chances par rareté et nombre d'objets
export const CHESTS = {
  caisse: { name: 'Wooden Crate', n: [2, 4], tags: [1, 55, 110], mats: [1, 2], w: { commun: 70, peu: 24, rare: 5.5, epique: 0.5, legende: 0 } },
  malle: { name: 'Travel Trunk', n: [3, 5], tags: [1, 80, 170], mats: [1, 2], w: { commun: 44, peu: 36, rare: 16.5, epique: 3.3, legende: 0.2 } },
  militaire: { name: 'Military Case', n: [3, 5], tags: [1, 130, 260], mats: [0, 1], w: { commun: 24, peu: 38, rare: 28, epique: 9.2, legende: 0.8 } },
  coffre: { name: 'Strongbox', n: [4, 6], tags: [1, 350, 800], mats: [0, 0], w: { commun: 6, peu: 26, rare: 40, epique: 23, legende: 5 } },
};
// goût du lieu : multiplie la chance de certains objets
export const TASTE = {
  camion: { a12: 2, bois: 2, metal: 2.5, boulet: 1.5 }, militaire: { a556: 3, a762: 2, fusil_assaut: 2.5, cellule: 2, barbeles: 2 }, peche: { conserve: 2, eau: 2, carreau: 2, arbalete: 2 }, chasse: { a762: 2.5, carabine: 2.5, fleche: 2, arc: 2, couteau: 2 }, ferme: { conserve: 2.5, bois: 3, pierre: 2, a12: 2, pompe: 1.5 }, maison: { tissu: 3, verre: 2, brique: 2, conserve: 2, eau: 2, bandage: 2, a9: 1.6, pistolet: 1.6, batte: 1.8, couteau: 1.5 }, police: { a9: 2.5, a357: 2.5, a12: 2, revolver: 2.5, pompe: 2, trousse: 1.8 }, grotte: { boulet: 2, canon_main: 2, carte: 2 }, montagne: { pierre: 3, bandage: 1.5, antidouleur: 2 }, sommet: { serum: 3, cellule: 2 },
};
// importance d'un objet : décide de ce que « Take All » ramasse en premier
const RV = { commun: 0, peu: 10, rare: 22, epique: 38, legende: 60 }, KV = { sac: 90, arme: 26, pose: 24, soin: 18, objet: 8, munition: 0, materiau: 0, monnaie: 0, outil: 0 };
export const worth = id => { const d = ITEMS[id]; return d ? RV[d.r] + KV[d.kind] : 0; };
// se ramasse tout seul en passant à côté
export const AUTO = new Set(['munition', 'materiau', 'monnaie']);
export const add = (id, d) => { ITEMS[id] = d; };

// casser un coffre vide : ce qu'il rend
export const BREAK = { caisse: [['bois', 9, 14], ['cuivre', 1, 3], ['metal', 1, 2]], malle: [['bois', 6, 10], ['cuivre', 2, 4], ['tissu', 2, 4]], militaire: [['metal', 7, 12], ['cuivre', 4, 7]], coffre: [['metal', 14, 20], ['cuivre', 7, 12]] };
