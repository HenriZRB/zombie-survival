// Traces de pneus : un ruban sombre par roue, posé sur le sol, qui s'efface avec le temps.
import * as THREE from 'three';
import { mat, COMMON, LIGHT, OUT } from './shared.js';

const BLEND = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
export class Skids {
  constructor(q, S, scene) {
    this.N = q.detail ? 900 : 360; this.i = 0; this.scene = scene; const N = this.N, g = new THREE.BufferGeometry(); this.P = new Float32Array(N * 12); this.K = new Float32Array(N * 12); const ix = new Uint16Array(N * 6); for (let i = 0; i < N; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    this.aP = new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage); this.aK = new THREE.BufferAttribute(this.K, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.aP); g.setAttribute('aK', this.aK); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.uT = { value: 0 };
    this.mat = mat(q, S, { uNow: this.uT }, /* glsl */`
${COMMON}
in vec3 position,aK; out vec3 vK,vP; void main(){ vec3 p=position; float d=distance(p,uCam); p.y+=.006+d*.0014; vK=aK; vP=p; gl_Position=uVP*vec4(p,1.); }`, /* glsl */`
${COMMON}
${LIGHT}
${OUT}
uniform float uNow; in vec3 vK,vP;
void main(){ float x=vK.x, n=texture(uNoise,vP.xz*.9).x, m=texture(uNoise,vP.xz*3.1).y; float tr=.55+.45*smoothstep(.10,.30,abs(fract((x*.5+.5)*3.)-.5)); float a=vK.y*smoothstep(1.,.72,abs(x))*tr*(.55+.75*n)*smoothstep(90.,30.,uNow-vK.z); a*=.86+.3*(m-.5); if(a<.02) discard; vec3 N=vec3(0.,1.,0.), li=ambient(N)*indoor(vP)+uSunCol*sat(uSunDir.y)*sunShadow(vP,N,gl_FragCoord.xy,1.)*terrainShadow(vP); vec3 c=vec3(.017,.016,.015)*li; oCol=vec4(mix(c*a,fogged(c,vP)*a,.9),a); }`, BLEND);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 99; this.mesh.visible = false; scene.add(this.mesh); this.n = 0; g.setDrawRange(0, 0);
  }
  // tronçon entre deux points ; l'état t garde le bord précédent, pour un ruban sans trou
  add(t, x, y, z, w, a) {
    const o = this.o || (this.o = [0, 0, 0, 0, 0, 0]); if (t.on) { const dx = x - t.x, dz = z - t.z, l = Math.hypot(dx, dz); if (l < 0.16) return; if (l > 2.4) { t.on = false; } else { const nx = -dz / l * w, nz = dx / l * w; o[0] = x + nx; o[1] = y; o[2] = z + nz; o[3] = x - nx; o[4] = y; o[5] = z - nz; const k = this.i * 12, P = this.P, K = this.K, T = this.uT.value; if (!t.e) t.e = [t.x + nx, t.y, t.z + nz, t.x - nx, t.y, t.z - nz]; P.set(t.e, k); P.set(o, k + 6); K.set([-1, t.a, T, 1, t.a, T, -1, a, T, 1, a, T], k); t.e = o.slice(); t.a = a; this.i = (this.i + 1) % this.N; this.n = Math.min(this.N, this.n + 1); this.mesh.geometry.setDrawRange(0, this.n * 6); this.mesh.visible = true; this.aP.needsUpdate = this.aK.needsUpdate = true; } } if (!t.on) { t.on = true; t.e = null; t.a = 0; } t.x = x; t.y = y; t.z = z;
  }
  clear() { this.n = this.i = 0; this.mesh.geometry.setDrawRange(0, 0); this.mesh.visible = false; }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); }
}
