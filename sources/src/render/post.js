// Passe finale : antialiasing léger, courbe filmique, étalonnage selon l'heure, vignette, grain.
import * as THREE from 'three';
import { HEAD, FULL_VS } from './glsl.js';

export const TONE = /* glsl */`
vec3 agxC(vec3 x){ vec3 a=x*x, b=a*a; return 15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232; }
vec3 agx(vec3 v){ v=mat3(.842479062,.0423282422,.0423756549,.0784336,.878468636,.0784336,.0792237451,.0791661275,.879142974)*v; v=clamp((log2(max(v,1e-10))+12.47393)/16.5,0.,1.); v=agxC(v); return mat3(1.19687900,-.0528968518,-.0529716355,-.0980208811,1.15190313,-.0980434501,-.0990297441,-.0989611768,1.15107367)*v; }
uniform vec4 uG0; uniform vec4 uG1; // contraste, saturation, noirs, exposition ; gain rgb, vignette
vec3 grade(vec3 c, vec2 uv){ c=agx(max(c,0.)*uG0.w); c=pow(max(c,0.),vec3(uG0.x*1.16)); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uG0.y*1.12); c*=mix(vec3(1.),uG1.rgb,.55+.45*l); c+=uG0.z*(1.-c)+(1.-l)*(1.-l)*uG0.z*vec3(.2,.6,1.); vec2 q=uv-.5; c*=1.-uG1.w*smoothstep(.18,.78,dot(q,q)*1.7); return clamp(c,0.,1.); }
`;

export function finalMaterial(tex, opts = {}) {
  return new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    uniforms: { tC: { value: tex }, tB: { value: null }, uRes: { value: new THREE.Vector2() }, uG0: { value: new THREE.Vector4(1, 1, 0, 1) }, uG1: { value: new THREE.Vector4(1, 1, 1, 0.2) }, uGrain: { value: 0 }, uT: { value: 0 }, uLens: { value: 0 } },
    vertexShader: HEAD + FULL_VS,
    fragmentShader: HEAD + (opts.bloom ? '#define BLOOM 1\n' : '') + (opts.fxaa ? '#define FXAA 1\n' : '') + (opts.sharpen ? '#define SHARP 1\n' : '') + TONE + /* glsl */`
uniform sampler2D tC, tB; uniform vec2 uRes; uniform float uGrain, uT, uLens; in vec2 vUv; out vec4 o;
float lu(vec3 c){ float l=dot(c,vec3(.3,.59,.11))*uG0.w; return sqrt(l/(1.+l)); }
// objectif de caméra portée : déformation en barillet, franges colorées sur les bords
vec2 lens(vec2 uv, float k){ vec2 q=uv-.5; float as=uRes.x/uRes.y; float r2=q.x*q.x*as*as*.55+q.y*q.y, rm=.25*as*as*.55+.25; return .5+q*(1.+k*r2)/(1.+k*rm); }
void main(){ vec2 p=1./uRes, vUv0=vUv, vUv=uLens>0.?lens(vUv0,.30*uLens):vUv0; vec3 m=textureLod(tC,vUv,0.).rgb;
#ifdef FXAA
  vec3 a=textureLod(tC,vUv+vec2(-.5,-.5)*p,0.).rgb, b=textureLod(tC,vUv+vec2(.5,-.5)*p,0.).rgb, c=textureLod(tC,vUv+vec2(-.5,.5)*p,0.).rgb, d=textureLod(tC,vUv+vec2(.5,.5)*p,0.).rgb; float lm=lu(m),la=lu(a),lb=lu(b),lc=lu(c),ld=lu(d); float mn=min(lm,min(min(la,lb),min(lc,ld))), mx=max(lm,max(max(la,lb),max(lc,ld)));
  if(mx-mn>max(.035,mx*.10)){ vec2 q=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld)); float r=max((la+lb+lc+ld)*.03,.0078); float k=1./(min(abs(q.x),abs(q.y))+r); q=clamp(q*k,-6.,6.)*p; vec3 e=.5*(textureLod(tC,vUv+q*(-1./6.),0.).rgb+textureLod(tC,vUv+q*(1./6.),0.).rgb); vec3 f=e*.5+.25*(textureLod(tC,vUv-q*.5,0.).rgb+textureLod(tC,vUv+q*.5,0.).rgb); float lf=lu(f); m=(lf<mn||lf>mx)?e:f; }
#endif
#ifdef SHARP
  { vec3 a=textureLod(tC,vUv+vec2(0.,-1.)*p,0.).rgb,b=textureLod(tC,vUv+vec2(-1.,0.)*p,0.).rgb,c=textureLod(tC,vUv+vec2(1.,0.)*p,0.).rgb,d=textureLod(tC,vUv+vec2(0.,1.)*p,0.).rgb; vec3 mn=min(m,min(min(a,b),min(c,d))),mx=max(m,max(max(a,b),max(c,d))); m=clamp(m+(m-(a+b+c+d)*.25)*.42,mn*.92,mx*1.08); }
#endif
#ifdef BLOOM
  m+=textureLod(tB,vUv,0.).rgb*.035;
#endif
  if(uLens>0.){ vec2 q=vUv0-.5; vec2 e=q*dot(q,q)*.008*uLens; m.r=textureLod(tC,vUv+e,0.).r; m.b=textureLod(tC,vUv-e,0.).b; }
  vec3 g=grade(m,vUv0); if(uLens>0.){ float l=dot(g,vec3(.2126,.7152,.0722)); g=mix(vec3(l),g,1.-.20*uLens); g=mix(g,g*g*(3.-2.*g),.30*uLens); vec2 q=vUv0-.5; g*=1.-.34*uLens*smoothstep(.16,.62,dot(q,q)*1.5); } vec2 s=gl_FragCoord.xy; float n=fract(52.9829189*fract(dot(s+uT*7.13,vec2(.06711056,.00583715)))); g+=(n-.5)*(1./255.+uGrain+.030*uLens*(1.-.6*dot(g,vec3(.333)))); o=vec4(g,1.); }`,
  });
}
