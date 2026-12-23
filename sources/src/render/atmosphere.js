// Diffusion atmosphérique (Rayleigh, Mie, ozone) : mêmes coefficients côté JS (lumière) et côté GPU (ciel).
import * as THREE from 'three';
import { HEAD, HASH, TILE_NOISE, FULL_VS } from './glsl.js';
import { FullQuad } from './library.js';

const RG = 6360, RT = 6460;
const BR = [5.802e-3, 13.558e-3, 33.1e-3], BMS = 3.996e-3, BME = 4.44e-3, BO = [0.65e-3, 1.881e-3, 0.085e-3];

export const ATMO_GLSL = /* glsl */`
const float RG=6360., RT=6460.; const vec3 BR=vec3(5.802e-3,13.558e-3,33.1e-3); const float BMS=3.996e-3, BME=4.44e-3; const vec3 BO=vec3(.65e-3,1.881e-3,.085e-3);
void dens(float h, out float r, out float m, out float o){ r=exp(-h/8.); m=exp(-h/1.2); o=max(0.,1.-abs(h-25.)/15.); }
float hitTop(float r, float mu){ return max(0.,-r*mu+sqrt(max(0.,r*r*(mu*mu-1.)+RT*RT))); }
bool hitsGround(float r, float mu){ return mu<0.&&r*r*(mu*mu-1.)+RG*RG>=0.; }
vec2 tUv(float r, float mu){ float H=sqrt(RT*RT-RG*RG), rho=sqrt(max(0.,r*r-RG*RG)); float d=hitTop(r,mu), a=RT-r, b=rho+H; return vec2((d-a)/(b-a),rho/H); }
float phR(float c){ return .0596831*(1.+c*c); }
float phM(float c, float g){ float k=1.+g*g-2.*g*c; return .0795775*(1.-g*g)/(k*sqrt(k)); }
`;

const TRANS_FS = HEAD + ATMO_GLSL + /* glsl */`in vec2 vUv; out vec4 o; void main(){ float H=sqrt(RT*RT-RG*RG), rho=H*vUv.y, r=sqrt(rho*rho+RG*RG); float a=RT-r,b=rho+H,d=a+vUv.x*(b-a); float mu=d==0.?1.:clamp((H*H-rho*rho-d*d)/(2.*r*d),-1.,1.);
  vec3 od=vec3(0); const int N=40; float dt=d/float(N); for(int i=0;i<N;i++){ float t=(float(i)+.5)*dt; float h=sqrt(r*r+t*t+2.*r*mu*t)-RG; float x,y,z; dens(h,x,y,z); od+=(BR*x+BME*y+BO*z)*dt; } o=vec4(exp(-od),1.); }`;

const MS_FS = HEAD + ATMO_GLSL + /* glsl */`uniform sampler2D tT; in vec2 vUv; out vec4 o; void main(){ float mus=vUv.x*2.-1.; float r=RG+max(.01,vUv.y*vUv.y*100.); vec3 sd=vec3(sqrt(max(0.,1.-mus*mus)),mus,0.); vec3 L=vec3(0), F=vec3(0); const int ND=48;
  for(int k=0;k<ND;k++){ float y=1.-2.*(float(k)+.5)/float(ND), ph=2.399963*float(k); float s=sqrt(1.-y*y); vec3 d=vec3(cos(ph)*s,y,sin(ph)*s); bool g=hitsGround(r,d.y); float tm=g?(-r*d.y-sqrt(max(0.,r*r*(d.y*d.y-1.)+RG*RG))):hitTop(r,d.y); vec3 T=vec3(1); const int N=16; float dt=tm/float(N); vec3 l=vec3(0),f=vec3(0);
    for(int i=0;i<N;i++){ float t=(float(i)+.5)*dt; vec3 p=vec3(0,r,0)+d*t; float rr=length(p), h=rr-RG; float x,m,z; dens(h,x,m,z); vec3 sc=BR*x+BMS*m, ex=BR*x+BME*m+BO*z; vec3 st=exp(-ex*dt); float ms=dot(p/rr,sd); vec3 Ts=hitsGround(rr,ms)?vec3(0):texture(tT,tUv(rr,ms)).rgb; vec3 S=sc*.0795775; l+=T*(S*Ts-S*Ts*st)/ex; f+=T*(sc-sc*st)/ex; T*=st; }
    if(g){ vec3 p=normalize(vec3(0,r,0)+d*tm); float ms=dot(p,sd); l+=T*texture(tT,tUv(RG+.01,ms)).rgb*max(0.,ms)*.3/3.14159; } L+=l/float(ND); F+=f/float(ND); } o=vec4(L/(1.-F),1.); }`;

