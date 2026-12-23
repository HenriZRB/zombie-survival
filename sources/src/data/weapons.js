// 15 armes : dégâts, cadence, chargeur, portée, bruit, recul, dispersion. Les 11 du document, plus 4.
import { ITEMS } from './items.js';

// kg : masse, qui règle l'inertie de l'arme ; cls : tenue en main ; rate : secondes entre deux coups ; mag : chargeur ; rl : durée de recharge ; kick : recul (arrière, montée, caméra)
export const WEAPONS = {
  couteau: { name: 'Hunting Knife', kg: 0.4, r: 'commun', cls: 'melee1', dmg: 30, rate: 0.45, range: 1.3, noise: 8, swing: 'stab', hit: 0.16, desc: 'Fast and quiet.' },
  pied_de_biche: { name: 'Crowbar', kg: 1.9, r: 'commun', cls: 'melee1', dmg: 40, rate: 0.70, range: 1.6, noise: 10, swing: 'slash', hit: 0.26, desc: 'Steel that never lets you down.' },
  batte: { name: 'Nailed Bat', kg: 1.3, r: 'peu', cls: 'melee2', dmg: 50, rate: 0.80, range: 1.8, noise: 10, swing: 'wide', hit: 0.30, desc: 'A bat, a handful of nails, no regrets.' },
  machette: { name: 'Machete', kg: 0.7, r: 'peu', cls: 'melee1', dmg: 55, rate: 0.65, range: 1.6, noise: 8, swing: 'slash', hit: 0.24, desc: 'Clean, long cuts.' },
  hache: { name: 'Fire Axe', kg: 2.6, r: 'peu', cls: 'melee2', dmg: 75, rate: 1.10, range: 1.8, noise: 12, swing: 'chop', hit: 0.44, desc: 'Slow and heavy. Usually one hit is enough.' },
  pistolet: { name: '9 mm Pistol', kg: 0.9, r: 'peu', cls: 'pistol', dmg: 35, rate: 0.20, mag: 12, ammo: 'a9', range: 35, noise: 60, rl: 1.55, spread: [0.6, 2.6], kick: [0.030, 0.16, 0.010], casing: 'p', desc: 'Reliable sidearm, 12 rounds.' },
  revolver: { name: 'Revolver', kg: 1.3, r: 'rare', cls: 'pistol', dmg: 70, rate: 0.50, mag: 6, ammo: 'a357', range: 40, noise: 80, rl: 2.9, spread: [0.4, 3.0], kick: [0.045, 0.34, 0.026], desc: 'Six rounds that hit like a truck.' },
  pompe: { name: 'Pump Shotgun', kg: 3.5, r: 'rare', cls: 'long', dmg: 14, pellets: 8, rate: 0.90, mag: 6, ammo: 'a12', range: 15, noise: 100, rl: 0.55, each: true, spread: [2.6, 4.0], kick: [0.075, 0.20, 0.034], pump: true, casing: 's', desc: '8 pellets. Clears a room.' },
  carabine: { name: 'Bolt-Action Rifle', kg: 4.3, r: 'rare', cls: 'long', dmg: 120, rate: 1.30, mag: 5, ammo: 'a762', range: 150, noise: 120, rl: 2.6, spread: [0.05, 3.2], kick: [0.080, 0.17, 0.034], bolt: true, zoom: 24, casing: 'r', desc: 'Scoped hunting rifle. Deadly at 150 m.' },
  mitraillette: { name: 'SMG', kg: 3.0, r: 'rare', cls: 'long', auto: true, dmg: 26, rate: 0.070, mag: 32, ammo: 'a9', range: 40, noise: 65, rl: 1.9, spread: [1.0, 3.4], kick: [0.016, 0.035, 0.0055], casing: 'p', desc: '850 rounds per minute.' },
  fusil_assaut: { name: 'Assault Rifle', kg: 3.7, r: 'epique', cls: 'long', auto: true, dmg: 38, rate: 0.10, mag: 30, ammo: 'a556', range: 80, noise: 90, rl: 2.1, spread: [0.5, 3.0], kick: [0.026, 0.050, 0.0075], casing: 'r', desc: '600 rounds per minute, accurate to 80 m.' },
  arbalete: { name: 'Crossbow', kg: 3.2, r: 'rare', cls: 'long', dmg: 100, rate: 0.35, mag: 1, ammo: 'carreau', range: 50, noise: 8, rl: 2.5, spread: [0.2, 1.8], kick: [0.022, 0.05, 0.007], proj: { v: 62, g: 6.5 }, desc: 'Silent. Bolts can be picked up again.' },
  arc: { name: 'Compound Bow', kg: 1.9, r: 'rare', cls: 'bow', dmg: 85, rate: 0.35, mag: 1, ammo: 'fleche', range: 45, noise: 6, rl: 0.75, draw: 0.62, spread: [0.25, 2.2], kick: [0.010, 0.02, 0.003], proj: { v: 54, g: 7.5 }, desc: 'Hold to draw, release to shoot. Arrows can be picked up again.' },
  canon_main: { name: 'Hand Cannon', kg: 9.5, r: 'epique', cls: 'long', dmg: 240, rate: 0.6, mag: 1, ammo: 'boulet', range: 60, noise: 160, rl: 3.6, spread: [0.9, 3.4], kick: [0.170, 0.42, 0.085], proj: { v: 46, g: 9.8, boom: 4.2 }, desc: 'A real cannon you fire from the shoulder. Mind the recoil.' },
  canon_laser: { name: 'Laser Cannon', kg: 7.5, r: 'legende', cls: 'long', beam: true, auto: true, dmg: 34, rate: 0.085, mag: 60, ammo: 'cellule', per: 6, range: 120, noise: 45, rl: 2.4, spread: [0.0, 0.5], kick: [0.004, 0.0, 0.0012], desc: 'Camp Cerberus prototype. Burns through anything.' },
};
for (const id in WEAPONS) { const w = WEAPONS[id]; ITEMS[id] = { name: w.name, kind: 'arme', r: w.r, part: 2, desc: w.desc, ammo: w.ammo }; }
export const LIST = Object.keys(WEAPONS);
// outil : toujours avec soi, il ne prend pas de place d'arme et ne se trouve pas dans les coffres
WEAPONS.cognee = { name: 'Woodcutting Axe', kg: 1.8, r: 'commun', cls: 'melee2', dmg: 60, rate: 0.86, range: 1.8, noise: 14, swing: 'fell', hit: 0.40, tool: true, wood: 1.35, desc: 'Fells trees.' }; WEAPONS.hache.wood = 1.0;
