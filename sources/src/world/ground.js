// Butin au sol : jaillit avec une vraie trajectoire, rebondit, roule, se pose, s'éclaire à la couleur de sa rareté,
// puis s'élance vers le joueur quand il le prend.
import * as THREE from 'three';
import { mat, COMMON, LIGHT, OUT } from '../render/shared.js';
import { ITEMS, RARITY, AUTO, worth } from '../data/items.js';
import { lerp, smooth } from './noise.js';

const GRAV = 17, BOUNCE = { arme: 0.20, soin: 0.30, munition: 0.32, monnaie: 0.46, materiau: 0.16, sac: 0.14, objet: 0.24, pose: 0.14 }, rnd = (a, b) => a + (b - a) * Math.random(), qa = new THREE.Quaternion(), va = new THREE.Vector3();

const UP = new THREE.Vector3(0, 1, 0), Zx = new THREE.Vector3(0, 0, 1), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), COL = {}; for (const k in RARITY) { const h = RARITY[k].c; COL[k] = [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2); }
const CAP = 96;
const Q2Axis = new THREE.Vector3();
export class Ground {
  constructor(world, scene) {
    this.w = world; this.items = new Map(); this.n = 0; this.air = new Set(); this.scene = scene;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); this.ib = new THREE.InstancedInterleavedBuffer(new Float32Array(CAP * 8), 8).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(this.ib, 4, 0)); g.setAttribute('iC', new THREE.InterleavedBufferAttribute(this.ib, 4, 4)); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    // halo : disque doux au sol et fine colonne de lumière
    this.mat = mat(world.q, world.pipe.S, {}, /* glsl */`
${COMMON}
in vec3 position; in vec4 iA,iC; out vec3 vQ; out vec4 vC; void main(){ vec3 p=iA.xyz; float d=distance(p,uCam); vC=iC; vC.a*=smoothstep(46.,30.,d); vQ=position; if(position.z<.5){ p+=vec3(position.x*.42,.018+d*.0012,position.y*.42); } else { vec3 r=normalize(vec3(uCam.z-p.z,0.,p.x-uCam.x)); float h=iA.w; p+=r*position.x*(.055+d*.0022)+vec3(0.,(position.y*.5+.5)*h,0.); } gl_Position=uVP*vec4(p,1.); }`, /* glsl */`
${COMMON}
${LIGHT}
${OUT}
uniform float uGlow; in vec3 vQ; in vec4 vC; void main(){ float a; if(vQ.z<.5){ float r=length(vQ.xy); a=smoothstep(1.,.15,r)*.34+smoothstep(.16,.0,abs(r-.74))*.42*(.8+.2*sin(uTime*2.6)); } else { float y=vQ.y*.5+.5; a=pow(1.-abs(vQ.x),1.6)*pow(1.-y,1.35)*.62; } a*=vC.a; if(a<.004) discard; vec3 l=vC.rgb*(ambient(vec3(0.,1.,0.))*1.2+uSunCol*.55)+vC.rgb*uGlow*.10; oCol=vec4(l*a,a*.82); }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 3000; scene.add(this.mesh);
  }
  // pose de l'objet au repos
  rest(d) { const m = this.w.models['it_' + d.it[0]]; if (d.stick) { d.q.copy(d.stick); return 0; } d.q.setFromAxisAngle(UP, d.r); if (m?.gun) d.q.multiply(Q2.setFromAxisAngle(Zx, Math.PI / 2)); return m?.gun ? 0.03 : 0.004; }
  add(x, y, z, it, o = {}) {
    const id = 'g' + (++this.n), d = { id, x, y, z, it, r: o.r ?? (x * 7.3 + z * 3.1) % 6.283, q: new THREE.Quaternion(), stick: o.stick || null, fly: null, t: 0, gl: o.from ? 0 : 1 }; d.lift = this.rest(d);
    if (o.from) { // vitesse de départ : il monte à « h » au-dessus du plus haut des deux points et retombe à l'endroit voulu
      const [fx, fy, fz] = o.from, h = (o.h ?? 0.6) + 0.05, top = Math.max(fy, y) + h, vy = Math.sqrt(2 * GRAV * (top - fy)), T = vy / GRAV + Math.sqrt(2 * (top - y) / GRAV), k = 0.90 / T, sp = o.spin ?? 1; d.fly = { k: 'out', t: -(o.delay || 0), x: fx, y: fy, z: fz, vx: (x - fx) * k, vy, vz: (z - fz) * k, w: new THREE.Vector3(rnd(-7, 7) * sp, rnd(-5, 5) * sp, rnd(-7, 7) * sp), q: qa.setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6))).clone(), n: 0, sc: 0, gy: y }; this.air.add(d); }
    this.items.set(id, d); this.show(d); if (this.items.size > 90) { let old = null, bw = 1e9; for (const e of this.items.values()) { if (e.fly || e.it[0] === it[0]) continue; const v = worth(e.it[0]) - e.t * 0.05; if (v < bw) { bw = v; old = e; } } if (old && worth(old.it[0]) < 40) this.remove(old); } return d;
  }
  remove(d) { const t = 'it_' + d.it[0]; if (this.w.types[t]) this.w.types[t].remove(d.id); this.items.delete(d.id); this.air.delete(d); this.w.changed = true; }
  clear() { for (const d of [...this.items.values()]) this.remove(d); }
  show(d, s = 1) { const t = this.w.types['it_' + d.it[0]]; if (!t) return; const f = d.fly, a = d.arr || (d.arr = new Float32Array(8)); let x = d.x, y = d.y + d.lift, z = d.z; Q.copy(d.q); if (f) { x = f.x; y = f.y; z = f.z; if (f.q) Q.copy(f.q); s *= f.sc ?? 1; } a[0] = x; a[1] = y; a[2] = z; a[3] = s; a[4] = Q.x; a[5] = Q.y; a[6] = Q.z; a[7] = Q.w; t.set(d.id, a, x, z); this.w.changed = true; }
  // un coffre s'ouvre : le contenu jaillit en éventail, le plus précieux au milieu et en dernier
  burst(c, L, yaw) {
    const M = this.w.colliders, n = L.length, out = [], S = L.slice().sort((a, b) => worth(b[0]) - worth(a[0])), spot = []; S.forEach((it, i) => { const row = i < Math.ceil(n * 0.55) ? 0 : 1, m = row ? n - Math.ceil(n * 0.55) : Math.ceil(n * 0.55), q = row ? i - Math.ceil(n * 0.55) : i, side = (q % 2 ? 1 : -1) * Math.ceil(q / 2) + (m % 2 ? 0 : 0.5), a = yaw + side * (row ? 0.44 : 0.52) + (row ? 0.2 : 0) + rnd(-0.05, 0.05), r = (row ? 1.52 : 1.06) + rnd(-0.06, 0.08); spot.push([it, a, r]); });
    spot.reverse().forEach(([it, a, r], i) => { let x = c.x + Math.cos(a) * r, z = c.z - Math.sin(a) * r, y = M.ground(x, z, c.y + 0.5, 0.35, 0); const p = { x, z }; if (M.push(p, 0.16, c.y + 0.05, c.y + 0.5, 0.05)) { x = p.x; z = p.z; y = M.ground(x, z, c.y + 0.5, 0.35, 0); } if (y < c.y - 1.2) { x = c.x + Math.cos(a) * 0.72; z = c.z - Math.sin(a) * 0.72; y = M.ground(x, z, c.y + 0.5, 0.35, 0); } out.push(this.add(x, y, z, it, { from: [c.x + rnd(-0.08, 0.08), c.y + 0.36, c.z + rnd(-0.08, 0.08)], delay: 0.30 + i * 0.065, h: 0.55 + rnd(0, 0.30) + 0.10 * (i % 3) })); }); return out;
  }
  // les objets à portée, du plus important au moins important
  around(x, y, z, r) { const L = []; for (const d of this.items.values()) { if (d.fly || AUTO.has(ITEMS[d.it[0]].kind)) continue; const q = Math.hypot(d.x - x, d.z - z); if (q < r && Math.abs(d.y - y) < 1.7) L.push([worth(d.it[0]) - q * 0.6, d]); } return L.sort((a, b) => b[0] - a[0]).map(q => q[1]); }
  // s'élance vers le joueur ; done(d) à l'arrivée
  pull(d, delay, done, to = null) { const f = d.fly, x = f?.x ?? d.x, y = f ? f.y : d.y + d.lift, z = f?.z ?? d.z; d.fly = { k: 'in', t: -delay, T: 0, x0: x, y0: y, z0: z, x, y, z, q: f?.q || d.q.clone(), sd: Math.random() < 0.5 ? 1 : -1, w: rnd(4, 8), done, to, sc: 1 }; this.air.add(d); }
  toss(d, dt) {
    const f = d.fly, C = this.w.colliders, kind = ITEMS[d.it[0]].kind; f.t += dt; if (f.t < 0) { f.sc = 0; this.show(d); return; } f.sc = smooth(0, 0.10, f.t); const m = Math.max(1, Math.ceil(dt / 0.009)), h = dt / m; let sleep = false;
    if (f.y < f.gy + 0.8 || f.n) { const p = this.pp || (this.pp = { x: 0, z: 0 }); p.x = f.x; p.z = f.z; if (C.push(p, 0.07, f.y - 0.02, f.y + 0.1, 0.05)) { f.x = p.x; f.z = p.z; f.vx *= 0.4; f.vz *= 0.4; } f.gy = C.ground(f.x, f.z, f.y + 0.2, 0.25, 0); }
    for (let i = 0; i < m; i++) {
      f.vy -= GRAV * h; f.x += f.vx * h; f.y += f.vy * h; f.z += f.vz * h; const g = f.gy + d.lift + 0.012; const w = f.w, l = w.length(); if (l > 1e-3) f.q.premultiply(qa.setFromAxisAngle(va.copy(w).divideScalar(l), l * h));
      if (f.y <= g && f.vy <= 0) {
        f.y = g; const v = -f.vy, e = BOUNCE[kind] ?? 0.24; if (v > 1.1 && f.n < 3) { f.vy = v * e * (f.n ? 0.8 : 1); f.vx *= 0.62; f.vz *= 0.62; w.multiplyScalar(0.55); if (!f.n) this.onLand?.(d, v, f.x, f.gy, f.z); else this.onTap?.(d, v); f.n++; } else { f.vy = 0; f.n = Math.max(f.n, 1); w.multiplyScalar(Math.exp(-22 * h)); const s = Math.hypot(f.vx, f.vz), q = s > 1e-3 ? Math.max(0, s - 5.5 * h) / s : 0; f.vx *= q; f.vz *= q; f.q.slerp(d.q, 1 - Math.exp(-15 * h)); sleep = s < 0.06 && f.q.angleTo(d.q) < 0.02; }
      } else if (f.n) f.q.slerp(d.q, 1 - Math.exp(-4 * h));
    }
    // deux objets ne restent pas l'un dans l'autre
    if (f.n) for (const e of this.items.values()) { if (e === d || (e.fly && e.fly.k === 'in')) continue; const X = f.x - (e.fly ? e.fly.x : e.x), Z = f.z - (e.fly ? e.fly.z : e.z), D = Math.hypot(X, Z); if (D < 0.24 && D > 1e-3) { f.vx += X / D * 5 * dt; f.vz += Z / D * 5 * dt; if (sleep && f.t < 2.6) sleep = false; } }
    d.gl = Math.min(1, d.gl + (f.n ? dt * 2.6 : 0)); if (sleep || f.t > 4) { d.x = f.x; d.z = f.z; d.y = f.gy; d.fly = null; this.air.delete(d); } this.show(d);
  }
  dash(d, dt, p) {
    const f = d.fly; f.t += dt; if (f.t < 0) { this.show(d); return; } const tx = f.to ? f.to.x : p.x, ty = f.to ? f.to.y : p.y + 1.12, tz = f.to ? f.to.z : p.z, D = Math.hypot(tx - f.x0, tz - f.z0); if (!f.T) f.T = 0.27 + 0.045 * Math.min(6, D); const u = Math.min(1, f.t / f.T), e = u * u * (2.2 - 1.2 * u), a = 1 - e, nx = D > 0.01 ? -(tz - f.z0) / D : 1, nz = D > 0.01 ? (tx - f.x0) / D : 0, cx = lerp(f.x0, tx, 0.35) + nx * f.sd * 0.28, cy = Math.max(f.y0, ty) + 0.18, cz = lerp(f.z0, tz, 0.35) + nz * f.sd * 0.28;
    f.x = a * a * f.x0 + 2 * a * e * cx + e * e * tx; f.y = a * a * f.y0 + 2 * a * e * cy + e * e * ty; f.z = a * a * f.z0 + 2 * a * e * cz + e * e * tz; f.sc = 1 - 0.72 * smooth(0.62, 1, u); f.q.premultiply(qa.setFromAxisAngle(va.set(nz, 0.6, nx).normalize(), f.w * u * dt * 2.4)); d.gl = Math.max(0, d.gl - dt * 9); this.onTrail?.(d, f, u); this.show(d); if (u >= 1) { this.remove(d); f.done(d); }
  }
  update(dt, p, day) {
    for (const d of this.air) { if (!d.fly) this.air.delete(d); else if (d.fly.k === 'out') this.toss(d, dt); else this.dash(d, dt, p); }
    const A = this.ib.array; let n = 0; for (const d of this.items.values()) { d.t += dt; if (n >= CAP) break; const k = ITEMS[d.it[0]]; if (d.stick) continue; if (!d.fly && d.gl < 1) d.gl = Math.min(1, d.gl + dt * 2.6); const al = d.gl; if (al <= 0.01) continue; const f = d.fly, c = COL[k.r], o = n++ * 8, au = AUTO.has(k.kind), gr = 1 + 0.55 * Math.sin(Math.PI * Math.min(1, al * 1.25)) * (1 - al); A[o] = f ? f.x : d.x; A[o + 1] = f ? f.gy ?? d.y : d.y; A[o + 2] = f ? f.z : d.z; A[o + 3] = (au ? 0.26 : { commun: 0.50, peu: 0.62, rare: 0.80, epique: 1.05, legende: 1.45 }[k.r]) * al * gr; A[o + 4] = c[0]; A[o + 5] = c[1]; A[o + 6] = c[2]; A[o + 7] = al * (au ? 0.5 : 1) * (1 + 0.9 * (1 - al)); } const g = this.mesh.geometry; g.instanceCount = n; this.mesh.visible = n > 0; if (n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * 8); this.ib.needsUpdate = true; } void day;
  }
  save() { const r = v => Math.round(v * 100) / 100; return [...this.items.values()].filter(d => !(d.fly?.k === 'in')).slice(-80).map(d => [r(d.fly ? d.fly.x : d.x), r(d.fly ? d.fly.gy : d.y), r(d.fly ? d.fly.z : d.z), d.it]); }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); }
}