// bruit 3D des nuages : R perlin-worley, G B worley plus fins
const N3_FS = HEAD + /* glsl */`uniform float z; in vec2 vUv; out vec4 o;
uvec3 pcg3(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 h3(ivec3 c, int p){ c=((c%p)+p)%p; return vec3(pcg3(uvec3(c)+uvec3(17,59,101)))/4294967295.; }
float w3(vec3 u, int p){ vec3 q=u*float(p), f0=floor(q), f=q-f0; float d=9.; for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){ ivec3 o=ivec3(a,b,c); vec3 r=vec3(o)+h3(ivec3(f0)+o,p)-f; d=min(d,dot(r,r)); } return 1.-clamp(sqrt(d),0.,1.); }
float g3(vec3 u, int p){ vec3 q=u*float(p), f0=floor(q), f=q-f0, w=f*f*f*(f*(f*6.-15.)+10.); float s[8]; for(int i=0;i<8;i++){ ivec3 o=ivec3(i&1,(i>>1)&1,(i>>2)&1); s[i]=dot(h3(ivec3(f0)+o,p)*2.-1.,f-vec3(o)); } return mix(mix(mix(s[0],s[1],w.x),mix(s[2],s[3],w.x),w.y),mix(mix(s[4],s[5],w.x),mix(s[6],s[7],w.x),w.y),w.z); }
void main(){ vec3 u=vec3(vUv,z); float p=0.,a=.5; for(int i=0;i<4;i++){ p+=a*g3(u,4<<i); a*=.5; } p=clamp(.5+.62*p,0.,1.); float w=w3(u,4)*.625+w3(u,8)*.25+w3(u,16)*.125; float pw=clamp(p*.55+w*.45,0.,1.); o=vec4(pw,w3(u,8)*.6+w3(u,16)*.4,w3(u,16)*.6+w3(u,32)*.4,p); }`;

const WEATHER_FS = HEAD + HASH + TILE_NOISE + /* glsl */`in vec2 vUv; out vec4 o; void main(){ float a=fb01(vUv,ivec2(4,4),5,3), b=fb01(vUv,ivec2(9,9),4,9), c=fb01(vUv,ivec2(2,2),3,14); vec2 q=vUv+.02*vec2(fb(vUv,ivec2(5,5),3,31),fb(vUv,ivec2(5,5),3,35)); float ci=fb01(q,ivec2(3,14),6,44)*fb01(vUv,ivec2(3,3),3,49); o=vec4(clamp(a*.72+b*.28,0.,1.),b,c,ci); }`;

// densité des nuages, commune au ciel et aux ombres au sol. p en km dans l'espace des nuages
export const CLOUD_GLSL = /* glsl */`
uniform sampler3D tN3; uniform sampler2D tWea; uniform float uCover;
const float CB=1.05, CT=2.15, CP=12.8;
float cloudD(vec3 p, float lod, bool fine){ float h=(p.y-CB)/(CT-CB); if(h<0.||h>1.) return 0.; vec4 w=textureLod(tWea,p.xz/CP,0.); float cov=smoothstep(1.-uCover-.16,1.-uCover+.22,w.x); if(cov<.01) return 0.; float top=mix(.35,1.,w.y); float pr=smoothstep(0.,.10,h)*(1.-smoothstep(top*.35,top,h)); vec3 q=vec3(p.x,p.y*1.15,p.z)/3.2; float b=textureLod(tN3,q,lod).x; float d=b*pr-(1.-cov*.78); if(fine&&d>-.12){ vec3 e=textureLod(tN3,q*4.+vec3(.3,.1,.7),lod).xyz; d-=(e.y*.6+e.z*.4)*.20*(1.-clamp(d*2.,0.,1.)); } return clamp(d*3.4,0.,1.); }
`;

