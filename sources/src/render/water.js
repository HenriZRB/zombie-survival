// Eau : rivière (courant, écume), marais (lentilles d'eau), mer (vagues). Profondeur lue dans la carte du relief.
import * as THREE from 'three';
import { mat, COMMON, LIGHT, OUT } from './shared.js';
import { HEAD, HASH, TILE_NOISE, FULL_VS } from './glsl.js';
import { FullQuad } from './library.js';
import { MARSH } from '../data/map.js';

function waveTexture(r) {
  const rt = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 });
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: HEAD + FULL_VS, fragmentShader: HEAD + HASH + TILE_NOISE + /* glsl */`in vec2 vUv; out vec4 o; float hh(vec2 u){ float a=fb(u+.02*vec2(fb(u,ivec2(3,3),2,5),fb(u,ivec2(3,3),2,8)),ivec2(7,5),5,1); float b=1.-abs(fb(u,ivec2(11,8),4,14)); float c=fb(u,ivec2(26,20),3,24); return .55*a+.38*b*b+.20*c; } void main(){ float e=1./512.; float h=hh(vUv); vec2 g=vec2(hh(vUv+vec2(e,0))-h,hh(vUv+vec2(0,e))-h)/e*.045; vec4 v=vor(vUv+.012*vec2(fb(vUv,ivec2(9,9),3,31),fb(vUv,ivec2(9,9),3,35)),ivec2(18,18),41); float w=smoothstep(.22,.0,v.w)*.65+.5*smoothstep(.45,.85,fb01(vUv,ivec2(14,14),4,51)); o=vec4(clamp(g*.5+.5,0.,1.),clamp(.5+.5*h,0.,1.),clamp(w,0.,1.)); }` });
  const q = new FullQuad(), p = r.getRenderTarget(); r.setRenderTarget(rt); q.draw(r, m); r.setRenderTarget(p); m.dispose(); q.dispose(); return rt;
}

const VS = /* glsl */`
${COMMON}
in vec3 position; out vec3 vP; 
#if KIND==0
in vec4 aR; in vec2 aT; out vec4 vR; out vec2 vT;
void main(){ vR=aR; vT=aT; vP=position; gl_Position=uVP*vec4(vP,1.); }
#elif KIND==1
void main(){ vP=position; gl_Position=uVP*vec4(vP,1.); }
#else
void main(){ vec2 c=floor(uCam.xz/2.)*2.; vec2 xz=c+position.xz; float d=length(position.xz); float g=groundH(clamp(xz,vec2(-EXT+2.),vec2(EXT-2.))); float dp=(abs(xz.x)<EXT&&abs(xz.y)<EXT)?sat((-g-.2)*.45):1.; float t=uWind.w; float w=sin(dot(xz,vec2(.21,.13))+t*1.1)*.5+sin(dot(xz,vec2(-.11,.24))+t*1.35)*.32+sin(dot(xz,vec2(.47,.36))+t*2.1)*.13; float y=w*.26*dp*smoothstep(420.,60.,d); vP=vec3(xz.x,y,xz.y); gl_Position=uVP*vec4(vP,1.); }
#endif`;

