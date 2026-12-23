// Rayons de soleil simplifiés pour téléphone : plans dégradés alignés sur le soleil, entre les arbres.
import * as THREE from 'three';
import { mat, COMMON, LIGHT, OUT } from './shared.js';
import { HASH } from './glsl.js';

const N = 7;
export class Shafts {
  constructor(q, S, scene) {
    const VS = /* glsl */`
${COMMON}
${LIGHT}
${HASH}
in vec3 position; out vec3 vQ; out vec4 vC;
void main(){ const float C=11.; ivec2 id=ivec2(gl_InstanceID%${N},gl_InstanceID/${N})-${(N - 1) / 2}; ivec2 ce=ivec2(floor(uCam.xz/C+.5))+id; vec3 h=hash3(ce,61), h2=hash3(ce,62); vec2 xz=(vec2(ce)+.15+.7*h.xy)*C; float d=distance(xz,uCam.xz); float f=textureLod(uT1,map2Uv(xz),0.).r; float low=smoothstep(.06,.16,uSunDir.y)*smoothstep(.93,.60,uSunDir.y);
  vec3 ax=normalize(uSunDir+vec3(0.,.35,0.)); float gy=groundH(xz); vec3 b=vec3(xz.x,gy-.6,xz.y); float L=11.+5.*h.z; vec3 P=b+ax*L*position.y; vec3 V=P-uCam; vec3 sd=normalize(cross(ax,V)); float w=(.45+1.25*h2.x)*(1.+.35*position.y); P+=sd*position.x*w; float dist=length(P-uCam);
  float a=smoothstep(.34,.72,f)*step(.38,h2.y)*low*smoothstep(33.,24.,d)*smoothstep(3.2,8.,dist)*cloudShadow(b)*terrainShadow(b+vec3(0.,6.,0.)); a*=.55+.45*sin(uTime*.23+h.x*40.); float g=dot(normalize(P-uCam),uSunDir); float ph=.10+.55*pow(sat(g*.5+.5),4.)+.9*pow(sat(g),12.); vC=vec4(uSunCol*ph*(.030+uFog.y*9.),a); vQ=vec3(position.x,position.y,h2.z*17.); gl_Position=a>.004?uVP*vec4(P,1.):vec4(2.,2.,2.,1.); }`;
    const FS = /* glsl */`
${COMMON}
${OUT}
in vec3 vQ; in vec4 vC; void main(){ float x=vQ.x; float e=1.-x*x; e*=e; float n=texture(uNoise,vec2(x*.13+vQ.z,uTime*.006+vQ.z*.3)).x; float y=smoothstep(0.,.22,vQ.y)*smoothstep(1.,.45,vQ.y); oCol=vec4(vC.rgb*vC.a*e*y*(.45+1.1*n),0.); }`;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 0.5, 0, -1, 0.5, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5]); g.instanceCount = N * N; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.mat = mat(q, S, {}, VS, FS, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 3000; this.scene = scene; scene.add(this.mesh);
  }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); }
}
