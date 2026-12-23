// Valeurs et fonctions GLSL communes à toutes les surfaces : lumière, ombres, ciel, brume, vent.
import * as THREE from 'three';
import { HEAD, HASH, TILE_NOISE, FULL_VS } from './glsl.js';
import { LIB, FullQuad } from './library.js';
import { EXT } from '../data/map.js';

const V2 = () => new THREE.Vector2(), V3 = () => new THREE.Vector3(), V4 = () => new THREE.Vector4();

export function makeShared() {
  const u = v => ({ value: v });
  return {
    uVP: u(new THREE.Matrix4()), uCam: u(V3()), uTime: u(0), uRes: u(V2()),
    uSunDir: u(new THREE.Vector3(0, 1, 0)), uSunCol: u(V3()), uAmb: u(Array.from({ length: 6 }, V3)),
    uSky: u(null), uSkyP: u(V4()),                       // dérive xy (km), niveau max, nuit
    uCloudSh: u(null), uCloudP: u(V4()),                 // décalage xy, 1/taille, force
    uTerSh: u(null),                                     // altitude de l'ombre du relief
    uFog: u(V4()), uMist: u(V3()),                       // extinction, densité brume, 1/hauteur, altitude ; couleur
    uH: u(null), uHP: u(V4()),                           // relief : pas, N, 1/N
    uNm: u(null), uT1: u(null), uT2: u(null), uNoise: u(null),
    uLibA: u(null), uLibB: u(null), uLibM: u(LIB.map(m => new THREE.Vector4(1 / m[2], m[3], m[4], m[2]))),
    uFloraA: u(null), uFloraB: u(null), uSigns: u(null),
    uSh: u(null), uShM: u(Array.from({ length: 4 }, () => new THREE.Matrix4())), uShP: u(V4()), // taille texel, rayon, nb, bruit
    uShR: u(V4()), uShC: u(V3()), uShCas: u(0),          // rayons, centre, cascade en cours
    uWind: u(V4()),                                      // direction xz, force, temps
    uPlayer: u(V4()),                                    // position + rayon d'écrasement de l'herbe
    uJit: u(0), uGlow: u(3),
    uRmA: u(new THREE.Vector4(1e6, 1e6, 1, 0)), uRmB: u(new THREE.Vector4(1, 1, 0, 1)), // maison où l'on se trouve : centre et angle, demi-tailles et hauteurs
    uHlP: u(new THREE.Vector4(0, -1e4, 0, 1)), uHlD: u(new THREE.Vector4(1, 0, 0, 0)), uHlS: u(V3()), // phares : milieu et portée, direction et force, demi-écart
    uTown: u(null), uTownP: u(new THREE.Vector4(1e6, 1e6, 1 / 256, 0)), // sol de la ville proche : pavés, gravier, terre, sans herbe
    uCvA: u(new THREE.Vector4(1e6, 0, 0, 1)), uCvB: u(new THREE.Vector4(1e6, 0, 9, 1)), uCvL: u(new THREE.Vector4(1e6, 0, 0, 0)), // grotte proche : salle, entrée, puits de lumière
    uPt: u(Array.from({ length: 4 }, () => new THREE.Vector4(0, -1e4, 0, 1))), uPc: u(Array.from({ length: 4 }, V3)),   // éclairs et explosions (0, 1), feux et lampes (2, 3)
  };
}

export function defines(q, extra = {}) {
  const d = { CASCADES: q.shadow.cascades, TAPS: q.shadow.taps, ...extra };
  if (q.detail > 0) d.PC = 1;
  return Object.entries(d).filter(e => e[1] !== false && e[1] !== undefined).map(([k, v]) => `#define ${k} ${v === true ? 1 : v}\n`).join('');
}

