// Galerie : un modèle sur un socle, qu'on tourne et zoome, avec l'heure et les animations.
import * as THREE from 'three';
import { Kit } from '../models/kit.js';
import { floraMaterial, floraShadow } from '../render/flora.js';
import { surfaceMaterial, surfaceShadow } from '../render/surface.js';
import { instanced, drawable } from '../world/instances.js';
import { PlayerModel, PlayerBody } from '../game/player.js';
import { GunView } from '../game/gunparts.js';
import { WEAPONS } from '../data/weapons.js';
import { RELOAD } from '../game/arms.js';
import { Handler } from '../game/handling.js';
import { Gear } from '../game/gear.js';
import { Bag } from '../game/bag.js';
import { Colliders } from '../game/collisions.js';
import { Beast } from '../life/beast.js';
import { KIND, COATS } from '../life/fauna.js';
import { Dead } from '../life/dead.js';
import { MK } from '../life/moves.js';
import { dollsOf } from '../life/dolls.js';
import { BI } from '../models/character.js';

// animaux : allures et humeurs montrées dans la galerie ; [vitesse relative, humeurs, infecté]
const MOODS = { Idle: [0, {}], Walk: [0, {}, 0, 0], Trot: [0, {}, 0, 1], Run: [0, {}, 0, 2], Graze: [0, { graze: 1 }], Sit: [0, { sit: 1 }], Alert: [0, { alert: 1 }], Infected: [0, { crouch: 0.4, alert: 0.4 }, 1, 1], 'Next coat': null };
export const BEAST_ANIMS = Object.keys(MOODS);

// un mort : allure, puis façons de tomber ; [vitesse, bras tendus, rampe, point touché, direction]
const FALLS = { Shuffle: [0.75, 0.2], Idle: [0, 0], Run: [5.0, 0.7], Attack: [0, 1], Crawl: [0.5, 0.4, 1], 'Head shot': [0.8, 0.5, 0, 'hed', 9], 'Leg shot': [0.8, 0.5, 0, 'knL', 8], 'Shoulder shot': [0.8, 0.5, 0, 'shR', 9], 'Belly shot': [0.8, 0.5, 0, 'pel', 9], 'Next body': null };
export const DEAD_ANIMS = Object.keys(FALLS);
export const LOOKS = { villageois: 'Villager', villageoise: 'Village woman', fermier: 'Farmer', docker: 'Docker', ouvrier: 'Worker', citadin: 'Office worker', citadine: 'City woman', soignant: 'Medic', randonneur: 'Hiker', soldat: 'Soldier', malade: 'Patient', coureuse: 'Runner', costaud: 'Brute' };
export const CHEST_ANIMS = ['Closed', 'Open'];
// tenues montrées dans la galerie : sac et armes portées
const KITS = { 'Assault Pack': [0, ['fusil_assaut', 'pistolet']], 'Patrol Pack': [1, ['fusil_assaut', 'pistolet', 'hache', 'pompe']], 'Ranger Rucksack': [2, ['fusil_assaut', 'pistolet', 'carabine', 'hache', 'batte']] };
export const LOADS = Object.keys(KITS);
export const ANIMS = ['Idle', 'Walk', 'Jog', 'Sprint', 'Strafe left', 'Strafe right', 'Backpedal', 'Start and stop', 'Turn back', 'Zigzag', 'Jump', 'Running jump', 'Hard landing', 'Vault', 'Climb'];
export const GUN_ANIMS = ['Model', 'In hand', 'Aim and use', 'Reload', 'Run'];
// commandes jouées par chaque démonstration : direction (x gauche, z avant), course, saut ; t en secondes
const L = (t, p) => t % p, SCRIPT = {
  Idle: () => ({}), Walk: () => ({ z: 0.5 }), Jog: () => ({ z: 0.85 }), Sprint: () => ({ z: 1, run: true }), 'Strafe left': () => ({ x: 0.85, face: 0 }), 'Strafe right': () => ({ x: -0.85, face: 0 }), Backpedal: () => ({ z: -0.85, face: 0 }),
  'Start and stop': t => L(t, 2.6) > 0.7 && L(t, 2.6) < 1.7 ? { z: 1, run: true } : {}, 'Turn back': t => ({ z: L(t, 2.4) < 1.2 ? 1 : -1, run: true }), Zigzag: t => ({ x: L(t, 1.8) < 0.9 ? 0.85 : -0.85, z: 0.2, face: 0 }), Jump: t => ({ jump: L(t, 1.8) < 0.05, held: true }), 'Running jump': t => ({ z: 1, run: true, jump: L(t, 1.7) < 0.05, held: true }), 'Hard landing': t => ({ lift: L(t, 2.8) < 0.02 ? 4.6 : 0 }), Vault: t => ({ z: L(t, 2.2) < 1.3 ? 0.9 : 0, wall: [1.0, 0.12], jump: true }), Climb: t => ({ z: L(t, 2.4) < 1.4 ? 0.6 : 0, wall: [1.6, 1.2], jump: true }),
};
const FLAT = { waterLevel: () => -999, height: () => 0, normal: (x, z, o) => { o.x = 0; o.y = 1; o.z = 0; return o; } };

