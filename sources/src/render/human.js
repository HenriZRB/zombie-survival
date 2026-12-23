// Matière des corps réalistes : image cuite (peau, habits, sang), relief, plaies fraîches là où les balles ont touché, coulures qui descendent.
import * as THREE from 'three';
import { mat, COMMON, LIGHT, OUT } from './shared.js';

export const WOUNDS = 8;
const BONE = /* glsl */`in vec4 skinIndex, skinWeight; uniform sampler2D uBones; uniform vec3 uRoot; mat4 bone(float i){ int k=int(i)*4; return mat4(texelFetch(uBones,ivec2(k,0),0),texelFetch(uBones,ivec2(k+1,0),0),texelFetch(uBones,ivec2(k+2,0),0),texelFetch(uBones,ivec2(k+3,0),0)); }`;
const VS = /* glsl */`
${COMMON}
${BONE}
in vec4 position, normal; in vec2 uv; out vec3 vP,vN,vO; out vec2 vU; out float vG; flat out float vS;
void main(){ vO=position.xyz/16384.; vU=uv; vS=floor(normal.w*127./8.+.5); mat4 ma=bone(skinIndex.x), mb=bone(skinIndex.y), mc=bone(skinIndex.z), md=bone(skinIndex.w); vG=dot(vec4(step(dot(ma[0].xyz,ma[0].xyz),1e-6),step(dot(mb[0].xyz,mb[0].xyz),1e-6),step(dot(mc[0].xyz,mc[0].xyz),1e-6),step(dot(md[0].xyz,md[0].xyz),1e-6)),skinWeight); mat4 sk=ma*skinWeight.x+mb*skinWeight.y+mc*skinWeight.z+md*skinWeight.w; vP=(sk*vec4(vO,1.)).xyz+uRoot; vN=mat3(sk)*normal.xyz; gl_Position=uVP*vec4(vP,1.); }`;
const FS = /* glsl */`
${COMMON}
${LIGHT}
${OUT}
uniform sampler2D uAlb,uAux; uniform vec3 uK[8]; uniform vec4 uWd[${WOUNDS}]; uniform float uWa[${WOUNDS}]; uniform float uDet, uWet;
in vec3 vP,vN,vO; in vec2 vU; in float vG; flat in float vS;
void main(){ vec4 a=texture(uAlb,vU); int sl=int(vS+.5); if(sl==1&&a.a<.42) discard; vec3 x=texture(uAux,vU).rgb; vec3 N=normalize(vN), V=uCam-vP; float dist=length(V); V/=dist; if(!gl_FrontFacing) N=-N; vec3 Ng=N;
  vec3 c=a.rgb*a.rgb; { float l0=dot(c,vec3(.3,.55,.15)); float rd=smoothstep(.55,.80,(c.r-c.b)/(c.r+.004)); c*=uK[sl]*mix(.70,.60,rd)*(.55+.45*smoothstep(.0,.30,l0)); } float rough=max(.08,x.b), hole=0., soak=0.;
  vec2 q=x.xy*2.-1.; vec3 dp1=dFdx(vP), dp2=dFdy(vP); vec2 u1=dFdx(vU), u2=dFdy(vU); vec3 p2=cross(dp2,N), p1=cross(N,dp1); vec3 T=p2*u1.x+p1*u2.x, B=p2*u1.y+p1*u2.y; float im=inversesqrt(max(dot(T,T),dot(B,B))+1e-20); float ns=mix(1.,.35,smoothstep(6.,26.,dist))*uDet; vec3 nb=(T*q.x-B*q.y)*im*ns;
  // plaies : trou, bord déchiré, tache qui s'étend, coulures vers le bas
  vec3 wn=vec3(0.); for(int i=0;i<${WOUNDS};i++){ vec4 w=uWd[i]; if(w.w<=0.) break; vec3 d=vO-w.xyz; float ag=uWa[i]; if(dot(d,d)>.16) continue; float n1=texture(uNoise,vO.xy*6.1+vO.z*4.3+float(i)*.37).x, n2=texture(uNoise,vO.zy*17.+vO.x*13.).y; float l=length(d), r=w.w;
    float h=smoothstep(r*.46,r*.30,l+(n2-.5)*r*.55); float s=smoothstep(r*(1.1+1.5*ag),r*.35,l+(n1-.5)*r*1.7+(n2-.5)*r*.5); float dn=-d.y, wd=r*(.42+.25*n1); float st=texture(uNoise,vec2((vO.x+vO.z)*13.+float(i)*.21,vO.y*.55)).x; float dr=smoothstep(wd,wd*.35,length(d.xz)*(.62+st*.95))*step(0.,dn)*smoothstep(r*(1.5+9.*ag*(.35+st)),r*.6,dn)*step(.01,ag); hole=max(hole,h); soak=max(soak,max(s,dr*.94)); wn+=normalize(d+1e-5)*smoothstep(r*.62,r*.40,l)*(1.-h)*.9; }
  float lum=dot(c,vec3(.3,.55,.15)); vec3 bl=mix(vec3(.068,.0038,.0029),vec3(.030,.0024,.0020),texture(uNoise,vO.xy*9.).y); c=mix(c,bl*(.72+1.1*min(lum,.5)),soak*.93); rough=mix(rough,.26,soak*.85); c=mix(c,vec3(.0165,.0016,.0014),hole); rough=mix(rough,.20,hole); nb*=1.-.55*soak; nb+=wn*.55*(1.-hole);
  // moignon : chair déchirée et os au milieu
  if(vG>.004){ float n1=texture(uNoise,vO.xy*7.3+vO.z*5.1).x, n2=texture(uNoise,vO.zy*21.+vO.x*17.).y; float g=smoothstep(.01,.14,vG+(n1-.5)*.12); vec3 fl=mix(vec3(.066,.0050,.0040),vec3(.019,.0015,.0013),n2); fl=mix(fl,vec3(.24,.185,.115),smoothstep(.80,.93,vG)*step(.35,n1)); c=mix(c,fl,g); rough=mix(rough,.22,g); nb=mix(nb,(vec3(n1,n2,texture(uNoise,vO.xz*13.).z)-.5)*1.1,g); }
  N=normalize(N+nb); float sh=sunShadow(vP,Ng,gl_FragCoord.xy,1.)*terrainShadow(vP)*cloudShadow(vP); float gh=vP.y-groundH(vP.xz); float ao=mix(.62,1.,smoothstep(0.,.55,gh));
  bool sk=sl==0; Surf s=Surf(c,N,clamp(rough-uWet*.3,.08,1.),0.,ao,sk?.07:0.); vec3 o=shade(vP,V,s,sh);
  if(sk) o+=c*vec3(.55,.16,.10)*pow(1.-max(dot(Ng,V),0.),3.)*(ambient(Ng)*.5+uSunCol*sh*.10)*ao; // lumière qui traverse le bord de la peau
  oCol=vec4(fogged(o,vP),1.); }`;
const DVS = /* glsl */`
uniform mat4 uVP;
${BONE}
in vec4 position; void main(){ mat4 sk=bone(skinIndex.x)*skinWeight.x+bone(skinIndex.y)*skinWeight.y+bone(skinIndex.z)*skinWeight.z+bone(skinIndex.w)*skinWeight.w; gl_Position=uVP*vec4((sk*vec4(position.xyz/16384.,1.)).xyz+uRoot,1.); }`;
export function humanMaterial(q, S, uniforms) { return mat(q, S, { uAlb: { value: null }, uAux: { value: null }, uK: { value: Array.from({ length: 8 }, () => new THREE.Vector3(1, 1, 1)) }, uWd: { value: Array.from({ length: WOUNDS }, () => new THREE.Vector4()) }, uWa: { value: new Array(WOUNDS).fill(0) }, uDet: { value: 1 }, uWet: { value: 0 }, ...uniforms }, VS, FS, { side: THREE.DoubleSide, defs: { SKIN: true } }); }
export function humanShadow(q, S, uniforms) { return mat(q, S, uniforms, DVS, 'layout(location=0) out vec4 o; void main(){ o=vec4(1.); }', { side: THREE.DoubleSide, defs: { SKIN: true } }); }
