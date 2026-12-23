import * as THREE from 'three';
import { QUALITY } from '../src/config.js';
import { Pipeline } from '../src/render/pipeline.js';
import { generateMap } from '../src/world/mapgen.js';
import { World } from '../src/world/world.js';
import { Gallery } from '../src/ui/gallery.js';
import { buildCharacter } from '../src/models/character.js';
(async () => {
  const q = { ...QUALITY[location.hash.includes('ultra') ? 'ultra' : location.hash.includes('moyen') ? 'moyen' : 'tel'] }; if (location.hash.includes('lite')) { q.texSize = 512; q.floraSize = 512; q.skySize = 1024; q.skySteps = 40; }
  const cv = document.createElement('canvas'); document.body.style.margin = 0; document.body.append(cv);
  const P = new Pipeline(cv, q); const t0 = performance.now(); const lg = n => console.log(n, (performance.now() - t0) | 0); await P.init(); lg('init');
  const map = await generateMap(q.terrainStep); lg('map');
  const W = new World(P, map, q); await W.build(async () => {}); lg('monde');
  const e = new THREE.Euler(0, 0, 0, 'YXZ'), qu = new THREE.Quaternion(), pos = new THREE.Vector3();
  const G = new Gallery(P, W, q);
  const gal = (id, yaw, pitch, hour, w = 960, h = 540, lod = 0, zoom = 1) => { P.resize(w, h, 1); P.setHour(hour, true); W.terrain.shadowStep(P.light.dir, true); G.lod = lod; if (id.startsWith('joueur')) { const [, an, t] = id.split(':'); G.showActor(globalThis.__pg || (globalThis.__pg = buildCharacter(q.detail))); G.anim = an || 'Repos'; for (let i = 0; i < (+t || 1) * 60; i++) G.tick(1 / 60); } else G.show(id); G.yaw = yaw; G.pitch = pitch; G.zoom = zoom; G.camera(w / h); P.S.uTime.value = 12.3; P.S.uWind.value.set(0.94, 0.34, 0.35, 12.3); P.S.uPlayer.value.set(1e5, 0, 0, 1); P.render(null, 0.016, G); return { u: cv.toDataURL('image/jpeg', 0.92), tris: G.tris, all: W.models[id] ? W.models[id].lods.map(g => g.index.count / 3) : [G.tris] }; };
  window.__rz = { gal, G, ready: true, P, map, W, THREE, view(x, dy, z, yaw, pitch, hour, w = 1280, h = 720, abs) {
    P.resize(w, h, 1); P.setHour(hour, true); W.terrain.shadowStep(P.light.dir, true); pos.set(x, (abs ? 0 : Math.max(map.height(x, z), map.waterLevel(x, z))) + dy, z); e.set(pitch, -yaw * Math.PI / 180, 0); qu.setFromEuler(e); P.camera(pos, qu, 58); W.stream(x, z, Infinity); W.changed = true; P.S.uTime.value = 12.3; P.S.uWind.value.set(0.94, 0.34, 0.55, 12.3); P.S.uPlayer.value.set(1e5, 0, 0, 1); P.shadows.ready = false; const t = performance.now(); P.render(W, 0.016); const u = cv.toDataURL('image/jpeg', 0.92); return { u, ms: performance.now() - t, info: { ...P.r.info.render }, nodes: W.terrain.geo.instanceCount, imp: W.impField.count }; } };
})();