const FS = /* glsl */`
${COMMON}
${LIGHT}
${OUT}
uniform sampler2D uWave; uniform vec4 uPile[8]; in vec3 vP;
#if KIND==0
in vec4 vR; in vec2 vT;
#endif
#ifdef SSR
uniform sampler2D uScene; uniform vec3 uRf,uRx,uRy;
vec3 wpos(vec2 uv, float z){ vec2 n=uv*2.-1.; return uCam+(uRf+uRx*n.x+uRy*n.y)*z; }
#endif
vec3 silhouettes(vec3 P, vec3 R, vec3 sky){ // relief et cimes des arbres reflétés
  float t=5., cov=0.; vec3 c=vec3(0); for(int i=0;i<8;i++){ vec2 q=P.xz+R.xz*t; if(abs(q.x)>EXT||abs(q.y)>EXT) break; float y=P.y+R.y*t; vec4 m=textureLod(uT1,map2Uv(q),0.); float g=hTex(ivec2((q+EXT)*uHP.x+.5)); float top=g+m.r*(9.+5.*textureLod(uNoise,q*.05,0.).x); float s=smoothstep(top+.6+t*.012,top-.8-t*.02,y); if(s>cov){ float dry; vec3 gc=grassTint(q,m.g,m.b,m.r,dry); vec3 a=mix(gc*1.1,vec3(.050,.062,.030),step(g+.5,y)*sat(m.r*2.)); vec3 k=a*(ambient(vec3(0.,1.,0.))*.75+uSunCol*sat(uSunDir.y)*.55); float f=1.-exp(-t*(uFog.x*1.4+uFog.y*.35)); c=mix(k,sky,f); cov=s; } if(cov>.97) break; t*=1.62; } return mix(sky,c,cov); }
void main(){
  vec3 V=uCam-vP; float dist=length(V); V/=dist; float g=groundH(vP.xz); float depth=vP.y-g; float t=uWind.w; float al=1.; vec3 N=vec3(0,1,0); float foam=0., rough=.07; vec3 deep=vec3(.030,.047,.041), kA=vec3(1.05,.62,.70); float duck=0.; float lodf=smoothstep(18.,160.,dist);
#if KIND==0
  if(depth<-.02) discard; vec2 uv=vec2(vR.x*vR.z,vR.y); float sp=vR.w; vec2 u1=vec2(uv.x*.10,(uv.y-t*sp)*.055), u2=vec2(uv.x*.23+.3,(uv.y-t*sp*1.5)*.13), u3=vec2(uv.x*.045+.7,(uv.y-t*sp*.7)*.02); vec4 a=texture(uWave,u1), b=texture(uWave,u2), c=texture(uWave,u3); vec2 n=(a.xy-.5)*1.1+(b.xy-.5)*.75+(c.xy-.5)*.8; n*=mix(.42,.78,sat(sp*.5-.4))*mix(1.,.38,lodf); vec2 T=normalize(vT), R2=vec2(-T.y,T.x); N=normalize(vec3(R2.x*n.x+T.x*n.y,1.,R2.y*n.x+T.y*n.y)); rough=mix(.08,.20,lodf);
  float ed=1.-abs(vR.x); float sh0=smoothstep(.34,.02,depth+.16*(a.z-.5)); foam=sh0*smoothstep(.55,1.05,b.w*.8+a.w*.5)*.26*mix(1.,.3,lodf); float rap=smoothstep(.95,1.7,sp)*smoothstep(.60,.74,c.z*.62+a.z*.45); foam+=rap*smoothstep(.45,1.05,b.w*.7+a.w*.5)*.34*mix(1.,.25,lodf);
  // remous derrière les piles de pont
  for(int i=0;i<8;i++){ vec4 p=uPile[i]; vec2 q=vP.xz-p.xy; if(dot(q,q)>900.) continue; float al2=dot(q,T), ac=dot(q,R2); float w=p.z+.35+max(al2,0.)*.13; float wk=smoothstep(w+.7,w*.35,abs(ac))*smoothstep(-p.w-.9,-p.w*.4,al2)*exp(-max(al2-p.w,0.)*.15); foam+=wk*smoothstep(.30,.75,b.w*.75+a.w*.45+.25*exp(-max(al2,0.)*.3))*1.1; }
  al=smoothstep(1301.,1262.,vP.z)*smoothstep(-.01,.05,depth);
#elif KIND==1
  if(depth<0.) discard; vec4 a=texture(uWave,vP.xz*.045+t*.004), b=texture(uWave,vP.xz*.11-t*.006); vec2 n=((a.xy-.5)+(b.xy-.5))*.16*mix(1.,.4,lodf); N=normalize(vec3(n.x,1.,n.y)); deep=vec3(.021,.023,.013); kA=vec3(2.3,2.0,2.9); rough=.05;
  float z=textureLod(uNoise,vP.xz*.016,0.).x*.6+textureLod(uNoise,vP.xz*.07,0.).y*.4; vec4 d2=texture(uNoise,vP.xz*.55), d3=texture(uNoise,vP.xz*1.9); duck=smoothstep(.52,.58,z+.10*(d2.y-.5)+.05*smoothstep(.5,.0,depth))*smoothstep(.62,.30,d3.w-.10*d2.x+.12*lodf*0.); al=smoothstep(0.,.05,depth);
#else
  if(vP.z<1240.||vP.x<560.) discard; bool out_=abs(vP.x)>EXT-2.||vP.z>EXT-2.; if(out_) depth=9.; if(depth<-.25) discard; depth=max(depth,.0); vec2 w1=vec2(.8,.6), w2=vec2(-.5,.86); vec4 a=texture(uWave,vP.xz*.042+w1*t*.016), b=texture(uWave,vP.zx*.093+w2*t*.022), c=texture(uWave,vP.xz*.011-w2*t*.006); vec2 n=(a.xy-.5)*1.15+(b.xy-.5)*.8+(c.xy-.5)*1.1; n*=mix(1.,.40,lodf)*mix(1.,.5,smoothstep(300.,1500.,dist)); N=normalize(vec3(n.x,1.,n.y)); rough=mix(.09,.26,smoothstep(20.,700.,dist)); deep=vec3(.022,.048,.050); kA=vec3(.62,.30,.34);
  float ph=depth*2.5+t*.75+3.2*(c.z-.5)+1.5*texture(uNoise,vP.xz*.012).x*3.; float br=pow(.5+.5*sin(ph),7.)*smoothstep(1.7,.25,depth)*smoothstep(-.02,.1,depth); foam=br*smoothstep(.15,.6,a.w+.35)+smoothstep(.20,.0,depth)*smoothstep(.3,.7,b.w+.15)*.9; foam+=smoothstep(.71,.80,c.z*.55+a.z*.5)*.20*smoothstep(500.,60.,dist)*step(1.5,depth); float mouth=smoothstep(62.,34.,abs(vP.x-780.)); al=mix(1.,smoothstep(1262.,1301.,vP.z),mouth)*smoothstep(0.,.05,depth+.02);
#endif
  float nv=max(dot(N,V),.03); float F=.02+.98*pow(1.-nv,5.); F=mix(F,F*.75,rough*2.); vec3 R=reflect(-V,N); R.y=max(R.y,.012); R=normalize(R); vec3 sky=textureLod(uSky,octa(R),1.2+rough*uSkyP.z*.9).rgb; vec3 rf=silhouettes(vP,R,sky);
  float path=depth/max(V.y,.22); vec3 Tr=exp(-kA*path); float sh=sunShadow(vP,vec3(0,1,0),gl_FragCoord.xy,1.)*terrainShadow(vP+vec3(0,.4,0))*cloudShadow(vP); vec3 am=ambient(vec3(0,1,0)); vec3 sc=deep*(am*1.15+uSunCol*sat(uSunDir.y)*sh*.85); vec3 H=normalize(uSunDir+V); float nh=sat(dot(N,H)); float r2=max(rough*rough,.0032), a2=r2*r2; float dd=nh*nh*(a2-1.)+1.; vec3 spec=uSunCol*sh*min(a2/(dd*dd)*.25,60.)*(.02+.98*pow(1.-sat(dot(V,H)),5.));
  foam=sat(foam); duck*=1.-foam; vec3 fc=vec3(.60,.62,.59)*(am+uSunCol*sat(uSunDir.y+.1)*sh*.8); vec3 dc=mix(vec3(.125,.155,.050),vec3(.215,.235,.090),texture(uNoise,vP.xz*3.1).w)*(am+uSunCol*sat(uSunDir.y)*sh);
  float cover=1.-(1.-F)*dot(Tr,vec3(.33)); vec3 col=sc*(1.-Tr)*(1.-F);
#ifdef SSR
  { // réfraction et reflets d'écran
    vec2 suv=gl_FragCoord.xy/uRes; vec2 ofs=N.xz*.045*sat(depth)*min(1.,8./dist); float z1=textureLod(uScene,suv+ofs,0.).a; vec3 w1=wpos(suv+ofs,z1); if(w1.y>vP.y+.03){ ofs=vec2(0); w1=wpos(suv,textureLod(uScene,suv,0.).a); } float th=distance(w1,vP); vec3 Tq=exp(-kA*min(th,12.)); vec3 under=textureLod(uScene,suv+ofs,0.).rgb; col=(under*Tq*mix(vec3(1.),vec3(.8,.95,.9),.5)+sc*(1.-Tq))*(1.-F); cover=1.;
    vec3 p=vP; float st=.35; vec2 hit=vec2(-1); float j=ign(gl_FragCoord.xy+uJit*37.); p+=R*st*j; vec4 q; float pt=0.,tt=st*j; for(int i=0;i<30;i++){ tt+=st; st*=1.17; vec3 s=vP+R*tt; q=uVP*vec4(s,1.); vec2 u=q.xy/q.w*.5+.5; if(q.w<0.||u.x<0.||u.x>1.||u.y<0.||u.y>1.) break; float dz=textureLod(uScene,u,0.).a; float zz=q.w; if(zz>dz&&dz<8000.){ vec3 ws=wpos(u,dz); if(distance(ws,uCam)>distance(vP,uCam)*.5&&distance(ws,s)<st*2.2+.4){ float lo=tt-st/1.17, hi=tt; for(int k=0;k<5;k++){ float mm=.5*(lo+hi); vec4 q2=uVP*vec4(vP+R*mm,1.); vec2 u2=q2.xy/q2.w*.5+.5; if(q2.w>textureLod(uScene,u2,0.).a){ hi=mm; u=u2; } else lo=mm; } hit=u; break; } } }
    if(hit.x>=0.){ vec2 e=smoothstep(vec2(0.),vec2(.10),hit)*smoothstep(vec2(1.),vec2(.90),hit); rf=mix(rf,min(textureLod(uScene,hit,0.).rgb,vec3(20.)),e.x*e.y); } }
#endif
  col+=rf*F*(1.-duck)+spec*(1.-duck); 
  col=mix(col,dc,duck*.94); cover=mix(cover,1.,duck*.94); col=mix(col,fc,foam*.88); cover=mix(cover,1.,foam*.88);
  // brume : le fond a déjà la sienne, on ne l'applique qu'à la part d'eau
  vec3 fg=fogged(col/max(cover,.02),vP); al*=smoothstep(.0,.03,al); oCol=vec4(fg*cover*al,cover*al); }`;

