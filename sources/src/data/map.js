// Données de la map. 1 unité = 1 m, X vers l'est, Z vers le SUD, limites -1500 à 1500.
// Les noms, tailles et coordonnées viennent du cahier des charges : ne pas les changer.

export const HALF = 1500;      // moitié de la zone jouable
export const EXT = 1536;       // moitié du relief généré (la bande 1500-1536 est du décor)

export const TOWNS = [
  { id: 'saint-aubin', name: 'Rotfield', x: -950, z: 950, r: 130, alt: 17, danger: 'Faible' },
  { id: 'port-sable', name: 'Gallowtide', x: 1100, z: 1080, r: 180, alt: 4.4, danger: 'Moyen' },
  { id: 'les-fourneaux', name: 'Ashforge', x: -1100, z: -50, r: 170, alt: 27, danger: 'Moyen' },
  { id: 'belrive', name: 'Dreadhaven', x: 0, z: 0, r: 220, alt: 13, danger: 'Très fort' },
  { id: 'val-noir', name: 'Wraithpeak', x: -950, z: -1000, r: 150, alt: 50, danger: 'Moyen' },
  { id: 'camp-delta', name: 'Camp Cerberus', x: 1000, z: -1000, r: 180, alt: 38, danger: 'Extrême' },
];

// Rivière : courbe lissée par ces 7 points (les 2 points hors map prolongent le décor)
export const RIVER = {
  points: [[250, -1500], [320, -1000], [270, -500], [300, 0], [420, 480], [700, 900], [780, 1300]],
  // la courbe passe aussi par l'axe du pont métallique
  via: [731, 1057],
  before: [205, -1760], after: [800, 1460],
  // niveau de l'eau selon z
  levels: [[-1760, 27], [-1500, 22.5], [-1000, 15], [-500, 9.6], [0, 6.2], [480, 3.4], [900, 1.1], [1180, 0.25], [1300, 0], [1460, 0]],
  widthMin: 25, widthMax: 35,
};

export const JUNCTION = { x: 1040, z: 0, alt: 17 };

// Route principale : 7 m, goudron abîmé, virages naturels
export const ROADS = [
  { id: 'aubin-fourneaux', a: 'saint-aubin', b: 'les-fourneaux', pts: [[-950, 950], [-972, 815], [-1046, 650], [-1012, 440], [-1078, 235], [-1112, 90], [-1100, -50]] },
  { id: 'fourneaux-valnoir', a: 'les-fourneaux', b: 'val-noir', pts: [[-1100, -50], [-1098, -240], [-1006, -415], [-1058, -610], [-978, -800], [-950, -1000]] },
  { id: 'valnoir-delta', a: 'val-noir', b: 'camp-delta', pts: [[-950, -1000], [-765, -990], [-560, -932], [-350, -968], [-120, -1016], [85, -984], [235, -1000], [320, -1000], [405, -1000], [585, -1034], [790, -982], [1000, -1000]] },
  { id: 'delta-jonction', a: 'camp-delta', b: null, pts: [[1000, -1000], [1024, -800], [1108, -610], [1062, -395], [1004, -190], [1040, 0]] },
  { id: 'jonction-portsable', a: null, b: 'port-sable', pts: [[1040, 0], [1078, 185], [1012, 385], [1080, 590], [1142, 780], [1104, 930], [1100, 1080]] },
  { id: 'portsable-aubin', a: 'port-sable', b: 'saint-aubin', pts: [[1100, 1080], [960, 1040], [830, 1056], [731, 1057], [632, 1054], [480, 1002], [300, 958], [100, 1012], [-120, 978], [-350, 1042], [-560, 984], [-760, 1004], [-950, 950]] },
  { id: 'belrive-aubin', a: 'belrive', b: 'saint-aubin', pts: [[0, 0], [-118, 152], [-250, 296], [-326, 470], [-520, 604], [-642, 782], [-800, 860], [-950, 950]] },
  { id: 'belrive-fourneaux', a: 'belrive', b: 'les-fourneaux', pts: [[0, 0], [-200, -34], [-400, 42], [-600, -18], [-800, -92], [-950, -34], [-1100, -50]] },
  { id: 'belrive-jonction', a: 'belrive', b: null, pts: [[0, 0], [200, 0], [300, 0], [400, 0], [560, 44], [760, -32], [900, 22], [1040, 0]] },
];
export const ROAD_WIDTH = 7;
export const PATH_WIDTH = 2.5;

// EXACTEMENT 3 ponts. deck = altitude du tablier, len = longueur entre culées
export const BRIDGES = [
  { id: 'pont-pierre', name: 'Stone Bridge', kind: 'stone', x: 320, z: -1000, deck: 21.2, len: 46, road: 'valnoir-delta' },
  { id: 'pont-beton', name: 'Concrete Bridge', kind: 'concrete', x: 300, z: 0, deck: 12.8, len: 48, road: 'belrive-jonction' },
  { id: 'pont-metal', name: 'Iron Bridge', kind: 'metal', x: 731, z: 1057, deck: 6.0, len: 50, road: 'portsable-aubin' },
];