export const COMMON = /* glsl */`
#define EXT ${EXT.toFixed(1)}
uniform mat4 uVP; uniform vec3 uCam; uniform float uTime; uniform vec2 uRes;
uniform sampler2D uH; uniform vec4 uHP; uniform sampler2D uT1, uT2, uNoise; uniform vec4 uWind, uPlayer;
float sat(float x){ return clamp(x,0.,1.); }
vec2 mapUv(vec2 xz){ return (xz+EXT)*uHP.x*uHP.y+.5*uHP.y; }          // relief et normales
vec2 map2Uv(vec2 xz){ return ((xz+EXT)*.5+.5)*(1./1537.); }            // cartes à 2 m
float hTex(ivec2 p){ return texelFetch(uH,clamp(p,ivec2(0),ivec2(int(uHP.w)-1)),0).r; }
float groundH(vec2 xz){ vec2 g=(xz+EXT)*uHP.x; vec2 f0=floor(g), f=g-f0; ivec2 i=ivec2(f0); float b=hTex(i+ivec2(1,0)), c=hTex(i+ivec2(0,1)); if(f.x+f.y<=1.){ float a=hTex(i); return a+(b-a)*f.x+(c-a)*f.y; } float d=hTex(i+ivec2(1,1)); return d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
// teinte des herbes à grande échelle, partagée par le sol et les brins
vec3 grassTint(vec2 xz, float field, float wet, float forest, out float dry){
  vec4 a=textureLod(uNoise,xz*.0021,0.), b=textureLod(uNoise,xz*.0137,0.); dry=sat((a.x-.5)*1.5+(b.y-.5)*1.1+.40+smoothstep(.2,.35,field)*.30-wet*.7-forest*.35);
  vec3 g=mix(vec3(.098,.125,.052),vec3(.178,.200,.088),b.x), o=mix(vec3(.375,.275,.125),vec3(.285,.220,.105),b.z); vec3 c=mix(g,o,smoothstep(.42,.98,dry)*.85); return c*mix(1.,.74,wet)*mix(1.,.72,forest); }
// rafales : bandes qui traversent les champs
float gust(vec2 xz){ vec2 d=uWind.xy; vec2 p=xz*.0085-d*uWind.w*.075; float a=textureLod(uNoise,p,0.).x; float b=textureLod(uNoise,xz*.031-d*uWind.w*.21,0.).y; return uWind.z*(.25+1.35*smoothstep(.42,.78,a)+.35*(b-.5)); }
`;

