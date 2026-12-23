// Plan de Rotfield, la ville de départ. Positions en mètres depuis le centre (x vers l'est, z vers le sud) ; yaw : direction de la façade, 0 = sud.
export const TOWN = { x: -950, z: 950 };
const PI = Math.PI, R2 = -0.276, R2S = 2.865;   // façades au nord et au sud de la route de l'est
export const SIZE = { plain: [9.4, 7.6], etage: [8.2, 8.8], ferme: [14.2, 7.2], grange: [11, 8.4], epicerie: [10.6, 9.4], cafe: [9.8, 8.6], mairie: [15, 9.4], eglise: [9.6, 17] };
export const BUILDINGS = [
  { id: 'church', type: 'eglise', style: 'pierre', x: -41, z: 4, yaw: PI / 2, name: 'Old Church', path: 3 },
  { id: 'hall', type: 'mairie', style: 'calcaire', x: -8, z: 34.5, yaw: PI, name: 'Town Hall', path: 3 },
  { id: 'cafe', type: 'cafe', style: 'ocre', x: -19.5, z: -23.5, yaw: 0, name: 'Café', path: 3 },
  { id: 'shop', type: 'epicerie', style: 'rose', x: 26, z: -5.6, yaw: R2, name: 'Grocery', path: 5 },
  { id: 'h1', type: 'plain', style: 'calcaire', x: 10.5, z: -29, yaw: -PI / 2 + 0.16, name: 'Chalk Cottage', path: 9 },
  { id: 'h2', type: 'etage', style: 'brique', x: -22, z: -45, yaw: PI / 2 + 0.16, name: 'Red Brick House', path: 7 },
  { id: 'h3', type: 'etage', style: 'gris', x: 6.5, z: -52, yaw: -PI / 2 + 0.16, name: 'Grey House', path: 9 },
  { id: 'h4', type: 'plain', style: 'rose', x: 31, z: 27, yaw: R2S, name: 'Rose Cottage', path: 9 },
  { id: 'h5', type: 'etage', style: 'calcaire', x: 58, z: 2, yaw: R2, name: 'Stone House', path: 8 },
  { id: 'h6', type: 'plain', style: 'brique', x: -26.5, z: -66, yaw: PI / 2 + 0.16, name: 'Brick Cottage', path: 9 },
  { id: 'h7', type: 'etage', style: 'ocre', x: 53, z: 33.5, yaw: R2S, name: 'Yellow House', path: 9 },
  { id: 'f1', type: 'ferme', style: 'pierre', x: 82, z: 45, yaw: R2S, name: 'East Farm', path: 13 },
  { id: 'g1', type: 'grange', style: 'bois', x: 99, z: 58, yaw: 2.0, name: 'East Barn', path: 6 },
  { id: 'f2', type: 'ferme', style: 'calcaire', x: 88, z: -31, yaw: -2.60, name: 'Upper Farm', path: 12 },
  { id: 'g2', type: 'grange', style: 'bois', x: 106, z: -22, yaw: -1.9, name: 'Upper Barn', path: 6 },
  { id: 'f3', type: 'ferme', style: 'ocre', x: -38, z: -93, yaw: PI / 2 + 0.16, name: 'North Farm', path: 13 },
  { id: 'g3', type: 'grange', style: 'bois', x: -56, z: -80, yaw: 0.55, name: 'North Barn', path: 6 },
];
export const SILO = { x: 112, z: 47 };
// coffres dehors [type, x, z, yaw]
export const CHESTS = [['caisse', -8.6, 12.6, -1.9], ['militaire', -16.6, -75.6, 0.9], ['caisse', 73.6, 16.9, 2.6], ['malle', -62.5, 14.6, 0.4]];
// place et cours : terre battue et gravier, sans herbe [x0, z0, x1, z1, rayon]
export const YARDS = [[-13, -9, -11, 19, 13.5], [-2, -18, -1, -6, 6], [90, 51, 100, 52, 5], [96, -30, 101, -24, 5], [-48, -88, -51, -84, 5], [18, 3, 34, 0, 4.5]];
// arbres de la ville [x, z, espèce, taille]
export const TREES = [[-22, 17, 'chene', 1.0], [-21.5, -8.5, 'chene', 0.92], [1.5, 22, 'chene', 0.86], [19, -38, 'bouleau', 1.0], [23, -24, 'chene', 0.9], [-34, -30, 'chene', 1.05], [-36, -55, 'bouleau', 0.95], [15, 40, 'chene', 1.0], [42, 44, 'bouleau', 1.0], [44, -14, 'chene', 1.0], [70, -6, 'mort', 0.9], [71, 57, 'chene', 1.0], [-18, 54, 'chene', 1.1], [-3, 52, 'bouleau', 0.9], [-52, 24, 'chene', 1.05], [-60, -14, 'mort', 1.0], [104, -44, 'chene', 1.0], [70, -46, 'bouleau', 1.0], [-22, -106, 'chene', 1.0], [-64, -98, 'bouleau', 1.0], [20, -66, 'chene', 1.0], [-6, -78, 'mort', 0.85], [38, 60, 'chene', 1.0]];

const boxD = (x, z, b, hx, hz, ox = 0, oz = 0) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z, lx = Math.abs(dx * c - dz * s - ox) - hx, lz = Math.abs(dx * s + dz * c - oz) - hz; return Math.hypot(Math.max(lx, 0), Math.max(lz, 0)) + Math.min(Math.max(lx, lz), 0); };
const capD = (x, z, a) => { const dx = a[2] - a[0], dz = a[3] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - a[4]; };
// distance au sol nu (négative dedans), en coordonnées du monde
export function townGround(wx, wz) {
  const x = wx - TOWN.x, z = wz - TOWN.z; if (Math.abs(x) > 135 || Math.abs(z) > 135) return 99; let d = 99;
  for (const b of BUILDINGS) { const [w, p] = SIZE[b.type], q = boxD(x, z, b, w / 2, p / 2); if (q > 20) continue; d = Math.min(d, q - 0.9); if (b.type === 'eglise') d = Math.min(d, boxD(x, z, b, 2.5, 2.35, 0, 10.85) - 0.9); const n = [Math.sin(b.yaw), Math.cos(b.yaw)], a = p / 2 + (b.type === 'eglise' ? 4.7 : 0); d = Math.min(d, capD(x, z, [b.x + n[0] * a, b.z + n[1] * a, b.x + n[0] * (a + (b.path || 6)), b.z + n[1] * (a + (b.path || 6)), b.type === 'grange' ? 1.8 : 0.75])); }
  for (const y of YARDS) d = Math.min(d, capD(x, z, y)); return d;
}