const PANO_FS = HEAD + ATMO_GLSL + CLOUD_GLSL + /* glsl */`uniform sampler2D tT,tM; uniform vec3 sunD,moonD; uniform vec3 sunE,moonE,airglow; uniform vec2 drift; uniform int steps; uniform float seed; in vec2 vUv; out vec4 o;
vec3 T(float r, float mu){ return hitsGround(r,mu)?vec3(0):texture(tT,tUv(r,mu)).rgb; }
vec3 MS(float r, float mu){ return texture(tM,vec2(mu*.5+.5,sqrt(clamp((r-RG)/100.,0.,1.)))).rgb; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec2 e=vUv*2.-1.; vec2 a=vec2(e.x+e.y,e.x-e.y)*.5; vec3 d=normalize(vec3(a.x,1.-abs(a.x)-abs(a.y),a.y)); d=normalize(vec3(d.x,max(d.y,.0008),d.z));
  float r0=RG+.12; float tm=hitTop(r0,d.y); vec3 L=vec3(0), Tr=vec3(1); const int N=26; float cs=dot(d,sunD), cm=dot(d,moonD); float pt=0.;
  for(int i=0;i<N;i++){ float u=(float(i)+1.)/float(N); float t=tm*u*u; float dt=t-pt; float tt=pt+dt*.5; pt=t; vec3 p=vec3(0,r0,0)+d*tt; float r=length(p), x,m,z; dens(r-RG,x,m,z); vec3 R=BR*x, Mi=vec3(BMS*m), ex=R+BME*m+BO*z; vec3 st=exp(-ex*dt); float ms=dot(p,sunD)/r, mm=dot(p,moonD)/r;
    vec3 S=sunE*(T(r,ms)*(R*phR(cs)+Mi*phM(cs,.78))+MS(r,ms)*(R+Mi)) + moonE*(T(r,mm)*(R*phR(cm)+Mi*phM(cm,.78))+MS(r,mm)*(R+Mi)); L+=Tr*(S-S*st)/ex; Tr*=st; }
  L+=airglow*(.6+.4*(1.-d.y));
  // cirrus
  float al=1.; { float t=7./max(d.y,.03); vec2 q=(d.xz*t+drift*.6)/22.; float c=texture(tWea,q).w; c=smoothstep(.16,.62,c)*.42*smoothstep(.03,.22,d.y); vec3 cl=sunE*T(RG+7.,sunD.y)*(.055+.35*phM(cs,.6))+moonE*T(RG+7.,moonD.y)*(.06+.35*phM(cm,.6))+(L)*.35; L=mix(L,cl,c); al*=1.-c*.75; }
  // cumulus
  if(d.y>.004){ float ry=RG*d.y; float t0=-ry+sqrt(ry*ry+2.*RG*CB+CB*CB), t1=-ry+sqrt(ry*ry+2.*RG*CT+CT*CT); float dmax=46.; if(t0<dmax){ t1=min(t1,t0+9.); float ds=(t1-t0)/float(steps); float j=ign(gl_FragCoord.xy+seed); float tc=1.; vec3 lc=vec3(0); float wd=0.,ws=0.; vec3 sE=sunE*T(RG+1.6,sunD.y), mE=moonE*T(RG+1.6,moonD.y); vec3 aT=MS(RG+1.5,sunD.y)*sunE*8.+sunE*T(RG+1.6,max(sunD.y,0.))*.035+moonE*MS(RG+1.5,moonD.y)*8.+airglow*1.4; vec3 aB=L*.55+aT*.30; float ph=mix(phM(cs,.72),phM(cs,-.2),.45)+.05, pm=mix(phM(cm,.72),phM(cm,-.2),.45)+.05; vec3 lD=sunD.y>-.06?sunD:moonD; lD=normalize(vec3(lD.x,max(lD.y,.12),lD.z));
    for(int i=0;i<steps;i++){ float t=t0+(float(i)+j)*ds; vec3 p=d*t; p.y=length(vec3(0,RG,0)+d*t)-RG; p.xz+=drift; float D=cloudD(p,0.,true); if(D>.002){ float od=0.; for(int k=1;k<=4;k++){ float s=.075*float(k*k)*.5; od+=cloudD(p+lD*s,1.,k<3)*(.075*float(2*k-1)*.5); } float ext=26.; float be=exp(-od*ext), b2=exp(-od*ext*.22)*.38; float pw=1.-.55*exp(-D*4.5); float hh=clamp((p.y-CB)/(CT-CB),0.,1.); vec3 S=(sE*ph+mE*pm*.30)*(be+b2)*pw*4.4+mix(aB,aT,hh)*(.55+.45*hh)*.9; float st=exp(-D*ext*ds); lc+=tc*S*(1.-st); wd+=tc*(1.-st)*t; ws+=tc*(1.-st); tc*=st; if(tc<.015) break; } }
    float dist=ws>0.?wd/ws:t0; float hz=exp(-dist/26.)*smoothstep(dmax,dmax*.45,t0); vec3 cc=mix(L*(1.-tc),lc,hz); L=L*tc+cc; al*=mix(1.,tc,hz); } }
  o=vec4(max(L,0.),al); }`;