export const LIGHT = /* glsl */`
uniform vec3 uSunDir, uSunCol, uAmb[6]; uniform sampler2D uSky; uniform vec4 uSkyP; uniform sampler2D uCloudSh; uniform vec4 uCloudP; uniform sampler2D uTerSh; uniform vec4 uFog; uniform vec3 uMist;
uniform sampler2DShadow uSh; uniform mat4 uShM[4]; uniform vec4 uShP, uShR; uniform vec3 uShC; uniform float uJit;
vec2 octa(vec3 d){ d.y=max(d.y,0.); vec2 p=d.xz/(abs(d.x)+d.y+abs(d.z)); return vec2(p.x+p.y,p.x-p.y)*.5+.5; }
vec3 ambient(vec3 n){ vec3 s=n*n; return s.x*mix(uAmb[1],uAmb[0],step(0.,n.x))+s.y*mix(uAmb[3],uAmb[2],step(0.,n.y))+s.z*mix(uAmb[5],uAmb[4],step(0.,n.z)); }
uniform vec4 uCvA,uCvB,uCvL,uPt[4],uRmA,uRmB,uHlP,uHlD; uniform vec3 uPc[4],uHlS;
float room(vec3 P){ vec2 d=P.xz-uRmA.xy; vec2 l=vec2(d.x*uRmA.z-d.y*uRmA.w,d.x*uRmA.w+d.y*uRmA.z); vec2 q=smoothstep(uRmB.xy+.05,uRmB.xy-.30,abs(l)); return q.x*q.y*step(uRmB.z,P.y)*step(P.y,uRmB.w); }
// part de lumière du ciel qui entre dans une grotte
float indoor(vec3 P){ vec3 a=uCvB.xyz-uCvA.xyz, p=P-uCvA.xyz; if(dot(p,p)>900.) return 1.; float t=clamp(dot(p,a)/max(dot(a,a),1e-3),0.,1.); float r=mix(uCvA.w,uCvB.w,smoothstep(0.,.5,t)); float d=length(p-a*t); vec2 q=P.xz-uCvL.xz; float w=exp(-dot(q,q)*.30)*uCvL.w*(.45+.55*smoothstep(0.,3.5,P.y-uCvL.y)); return 1.-smoothstep(r*1.16,r*.92,d)*(1.-min(1.,mix(.17,.82,t*t)+w)); }
float cloudShadow(vec3 P){ vec2 q=(P.xz*.001+uSunDir.xz/max(uSunDir.y,.12)*1.4+uCloudP.xy)*uCloudP.z; return mix(1.,texture(uCloudSh,q).r,uCloudP.w); }
float terrainShadow(vec3 P){ float h=textureLod(uTerSh,(P.xz+EXT)/(2.*EXT),0.).r; return smoothstep(-1.2,2.4,P.y-h); }
float shTap(vec2 uv, float z){ return textureLod(uSh,vec3(uv,z),0.); }
// ombre du soleil : cascades proches, puis masque de forêt au loin
float sunShadow(vec3 P, vec3 N, vec2 fc, float farS){
  float d=length(P-uShC); float nl=sat(dot(N,uSunDir)); float r=1.;
  int c=0;
#if CASCADES>1
  if(d>uShR.x*.92) c=1;
#endif
#if CASCADES>2
  if(d>uShR.y*.92) c=2; if(d>uShR.z*.92) c=3;
#endif
  float rad=c==0?uShR.x:c==1?uShR.y:c==2?uShR.z:uShR.w;
  float tx=2.4*rad/uShP.x; vec4 q=uShM[c]*vec4(P+N*tx*(1.6-nl)+uSunDir*tx*.6,1.); vec3 s=q.xyz;
  if(s.z<1.&&s.z>0.){
#if CASCADES==2
    vec2 cell=vec2(float(c)*.5,0.), scl=vec2(.5,1.);
#elif CASCADES>1
    vec2 cell=vec2(float(c&1),float(c>>1))*.5; vec2 scl=vec2(.5);
#else
    vec2 cell=vec2(0.), scl=vec2(1.);
#endif
    float px=1./uShP.y; vec2 lo=cell+px*2.5, hi=cell+scl-px*2.5; float acc=0.;
#if TAPS>4
    float a0=(ign(fc)+uJit)*6.2832; float sp=(1.6+3.2*float(c==0))*px;
    for(int i=0;i<TAPS;i++){ float rr=sqrt((float(i)+.5)/float(TAPS)), a=a0+2.399963*float(i); acc+=shTap(clamp(cell+s.xy*scl+vec2(cos(a),sin(a))*rr*sp,lo,hi),s.z); } r=acc/float(TAPS);
#else
    vec2 b=clamp(cell+s.xy*scl,lo,hi); acc=shTap(b+vec2(-.6,-.35)*px*1.5,s.z)+shTap(b+vec2(.35,-.6)*px*1.5,s.z)+shTap(b+vec2(.6,.35)*px*1.5,s.z)+shTap(b+vec2(-.35,.6)*px*1.5,s.z); r=acc*.25;
#endif
  }
#if CASCADES>2
  float mr=uShR.w;
#elif CASCADES>1
  float mr=uShR.y;
#else
  float mr=uShR.x;
#endif
  float f=smoothstep(mr*.74,mr*.96,d); return mix(r,farS,f);
}
vec3 envB(vec3 F0, float r, float nv){ vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; vec2 k=vec2(-1.04,1.04)*a+q.zw; return F0*k.x+k.y; }
vec3 skyRefl(vec3 R, float rough){ vec3 s=textureLod(uSky,octa(R),sqrt(rough)*uSkyP.z).rgb; return mix(uAmb[3]*.8,s,smoothstep(-.12,.06,R.y)); }
vec3 fogged(vec3 c, vec3 P){
  vec3 v=P-uCam; float d=length(v); vec3 dir=v/max(d,1e-3); float y0=uCam.y-uFog.w, e=v.y*uFog.z; float t=abs(e)>1e-3?(1.-exp(-e))/e:1.-.5*e; float m=uFog.y*exp(-max(y0,-6.)*uFog.z)*t*d; float a=uFog.x*d; float tr=exp(-(a+m));
  vec3 sc=textureLod(uSky,octa(normalize(vec3(dir.x,max(dir.y,0.)+.05,dir.z))),uSkyP.z-3.2).rgb; float g=dot(dir,uSunDir); vec3 mc=mix(uMist,sc,.45)+uSunCol*(.036*pow(sat(g*.5+.5),6.)+.085*pow(sat(g),24.));
  return c*tr+(sc*a+mc*m)/max(a+m,1e-5)*(1.-tr); }
struct Surf{ vec3 alb; vec3 n; float rough; float metal; float ao; float trans; };
vec3 shade(vec3 P, vec3 V, Surf s, float sh){
  float nl=dot(s.n,uSunDir), nv=max(dot(s.n,V),.02); vec3 F0=mix(vec3(.04),s.alb,s.metal), dif=s.alb*(1.-s.metal); vec3 H=normalize(uSunDir+V); float nh=sat(dot(s.n,H)), vh=sat(dot(V,H)); float a=max(s.rough*s.rough,.0025), a2=a*a; float dn=nh*nh*(a2-1.)+1.; float D=a2/(dn*dn); float k=a*.5; float l=sat(nl); float vis=.25/((nv*(1.-k)+k)*(l*(1.-k)+k)); vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
  vec3 sun=uSunCol*sh; float lk=1.-.72*sat(s.trans*1.6); vec3 c=sun*l*(dif+min(D*vis,24.)*F*lk);
  c+=sun*s.trans*dif*sat(-nl*.75+.25)*(.55+1.3*pow(sat(dot(-V,uSunDir)),4.));

#ifdef ROOM
#define LFILL .34
#else
#define LFILL .10
#endif
#ifdef ROOM
  float ind=1.; vec3 lt=mix(vec3(1.05,.95,.80),vec3(1.),smoothstep(.45,.95,s.ao));
#else
  float ind=indoor(P)*(1.-.50*room(P));
#ifdef WARM
  vec3 lt=mix(vec3(1.06,.95,.80),vec3(1.),smoothstep(.45,.95,s.ao));
#else
  vec3 lt=mix(vec3(.80,.92,.52),vec3(1.),smoothstep(.45,.95,s.ao));
#endif
#endif

#ifdef ROOM
  vec3 am=(uAmb[0]+uAmb[1]+uAmb[4]+uAmb[5])*.17+uAmb[2]*.30+uSunCol*.030;
#else
  vec3 am=ambient(s.n)*ind;
#endif
  for(int i=0;i<4;i++){ vec3 q=uPt[i].xyz-P; float d2=dot(q,q), rr=uPt[i].w; if(d2<rr*rr){ float d=sqrt(d2)+1e-4; float k=1.-d2/(rr*rr); c+=uPc[i]*k*k/(.35+d2)*(dif*(.25+.75*sat(dot(s.n,q/d)))+F0*.25*pow(sat(dot(s.n,normalize(q/d+V))),12.)); } } if(uHlD.w>0.){ if(dot(uHlS,uHlS)<1e-5){ vec3 q=uHlP.xyz+uHlD.xyz*1.1-P; float d2=dot(q,q); if(d2<100.) c+=vec3(1.,.90,.74)*uHlD.w*dif*(.55+.45*sat(dot(s.n,q/sqrt(d2+1e-4))))*s.ao*LFILL/(1.+d2*.42)*(1.-d2*.01); } for(int i=0;i<2;i++){ vec3 q=uHlP.xyz+uHlS*(i==0?1.:-1.)-P; float d2=dot(q,q); if(d2>uHlP.w*uHlP.w) continue; float d=sqrt(d2)+1e-4; q/=d; float cs=dot(-q,uHlD.xyz); float k=smoothstep(.80,.985,cs)*(.35+.65*smoothstep(.93,.997,cs)); k*=1.-smoothstep(.55,1.,d/uHlP.w); if(dot(uHlS,uHlS)<1e-5) k*=mix(.40,1.,smoothstep(.5,6.5,d))/(1.+d2*.004); else k*=mix(.10,1.,smoothstep(1.,13.,d)); vec3 h=normalize(q+V); c+=vec3(1.,.90,.72)*uHlD.w*k/(1.+d2*.012)*(dif*sat(dot(s.n,q)*.9+.1)+F0*.6*pow(sat(dot(s.n,h)),30.)); } }
  c+=dif*am*s.ao*lt; vec3 R=reflect(-V,s.n); float so=sat(pow(nv+s.ao,exp2(-12.*s.rough-1.))-1.+s.ao); c+=skyRefl(R,s.rough)*envB(F0,s.rough,nv)*so*lk*ind;
  return c; }
`;

export const OUT = /* glsl */`layout(location=0) out highp vec4 oCol;\n`;

export function mat(q, shared, own, vs, fs, opts = {}) {
  const { defs = {}, ...rest } = opts;
  const D = defines(q, defs);
  return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...shared, ...own }, vertexShader: D + HEAD + vs, fragmentShader: D + HEAD + fs, ...rest });
}

// texture de bruit répétable 256 px : R nuages doux, G nuages fins, B autre, A cellules
export function makeNoise(renderer) {
  const rt = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: HEAD + FULL_VS, fragmentShader: HEAD + HASH + TILE_NOISE + /* glsl */`in vec2 vUv; out vec4 o; void main(){ vec4 v=vor(vUv,ivec2(14,14),7); o=vec4(clamp(.5+1.05*fb(vUv,ivec2(4,4),6,1),0.,1.),clamp(.5+1.05*fb(vUv,ivec2(9,9),5,21),0.,1.),clamp(.5+1.05*fb(vUv,ivec2(6,6),4,41),0.,1.),clamp(v.x,0.,1.)); }` });
  const q = new FullQuad(), prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt); q.draw(renderer, m); renderer.setRenderTarget(prev); m.dispose(); q.dispose();
  return rt;
}
