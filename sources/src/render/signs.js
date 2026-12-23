// Atlas des panneaux, dessiné par le code dans une image unique.
import * as THREE from 'three';
import { TOWNS } from '../data/map.js';
import { mulberry } from '../world/noise.js';

const S = 1024, R = 8, H = S / 16; // cases : lignes de 64 px
const cell = (x, y, w, h) => [x / S + 0.001, 1 - (y + h) / S + 0.001, (x + w) / S - 0.001, 1 - y / S - 0.001];
const F = 'bold {}px "Avenir Next Condensed","Helvetica Neue Condensed","Arial Narrow","Roboto Condensed","Liberation Sans Narrow",Arial,sans-serif';

export function buildSigns() {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), out = {}; g.fillStyle = '#8d8d86'; g.fillRect(0, 0, S, S); g.textAlign = 'center'; g.textBaseline = 'middle';
  const text = (t, x, y, w, px, col) => { let s = px; g.fillStyle = col; do { g.font = F.replace('{}', s); s -= 2; } while (g.measureText(t).width > w && s > 10); g.fillText(t, x, y); };
  // entrées de ville : blanc bordé de rouge
  TOWNS.forEach((t, i) => { const x = (i % 2) * 340, y = Math.floor(i / 2) * 100; g.fillStyle = '#8e2f27'; g.fillRect(x, y, 336, 96); g.fillStyle = '#dcd9cd'; g.fillRect(x + 10, y + 10, 316, 76); text(t.name.toUpperCase(), x + 168, y + 50, 296, 50, '#1b1b19'); out['ville_' + t.id] = cell(x, y, 336, 96); });
  // directions : flèche blanche
  TOWNS.forEach((t, i) => { const x = (i % 2) * 340, y = 304 + Math.floor(i / 2) * 72; g.fillStyle = '#d9d6ca'; g.fillRect(x, y, 336, 68); g.strokeStyle = '#1b1b19'; g.lineWidth = 4; g.strokeRect(x + 5, y + 5, 326, 58); text(t.name, x + 146, y + 36, 250, 42, '#1b1b19'); out['dir_' + t.id] = cell(x, y, 336, 68); });
  // triangles de danger, limitations, stop, route barrée
  const tri = (x, y, id, draw) => { g.fillStyle = '#8f8f88'; g.fillRect(x, y, 160, 144); g.fillStyle = '#8e2f27'; g.beginPath(); g.moveTo(x, y + 144); g.lineTo(x + 160, y + 144); g.lineTo(x + 80, y); g.fill(); g.fillStyle = '#dcd9cd'; g.beginPath(); g.moveTo(x + 26, y + 129); g.lineTo(x + 134, y + 129); g.lineTo(x + 80, y + 32); g.fill(); draw(x, y); out[id] = cell(x, y, 160, 144); };
  g.lineCap = 'round'; tri(690, 0, 'danger_virage', (x, y) => { g.strokeStyle = '#1b1b19'; g.lineWidth = 9; g.beginPath(); g.moveTo(x + 72, y + 118); g.bezierCurveTo(x + 70, y + 95, x + 98, y + 92, x + 90, y + 66); g.stroke(); });
  tri(860, 0, 'danger', (x, y) => { text('!', x + 80, y + 92, 60, 74, '#1b1b19'); });
  const disc = (x, y, id, t) => { g.fillStyle = '#8e2f27'; g.fillRect(x, y, 128, 128); g.fillStyle = '#dcd9cd'; g.beginPath(); g.arc(x + 64, y + 64, 47, 0, 7); g.fill(); text(t, x + 64, y + 68, 78, 60, '#1b1b19'); out[id] = cell(x, y, 128, 128); }; disc(690, 156, 'lim50', '50'); disc(826, 156, 'lim70', '70');
  g.fillStyle = '#8e2f27'; g.fillRect(690, 292, 128, 128); text('STOP', 754, 358, 100, 46, '#dcd9cd'); out.stop = cell(690, 292, 128, 128); g.fillStyle = '#8e2f27'; g.fillRect(826, 292, 128, 128); g.fillStyle = '#dcd9cd'; g.fillRect(842, 342, 96, 28); out.interdit = cell(826, 292, 128, 128);
  g.fillStyle = '#c9a63c'; g.fillRect(690, 430, 330, 90); g.strokeStyle = '#1b1b19'; g.lineWidth = 5; g.strokeRect(697, 437, 316, 76); text('ROAD CLOSED', 855, 477, 290, 46, '#1b1b19'); out.barree = cell(690, 430, 330, 90);
  // salissures et rouille sur toute la planche
  const r = mulberry(42); for (let i = 0; i < 900; i++) { const x = r() * S, y = r() * S, a = r(); g.fillStyle = a < 0.5 ? `rgba(88,58,36,${0.05 + r() * 0.16})` : `rgba(70,66,52,${0.04 + r() * 0.1})`; g.beginPath(); g.ellipse(x, y, 2 + r() * 16, 2 + r() * 9, r() * 3, 0, 7); g.fill(); if (r() < 0.16) { g.fillStyle = `rgba(84,50,30,${0.10 + r() * 0.2})`; g.fillRect(x, y, 1 + r() * 3, 12 + r() * 50); } } for (let i = 0; i < 26; i++) { const x = r() * 680, y = r() * 520; g.fillStyle = 'rgba(40,34,30,.9)'; g.beginPath(); g.arc(x, y, 3 + r() * 2, 0, 7); g.fill(); g.strokeStyle = 'rgba(96,60,38,.55)'; g.lineWidth = 3; g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return { tex: t, cells: out };
}