const CSH_FS = HEAD + CLOUD_GLSL + /* glsl */`in vec2 vUv; out vec4 o; void main(){ float od=0.; for(int i=0;i<10;i++){ float y=CB+(float(i)+.5)/10.*(CT-CB); od+=cloudD(vec3(vUv.x*CP,y,vUv.y*CP),1.,false)*(CT-CB)/10.; } o=vec4(exp(-od*14.)); }`;

const rs = (fs, uniforms = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: HEAD + FULL_VS, fragmentShader: fs, uniforms });

export class Atmosphere {
  constructor(renderer, q) {
    this.r = renderer; this.quad = new FullQuad();
    const F = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.tT = new THREE.WebGLRenderTarget(256, 64, F); this.tM = new THREE.WebGLRenderTarget(32, 32, F);
    this.n3 = new THREE.WebGL3DRenderTarget(64, 64, 64, { depthBuffer: false, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const t3 = this.n3.texture; t3.wrapS = t3.wrapT = t3.wrapR = THREE.RepeatWrapping; t3.generateMipmaps = false; t3.minFilter = t3.magFilter = THREE.LinearFilter;
    this.wea = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.csh = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, format: THREE.RedFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    this.size = q.skySize; this.tiles = Math.round(Math.sqrt(q.skyTiles));
    const P = { ...F, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter };
    this.pano = [new THREE.WebGLRenderTarget(this.size, this.size, P), new THREE.WebGLRenderTarget(this.size, this.size, P)];
    for (const p of this.pano) p.texture.generateMipmaps = false;
    this.cur = 0; this.tile = 0; this.panoDrift = [new THREE.Vector2(), new THREE.Vector2()];
    this.cover = { value: 0.44 };
    this.mat = rs(PANO_FS, { tT: { value: this.tT.texture }, tM: { value: this.tM.texture }, tN3: { value: t3 }, tWea: { value: this.wea.texture }, uCover: this.cover, sunD: { value: new THREE.Vector3() }, moonD: { value: new THREE.Vector3() }, sunE: { value: new THREE.Vector3() }, moonE: { value: new THREE.Vector3() }, airglow: { value: new THREE.Vector3() }, drift: { value: new THREE.Vector2() }, steps: { value: q.skySteps }, seed: { value: 0 } });
    // table de transmittance côté JS
    this.TW = 96; this.TH = 24; this.table = new Float32Array(this.TW * this.TH * 3);
    for (let j = 0; j < this.TH; j++) for (let i = 0; i < this.TW; i++) { const h = 60 * (j / (this.TH - 1)) ** 2, mu = -0.2 + 1.2 * (i / (this.TW - 1)) ** 2, o = transInt(RG + 0.01 + h, mu); this.table.set(o, (j * this.TW + i) * 3); }
  }
  build() {
    const r = this.r, prev = r.getRenderTarget();
    const go = (rt, m, l) => { r.setRenderTarget(rt, l); this.quad.draw(r, m); m.dispose(); };
    go(this.tT, rs(TRANS_FS)); go(this.tM, rs(MS_FS, { tT: { value: this.tT.texture } }));
    const n = rs(N3_FS, { z: { value: 0 } });
    for (let i = 0; i < 64; i++) { n.uniforms.z.value = (i + 0.5) / 64; r.setRenderTarget(this.n3, i); this.quad.draw(r, n); }
    n.dispose();
    go(this.wea, rs(WEATHER_FS));
    go(this.csh, rs(CSH_FS, { tN3: { value: this.n3.texture }, tWea: { value: this.wea.texture }, uCover: this.cover }));
    r.setRenderTarget(prev);
  }
  // trans. vers une direction d'élévation mu depuis l'altitude h (km)
  trans(h, mu, out) {
    if (mu < -0.2) { out[0] = out[1] = out[2] = 0; return out; }
    const x = Math.min(this.TW - 1.001, Math.sqrt((Math.min(1, mu) + 0.2) / 1.2) * (this.TW - 1)), y = Math.min(this.TH - 1.001, Math.sqrt(Math.min(60, h) / 60) * (this.TH - 1));
    const i = x | 0, j = y | 0, u = x - i, v = y - j, T = this.table, W = this.TW;
    for (let c = 0; c < 3; c++) { const a = (j * W + i) * 3 + c; out[c] = (T[a] * (1 - u) + T[a + 3] * u) * (1 - v) + (T[a + W * 3] * (1 - u) + T[a + W * 3 + 3] * u) * v; }
    return out;
  }
  // radiance du ciel (diffusion simple + appoint multiple), pour l'ambiance
  sky(dx, dy, dz, sun, E, out) {
    const r0 = RG + 0.12, tm = Math.max(0, -r0 * dy + Math.sqrt(r0 * r0 * (dy * dy - 1) + RT * RT)), N = 9;
    let od0 = 0, od1 = 0, od2 = 0, pt = 0; const c = dx * sun.x + dy * sun.y + dz * sun.z;
    const pr = 0.0596831 * (1 + c * c), g = 0.76, k = 1 + g * g - 2 * g * c, pm = 0.0795775 * (1 - g * g) / (k * Math.sqrt(k)), T = [0, 0, 0];
    out[0] = out[1] = out[2] = 0;
    for (let i = 0; i < N; i++) {
      const u = (i + 1) / N, t = tm * u * u, dt = t - pt, tt = pt + dt * 0.5; pt = t;
      const py = r0 + dy * tt, px = dx * tt, pz = dz * tt, r = Math.sqrt(px * px + py * py + pz * pz), h = r - RG;
      const x = Math.exp(-h / 8), m = Math.exp(-h / 1.2), o = Math.max(0, 1 - Math.abs(h - 25) / 15);
      this.trans(h, (px * sun.x + py * sun.y + pz * sun.z) / r, T);
      const day = Math.max(0, Math.min(1, (sun.y + 0.12) / 0.24));
      for (let q = 0; q < 3; q++) {
        const ex = BR[q] * x + BME * m + BO[q] * o, od = (q === 0 ? od0 : q === 1 ? od1 : od2) + ex * dt * 0.5;
        out[q] += Math.exp(-od) * (T[q] * (BR[q] * x * pr + BMS * m * pm) + 0.018 * day * day * (BR[q] * x + BMS * m)) * dt * E[q];
        if (q === 0) od0 += ex * dt; else if (q === 1) od1 += ex * dt; else od2 += ex * dt;
      }
    }
    return out;
  }
  setLight(s) { const u = this.mat.uniforms; u.sunD.value.copy(s.sun); u.moonD.value.copy(s.moon); u.sunE.value.fromArray(s.sunE); u.moonE.value.fromArray(s.moonE); u.airglow.value.fromArray(s.airglow); }

  // calcule n tuiles du prochain ciel ; quand il est complet, il devient le ciel affiché
  update(n, driftX, driftZ, full = false) {
    const r = this.r, T = this.tiles, back = this.pano[1 - this.cur], S = this.size / T, prev = r.getRenderTarget();
    if (full) this.tile = 0;
    if (this.tile === 0) { this.next = { x: driftX, y: driftZ }; this.frozen = true; this.mat.uniforms.drift.value.set(driftX, driftZ); }
    let count = full ? T * T : n; const u = this.mat.uniforms;
    if (full) { back.scissorTest = false; r.setRenderTarget(back); this.quad.draw(r, this.mat); this.tile = T * T; } else {
      back.scissorTest = true;
      while (count-- > 0 && this.tile < T * T) { const i = this.tile % T, j = (this.tile / T) | 0; back.scissor.set(i * S, j * S, S, S); r.setRenderTarget(back); this.quad.draw(r, this.mat); this.tile++; }
      back.scissorTest = false;
    }
    let swapped = false;
    if (this.tile >= T * T) {
      const gl = r.getContext(); r.setRenderTarget(null); r.state.bindTexture(gl.TEXTURE_2D, r.properties.get(back.texture).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); r.state.unbindTexture();
      this.cur = 1 - this.cur; this.panoDrift[this.cur].set(this.next.x, this.next.y); this.tile = 0; swapped = true;
    }
    r.setRenderTarget(prev);
    return swapped;
  }
  get texture() { return this.pano[this.cur].texture; }
  dispose() { for (const t of [this.tT, this.tM, this.n3, this.wea, this.csh, ...this.pano]) t.dispose(); this.mat.dispose(); this.quad.dispose(); }
}

function transInt(r, mu) {
  if (mu < 0 && r * r * (mu * mu - 1) + RG * RG >= 0) return [0, 0, 0];
  const d = Math.max(0, -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + RT * RT))), N = 40, dt = d / N; let a = 0, b = 0, c = 0;
  for (let i = 0; i < N; i++) { const t = (i + 0.5) * dt, h = Math.sqrt(r * r + t * t + 2 * r * mu * t) - RG; const x = Math.exp(-h / 8), m = Math.exp(-h / 1.2), o = Math.max(0, 1 - Math.abs(h - 25) / 15); a += (BR[0] * x + BME * m + BO[0] * o) * dt; b += (BR[1] * x + BME * m + BO[1] * o) * dt; c += (BR[2] * x + BME * m + BO[2] * o) * dt; }
  return [Math.exp(-a), Math.exp(-b), Math.exp(-c)];
}