export class Water {
  constructor(renderer, q, S, map, scene, piles, ssr) {
    this.scene = scene; this.wave = waveTexture(renderer); this.S = S; const D = q.detail;
    const U = { uWave: { value: this.wave.texture }, uPile: { value: Array.from({ length: 8 }, (_, i) => piles[i] || new THREE.Vector4(9e5, 9e5, 1, 1)) }, ...(ssr || {}) };
    this.mats = [0, 1, 2].map(k => mat(q, S, U, VS, FS, { transparent: true, premultipliedAlpha: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide, defs: { KIND: String(k), SSR: !!ssr } }));
    this.meshes = [];
    const add = (g, m, o) => { const x = new THREE.Mesh(g, m); x.matrixAutoUpdate = false; x.renderOrder = 2000 + o; scene.add(x); this.meshes.push(x); return x; };
    // rivière en tronçons
    const r = map.river, st = D ? 1 : 2, SEG = 40, C = D ? 10 : 6;
    for (let a = 0; a < r.n - 1; a += SEG) {
      const b = Math.min(r.n - 1, a + SEG), pos = [], aR = [], aT = [], idx = []; let row = 0;
      for (let i = a; ; i = Math.min(b, i + st)) { const hw = r.hw[i] + 5.5, sl = Math.max(0, (r.level[Math.max(0, i - 4)] - r.level[Math.min(r.n - 1, i + 4)]) / (r.ds * 8)), sp = 0.5 + sl * 95; for (let k = 0; k <= C; k++) { const u = k / C * 2 - 1; pos.push(r.x[i] - r.tz[i] * u * hw, Math.max(r.level[i], 0.012), r.z[i] + r.tx[i] * u * hw); aR.push(u, r.s[i], hw, Math.min(sp, 2.4)); aT.push(r.tx[i], r.tz[i]); } row++; if (i >= b) break; }
      for (let j = 0; j < row - 1; j++) for (let k = 0; k < C; k++) { const q0 = j * (C + 1) + k; idx.push(q0, q0 + C + 1, q0 + 1, q0 + 1, q0 + C + 1, q0 + C + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(aR), 4)); g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(aT), 2)); g.setIndex(idx); g.computeBoundingSphere(); add(g, this.mats[0], 2);
    }
    { const pos = [MARSH.x, MARSH.level, MARSH.z], idx = [], n = 40; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; pos.push(MARSH.x + Math.cos(a) * 262, MARSH.level, MARSH.z + Math.sin(a) * 262); if (i) idx.push(0, i + 1, i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeBoundingSphere(); add(g, this.mats[1], 1); }
    { const A = D ? 128 : 72, Rn = D ? 90 : 44, pos = [0, 0, 0], idx = []; for (let j = 1; j <= Rn; j++) { const rr = 2.2 * j + 7000 * Math.pow(j / Rn, 5.5); for (let i = 0; i < A; i++) { const a = i / A * Math.PI * 2; pos.push(Math.cos(a) * rr, 0, Math.sin(a) * rr); } } for (let i = 0; i < A; i++) idx.push(0, 1 + (i + 1) % A, 1 + i); for (let j = 0; j < Rn - 1; j++) for (let i = 0; i < A; i++) { const a = 1 + j * A + i, b = 1 + j * A + (i + 1) % A; idx.push(a, b, a + A, b, b + A, a + A); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.sea = add(g, this.mats[2], 0); this.sea.frustumCulled = false; }
  }
  update(cam) { this.sea.visible = cam.x > -400 && cam.z > 0; }
  dispose() { for (const m of this.meshes) { this.scene.remove(m); m.geometry.dispose(); } for (const m of this.mats) m.dispose(); this.wave.dispose(); }
}