const FAR = new THREE.Vector4(0, 0, 1e6, 1e6 + 1), V0 = new THREE.Vector3();
export class Gallery {
  constructor(pipe, world, q) {
    this.pipe = pipe; this.world = world; this.q = q; this.opaque = new THREE.Scene(); this.shadow = new THREE.Scene(); for (const s of [this.opaque, this.shadow]) { s.matrixWorldAutoUpdate = false; }
    this.yaw = 0.7; this.pitch = 0.14; this.zoom = 1; this.lod = 0; this.at = new THREE.Vector3(-1180, 0, 1150); this.hour = 10; this.cur = null; this.made = [];
    this.at.y = 420;                                    // au-dessus du décor, fond de ciel uniquement
    const k = new Kit(q.detail ? 0 : 1); k.mat('beton', { wear: 0.5 }); k.lathe([[0, -0.5], [1, -0.5], [1, -0.03], [0.985, 0], [0, 0]].reverse().map(a => a).reverse(), q.detail ? 96 : 48, { ur: 1 }); this.disc = k.geometry();
    this.discMat = surfaceMaterial(q, pipe.S, { dirt: 0.25 }); this.discMesh = new THREE.Mesh(this.disc, this.discMat); this.discMesh.frustumCulled = false; this.discMesh.matrixAutoUpdate = false; this.opaque.add(this.discMesh);
    this.sky = pipe.sky; this.quat = new THREE.Quaternion(); this.pos = new THREE.Vector3(); this.e = new THREE.Euler(0, 0, 0, 'YXZ');
  }
  // le survivant, avec ses animations ; gun : arme en main
  showActor(geo, gun = null) {
    this.clear(); this.id = gun || 'joueur'; this.actor = new PlayerModel(this.pipe, this.q, this, geo); this.anim = gun ? 'In hand' : 'Idle'; this.t = 0; this.cy = 0.92; this.radius = 1.02; this.tris = this.actor.tris; this.setDisc(0.95); this.zoom = 1; const col = this.col = new Colliders(FLAT); this.body = new PlayerBody({ colliders: col, map: FLAT }); this.body.place(0, 0, 0); this.wall = null; this.gacc = 0; if (gun) { this.gun = new GunView(gun, this.q.detail, this.q, this.pipe.S, this); this.tris += this.gun.w.tris; this.hand = new Handler(); this.hand.set(this.gun); }
    if (!gun) { this.gear = new Gear(this.actor, this.q, this.pipe.S, this); this.kit('Assault Pack'); }
    this.tick(0.016);
  }
  kit(n) { const [l, g] = KITS[n], b = new Bag(); b.level = l; g.forEach((id, i) => { b.guns[i] = { id, n: 1 }; }); this.gear.sync(b, -1); this.tris = this.actor.tris; }
  turnLid(a) { const l = this.lid; l.a = a; for (const m of [l.x, l.y]) { const ib = m.geometry.userData.ib; ib.array.set([this.at.x + l.h[0], this.at.y + l.h[1], this.at.z + l.h[2], 1, 0, 0, Math.sin(a / 2), Math.cos(a / 2)]); ib.needsUpdate = true; m.geometry.instanceCount = 1; } }
  tick(dt) {
    if (this.look) { this.undead(Math.min(dt, 0.05) || 1e-4); return; }
    if (this.beast) { const b = this.beast; b.x = 0; b.z = 0; b.y = 0; b.yaw = 0; b.pose(Math.min(dt, 0.05) || 1e-4, () => 0); b.root.copy(this.at); b.show(true, 3); return; }
    if (this.lid) { const w = this.anim === 'Open' ? 1.92 : 0; if (Math.abs(w - this.lid.a) > 0.002) this.turnLid(this.lid.a + (w - this.lid.a) * (1 - Math.exp(-5 * dt))); return; }
    if (!this.actor) return; dt = Math.min(dt, 0.05); this.t += dt; const b = this.body, G = this.gun, a = this.anim, S = G ? { 'In hand': () => ({}), 'Aim and use': () => ({ face: 0, aim: 1 }), Reload: () => ({}), Run: () => ({ z: 1, run: true }) }[a] || SCRIPT.Idle : SCRIPT[a] || SCRIPT.Idle, o = S(this.t); let landed = 0;
    if (o.lift) { b.y = o.lift; b.vy = 0; b.grounded = false; } if (o.wall && (!this.wall || b.z > this.wall + 2.4)) { this.wall = b.z + 3.4; this.col.add(1, [Colliders.box(b.x, this.wall + o.wall[1] / 2, 1.2, o.wall[1] / 2, 0, 0, o.wall[0], 1)]); this.block(o.wall); } else if (!o.wall && this.wall) { this.wall = null; this.col.remove(1); this.block(null); }
    this.gacc += dt; while (this.gacc >= 1 / 60) { this.gacc -= 1 / 60; const near = this.wall && Math.abs(this.wall - b.z - 0.55) < 0.35; b.step(1 / 60, o.x || 0, o.z || 0, { run: o.run, jump: o.wall ? near && b.grounded : o.jump && b.grounded, held: o.held, face: o.face ?? null, aim: !!o.aim }); landed = b.landed || landed; }
    const s = { x: b.x, y: b.y, z: b.z, yaw: b.yaw, vx: b.vx, vz: b.vz, vy: b.vy, ax: b.ax, az: b.az, grounded: b.grounded, landed, hg: b.hg || 0, climb: b.climb, ground: (x, z) => this.col.ground(x, z, b.y, 0.45, 0), normal: (x, z, n) => n.set(0, 1, 0), lookYaw: 0, lookPitch: 0 }; if (G) this.hand.demo(dt, a, s, b); this.actor.anim.update(s, dt); this.actor.rig.root.set(this.at.x, this.at.y + b.y, this.at.z); if (this.gear) this.gear.update(); if (G) G.root.add(this.at).sub(V0.set(b.x, 0, b.z)); if (this.wm) this.placeWall();
  }
  // obstacle de démonstration
  block(w) { if (this.wm) { for (const m of this.wm) { m.parent.remove(m); } this.wm[0].geometry.dispose(); this.wm[0].material.dispose(); this.wm = null; } if (!w) return; const k = new Kit(0); k.mat('planches', { wear: 0.6 }); k.box(0, w[0] / 2, w[1] / 2, 2.4, w[0], w[1], { bevel: 0.01 }); const g = k.geometry(); this.wm = [new THREE.Mesh(g, this.discMat), new THREE.Mesh(g, surfaceShadow(this.q, this.pipe.S, {}))]; this.wm.forEach((m, i) => { m.frustumCulled = false; m.matrixAutoUpdate = false; [this.opaque, this.shadow][i].add(m); }); }
  placeWall() { for (const m of this.wm) { m.matrix.makeTranslation(this.at.x - this.body.x, this.at.y, this.at.z + this.wall - this.body.z); m.matrixWorld.copy(m.matrix); m.visible = Math.abs(this.wall - this.body.z) < 6; } }
  setDisc(R) { this.discMesh.matrix.makeScale(R, 1, R).setPosition(this.at.x, this.at.y, this.at.z); this.discMesh.matrixWorld.copy(this.discMesh.matrix); }
  // un animal vivant : il marche sur place, on change son allure et sa robe
  showBeast(k) { this.clear(); this.id = 'bete_' + k; const b = this.beast = new Beast(k, this.pipe, this.q, this); this.coatN = 0; this.mood('Idle'); this.t = 0; const H = b.hip * b.S, L = (b.J[4].z - b.J[8].z) * b.S; this.cy = H * (k === 'cerf' || k === 'biche' ? 0.95 : 0.62); this.radius = Math.max(H * 1.12, L * 1.02); this.tris = b.M.lods[0].index.count / 3; this.setDisc(Math.max(0.35, L * 0.85)); this.zoom = 1; this.tick(0.016); }
  // un mort de la tenue choisie : modèle demandé au fil à part, puis il bouge sur place ou tombe
  showDead(k) { this.clear(); this.id = 'mort_' + k; this.look = k; this.dm = 'Shuffle'; this.t = 0; this.cy = 0.92; this.radius = 1.06; this.setDisc(0.95); this.zoom = 1; this.tris = 0; this.undead(0.016); }
  undead(dt) {
    const H = this.horde, at = this.at; if (!this.body2) { const l = H.lods(this.look); if (!l) return; this.body2 = new Dead({ S: this.pipe.S, opaque: this.opaque, shadow: this.shadow }, this.q); this.deadCol = new Colliders({ waterLevel: () => -999, height: () => at.y, normal: FLAT.normal }); this.tris = l.L[0].index.count / 3; this.newDead(); this.onTris?.(this.tris); }
    if (!MK.ok) return;
    const b = this.body2, F = FALLS[this.dm]; this.t += dt; if (F[3]) { if (this.t > 5.2) this.newDead(); if (this.t > 1.1 && !b.rag) { const dir = F[3] === 'shR' ? [-0.35, 0.05, -1] : [0.05, 0.05, -1], p = b.bone({ hed: BI.head, knL: BI.shinL, shR: BI.armR, pel: BI.spine }[F[3]], new THREE.Vector3()); b.collapse(p, new THREE.Vector3(...dir).normalize(), F[4]); } } if (b.rag) { b.fall(dt, this.deadCol); dollsOf(this.deadCol).step(dt); b.show(2, true); return; }
    b.v = F[0]; b.reach = F[1]; b.crawl = F[2] || 0; b.atk = this.dm === 'Attack' ? (this.t % 1.9 < 1 ? this.t % 1.9 : -1) : -1; b.pose(dt, () => at.y, false); b.show(2, true);
  }
  newDead(k) { const b = this.body2; this.t = 0; if (!b) return; if (k) b.S = 1; this.horde.dress(b, this.look, k || 'marcheur', this.horde.lods(this.look)); const f = FALLS[this.dm], lo = f[2] || f[3]; this.cy = lo ? 0.62 : 0.92; this.radius = lo ? 1.28 : 1.06; this.setDisc(lo ? 1.75 : 0.95); b.x = this.at.x; b.y = this.at.y; b.z = this.at.z + (f[3] ? 0.85 : f[2] ? -0.25 : 0); b.yaw = 0; }
  mood2(a) { if (!FALLS[a]) { this.newDead(); return; } this.dm = a; this.newDead(); }
  mood(a) { const b = this.beast, M = MOODS[a]; if (!M) this.coatN = (this.coatN + 1) % COATS[b.kind].length; else { this.md = a; for (const k in b.w) b.w[k] = M[1][k] || 0; } const c = COATS[b.kind][this.coatN], S = MOODS[this.md]; b.coat({ k: c.k, pat: [c.pat[0], c.pat[1], 2.3, c.pat[3]], fur: c.fur }, S[2] || 0); b.v = S[3] === undefined ? 0 : KIND[b.kind].v[S[3]]; }
  show(id) {
    if (id.startsWith('mort_')) { this.showDead(id.slice(5)); return; } if (this.world.models[id]?.beast) { this.showBeast(this.world.models[id].beast); return; }
    this.clear(); const m = this.world.models[id]; if (!m) return; this.cur = m; this.id = id; const q = this.q, S = this.pipe.S, geo = m.lods[Math.min(this.lod, m.lods.length - 1)]; geo.computeBoundingBox(); const big = geo.boundingBox.min.y < -2, gun = !!m.gun, lift = big || gun ? -geo.boundingBox.min.y + (gun ? 0.10 : 0) : 0;
    const g = instanced(geo, 1), sg = instanced(m.shadow || geo, 1); for (const x of [g, sg]) { x.userData.ib.array.set([this.at.x, this.at.y + lift, this.at.z, m.scale || 1, 0, 0, 0, 1]); x.userData.ib.needsUpdate = true; x.instanceCount = 1; }
    const mt = m.flora ? floraMaterial(q, S, m.kind, FAR) : surfaceMaterial(q, S, { instanced: true, lod: FAR, double: m.double, dirt: 0.6 }), sm = m.flora ? floraShadow(q, S, m.kind) : surfaceShadow(q, S, { instanced: true });
    const a = drawable(g, mt, 1), b = drawable(sg, sm, 1); a.visible = b.visible = true; this.opaque.add(a); this.shadow.add(b); this.made = [a, b];
    this.lid = null; if (m.lid) { const lg = instanced(m.lid[Math.min(this.lod, m.lid.length - 1)], 1), x = drawable(lg, surfaceMaterial(q, S, { instanced: true, lod: FAR, dirt: 0.6 }), 1), y = drawable(instanced(m.lid[0], 1), surfaceShadow(q, S, { instanced: true }), 1); x.visible = y.visible = true; this.opaque.add(x); this.shadow.add(y); this.made.push(x, y); this.lid = { x, y, h: m.hinge, a: 0 }; this.anim = 'Closed'; this.turnLid(0); this.lidTris = lg.index.count / 3; }
    const bb = geo.boundingBox; this.bb = bb; const h = big ? bb.max.y - bb.min.y : bb.max.y - Math.max(0, bb.min.y), w = Math.hypot(Math.max(-bb.min.x, bb.max.x), Math.max(-bb.min.z, bb.max.z)) * 2;
    this.radius = Math.max(h * 0.62, w * 0.5) + 0.12; this.cy = (big ? 0 : Math.max(0, bb.min.y)) + h * 0.5; this.tris = geo.index.count / 3 + (this.lid ? this.lidTris : 0); if (this.lid) { this.cy += 0.12; this.radius += 0.18; } if (gun) { const c = bb.getCenter(new THREE.Vector3()); this.cy = lift + c.y; this.radius = Math.max(bb.max.z - bb.min.z, bb.max.y - bb.min.y) * 0.44 + 0.03; this.oz = c.z; for (const g2 of [g, sg]) { g2.userData.ib.array[2] = this.at.z - c.z; } } this.setDisc(big ? 0.001 : gun ? this.radius * 0.8 : Math.max(w * 0.5 * 1.15, 0.6)); this.zoom = 1;
  }
  clear() { this.block(null); this.wall = null; if (this.gun) { this.gun.dispose(); this.gun = null; } if (this.gear) { this.gear.dispose(); this.gear = null; } if (this.actor) { this.actor.dispose(); this.actor = null; } for (const a of this.made) { a.parent?.remove(a); a.geometry.dispose(); a.material.dispose(); } this.made = []; this.cur = null; this.lid = null; if (this.beast) { this.beast.dispose(); this.beast = null; } if (this.body2) { this.body2.dispose(); this.body2 = null; } this.look = null; }
  camera(aspect) {
    const f = 34, v = f * Math.PI / 360, hh = Math.atan(Math.tan(v) * aspect), fit = this.shift ? Math.atan(Math.tan(hh) * (1 - this.shift)) : hh, d = this.radius / Math.sin(Math.min(v, fit)) * 1.02 / this.zoom; const cp = Math.cos(this.pitch), up = this.actor || (this.look && !FALLS[this.dm][2] && !FALLS[this.dm][3]) ? Math.min(1, Math.max(0, (this.zoom - 1.1) / 1.6)) : 0, y = this.at.y + this.cy + (1.62 - this.cy) * up; this.pos.set(this.at.x + Math.sin(this.yaw) * cp * d, y + Math.sin(this.pitch) * d, this.at.z + Math.cos(this.yaw) * cp * d);
    if (this.shift) { const o = this.shift * d * Math.tan(hh); this.pos.x += Math.cos(this.yaw) * o; this.pos.z -= Math.sin(this.yaw) * o; } this.e.set(-this.pitch, this.yaw, 0); this.quat.setFromEuler(this.e); this.pipe.camera(this.pos, this.quat, f);
  }
  dispose() { this.clear(); this.disc.dispose(); this.discMat.dispose(); }
}