export const MARSH = { x: 600, z: 1120, r: 175, level: 0.72 };
export const SEA = { x: 650, z: 1280, level: 0 };

// Lieux isolés (construits en phase 5) : le terrain est déjà préparé
export const PLACES = [
  { id: 'station', name: 'Last Gallon', x: 150, z: 1046, r: 26 },
  { id: 'avion', name: 'Flight Nineteen', x: 700, z: -138, r: 46 },
  { id: 'camp', name: 'Quiet Camp', x: -1172, z: -585, r: 26 },
  { id: 'radio', name: 'Static Hill', x: -470, z: -610, r: 16 },
  { id: 'carriere', name: 'Gravel Throat', x: 1245, z: 430, r: 62 },
];

// 25 cabanes : 7 chasseur, 6 pêcheur, 6 fermes en ruine, 6 postes forestiers
export const CABINS = [
  { id: 'ch1', kind: 'chasseur', name: "Crow's Rest", x: -1180, z: 1150 },
  { id: 'ch2', kind: 'chasseur', name: 'Hollow Pine Cabin', x: -1322, z: 762 },
  { id: 'ch3', kind: 'chasseur', name: 'Widowmaker Cabin', x: -1296, z: 338 },
  { id: 'ch4', kind: 'chasseur', name: 'Broken Antler', x: -792, z: 468 },
  { id: 'ch5', kind: 'chasseur', name: 'Wolfjaw Cabin', x: -742, z: -296 },
  { id: 'ch6', kind: 'chasseur', name: 'Last Ember Cabin', x: -1334, z: -372 },
  { id: 'ch7', kind: 'chasseur', name: 'Nightjar Cabin', x: -428, z: -318 },
  { id: 'pe1', kind: 'pecheur', name: 'Drowned Hook', x: 236, z: -730 },
  { id: 'pe2', kind: 'pecheur', name: 'Blackwater Shack', x: 338, z: -262 },
  { id: 'pe3', kind: 'pecheur', name: 'Leech Landing', x: 300, z: 310 },
  { id: 'pe4', kind: 'pecheur', name: 'Mudlark Hut', x: 452, z: 1178 },
  { id: 'pe5', kind: 'pecheur', name: 'Fogbank Hut', x: 566, z: 1352 },
  { id: 'pe6', kind: 'pecheur', name: 'Saltgrave Shack', x: 1378, z: 1204 },
  { id: 'fe1', kind: 'ferme', name: 'Withered Acre', x: -590, z: 1240 },
  { id: 'fe2', kind: 'ferme', name: 'Crowfield Ruin', x: -236, z: 1216 },
  { id: 'fe3', kind: 'ferme', name: 'Rustgate Farm', x: 96, z: 1262 },
  { id: 'fe4', kind: 'ferme', name: 'Fallow Cross', x: -128, z: 706 },
  { id: 'fe5', kind: 'ferme', name: 'Deadfurrow', x: 176, z: 600 },
  { id: 'fe6', kind: 'ferme', name: 'Hollow Barn', x: -432, z: 822 },
  { id: 'fo1', kind: 'forestier', name: 'Ranger Post Ember', x: -640, z: -770 },
  { id: 'fo2', kind: 'forestier', name: 'Ranger Post Raven', x: -212, z: -790 },
  { id: 'fo3', kind: 'forestier', name: 'Ranger Post Flint', x: 640, z: -800 },
  { id: 'fo4', kind: 'forestier', name: 'Ranger Post Hawk', x: 1306, z: -640 },
  { id: 'fo5', kind: 'forestier', name: 'Ranger Post Frost', x: -1296, z: -812 },
  { id: 'fo6', kind: 'forestier', name: 'Ranger Post Ridge', x: -470, z: -1160 },
];

export const START = { x: -953.6, z: 965.4, yaw: 4.14, hour: 8 };  // la place de Rotfield, face au café et à l'église

// Sommets de la montagne au nord (120 à 180 m) et collines
export const PEAKS = [
  // x, z, altitude visée, rayon
  [-1290, -1290, 158, 270], [-640, -1330, 178, 290], [-215, -1345, 142, 230],
  [640, -1345, 166, 280], [1235, -1330, 134, 250], [60, -1395, 124, 170],
];
export const HILLS = [
  [-470, -610, 74, 170], [-780, -560, 62, 190], [-1330, -560, 72, 200], [560, -640, 58, 200], [1290, -330, 50, 220],
  [-1330, 520, 56, 220], [-720, 210, 46, 200], [-1360, 60, 60, 190], [1290, 430, 44, 170], [-60, -480, 40, 190],
  [860, 330, 30, 180], [-560, 330, 38, 150], [1330, 820, 30, 160],
];
