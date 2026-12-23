// Effets du mode PC : occlusion ambiante, rayons de soleil volumétriques, antialiasing temporel, halo des vraies lumières.
import * as THREE from 'three';
import { HEAD, FULL_VS } from './glsl.js';
import { COMMON, LIGHT, defines } from './shared.js';

const RAY = /* glsl */`uniform vec3 uRf, uRx, uRy; vec3 ray(vec2 uv){ vec2 n=uv*2.-1.; return uRf+uRx*n.x+uRy*n.y; }\n`;
const FAR = 9000;

export class Fx {
  constructor(pipe) {
    const q = this.q = pipe.q, S = this.S = pipe.S, D = defines(q); this.pipe = pipe; this.quad = pipe.quad; this.frame = 0; this.prev = new THREE.Matrix4(); this.jvp = new THREE.Matrix4(); this.off = new THREE.Matrix4(); this.reset = true;
    const u = v => ({ value: v }), hi = q.name === 'PC Ultra';
    this.rays = { uRf: u(new THREE.Vector3()), uRx: u(new THREE.Vector3()), uRy: u(new THREE.Vector3()) };
    this.scene = u(null); this.water = { uScene: this.scene, ...this.rays };
    const M = (fs, un, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: HEAD + FULL_VS, uniforms: un, fragmentShader: D + HEAD + fs, ...o });
    const ADD = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, MUL = { ...ADD, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor };
    this.uC = u(null); this.uD = u(null); this.uAo = u(null); this.uVol = u(null); this.uFr = u(0); this.uPx = u(new THREE.Vector2()); this.uPh = u(new THREE.Vector2()); this.uNF = u(new THREE.Vector2(0.16, FAR)); this.uK = u(1);
    // couleur + distance linéaire dans une seule image
    this.mCopy = M(/* glsl */`uniform sampler2D tC,tD; uniform vec2 uNF; in vec2 vUv; out vec4 o; void main(){ float z=texelFetch(tD,ivec2(gl_FragCoord.xy),0).r; float l=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x)); o=vec4(min(texelFetch(tC,ivec2(gl_FragCoord.xy),0).rgb,vec3(600.)),z>=1.?${FAR}.:l); }`, { tC: this.uC, tD: this.uD, uNF: this.uNF });
    // occlusion ambiante par horizons, demi-résolution
    this.mAo = M(/* glsl */`${RAY} uniform sampler2D tS; uniform vec2 uPh; uniform float uFr,uK; in vec2 vUv; out vec4 o;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 vp(vec2 uv){ return ray(uv)*textureLod(tS,uv,0.).a; }
void main(){ float z=textureLod(tS,vUv,0.).a; if(z>140.){ o=vec4(1.,z,0.,1.); return; } vec3 P=ray(vUv)*z, V=normalize(-P); vec2 e=uPh; vec3 a=vp(vUv+vec2(e.x,0.))-P,b=P-vp(vUv-vec2(e.x,0.)),c=vp(vUv+vec2(0.,e.y))-P,d=P-vp(vUv-vec2(0.,e.y)); vec3 dx=dot(a,a)<dot(b,b)?a:b, dy=dot(c,c)<dot(d,d)?c:d; vec3 N=cross(dx,dy); N/=max(length(N),1e-12); if(dot(N,V)<0.) N=-N;
  float R=1.35, pr=clamp(R*uK/z,3.,130.); float n0=ign(gl_FragCoord.xy+5.588238*mod(uFr,64.)), n1=fract(ign(gl_FragCoord.yx+31.7)+uFr*.618034); float vis=0.;
  for(int s=0;s<${hi ? 3 : 2};s++){ float ph=(float(s)+n0)*3.14159/${hi ? 3 : 2}.; vec2 dir=vec2(cos(ph),sin(ph)); vec3 sd=normalize(uRx*dir.x/length(uRx)+uRy*dir.y/length(uRy)); vec3 ax=normalize(cross(sd,V)); sd=normalize(cross(V,ax)); vec3 pn=N-ax*dot(N,ax); float pl=length(pn); float cn=clamp(dot(pn,V)/max(pl,1e-4),-1.,1.); float ga=sign(dot(pn,sd))*acos(cn); float h1=-1.,h2=-1.;
    for(int i=0;i<${hi ? 6 : 4};i++){ float t=(float(i)+n1)/${hi ? 6 : 4}.; t=t*t*pr+1.; vec2 of=dir*t*e; vec3 q=vp(vUv+of)-P; float l=length(q)+1e-4; h1=max(h1,mix(-1.,dot(q,V)/l,clamp(1.6-l/R*1.6,0.,1.))); q=vp(vUv-of)-P; l=length(q)+1e-4; h2=max(h2,mix(-1.,dot(q,V)/l,clamp(1.6-l/R*1.6,0.,1.))); }
    float a1=ga+min(acos(clamp(h1,-1.,1.))-ga,1.5708), a2=ga+max(-acos(clamp(h2,-1.,1.))-ga,-1.5708); float sg=sin(ga); vis+=pl*.25*((-cos(2.*a1-ga)+cn+2.*a1*sg)+(-cos(2.*a2-ga)+cn+2.*a2*sg)); }
  vis/=${hi ? 3 : 2}.; vis=vis>=0.&&vis<=1.?vis:1.; o=vec4(mix(vis,1.,smoothstep(45.,100.,z)),z,0.,1.); }`, { tS: this.scene, uPh: this.uPh, uFr: this.uFr, uK: this.uK, ...this.rays });
    const blur = (ch, dst) => /* glsl */`uniform sampler2D tA; uniform vec2 uPh; in vec2 vUv; out vec4 o; void main(){ vec4 c=textureLod(tA,vUv,0.); vec4 s=vec4(0.); float w=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec4 q=textureLod(tA,vUv+(vec2(x,y)+.5)*uPh,0.); float k=exp(-abs(q.${ch}-c.${ch})*${dst}/max(c.${ch},.5)); s+=q*k; w+=k; } o=s/max(w,1e-4); o.${ch}=c.${ch}; }`;
    this.mBlur = M(blur('g', '26.'), { tA: this.uAo, uPh: this.uPh }); this.mBlurV = M(blur('a', '14.'), { tA: this.uVol, uPh: this.uPh });
    this.mAoOn = M(/* glsl */`uniform sampler2D tA,tS; uniform vec2 uPh; in vec2 vUv; out vec4 o; void main(){ float z=texelFetch(tS,ivec2(gl_FragCoord.xy),0).a; vec2 p=vUv/uPh-.5, f=fract(p); p=(floor(p)+.5)*uPh; float s=0.,w=0.; for(int i=0;i<4;i++){ vec2 q=vec2(i&1,i>>1); vec4 a=textureLod(tA,p+q*uPh,0.); vec2 m=mix(1.-f,f,q); float k=(m.x*m.y+.02)*exp(-abs(a.g-z)*30./max(z,.5)); s+=a.r*k; w+=k; } float a=max((s+.03)/(w+.03),.16); float l=dot(texelFetch(tS,ivec2(gl_FragCoord.xy),0).rgb,vec3(.33)); a=mix(a,1.,.42*clamp(l*.9,0.,1.)); o=vec4(mix(vec3(a),vec3(a)*vec3(1.05,1.,.95),1.-a),1.); }`, { tA: this.uAo, tS: this.scene, uPh: this.uPh }, MUL);
    // rayons de soleil : lumière diffusée dans la brume, coupée par les ombres
    this.mVol = M(/* glsl */`${COMMON}
${LIGHT}
${RAY} uniform sampler2D tS; uniform float uFr; in vec2 vUv; out vec4 o;
float sh1(vec3 P){ float d=length(P-uShC); int c=0;
#if CASCADES>1
 if(d>uShR.x*.92) c=1;
#endif
#if CASCADES>2
 if(d>uShR.y*.92) c=2; if(d>uShR.z*.92) c=3;
#endif
 vec3 s=(uShM[c]*vec4(P,1.)).xyz; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.) return 1.;
#if CASCADES==2
 return shTap(vec2(float(c)*.5,0.)+clamp(s.xy,.002,.998)*vec2(.5,1.),s.z);
#elif CASCADES>2
 return shTap(vec2(float(c&1),float(c>>1))*.5+clamp(s.xy,.002,.998)*.5,s.z);
#else
 return shTap(s.xy,s.z);
#endif
}
void main(){ float z=textureLod(tS,vUv,0.).a; vec3 r=ray(vUv); float L=length(r); vec3 d=r/L; float D=min(z*L,170.); float g=dot(d,uSunDir); float ph=.020+.055*pow(sat(g*.5+.5),4.)+.30*pow(sat(g),14.); const int N=${hi ? 40 : 26}; float j=fract(ign(gl_FragCoord.xy)+uFr*.618034); float acc=0.; float t0=0.; for(int i=0;i<N;i++){ float a=(float(i)+1.)/float(N); float t1=D*a*a*(.35+.65*a); float t=mix(t0,t1,j); vec3 P=uCam+d*t; float den=uFog.x*.9+uFog.y*exp(-max(P.y-uFog.w,-4.)*uFog.z)+.00055; float s=sh1(P); if(t>30.) s*=terrainShadow(P); acc+=s*den*(t1-t0)*exp(-t*.004); t0=t1; } vec3 c=uSunCol*acc*ph*cloudShadow(uCam+d*min(D,60.))*2.6; o=vec4(c,z); }`, { ...S, tS: this.scene, uFr: this.uFr, ...this.rays });
    this.mVolOn = M(/* glsl */`uniform sampler2D tA,tS; uniform vec2 uPh; in vec2 vUv; out vec4 o; void main(){ float z=texelFetch(tS,ivec2(gl_FragCoord.xy),0).a; vec2 p=vUv/uPh-.5, f=fract(p); p=(floor(p)+.5)*uPh; vec3 s=vec3(0.); float w=0.; for(int i=0;i<4;i++){ vec2 q=vec2(i&1,i>>1); vec4 a=textureLod(tA,p+q*uPh,0.); vec2 m=mix(1.-f,f,q); float k=(m.x*m.y+.02)*exp(-abs(a.a-z)*10./max(z,.5)); s+=a.rgb*k; w+=k; } o=vec4(w>1e-4?s/w:textureLod(tA,vUv,0.).rgb,0.); }`, { tA: this.uVol, tS: this.scene, uPh: this.uPh }, ADD);
    // antialiasing temporel : reprojection par la profondeur, historique borné par le voisinage
    this.uH = u(null); this.uPV = u(new THREE.Matrix4()); this.uCV = u(new THREE.Matrix4()); this.uCam = S.uCam; this.uBl = u(0.09); this.uEx = u(1);
    this.mTaa = M(/* glsl */`${RAY} uniform sampler2D tC,tS,tH; uniform vec2 uPx; uniform mat4 uPV,uCV; uniform vec3 uCam; uniform float uBl,uEx; in vec2 vUv; out vec4 o;
vec3 enc(vec3 c){ c=c/(1.+max(c.r,max(c.g,c.b))*uEx); return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); }
vec3 dec(vec3 y){ vec3 c=vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z); c=max(c,0.); return c/max(1.-max(c.r,max(c.g,c.b))*uEx,.002); }
vec3 hist(vec2 uv){ vec2 p=uv/uPx, c=floor(p-.5)+.5, f=p-c; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f); vec2 w12=w1+w2; vec2 t0=(c-1.)*uPx,t3=(c+2.)*uPx,t12=(c+w2/w12)*uPx; vec4 r=vec4(textureLod(tH,vec2(t12.x,t0.y),0.).rgb,1.)*(w12.x*w0.y)+vec4(textureLod(tH,vec2(t0.x,t12.y),0.).rgb,1.)*(w0.x*w12.y)+vec4(textureLod(tH,t12,0.).rgb,1.)*(w12.x*w12.y)+vec4(textureLod(tH,vec2(t3.x,t12.y),0.).rgb,1.)*(w3.x*w12.y)+vec4(textureLod(tH,vec2(t12.x,t3.y),0.).rgb,1.)*(w12.x*w3.y); return max(r.rgb/r.a,0.); }
void main(){ ivec2 ip=ivec2(gl_FragCoord.xy); vec3 m1=vec3(0.),m2=vec3(0.),c=vec3(0.),mn=vec3(9.),mx=vec3(-9.); float zm=1e9; ivec2 zo=ivec2(0); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec3 q=enc(min(texelFetch(tC,ip+ivec2(x,y),0).rgb,vec3(400.))); m1+=q; m2+=q*q; mn=min(mn,q); mx=max(mx,q); if(x==0&&y==0) c=q; float z=texelFetch(tS,ip+ivec2(x,y),0).a; if(z<zm){ zm=z; zo=ivec2(x,y); } }
  m1/=9.; vec3 sg=sqrt(max(m2/9.-m1*m1,0.)); vec2 uz=vUv+vec2(zo)*uPx; vec3 W=ray(uz)*zm; bool sky=zm>${FAR - 100}.; vec4 a=uPV*vec4(sky?W:uCam+W,sky?0.:1.), b=uCV*vec4(sky?W:uCam+W,sky?0.:1.); vec2 vel=(b.xy/b.w-a.xy/a.w)*.5; vec2 hu=vUv-vel; float k=uBl; if(hu.x<0.||hu.x>1.||hu.y<0.||hu.y>1.||a.w<0.) k=1.; vec3 h=k<1.?enc(hist(hu)):c; vec3 lo=max(mn,m1-1.25*sg), up=min(mx,m1+1.25*sg); vec3 ce=.5*(lo+up), ex=.5*(up-lo)+1e-4, v=h-ce; vec3 t=abs(v/ex); float mt=max(t.x,max(t.y,t.z)); if(mt>1.) h=ce+v/mt; float sp=length(vel/uPx); k=mix(k,.16,smoothstep(2.,24.,sp)*step(k,.99)); o=vec4(dec(mix(h,c,k)),1.); }`, { tC: this.uC, tS: this.scene, tH: this.uH, uPx: this.uPx, uPV: this.uPV, uCV: this.uCV, uCam: S.uCam, uBl: this.uBl, uEx: this.uEx, ...this.rays });
    // halo très faible, réservé aux sources très lumineuses
    this.uS = u(null); this.uSp = u(new THREE.Vector2()); this.uTh = u(0);
    this.mDown = M(/* glsl */`uniform sampler2D tS; uniform vec2 uSp; uniform float uTh,uEx; in vec2 vUv; out vec4 o; vec3 s(vec2 d){ vec3 c=min(textureLod(tS,vUv+d*uSp,0.).rgb,vec3(400.)); if(uTh>0.){ float l=max(c.r,max(c.g,c.b))*uEx; c*=smoothstep(uTh,uTh*2.2,l)*min(1.,24./max(l,1e-3)); } return c; } void main(){ vec3 a=s(vec2(0.))*.25; a+=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125; a+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625; o=vec4(a,1.); }`, { tS: this.uS, uSp: this.uSp, uTh: this.uTh, uEx: this.uEx });
    this.mUp = M(/* glsl */`uniform sampler2D tS; uniform vec2 uSp; uniform float uTh; in vec2 vUv; out vec4 o; void main(){ vec3 a=textureLod(tS,vUv,0.).rgb*.25; for(int i=0;i<4;i++){ vec2 d=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.); a+=textureLod(tS,vUv+d*uSp,0.).rgb*.0625+textureLod(tS,vUv+(i<2?vec2(d.x,0.):vec2(0.,d.x))*uSp,0.).rgb*.125; } o=vec4(a*uTh,0.); }`, { tS: this.uS, uSp: this.uSp, uTh: this.uTh }, ADD);
    this.mats = [this.mCopy, this.mAo, this.mBlur, this.mBlurV, this.mAoOn, this.mVol, this.mVolOn, this.mTaa, this.mDown, this.mUp];
  }
  resize(W, H) {
    this.free(); this.W = W; this.H = H; const mk = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }), w2 = Math.ceil(W / 2), h2 = Math.ceil(H / 2);
    this.scn = mk(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.scene.value = this.scn.texture; this.ao = [mk(w2, h2), mk(w2, h2)]; this.vol = [mk(w2, h2), mk(w2, h2)]; this.his = [mk(W, H), mk(W, H)]; this.bl = []; for (let i = 0, w = w2, h = h2; i < 6 && w > 6 && h > 6; i++) { this.bl.push(mk(w, h)); w = Math.ceil(w / 2); h = Math.ceil(h / 2); }
    this.uPx.value.set(1 / W, 1 / H); this.uPh.value.set(1 / w2, 1 / h2); this.reset = true;
  }
  free() { for (const t of [this.scn, ...(this.ao || []), ...(this.vol || []), ...(this.his || []), ...(this.bl || [])]) t?.dispose(); }
  // décalage de moins d'un pixel par image, base de l'antialiasing
  jitter(vp) { const i = (this.frame % 16) + 1, h = (n, b) => { let f = 1, r = 0; while (n > 0) { f /= b; r += f * (n % b); n = Math.floor(n / b); } return r; }; this.off.makeTranslation((h(i, 2) - 0.5) * 2 / this.W, (h(i, 3) - 0.5) * 2 / this.H, 0); return this.jvp.multiplyMatrices(this.off, vp); }
  begin(cam) { const t = Math.tan(cam.fov * Math.PI / 360), e = cam.matrixWorld.elements; this.rays.uRx.value.set(e[0], e[1], e[2]).multiplyScalar(t * cam.aspect); this.rays.uRy.value.set(e[4], e[5], e[6]).multiplyScalar(t); this.rays.uRf.value.set(-e[8], -e[9], -e[10]); this.uK.value = this.H * 0.25 / t; this.uFr.value = this.frame; this.S.uJit.value = (this.frame * 0.618034) % 1; }
  pass(m, rt) { const r = this.pipe.r; r.setRenderTarget(rt); this.quad.draw(r, m); }
  // après les objets opaques et le ciel, avant l'eau
  mid(rt, gal) {
    this.uC.value = rt.texture; this.uD.value = rt.depthTexture; this.pass(this.mCopy, this.scn);
    if (this.pipe.dyn?.post) return; this.uAo.value = null; this.pass(this.mAo, this.ao[0]); this.uAo.value = this.ao[0].texture; this.pass(this.mBlur, this.ao[1]); this.uAo.value = this.ao[1].texture; this.pass(this.mAoOn, rt);
  }
  // après l'eau ; renvoie l'image finale en lumière linéaire
  end(rt, vp, exposure, gal) {
    if (!gal && !this.pipe.dyn?.post) { this.pass(this.mVol, this.vol[0]); this.uVol.value = this.vol[0].texture; this.pass(this.mBlurV, this.vol[1]); this.uVol.value = this.vol[1].texture; this.pass(this.mVolOn, rt); }
    const a = this.his[this.frame & 1], b = this.his[1 - (this.frame & 1)]; this.uC.value = rt.texture; this.uH.value = b.texture; this.uPV.value.copy(this.reset ? vp : this.prev); this.uCV.value.copy(vp); this.uBl.value = this.reset ? 1 : 0.085; this.uEx.value = exposure; this.pass(this.mTaa, a); this.prev.copy(vp); this.reset = false;
    let src = a; for (let i = 0; i < this.bl.length; i++) { this.uS.value = src.texture; this.uSp.value.set(1 / src.width, 1 / src.height); this.uTh.value = i === 0 ? 5.5 : 0; this.pass(this.mDown, this.bl[i]); src = this.bl[i]; }
    for (let i = this.bl.length - 1; i > 0; i--) { const s = this.bl[i]; this.uS.value = s.texture; this.uSp.value.set(1 / s.width, 1 / s.height); this.uTh.value = 0.72; this.pass(this.mUp, this.bl[i - 1]); }
    this.frame++; return { color: a.texture, bloom: this.bl[0]?.texture };
  }
  dispose() { this.free(); for (const m of this.mats) m.dispose(); }
}