// modèles de panneaux
export function signModels(c) {
  const o = {}; for (const t of TOWNS) { o['p_ville_' + t.id] = { name: t.name + ' Sign', plates: [{ y: 2.0, w: 1.9, h: 0.54, cell: c['ville_' + t.id], shape: 'rect' }], o: { two: 0.62, H: 2.25 }, R: 1.4 }; }
  const dir = (id, name, L) => { o[id] = { name, plates: L.map(([t, left], i) => ({ y: 2.55 - i * 0.36, x: left ? -0.55 : 0.55, w: 1.5, h: 0.32, cell: c['dir_' + t], shape: 'arrow', flip: left })), o: { H: 2.7 }, R: 1.6 }; };
  dir('p_dir_jonction', 'Direction Sign', [['belrive', false], ['camp-delta', true], ['port-sable', false]]); dir('p_dir_belrive', 'Direction Sign', [['saint-aubin', true], ['les-fourneaux', false], ['camp-delta', false]]);
  o.p_virage = { name: 'Bend Sign', plates: [{ y: 2.15, w: 0.9, h: 0.80, cell: c.danger_virage, shape: 'tri' }], o: { H: 2.5, lean: 0.06 } }; o.p_danger = { name: 'Danger Sign', plates: [{ y: 2.15, w: 0.9, h: 0.80, cell: c.danger, shape: 'tri', rz: 0.12 }], o: { H: 2.5, roll: 0.09 } };
  o.p_50 = { name: 'Speed Limit 50', plates: [{ y: 2.1, w: 0.7, h: 0.7, cell: c.lim50, shape: 'disc' }], o: { H: 2.4 } }; o.p_70 = { name: 'Speed Limit 70', plates: [{ y: 2.1, w: 0.7, h: 0.7, cell: c.lim70, shape: 'disc' }], o: { H: 2.4, roll: 0.05 } }; o.p_barree = { name: 'Road Closed Sign', plates: [{ y: 0.95, w: 1.5, h: 0.42, cell: c.barree, shape: 'rect' }], o: { H: 1.15, two: 0.55, lean: -0.05 }, R: 1.1 };
  return o;
}
