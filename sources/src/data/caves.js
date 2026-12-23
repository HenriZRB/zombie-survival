// Grottes creusées dans les pentes : position, orientation de l'entrée (vers le bas de la pente), taille.
export const CAVES = [
  { id: 'gr1', name: 'Fox Cave', x: -1336, z: -44, yaw: 0.37, s: 1.0 },
  { id: 'gr2', name: 'Pine Cave', x: -412, z: -560, yaw: -0.73, s: 1.05 },
  { id: 'gr3', name: 'Bear Hollow', x: -1252, z: -584, yaw: 0.12, s: 1.1 },
  { id: 'gr4', name: 'Ridge Cave', x: -448, z: -1388, yaw: 0.50, s: 1.0 },
  { id: 'gr5', name: 'Frozen Cave', x: -1156, z: -1304, yaw: -0.44, s: 1.1 },
  { id: 'gr6', name: 'Pass Cave', x: -16, z: -1232, yaw: -0.71, s: 0.95 },
  { id: 'gr7', name: 'Bridge Cave', x: 656, z: -1052, yaw: -1.27, s: 1.0 },
  { id: 'gr8', name: 'Smuggler’s Cave', x: 1208, z: -1184, yaw: -2.04, s: 1.05 },
  { id: 'gr9', name: 'East Cave', x: 1412, z: 592, yaw: -2.95, s: 0.95 },
  { id: 'gr10', name: 'Owl Cave', x: 1412, z: -140, yaw: -2.80, s: 1.0 },
];
// repères dans le modèle de la grotte (x vers l'entrée)
export const CAVE = { room: [-4.6, 1.5, 0.3, 4.3], door: [7.0, 1.2, 0.2, 1.75], well: [-5.3, 0, 0.9], chest: [-7.0, 0, -0.6], r: 11 };
