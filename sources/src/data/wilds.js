// Bâtiments isolés : les 25 cabanes et les lieux entre les villes. Chacun est un petit plan à lui seul, chargé comme une ville.
import { CABINS, PLACES } from './map.js';
import { PATHS } from './paths.js';

// emprise au sol de chaque modèle
export const SIZE3 = { chasseur: [7.4, 6.2], pecheur: [6.4, 5.4], ruine: [11, 7], forestier: [7.6, 6.6], station: [11, 7.4], chantier: [6.6, 3.2], radio: [4.6, 4.0] };
const STY = { chasseur: ['rondin', 'rondin2'], pecheur: ['ponton', 'ponton2', 'ponton3'], ruine: ['ruine', 'ruine2'], forestier: ['garde', 'garde2'] };
// la façade regarde l'arrivée du chemin
const face = c => { const p = PATHS.find(p => p.id === c.id); if (!p) return (c.x * 7 + c.z * 3) % 6.28; let [x, z] = p.pts[p.pts.length - 1]; if (Math.hypot(x - c.x, z - c.z) < 3 && p.pts.length > 1) [x, z] = p.pts[p.pts.length - 2]; return Math.atan2(x - c.x, z - c.z); };
const plan = (id, x, z, r, name, buildings, o = {}) => ({ id, x, z, r, name, decor: 'seul', wild: true, streets: [], yards: [], trees: [], chests: [], cars: [], wrecks: null, buildings, ...o });
const cab = CABINS.map((c, i) => { const type = c.kind === 'ferme' ? 'ruine' : c.kind, S = STY[type]; return plan(c.id, c.x, c.z, 13, c.name, [{ id: 'ca-' + c.id, type, style: S[(i * 5 + (i >> 1)) % S.length], x: 0, z: 0, yaw: face(c), name: c.name, path: 3.4 }], { seed: 3 + i }); });
const P = Object.fromEntries(PLACES.map(p => [p.id, p])), one = (id, type, style, x, z, yaw, name, path = 3) => ({ id, type, style, x, z, yaw, name, path });
const spot = (id, r, o) => plan(id, P[id].x, P[id].z, r, P[id].name, o.buildings || [], { deco: true, ...o });
const places = [
  spot('station', 24, { decor: 'station', seed: 6, buildings: [one('pl-station', 'station', 'essence', 0, 7.6, Math.PI, 'Last Gallon', 1)], pave: [[-13, -13.5, 13, 3.6]], yards: [[-10, -12, 10, 2, 5], [16, 0, 20, 8, 4]], chests: [['caisse', 9.0, 9.6, 0.6, 'camion']], wrecks: [['citadine', -8.4, 11.6, 2.2]], cars: [['wagon', 2, 8.6, -7.4, 1.35]] }),
  spot('avion', 40, { decor: 'avion', chests: [['militaire', -2.6, -1.4, 1.9, 'militaire'], ['malle', -3.4, 10.6, 0.5, 'maison'], ['caisse', 11.6, 9.4, -0.9, 'camion']], yards: [[-34, -9, -12, -5, 3.6], [-3, 4, 2, 9, 3]] }),
  spot('camp', 22, { decor: 'survie', chests: [['malle', 1.7, 9.4, 3.3, 'maison'], ['caisse', -9.6, -3.2, 1.2, 'chasse'], ['militaire', 5.3, -7.7, -0.3, 'militaire']], yards: [[-3, -3, 4, 4, 5.5], [4, 4, 13, 6, 2.4]], cars: [['pickup', 4, 17.5, 8.5, 0.9]] }),
  spot('radio', 16, { decor: 'antenne', seed: 9, chests: [['caisse', 7.4, -6.8, -0.7, 'montagne']], buildings: [one('pl-radio', 'radio', 'bunker', -6.6, 1.6, Math.atan2(-8.1 + 6.6, -7.7 - 1.6), 'Static Hill Relay', 6)], yards: [[-6, -8, 3, 3, 4]] }),
  spot('carriere', 62, { decor: 'carriere', seed: 4, chests: [['coffre', -3.5, -20.1, 0, 'militaire'], ['militaire', 18.6, -15.4, -0.8, 'militaire'], ['caisse', -19.4, -13.2, 0.9, 'camion'], ['malle', 14.6, 13.2, 2.4, 'camion']], yards: [[-46, 17, -26, 10, 6], [-20, 6, 14, -6, 21], [2, 12, 8, 16, 14]], buildings: [one('pl-office', 'chantier', 'tole', -21.6, -0.6, Math.PI / 2, 'Quarry Office', 3)], cars: [['pickup', 0, -31.5, 7.5, 1.9]] }),
];
export const WILDS = [...cab, ...places];
