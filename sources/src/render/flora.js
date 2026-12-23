// Matériaux de la végétation : arbres et plantes proches, ombres, et images d'arbres pour le lointain.
import * as THREE from 'three';
import { mat, COMMON, LIGHT, OUT } from './shared.js';
import { HEAD } from './glsl.js';

export const INST = /* glsl */`in vec4 iA, iQ; vec3 qrot(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }\n`;
export const FADE_VS = /* glsl */`uniform vec4 uLod; out float vFade; void lodFade(vec3 b){ float d=distance(b.xz,uCam.xz); float o=1.-smoothstep(uLod.z,uLod.w,d); vFade=uLod.y>0.?(o<1.?o:1.+smoothstep(uLod.x,uLod.y,d)):o; }\n`;
// fondu par tramage : 0..1 = disparaît, 1..2 = apparaît
export const FADE_FS = /* glsl */`in float vFade; void fade(){ float n=ign(gl_FragCoord.xy); if(vFade<1.){ if(n>=vFade) discard; } else if(vFade<2.&&vFade>1.0001){ if(n<2.-vFade) discard; } }\n`;

const WIND = /* glsl */`uniform vec4 uKind; // hauteur, souplesse, 0, 0
vec3 windy(vec3 p, vec3 n, vec4 w, vec3 b, float s){ float g=gust(b.xz); float ph=fract(sin(dot(b.xz,vec2(12.9,78.2)))*437.5)*6.283; float h=sat(p.y/(uKind.x*s)); vec3 d=vec3(uWind.x,0.,uWind.y); float t=uWind.w;
  vec3 o=d*(g*.55+.30*sin(t*.85+ph)*(.25+g))*h*h*uKind.y; float t2=t*1.7+w.y*6.283+ph; o+=(d*.55*sin(t2)+vec3(0.,.55*sin(t2*1.31+1.),0.)+d*g*.55)*w.x*(.045+.105*g); o+=n*sin(t*(5.+3.*w.y)+w.y*47.+dot(p,vec3(2.1,1.3,1.7)))*w.z*(.010+.032*g); return o; }
`;

const VS = /* glsl */`
${COMMON}
${INST}
${FADE_VS}
${WIND}
in vec3 position; in vec4 normal; in vec3 uv; in vec4 wind; out vec3 vP, vN; out vec3 vUv; out vec4 vM;
void main(){ vec3 p=position*iA.w; vec3 n=qrot(iQ,normal.xyz); p=qrot(iQ,p); 
#ifdef PUSH
  { vec3 r=iA.xyz+p-uPlayer.xyz; float d=length(r.xz); float k=smoothstep(uPlayer.w,.1,d)*step(abs(r.y-.4),1.6); p.xz+=normalize(r.xz+1e-4)*k*.38*sat(position.y*1.6); p.y-=k*.35*sat(position.y); }
#endif
  vP=iA.xyz+p+windy(p,n,wind,iA.xyz,iA.w); vN=n; vUv=uv; vec4 t1=textureLod(uT1,map2Uv(iA.xz),0.); float hu=fract(sin(dot(iA.xz,vec2(39.3,11.1)))*4751.3); vM=vec4(wind.w,hu,t1.r,position.y*iA.w); lodFade(iA.xyz); gl_Position=uVP*vec4(vP,1.); }`;

const ALPHA = /* glsl */`uniform sampler2DArray uFloraA,uFloraB; uniform float uFs;
float cut(float a, vec2 uv){ vec2 k=uv*uFs; float l=.5*log2(max(dot(dFdx(k),dFdx(k)),dot(dFdy(k),dFdy(k)))+1e-6); return a*(1.+max(0.,l)*.22); }\n`;

