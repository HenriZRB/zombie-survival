// Ciel affiché : panorama calculé par atmosphere.js + disque du soleil, lune et étoiles en pleine résolution.
import * as THREE from 'three';
import { mat, COMMON, LIGHT, OUT } from './shared.js';
import { HASH } from './glsl.js';

export function makeSky(q, shared, own) {
  const m = mat(q, shared, own, /* glsl */`in vec3 position; uniform mat4 uIVP; out vec3 vD; void main(){ gl_Position=vec4(position.xy,1.,1.); vec4 a=uIVP*vec4(position.xy,1.,1.), b=uIVP*vec4(position.xy,-1.,1.); vD=a.xyz/a.w-b.xyz/b.w; }`, /* glsl */`
${COMMON}
${LIGHT}
${HASH}
${OUT}
uniform vec3 uSunD,uMoonD,uSunDisc; uniform float uStar,uRed; in vec3 vD;
float stars(vec3 d, float n, float dens){ vec3 a=abs(d); vec2 p; int f; if(a.x>a.y&&a.x>a.z){ p=d.yz/a.x; f=d.x>0.?0:1; } else if(a.y>a.z){ p=d.xz/a.y; f=d.y>0.?2:3; } else { p=d.xy/a.z; f=d.z>0.?4:5; } p*=n; vec2 c=floor(p); vec3 h=hash3(ivec2(c),f+7); if(h.z>dens) return 0.; vec2 q=p-c-.2-.6*h.xy; float m=pow(hash1(ivec2(c),f+31),5.); float r=dot(q,q)*1.; return exp(-r*mix(260.,90.,m))*(.10+1.2*m)*(.8+.2*sin(uTime*3.+h.x*40.)); }
void main(){ vec3 d=normalize(vD); vec3 u=vec3(d.x,max(d.y,0.),d.z); vec3 p=normalize(u*(1.5/max(u.y,.05))+vec3(uSkyP.x,0.,uSkyP.y)); vec2 ou=octa(normalize(mix(u,p,smoothstep(.02,.09,u.y)))); vec2 tx=vec2(.85)/vec2(textureSize(uSky,0)); vec4 s=.25*(textureLod(uSky,ou+tx*vec2(-.75,-.35),0.)+textureLod(uSky,ou+tx*vec2(.35,-.75),0.)+textureLod(uSky,ou+tx*vec2(.75,.35),0.)+textureLod(uSky,ou+tx*vec2(-.35,.75),0.)); vec3 c=s.rgb; float al=s.a*step(0.,d.y+.01);
  // soleil
  float cs=dot(d,uSunD); float an=acos(clamp(cs,-1.,1.)); float disc=smoothstep(.0088,.0074,an); float limb=sqrt(max(0.,1.-pow(an/.0088,2.))); c+=uSunDisc*(disc*(.55+.45*limb)*26.+.10*exp(-an*52.))*al;
  // lune : mers sombres, bord éclairé
  float cm=dot(d,uMoonD); if(cm>mix(.9995,.9990,uRed)){ vec3 r=normalize(cross(vec3(0,1,0),uMoonD)), t=cross(uMoonD,r); vec2 q=vec2(dot(d,r),dot(d,t))/mix(.0150,.0360,uRed); float rr=dot(q,q); if(rr<1.15){ float e=smoothstep(1.03,.94,sqrt(rr)); vec3 n=vec3(q,sqrt(max(0.,1.-rr))); float l=sat(dot(n,normalize(vec3(-.55,.25,.80)))*1.35+.05); float ma=texture(uNoise,q*.16+.3).x; float cr=texture(uNoise,q*.5+.1).y; vec3 mc=vec3(.95,.96,1.)*mix(.42,1.,smoothstep(.36,.58,ma))*(.8+.35*cr)*mix(vec3(1.),vec3(.40,.095,.040),uRed); c=c*(1.-e*al*uStar*.8)+mc*l*e*al*mix(.42,.34,uStar); } } c+=mix(vec3(.75,.85,1.)*.010,vec3(1.,.36,.18)*.022,uRed)*uStar*al*exp(-acos(min(cm,1.))*mix(17.,10.,uRed));
  if(uStar>.01&&d.y>0.){ float st=stars(d,64.,.34)+stars(d.zxy,118.,.40)*.5; float mw=textureLod(uNoise,vec2(atan(d.z,d.x)*.32,d.y*.7),0.).x; float band=exp(-pow(dot(d,normalize(vec3(.45,.35,-.82)))/.20,2.)); c+=(vec3(.86,.92,1.)*st*.16+vec3(.60,.70,.9)*band*(.0014+.0062*pow(sat(mw*1.5-.35),2.)))*uStar*al*smoothstep(0.,.22,d.y); }
  // brume à l'horizon, raccordée à celle du paysage
  float y0=max(uCam.y-uFog.w,-6.); float m=uFog.y*exp(-y0*uFog.z)/(uFog.z*max(d.y,.006)); vec3 sc=textureLod(uSky,octa(normalize(vec3(d.x,max(d.y,0.)+.05,d.z))),uSkyP.z-3.2).rgb; float g=dot(d,uSunDir); vec3 mc=mix(uMist,sc,.45)+uSunCol*(.036*pow(sat(g*.5+.5),6.)+.085*pow(sat(g),24.)); c=mix(c,mc,(1.-exp(-m))*.92);
  oCol=vec4(c,0.); }`, { depthWrite: false, depthFunc: THREE.LessEqualDepth });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1000; mesh.matrixAutoUpdate = false;
  return mesh;
}
