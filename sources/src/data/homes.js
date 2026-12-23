// Les maisons qu'on peut acheter : prix en Tags, ce qu'elles rapportent chaque jour, leur intérêt.
export const HOME_TYPES = {
  plain: { kind: 'Cottage', price: 900, stash: 200, plus: ['Good first home'] },
  etage: { kind: 'Two-storey house', price: 1750, stash: 300, plus: ['Upstairs lookout'] },
  ferme: { kind: 'Farmhouse', price: 2300, stash: 400, day: { conserve: 3, viande: 2 }, plus: ['Food every day'] },
  grange: { kind: 'Barn', price: 650, stash: 500, day: { bois: 24 }, plus: ['Wood every day', 'Huge open space'] },
  epicerie: { kind: 'Store', price: 3100, stash: 400, day: { tags: 120 }, plus: ['Earns Tags every day'] },
  cafe: { kind: 'Café', price: 2600, stash: 300, day: { tags: 95 }, plus: ['Earns Tags every day'] },
  mairie: { kind: 'Landmark', price: 7400, stash: 800, day: { tags: 160 }, plus: ['Earns Tags every day', 'Largest rooms in town'] },
  immeuble: { kind: 'Apartment block', price: 5600, stash: 700, day: { tags: 210 }, plus: ['Earns Tags every day', 'Rooftop terrace'] },
  entrepot: { kind: 'Warehouse', price: 2400, stash: 900, day: { metal: 14, bois: 10 }, plus: ['Metal and Wood every day', 'Huge storage'] },
  fonderie: { kind: 'Foundry', price: 8200, stash: 1200, day: { metal: 45, brique: 20 }, plus: ['Metal and Brick every day', 'Largest building on the map'] },
  chalet: { kind: 'Chalet', price: 2800, stash: 400, day: { bois: 16, tags: 40 }, plus: ['Balcony with a view', 'Earns Tags every day'] },
  baraque: { kind: 'Barrack', price: 1500, stash: 400, day: { tissu: 5 }, plus: ['Plenty of beds'] },
  hangar: { kind: 'Hangar', price: 4200, stash: 1000, day: { metal: 24 }, plus: ['Metal every day', 'Room for a car'] },
  poste: { kind: 'Bunker', price: 4800, stash: 600, day: { a556: 40, a9: 30 }, plus: ['Ammo every day', 'Fortified roof'] },
  chasseur: { kind: 'Hunter cabin', price: 1100, stash: 300, day: { viande: 3, peau: 1 }, plus: ['Meat every day', 'Hidden in the woods'] },
  pecheur: { kind: 'Fishing hut', price: 980, stash: 250, day: { conserve: 2, tissu: 2 }, plus: ['Food every day', 'By the water'] },
  ruine: { kind: 'Ruined farm', price: 480, stash: 300, day: { pierre: 10 }, plus: ['Cheapest place to rebuild', 'Stone every day'] },
  forestier: { kind: 'Ranger post', price: 1300, stash: 300, day: { bois: 14, bandage: 1 }, plus: ['Wood every day', 'Bunks and a radio'] },
  station: { kind: 'Gas station', price: 3400, stash: 500, day: { tags: 110, metal: 6 }, plus: ['Earns Tags every day', 'Garage for a car'] },
  chantier: { kind: 'Site office', price: 700, stash: 300, day: { pierre: 18 }, plus: ['Stone every day'] },
  radio: { kind: 'Radio room', price: 1600, stash: 300, day: { metal: 8 }, plus: ['Metal every day', 'Best view around'] },
  eglise: { kind: 'Landmark', price: 5200, stash: 600, day: { tissu: 6, verre: 4 }, plus: ['Highest tower in town'] },
};
// prix propre à chaque maison : l'emplacement compte
export const HOME_BONUS = { h1: 0, h4: 60, h6: -60, h2: 0, h3: -50, h5: 250, h7: 150, f1: 100, f2: 0, f3: -100, g1: 50, g2: 0, g3: -50 };
export const homePrice = b => HOME_TYPES[b.type].price + (HOME_BONUS[b.id] || 0);
// nettoyage : ce qu'on récupère
export const LOOT = { tasGravats: [['pierre', 3, 6], ['brique', 1, 4]], tasFeuilles: [], tasPapiers: [['tissu', 0, 1], ['metal', 0, 2]], tasPlanches: [['bois', 4, 8], ['metal', 0, 2]], toile: [], chaiseTombee: [['bois', 3, 5]], papiers: [], journal: [], gravats: [['pierre', 2, 5], ['brique', 0, 3]], chaussures: [['tissu', 1, 2]], vetements: [['tissu', 2, 4]] };
export const TRASH_NAME = { tasGravats: 'Rubble', tasFeuilles: 'Dead leaves', tasPapiers: 'Trash', tasPlanches: 'Broken boards', toile: 'Cobweb', chaiseTombee: 'Broken chair', papiers: 'Old papers', journal: 'Old papers', gravats: 'Rubble', chaussures: 'Old shoes', vetements: 'Old clothes' };
// meubles d'origine
export const FURN_NAME = { table: 'Table', chaise: 'Chair', tabouret: 'Stool', banc: 'Bench', buffet: 'Dresser', cuisiniere: 'Stove', evier: 'Sink', frigo: 'Fridge', placardMural: 'Wall cupboard', etagere: 'Shelf', bibliotheque: 'Bookcase', canape: 'Sofa', fauteuil: 'Armchair', tableBasse: 'Coffee table', tele: 'Television', cheminee: 'Fireplace', tapis: 'Rug', horloge: 'Clock', lampadaire: 'Floor lamp', lit: 'Bed', matelas: 'Mattress', chevet: 'Nightstand', armoire: 'Wardrobe', commode: 'Drawers', miroir: 'Mirror', valise: 'Suitcase', baignoire: 'Bathtub', lavabo: 'Washbasin', toilettes: 'Toilet', machineLaver: 'Washing machine', bureau: 'Desk', classeur: 'Filing cabinet', pupitre: 'School desk', tableau: 'Blackboard', carteMurale: 'Wall map', tableauMural: 'Painting', comptoir: 'Counter', caisse: 'Cash register', rayon: 'Store shelf', cageot: 'Crate', tonneau: 'Barrel', bidon: 'Drum', botte: 'Hay bale', rouleau: 'Hay roll', etabli: 'Workbench', panneauOutils: 'Tool board', fourche: 'Pitchfork', roue: 'Wagon wheel', auge: 'Trough', sacs: 'Sacks', bancEglise: 'Pew', autel: 'Altar', croix: 'Cross', confessionnal: 'Confessional', benitier: 'Stone basin', poele: 'Iron stove', tableRonde: 'Round table', flipper: 'Pinball machine', echelle: 'Ladder', lanterne: 'Lantern', ours: 'Teddy bear', ballon: 'Ball' };
