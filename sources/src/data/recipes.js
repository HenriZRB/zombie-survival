// Recettes de l'atelier : part = se pose dans le monde ; bench = il faut un établi à moins de 4 m.
import { PARTS } from '../models/parts.js';
import { ITEMS } from './items.js';
import { WEAPONS } from './weapons.js';
const P = (id, desc) => ({ id, part: true, cat: 'camp', cost: PARTS[id].cost, name: PARTS[id].name, desc, r: 'peu', icon: 'part_' + id }), I = (cat, id, n, cost, o = {}) => ({ id, cat, n, cost, name: (WEAPONS[id] || ITEMS[id]).name, desc: ITEMS[id]?.desc || (WEAPONS[id] ? `Damage ${WEAPONS[id].dmg}.` : ''), r: (WEAPONS[id] || ITEMS[id]).r, icon: id, ...o });
export const CRAFT_CATS = [['camp', 'Camp', 'flame'], ['heal', 'Medical', 'heal'], ['ammo', 'Ammo', 'fire'], ['gear', 'Gear', 'craft'], ['def', 'Defence', 'guard']];
export const RECIPES = [
  P('feu', 'Cooks raw meat and lights up the night. Do not walk into it.'), P('broche', 'A campfire with a pot. Looks like a real camp.'), P('couchage', 'Sleep until morning, anywhere.'), P('tente', 'Shelter with a place to sleep.'), P('caisse', 'Keeps 150 items safe outside your bag.'), P('etabli', 'Lets you craft weapons, packs and tools nearby.'), P('lampe', 'Turns on by itself at night.'), P('potager', 'Gives vegetables every day.'), P('m_sacs', 'Heavy cover for your camp.'),
  I('heal', 'bandage', 1, { tissu: 3 }), I('heal', 'bandage', 5, { tissu: 13 }, { key: 'b5' }), I('heal', 'trousse', 1, { tissu: 8, bandage: 2, peau: 1 }, { bench: true }), I('heal', 'antidouleur', 1, { legume: 4, eau: 1 }),
  I('ammo', 'a9', 18, { metal: 3 }), I('ammo', 'a556', 24, { metal: 5 }), I('ammo', 'a12', 8, { metal: 3, tissu: 1 }), I('ammo', 'a357', 8, { metal: 3 }), I('ammo', 'a762', 8, { metal: 4 }), I('ammo', 'fleche', 6, { bois: 3, metal: 1 }), I('ammo', 'carreau', 6, { bois: 2, metal: 2 }), I('ammo', 'boulet', 2, { metal: 7 }, { bench: true }),
  I('def', 'barricade', 1, { bois: 9, metal: 1 }), I('def', 'pieux', 1, { bois: 11 }), I('def', 'barbeles', 1, { metal: 7, bois: 3 }), I('def', 'mur_tole', 1, { metal: 16, bois: 6 }, { bench: true }), I('def', 'mine', 1, { metal: 8, a12: 6, tissu: 1 }, { bench: true }),
  I('gear', 'couteau', 1, { metal: 4, peau: 1 }), I('gear', 'batte', 1, { bois: 9, metal: 3 }), I('gear', 'hache', 1, { bois: 6, metal: 6 }, { bench: true }), I('gear', 'machette', 1, { metal: 8, peau: 2 }, { bench: true }), I('gear', 'arc', 1, { bois: 16, metal: 4, peau: 3 }, { bench: true }), I('gear', 'arbalete', 1, { bois: 14, metal: 12 }, { bench: true }), I('gear', 'sac_eclaireur', 1, { tissu: 16, peau: 8 }, { bench: true }), I('gear', 'sac_baroudeur', 1, { tissu: 34, peau: 20, metal: 6 }, { bench: true }),
];
RECIPES.forEach(r => { r.key = r.key || r.id; });
