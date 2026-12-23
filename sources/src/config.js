// Toutes les valeurs réglables du jeu.

export const VERSION = 3;            // version du format de sauvegarde
export const BUILD = 17;             // numéro affiché dans la pause, augmenté à chaque mise en ligne

export const PALETTE = {
  vert1: '#5F6B4A', vert2: '#7A8258', ocre1: '#B08D57', ocre2: '#8C6A3F', beton1: '#8E8C84', beton2: '#5E5E5A',
  rouille1: '#8A4B2F', rouille2: '#6B3A26', eau: '#4A5B57', brume: '#B9BDB4', texte: '#E8E4D8', fond: '#1E1F1C',
};

export const TIME = {
  dayStart: 6, dayEnd: 21,           // jour de 6 h à 21 h
  dayMinutes: 14, nightMinutes: 6,   // cycle complet de 20 min
};

export const PLAYER = {
  height: 1.8, radius: 0.32, walk: 1.9, jog: 4.2, run: 6.8, aim: 2.4, jump: 1.2, gUp: 19, gDown: 26,
  // poids du personnage : poussée au départ, à petite foulée, au sprint ; freinage ; appui latéral ; vitesse de rotation (rad/s) à l'arrêt et au sprint
  push: [17, 9.5, 5.0], brake: 16.5, grip: 23, turn: [11, 5.4], strafe: 22, airAccel: 9, step: 0.42, maxSlope: 1.12, // pente max (tangente) avant de glisser
  climb: 2.0,                        // hauteur max d'un obstacle à escalader
  wadeMax: 1.05,                     // profondeur d'eau infranchissable
};

export const CAMERA = {
  dist: 4.2, distMin: 1.35, distMax: 16, distInside: 1.8, distAim: 1.6, shoulder: 0.52, height: 1.54, radius: 0.22,
  fov: 57, fovPortrait: 74, fovRun: 7, fovAim: 44, near: 0.16, far: 9000, pitchMin: -1.15, pitchMax: 1.2,
  touchSpeed: 0.0052, mouseSpeed: 0.0022,
};

// Niveaux de qualité. « tel » et « ultra » suivent le tableau du cahier des charges.
export const QUALITY = {
  tel: {
    name: 'Phone', fpsMin: 30, radius: 300, maxTris: 400000, maxCalls: 200, pixelRatio: 1.5, pixelRatioMin: 0.8,
    texSize: 512, floraSize: 256, impostor: 128, terrainStep: 2, terrainGrid: 16,
    shadow: { cascades: 1, size: 1024, radius: 50, taps: 4 },
    detail: 0, trees: [20, 58], treeFade: 3, props: [16, 52], plants: 62,
    grass: { near: [14, 11.5], mid: [44, 3.6], far: [110, 0.62] }, skySize: 1024, skyTiles: 64, skySteps: 40,
    post: 'simple', water: 'simple', shafts: 'plans', farTrees: 1, anisotropy: 4,
  },
  // téléphones récents (iPhone 15, 16 et au-delà) : modèles et effets du PC, image à 2 points par pixel, 60 images/s visées
  hd: {
    name: 'Phone HD', fpsMin: 57, fpsLow: 45, radius: 420, maxTris: 1300000, maxCalls: 420, pixelRatio: 2, pixelRatioMin: 1,
    texSize: 768, floraSize: 512, impostor: 160, terrainStep: 2, terrainGrid: 24,
    shadow: { cascades: 2, size: 2048, radius: 110, taps: 6 },
    detail: 1, lite: 1, town: [80, 24], trees: [28, 85], treeFade: 5, props: [24, 80], plants: 80,
    grass: { near: [18, 11], mid: [52, 2.8], far: [125, 0.55] }, skySize: 1024, skyTiles: 64, skySteps: 44,
    post: 'complet', water: 'complet', shafts: 'volume', farTrees: 1, anisotropy: 8,
  },
  moyen: {
    name: 'Balanced', fpsMin: 45, radius: 450, maxTris: 1600000, maxCalls: 600, pixelRatio: 1.25, pixelRatioMin: 0.75,
    texSize: 1024, floraSize: 512, impostor: 160, terrainStep: 2, terrainGrid: 32,
    shadow: { cascades: 2, size: 2048, radius: 130, taps: 8 },
    detail: 1, trees: [34, 100], treeFade: 6, props: [28, 90], plants: 90,
    grass: { near: [22, 10], mid: [60, 2.6], far: [130, 0.5] }, skySize: 1024, skyTiles: 64, skySteps: 48,
    post: 'complet', water: 'complet', shafts: 'volume', farTrees: 1, anisotropy: 8,
  },
  ultra: {
    name: 'PC Ultra', fpsMin: 60, radius: 700, maxTris: 5000000, maxCalls: 1500, pixelRatio: 4, pixelRatioMin: 0.7,
    texSize: 2048, floraSize: 1024, impostor: 256, terrainStep: 1, terrainGrid: 32,
    shadow: { cascades: 4, size: 2048, radius: 320, taps: 16 },
    detail: 1, trees: [55, 170], treeFade: 16, props: [45, 150], plants: 130,
    grass: { near: [28, 14], mid: [80, 4], far: [180, 0.8] }, skySize: 2048, skyTiles: 64, skySteps: 72,
    post: 'complet', water: 'complet', shafts: 'volume', farTrees: 1, anisotropy: 16,
  },
};