const FS = /* glsl */`
${COMMON}
${LIGHT}
${OUT}
${ALPHA}
${FADE_FS}
in vec3 vP, vN; in vec3 vUv; in vec4 vM;
void main(){ fade(); bool leaf=vUv.z<9.5; vec4 a=texture(uFloraA,vUv); if(leaf&&cut(a.a,vUv.xy)<.46) discard; vec4 b=texture(uFloraB,vUv); vec3 N=normalize(vN), V=uCam-vP; float dist=length(V); V/=dist; if(leaf){ vec3 ax=uPlayer.xyz+vec3(0.,1.25,0.)-uCam; float L=length(ax), k=smoothstep(.55,2.1,dist), t=dot(-V*dist,ax)/max(L,.01); if(L<9.&&t<L-.25) k=min(k,smoothstep(.30,1.05,length(-V*dist-ax*(t/L)))); if(k<.99&&ign(gl_FragCoord.xy+3.7)>=k) discard; } vec3 c=a.rgb*a.rgb;
#ifdef NMAP
  { vec3 dp1=dFdx(vP), dp2=dFdy(vP); vec2 u1=dFdx(vUv.xy), u2=dFdy(vUv.xy); vec3 p2=cross(dp2,N), p1=cross(N,dp1); vec3 T=p2*u1.x+p1*u2.x, B=p2*u1.y+p1*u2.y; float im=inversesqrt(max(dot(T,T),dot(B,B))+1e-20); vec2 q=(b.xy*2.-1.)*(leaf?.8:1.25); N=normalize(N+(T*q.x+B*q.y)*im); }
#endif
  float ao=vM.x*mix(1.,b.w,.75); Surf s; float trans=0., rough;
  if(leaf){ vec3 y=vec3(1.10,1.0,.80), g=vec3(.92,1.0,.98); c*=mix(g,y,vM.y)*(.86+.28*fract(vM.y*7.3)); c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.05,1.02,.9),.12); trans=b.z; rough=.56; }
  else { rough=b.z; float north=smoothstep(.15,.9,-N.z), low=smoothstep(2.6,.1,vM.w), mo=smoothstep(.42,.66,texture(uNoise,vP.xy*.35+vP.zz*.21).x+.22*north*low+.25*smoothstep(.45,.0,vM.w)-.06)*(.25+.75*max(north*.9,smoothstep(.5,.0,vM.w)))*step(vUv.z,14.5)*(.35+.65*vM.z)*low; c=mix(c,vec3(.105,.125,.045)*(.7+.6*b.w),mo*.85); ao*=mix(.55,1.,smoothstep(-.05,.55,vM.w)); }
  ao*=mix(1.,.70,vM.z*smoothstep(7.,0.,vM.w)); float fs=mix(1.,.40,smoothstep(.3,.8,vM.z)*smoothstep(9.,2.,vM.w));
  float sh=sunShadow(vP,normalize(vN),gl_FragCoord.xy,fs)*terrainShadow(vP)*cloudShadow(vP); sh*=mix(.45,1.,smoothstep(.25,.85,vM.x));
  s=Surf(c,N,rough,0.,ao,trans*1.1); vec3 o=shade(vP,V,s,sh); oCol=vec4(fogged(o,vP),0.); }`;

const DVS = /* glsl */`
${COMMON}
${INST}
${WIND}
in vec3 position; in vec4 normal; in vec3 uv; in vec4 wind; out vec3 vUv; void main(){ vec3 p=qrot(iQ,position*iA.w); vec3 n=qrot(iQ,normal.xyz); vUv=uv; gl_Position=uVP*vec4(iA.xyz+p+windy(p,n,wind,iA.xyz,iA.w),1.); }`;
const DFS = /* glsl */`${ALPHA} in vec3 vUv; layout(location=0) out vec4 o; void main(){ if(vUv.z<9.5&&cut(texture(uFloraA,vUv).a,vUv.xy)<.42) discard; o=vec4(1.); }`;

export function floraMaterial(q, S, kind, lod, opts = {}) {
  return mat(q, S, { uKind: { value: kind }, uLod: { value: lod }, uFs: { value: q.floraSize } }, VS, FS, { side: THREE.DoubleSide, defs: { NMAP: true, PUSH: !!opts.push } });
}
export function floraShadow(q, S, kind) { return mat(q, S, { uKind: { value: kind }, uFs: { value: q.floraSize } }, DVS, DFS, { side: THREE.DoubleSide }); }

