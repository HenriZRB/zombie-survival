// Zones nommées de la map : chacune a un centre et un rayon ; un point appartient à la zone la plus proche.
import { TOWN } from './rotfield.js';
const R = (id, name, x, z, r) => ({ id, name, x: TOWN.x + x, z: TOWN.z + z, r, town: true });
const Z = (id, name, x, z, r) => ({ id, name, x, z, r });
export const ZONES = [
  // quartiers de Rotfield
  R('r-square', 'Church Square', -20, 8, 44), R('r-north', 'North Street', -8, -48, 34), R('r-east', 'East Lane', 46, 12, 36), R('r-eacre', 'East Acre', 96, 50, 30), R('r-uacre', 'Upper Acre', 98, -28, 30), R('r-nacre', 'North Acre', -46, -90, 30),
  // villes
  Z('saint', 'Hunter Rest', -1180, 1150, 120), Z('dread', 'Dreadhaven', 0, 0, 220), Z('gallow', 'Gallowtide', 1100, 1080, 190), Z('ash', 'Ashforge', -1100, -50, 180), Z('wraith', 'Wraithpeak', -950, -1000, 165), Z('cerb', 'Camp Cerberus', 1000, -1000, 190),
  // nature et lieux isolés
  Z('gas', 'Last Gallon', 150, 1046, 80), Z('plane', 'Flight Nineteen', 700, -138, 110), Z('camp', 'Quiet Camp', -1172, -585, 80), Z('radio', 'Static Hill', -470, -610, 120), Z('quarry', 'Gravel Throat', 1245, 430, 130), Z('marsh', 'Mirefen', 600, 1120, 185), Z('beach', 'Saltmaw Beach', 1000, 1350, 150),
  Z('wheat', 'Widow Wheat', -320, 820, 170), Z('black', 'Blackroot Woods', -1330, 520, 190), Z('fern', 'Fernhollow', -720, 300, 190), Z('ember', 'Ember Fields', -430, 440, 150), Z('low', 'Lowmarrow', -420, 1200, 200), Z('salt', 'Bitter Shore', 120, 1330, 170), Z('mid', 'Gallows Bend', 380, 760, 170), Z('thistle', 'Thistle Moor', 860, 330, 190), Z('cold', 'Coldwater', 300, 330, 120), Z('oldc', 'Old Coldwater', 290, -560, 140),
  Z('grim', 'Grimwood', -70, -470, 190), Z('knife', 'Knife Ridge', -720, -330, 160), Z('west', 'Westreach', -1370, -330, 150), Z('split', 'Splitstone', 620, -640, 200), Z('hawk', 'Hawk Shoulder', 1290, -420, 180), Z('crow', 'Crow Crown', -1290, -1290, 220), Z('white', 'Old Whitejaw', -620, -1330, 230), Z('stone', 'Stonebrow', -60, -1200, 210), Z('north', 'North Gorge', 300, -1300, 110), Z('high', 'High Cinder', 680, -1340, 200), Z('last', 'Last Watch', 1300, -1330, 180), Z('dry', 'Dry Reach', 1340, 40, 150), Z('sorrow', 'Sorrow Downs', 1340, 800, 150),
];
export function zoneAt(x, z) { let b = null, d = 1e9; for (const q of ZONES) { const e = Math.hypot(q.x - x, q.z - z) - q.r; if (e < d) { d = e; b = q; } } return b; }
