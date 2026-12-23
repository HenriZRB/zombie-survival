// Animations Quaternius (CC0) : rotations et positions monde de chaque os, 30 images par seconde
import fs from 'fs';
globalThis.window = globalThis; globalThis.self = globalThis; globalThis.document = { createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }) };
const THREE = await import('three'); const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const out = {}; const want = process.argv.slice(2);
for (const f of ['UAL1_Standard', 'UAL2_Standard']) {
  const b = fs.readFileSync(`/tmp/net/g/humanoid-clips/com.humanoid.clips/Models/${f}.fbx`), o = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); let sk; o.traverse(n => { if (n.isSkinnedMesh) sk = n; }); const B = []; o.traverse(n => { if (n.isBone) B.push(n); }); const names = B.map(n => n.name), snap = () => { o.updateMatrixWorld(true); const P = [], Q = [], p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); for (const n of B) { n.matrixWorld.decompose(p, q, s); P.push(p.x, p.y, p.z); Q.push(q.x, q.y, q.z, q.w); } return { P, Q }; };
  sk.skeleton.pose(); const bind = snap(); const mx = new THREE.AnimationMixer(o); for (const c of o.animations) { const n = c.name.replace(/^.*\|/, ''); if (want.length && !want.includes(n)) continue; mx.stopAllAction(); const a = mx.clipAction(c); a.play(); const F = Math.round(c.duration * 30), fr = []; for (let i = 0; i <= F; i++) { mx.setTime(Math.min(c.duration - 1e-4, i / 30)); fr.push(snap()); } out[n] = { fps: 30, names, bind, frames: fr }; a.stop(); }
}
fs.writeFileSync('ual.json', JSON.stringify(out)); console.log(Object.keys(out).length, Object.entries(out).map(([k, v]) => k + ':' + v.frames.length).join(' '));