// ---------------------------------------------------------------- images d'arbres
const VIEWS = 8;
export class Impostors {
  constructor(renderer, q, S, trees) {
    this.r = renderer; const n = trees.length * VIEWS, cs = q.impostor, cols = this.cols = Math.ceil(Math.sqrt(n)), rows = this.rows = Math.ceil(n / cols);
    this.rt = new THREE.WebGLRenderTarget(cols * cs, rows * cs, { count: 2, type: THREE.UnsignedByteType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
    for (const t of this.rt.textures) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; }
    this.dim = trees.map(t => new THREE.Vector4(Math.max(t.H * 1.06, t.R * 2.1), t.H, 0, 0));
    this.S = S; this.q = q; this.trees = trees;
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.uni = { uAt: { value: this.rt.textures[0] }, uAn: { value: this.rt.textures[1] }, uGrid: { value: new THREE.Vector2(cols, rows) }, uDim: { value: this.dim } };
    const n18 = trees.length;
    const VSI = /* glsl */`
${COMMON}
${FADE_VS}
in vec3 position; in vec4 iA, iB; uniform vec2 uGrid; uniform vec4 uDim[${n18}]; out vec4 vUvs; out vec3 vP; out vec4 vM; out vec3 vR; out vec2 vC;
void main(){ int v=int(iB.z+.5); vec3 to=uCam-iA.xyz; float an=atan(to.x,to.z); vec2 f=normalize(to.xz); vec3 r=vec3(f.y,0.,-f.x); float D=uDim[v].x*iA.w; vec3 p=r*position.x*D+vec3(0.,(position.y*1.03-.03)*D,0.); float g=gust(iA.xz); p.xz+=uWind.xy*g*.35*pow(sat(p.y/uDim[v].y),2.); vP=iA.xyz+p; float a=(an-iB.x)/6.2831853*${VIEWS}.; a=mod(a,${VIEWS}.); float i0=floor(a); float fr=a-i0; int c0=v*${VIEWS}+int(i0), c1=v*${VIEWS}+int(mod(i0+1.,${VIEWS}.)); int W=int(uGrid.x); vec2 uv=vec2(position.x+.5,position.y); vUvs=vec4((vec2(c0%W,c0/W)+uv)/uGrid,(vec2(c1%W,c1/W)+uv)/uGrid); vM=vec4(fr,iB.y,textureLod(uT1,map2Uv(iA.xz),0.).r,p.y); vR=vec3(cos(iB.x),sin(iB.x),0.); vC=uv; lodFade(iA.xyz); gl_Position=uVP*vec4(vP,1.); if(uLod.y>0.&&distance(iA.xz,uCam.xz)<uLod.x-1.) gl_Position=vec4(2.,2.,2.,1.); }`;
    const FSI = /* glsl */`
${COMMON}
${LIGHT}
${OUT}
${FADE_FS}
uniform sampler2D uAt,uAn; in vec4 vUvs; in vec3 vP; in vec4 vM; in vec3 vR; in vec2 vC;
void main(){ fade(); float n=ign(gl_FragCoord.xy+17.3); vec2 dx=dFdx(vUvs.xy), dy=dFdy(vUvs.xy); vec2 u=n<smoothstep(.2,.8,vM.x)?vUvs.zw:vUvs.xy; vec4 a=textureGrad(uAt,u,dx,dy); float l=.5*log2(max(dot(dx,dx),dot(dy,dy))*pow(float(textureSize(uAt,0).x),2.)+1e-6); { vec2 e=abs(vC-.5); float w=.5-1.1*exp2(max(l,0.))/CSZ; if(e.x>w||e.y>w) discard; } if(a.a*(1.+max(0.,l)*.16)<.40) discard; vec4 b=textureGrad(uAn,u,dx,dy); vec3 o=b.xyz*2.-1.; vec3 N=normalize(vec3(vR.x*o.x+vR.y*o.z,o.y,-vR.y*o.x+vR.x*o.z)); vec3 V=normalize(uCam-vP); vec3 c=a.rgb*a.rgb; vec3 y=vec3(1.10,1.0,.80), g=vec3(.92,1.0,.98); c*=mix(g,y,vM.y)*(.86+.28*fract(vM.y*7.3)); float ao=b.w; ao*=mix(1.,.62,vM.z*smoothstep(8.,1.,vM.w)); float sh=terrainShadow(vP)*cloudShadow(vP)*mix(.40,1.,smoothstep(.25,.85,ao)); sh*=mix(1.,.45,vM.z*smoothstep(8.,2.,vM.w)); Surf s=Surf(c,N,.62,0.,ao,.62); vec3 k=shade(vP,V,s,sh); oCol=vec4(fogged(k,vP),0.); }`;
    this.mat = l => mat(q, S, { ...this.uni, uLod: { value: l } }, VSI, FSI, { defs: { CSZ: cs.toFixed(1) } });
  }
  bake() {
    const r = this.r, S = this.S, prev = r.getRenderTarget(), cs = this.q.impostor, scene = new THREE.Scene(); scene.matrixWorldAutoUpdate = false;
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uM: { value: new THREE.Matrix4() }, uFloraA: S.uFloraA, uFloraB: S.uFloraB, uFs: { value: this.q.floraSize } }, vertexShader: HEAD + /* glsl */`uniform mat4 uM; in vec3 position; in vec4 normal; in vec3 uv; in vec4 wind; out vec3 vN,vUv; out float vAo; void main(){ vN=normal.xyz; vUv=uv; vAo=wind.w; gl_Position=uM*vec4(position,1.); }`, fragmentShader: HEAD + /* glsl */`uniform sampler2DArray uFloraA,uFloraB; in vec3 vN,vUv; in float vAo; layout(location=0) out vec4 a; layout(location=1) out vec4 b; void main(){ vec4 t=texture(uFloraA,vUv); if(vUv.z<9.5&&t.a<.42) discard; vec4 k=texture(uFloraB,vUv); a=vec4(t.rgb,1.); b=vec4(normalize(vN)*.5+.5,vAo*mix(1.,k.w,.7)); }` });
    r.setRenderTarget(this.rt); this.rt.scissorTest = false; r.setClearColor(0x000000, 0); r.clear();
    const cam = new THREE.OrthographicCamera(), mesh = new THREE.Mesh(undefined, m); mesh.frustumCulled = false; scene.add(mesh);
    const mean = { chene: 0x565c36, bouleau: 0x6b6f41, pin: 0x434d33, sapin: 0x303b26, saule: 0x71764b, mort: 0x86807a };
    this.trees.forEach((t, i) => {
      const D = this.dim[i].x; cam.left = -D / 2; cam.right = D / 2; cam.bottom = -0.03 * D; cam.top = D * 1.0; cam.near = 0; cam.far = D * 4; cam.updateProjectionMatrix();
      for (let v = 0; v < VIEWS; v++) {
        const c = i * VIEWS + v, x = (c % this.cols) * cs, y = Math.floor(c / this.cols) * cs, a = v / VIEWS * Math.PI * 2;
        cam.position.set(Math.sin(a) * D * 2, 0, Math.cos(a) * D * 2); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
        this.rt.viewport.set(x, y, cs, cs); this.rt.scissor.set(x, y, cs, cs); this.rt.scissorTest = true; r.setRenderTarget(this.rt); { const gl = r.getContext(), k = mean[t.sp]; r.clear(false, true, false); r.state.buffers.color.setMask(true); gl.clearBufferfv(gl.COLOR, 0, [(k >> 16) / 255, ((k >> 8) & 255) / 255, (k & 255) / 255, 0]); gl.clearBufferfv(gl.COLOR, 1, [0.5, 0.9, 0.5, 0.75]); }
        m.uniforms.uM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); mesh.geometry = t.lods[0]; r.render(scene, cam);
      }
    });
    this.rt.scissorTest = false; this.rt.viewport.set(0, 0, this.rt.width, this.rt.height); r.setClearColor(0, 0); r.setRenderTarget(prev); m.dispose();
  }
  dispose() { this.rt.dispose(); this.geo.dispose(); }
}
