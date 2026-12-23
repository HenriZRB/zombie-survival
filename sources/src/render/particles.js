// Particules et impacts : fumée éclairée, étincelles, feu, éclats, éclairs de bouche, gouttes ; traces sur les surfaces ; faisceau laser.
import * as THREE from 'three';
import { mat, COMMON, LIGHT, OUT } from './shared.js';
import { bloodSheets } from './assets.js';

export const PT = { smoke: 0, spark: 1, fire: 2, chip: 3, flash: 4, drop: 5, ring: 6, glow: 7, splash: 8, jet: 9, flame: 10, gush: 11 };
const dark = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; }, SHEET = { gu: { value: dark() }, ta: { value: dark() }, on: false };
export const loadBlood = small => { if (SHEET.on) return; SHEET.on = true; bloodSheets(small).then(s => { SHEET.gu.value = s.gu; SHEET.ta.value = s.ta; }).catch(e => console.warn('sang', e)); };
const BLEND = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const VS = /* glsl */`
${COMMON}
in vec3 position; in vec4 iP,iV,iC,iT; out vec2 vQ; out vec4 vC; flat out vec4 vT; out vec3 vP;
void main(){ vec3 V=normalize(uCam-iP.xyz), R=normalize(cross(vec3(0.,1.,0.),V)+vec3(1e-5,0.,0.)), U=cross(V,R); float c=cos(iV.w), s=sin(iV.w); vec2 q=position.xy; float L=length(iV.xyz); vec3 p;
 if(iT.x>10.5){ vec3 a=iV.xyz/max(L,1e-4); vec3 sd=cross(a,V); sd/=max(length(sd),1e-3); if(sd.y<0.) sd=-sd; float u=.5+.5*q.x, v=.5-.5*q.y; p=iP.xyz+a*((u-.12)*iP.w)+sd*((.44-v)*iP.w)+V*.05; } else if(L>1e-4){ vec3 a=iV.xyz/L; vec3 sd=normalize(cross(a,V)); p=iP.xyz+sd*q.x*iP.w-a*L*(.5-.5*q.y); } else { vec2 r=vec2(q.x*c-q.y*s,q.x*s+q.y*c); p=iP.xyz+(R*r.x+U*r.y)*iP.w; }
 vQ=q; vC=iC; vT=iT; vP=p; gl_Position=uVP*vec4(p,1.); }`;
const FS = /* glsl */`
${COMMON}
${LIGHT}
${OUT}
uniform float uGlow; uniform sampler2D uGu; in vec2 vQ; in vec4 vC; flat in vec4 vT; in vec3 vP;
vec2 cell(float f, float v, vec2 p){ f=min(f,19.); vec2 c=vec2(mod(f,5.),floor(f/5.)+v*4.); return textureLod(uGu,(c+clamp(p,.004,.996))/vec2(5.,8.),0.).rg; }
void main(){ int k=int(vT.x+.5); float l=vT.y, sd=vT.z, r=length(vQ); vec3 c=vec3(0.); float a=0.;
 if(k==0){ if(r>1.) discard; vec4 n=texture(uNoise,vQ*.22+sd*vec2(3.7,1.9)+vec2(0.,-uTime*.02)); vec4 m=texture(uNoise,vQ*.55+sd*vec2(1.3,5.1)); float d=(1.-r*r)*(.35+.9*n.x+.45*(m.y-.5))-.25-l*.35; a=smoothstep(0.,.55,d)*vC.a; float h=.5+.5*vQ.y*.8; vec3 li=ambient(vec3(0.,h*2.-1.,0.))*indoor(vP)+uSunCol*(.20+.30*h+.5*pow(sat(dot(normalize(vP-uCam),uSunDir)),6.)); for(int i=0;i<4;i++){ vec3 q=uPt[i].xyz-vP; float d2=dot(q,q), rr=uPt[i].w; li+=uPc[i]*pow(sat(1.-d2/(rr*rr)),2.)/(.5+d2)*.6; } c=vC.rgb*li*a; }
 else if(k==1){ float w=1.-abs(vQ.x), y=.5+.5*vQ.y; float e=pow(w,2.2)*smoothstep(0.,.25,y)*smoothstep(1.02,.55,y*.9); c=vC.rgb*uGlow*e*vC.a*3.; }
 else if(k==2){ if(r>1.) discard; vec4 n=texture(uNoise,vQ*.30+sd*vec2(2.7,4.9)+vec2(0.,-l*.35)); vec4 m=texture(uNoise,vQ*.8+sd*vec2(5.3,1.1)-vec2(0.,l*.5)); float d=(1.-r)*1.25+(n.x-.5)*1.3+(m.y-.5)*.6-l*1.05; float e=smoothstep(.05,.55,d); float h=sat(d*1.2-l*.35); vec3 f=mix(vec3(.45,.075,.018),vec3(1.,.42,.10),smoothstep(.05,.45,h)); f=mix(f,vec3(1.,.86,.55),smoothstep(.45,.95,h)); c=f*uGlow*e*vC.a*2.2; a=e*vC.a*.55*(1.-h); }
 else if(k==3){ vec2 q=abs(vQ); if(q.x+q.y*(.6+.5*sd)>1.) discard; float n=texture(uNoise,vQ*.2+sd).x; vec3 li=ambient(vec3(0.,1.,0.))*indoor(vP)+uSunCol*(.25+.75*fract(sd*7.3+l*3.)); a=vC.a; c=vC.rgb*(.6+.8*n)*li*a; }
 else if(k==4){ float an=atan(vQ.y,vQ.x), ra=.5+.5*sin(an*(5.+floor(sd*3.))+sd*20.); ra*=.55+.45*sin(an*9.+sd*50.); float e=smoothstep(.18+.82*ra*ra,.0,r); e=e*e+.9*smoothstep(.34,.0,r); c=mix(vec3(1.,.46,.13),vec3(1.,.88,.62),smoothstep(.4,1.2,e))*uGlow*e*vC.a*3.4*vC.rgb; }
 else if(k==5){ if(r>1.) discard; vec3 li=ambient(vec3(0.,1.,0.))*indoor(vP)+uSunCol*.7; float hi=smoothstep(.35,.0,length(vQ-vec2(-.3,.35))); a=vC.a*smoothstep(1.,.8,r); c=(vC.rgb*li+hi*li*.6)*a; }
 else if(k==6){ float w=.10+.12*(1.-l); float e=smoothstep(w,0.,abs(r-.82)); a=e*vC.a*(1.-l); c=vC.rgb*(ambient(vec3(0.,1.,0.))+uSunCol*.6)*a; }
 else if(k==8){ if(r>1.) discard; float an=atan(vQ.y,vQ.x); vec4 n=texture(uNoise,vQ*.30+sd*vec2(5.7,2.3)), m=texture(uNoise,vQ*.95+sd*vec2(2.1,8.3)); float ray=texture(uNoise,vec2(an*.62+sd*9.,r*.16+sd*3.)).x; float f=(1.-r)*.95+(n.x-.5)*1.15+(ray-.5)*1.5+(m.x-.5)*.55-l*.72; a=smoothstep(.20,.27,f)*vC.a; vec3 li=ambient(vec3(0.,.6,0.))*indoor(vP)+uSunCol*.55; for(int i=0;i<4;i++){ vec3 q=uPt[i].xyz-vP; float d2=dot(q,q), rr=uPt[i].w; li+=uPc[i]*pow(sat(1.-d2/(rr*rr)),2.)/(.5+d2)*.5; } float th=smoothstep(.22,.75,f); vec2 gr=vec2(dFdx(f),dFdy(f)); float hi=smoothstep(.55,.95,m.y+.35*th)*th; c=(vC.rgb*mix(1.35,.42,th)*li+hi*li*.10+gr.x*0.)*a; }
 else if(k==9){ float w=abs(vQ.x), y=.5+.5*vQ.y; float n=texture(uNoise,vec2(sd*7.+vQ.x*.10,y*.35+sd*3.)).x; float wd=smoothstep(0.,.55,y)*(.35+1.1*n)*smoothstep(1.02,.86,y); a=smoothstep(wd,wd*.70,w)*step(.05,wd)*vC.a; vec3 li=ambient(vec3(0.,.8,0.))*indoor(vP)+uSunCol*.6; float hi=smoothstep(.30,.0,abs(vQ.x+.25))*wd; c=(vC.rgb*li+hi*li*.10)*a; }
 else if(k==10){ float y=1.-(.5+.5*vQ.y), x=abs(vQ.x); y=.5+.5*vQ.y; float n=texture(uNoise,vec2(vQ.x*.25+sd*9.,y*.45+sd*5.)).x; float wd=smoothstep(0.,.18,y)*pow(1.-y,.75)*(.55+.9*n); float e=smoothstep(wd,wd*.15,x); float co=smoothstep(wd*.45,0.,x)*smoothstep(.75,.1,y); c=(vec3(1.,.40,.10)*e*1.6+vec3(1.,.86,.58)*co*3.4)*uGlow*vC.a; }
 else if(k==11){ float f=l*19.5, i=floor(f), v=step(.5,fract(sd*7.)); vec2 p=vec2(.5+.5*vQ.x,.5-.5*vQ.y); vec2 t=mix(cell(i,v,p),cell(i+1.,v,p),smoothstep(.25,.75,f-i)); a=smoothstep(.04,.55,t.x)*vC.a; vec3 li=ambient(vec3(0.,.7,0.))*indoor(vP)+uSunCol*.55; for(int j=0;j<4;j++){ vec3 q=uPt[j].xyz-vP; float d2=dot(q,q), rr=uPt[j].w; li+=uPc[j]*pow(sat(1.-d2/(rr*rr)),2.)/(.5+d2)*.5; } if(uHlD.w>0.){ vec3 q=uHlP.xyz-vP; float d2=dot(q,q); li+=vec3(1.,.90,.74)*uHlD.w*(dot(uHlS,uHlS)<1e-5?.34:.12)*smoothstep(.72,.97,dot(-normalize(q),uHlD.xyz))/(1.+d2*.10); } c=(vC.rgb*mix(1.35,.38,t.x)*li+t.y*li*vec3(.075,.050,.047))*a; }
 else { float e=pow(sat(1.-r),2.5); c=vC.rgb*uGlow*e*vC.a; }
 if(a<.002&&dot(c,vec3(1.))<.0005) discard; oCol=vec4(k==1||k==4||k==7||k==10?c:mix(c,fogged(c/max(a,.02),vP)*a,step(.02,a)*step(float(k),1.)),a); }`;

export class Particles {
  constructor(q, S, scene, map) {
    this.max = q.detail ? 1100 : 420; this.map = map; this.scene = scene; this.n = 0; this.q = q; const N = this.max; this.F = {}; for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 's0', 's1', 'r', 'vr', 'cr', 'cg', 'cb', 'a', 't', 'T', 'g', 'd', 'k', 'sd', 'st', 'b']) this.F[k] = new Float32Array(N);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.ib = new THREE.InstancedInterleavedBuffer(new Float32Array(N * 16), 16).setUsage(THREE.DynamicDrawUsage); ['iP', 'iV', 'iC', 'iT'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4))); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    loadBlood(!q.detail); this.mat = mat(q, S, { uGu: SHEET.gu }, VS, FS, BLEND); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 4000; scene.add(this.mesh); this.ord = [];
  }
  // o : k type, p, v, s taille début, e taille fin, c couleur, a opacité, T durée, g gravité, d freinage, r rotation, vr, st étirement, b rebond
  add(o) { if (!Number.isFinite(o.p.x + o.p.y + o.p.z + (o.v ? o.v.x + o.v.y + o.v.z : 0))) return; if (this.n >= this.max) { if (o.low) return; this.n--; this.copy(0, this.n); } const F = this.F, i = this.n++; F.x[i] = o.p.x; F.y[i] = o.p.y; F.z[i] = o.p.z; const v = o.v || o.p; F.vx[i] = o.v ? v.x : 0; F.vy[i] = o.v ? v.y : 0; F.vz[i] = o.v ? v.z : 0; F.s0[i] = o.s; F.s1[i] = o.e ?? o.s; F.r[i] = o.r ?? Math.random() * 6.28; F.vr[i] = o.vr || 0; const c = o.c || [1, 1, 1]; F.cr[i] = c[0]; F.cg[i] = c[1]; F.cb[i] = c[2]; F.a[i] = o.a ?? 1; F.t[i] = o.t || 0; F.T[i] = o.T; F.g[i] = o.g || 0; F.d[i] = o.d || 0; F.k[i] = o.k; F.sd[i] = Math.random(); F.st[i] = o.st || 0; F.b[i] = o.b || 0; }
  copy(a, b) { for (const k in this.F) this.F[k][a] = this.F[k][b]; }
  update(dt, cam, wx, wz) {
    const F = this.F, A = this.ib.array; for (let i = 0; i < this.n; i++) { F.t[i] += dt; if (F.t[i] >= F.T[i]) { this.n--; if (i < this.n) { this.copy(i, this.n); i--; } continue; } const q = Math.exp(-F.d[i] * dt), sm = F.k[i] === 0; F.vx[i] = F.vx[i] * q + (sm ? wx * dt * 0.9 : 0); F.vy[i] = F.vy[i] * q - F.g[i] * dt; F.vz[i] = F.vz[i] * q + (sm ? wz * dt * 0.9 : 0); F.x[i] += F.vx[i] * dt; F.y[i] += F.vy[i] * dt; F.z[i] += F.vz[i] * dt; F.r[i] += F.vr[i] * dt; if (F.b[i] > 0 && F.vy[i] < 0) { const h = this.map.height(F.x[i], F.z[i]) + 0.012; if (F.y[i] < h) { F.y[i] = h; F.vy[i] *= -F.b[i]; F.vx[i] *= 0.45; F.vz[i] *= 0.45; F.vr[i] *= 0.4; if (Math.abs(F.vy[i]) < 0.4) { F.vy[i] = F.vx[i] = F.vz[i] = F.vr[i] = 0; F.g[i] = 0; F.b[i] = 0; } } } }
    const n = this.n, O = this.ord; O.length = n; for (let i = 0; i < n; i++) O[i] = [i, (F.x[i] - cam.x) ** 2 + (F.y[i] - cam.y) ** 2 + (F.z[i] - cam.z) ** 2]; O.sort((a, b) => b[1] - a[1]);
    for (let j = 0; j < n; j++) { const i = O[j][0], o = j * 16, u = F.t[i] / F.T[i], k = F.k[i], ez = k === 0 || k === 2 || k === 6 || k === 8 ? 1 - (1 - u) ** 2.4 : u; A[o] = F.x[i]; A[o + 1] = F.y[i]; A[o + 2] = F.z[i]; A[o + 3] = F.s0[i] + (F.s1[i] - F.s0[i]) * ez; const st = k === 11 ? 1 : F.st[i]; A[o + 4] = F.vx[i] * st; A[o + 5] = F.vy[i] * st; A[o + 6] = F.vz[i] * st; A[o + 7] = F.r[i]; A[o + 8] = F.cr[i]; A[o + 9] = F.cg[i]; A[o + 10] = F.cb[i]; const fade = k === 0 ? Math.min(1, u * 9) * (1 - u) ** 0.8 : k === 3 || k === 5 || k === 9 ? Math.min(1, (1 - u) * 5) : k === 8 || k === 11 ? 1 : k === 4 ? 1 - u * 0.6 : 1 - u * u; A[o + 11] = F.a[i] * fade; A[o + 12] = k; A[o + 13] = u; A[o + 14] = F.sd[i]; A[o + 15] = 0; }
    const g = this.mesh.geometry; g.instanceCount = n; this.mesh.visible = n > 0; if (n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * 16); this.ib.needsUpdate = true; }
  }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); }
}

// traces : trous de balle, brûlures, entailles
export const DT = { metal: 0, wood: 1, stone: 2, dirt: 3, scorch: 4, burn: 5, cut: 6, glass: 7, graze: 8, blood: 9, pool: 10, chop: 11 };
export class Decals {
  constructor(q, S, scene) {
    this.max = q.detail ? 420 : 160; this.tags = []; this.i = 0; this.n = 0; this.scene = scene; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.ib = new THREE.InstancedInterleavedBuffer(new Float32Array(this.max * 12), 12).setUsage(THREE.DynamicDrawUsage); ['iA', 'iQ', 'iK'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4))); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.uT = { value: 0 }; this.mat = mat(q, S, { uNow: this.uT, uTa: SHEET.ta }, /* glsl */`
${COMMON}
in vec3 position; in vec4 iA,iQ,iK; out vec2 vQ; flat out vec4 vK; out vec3 vP,vN; flat out vec3 vX,vY; vec3 qr(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); } void main(){ vX=qr(iQ,vec3(1.,0.,0.)); vY=qr(iQ,vec3(0.,1.,0.)); vN=qr(iQ,vec3(0.,0.,1.)); vec3 p=iA.xyz+qr(iQ,vec3(position.xy*iA.w,0.)); float d=distance(p,uCam); p+=vN*(.004+d*.0012); vQ=position.xy; vK=iK; vP=p; gl_Position=uVP*vec4(p,1.); }`, /* glsl */`
${COMMON}
${LIGHT}
${OUT}
uniform float uGlow,uNow; uniform sampler2D uTa; in vec2 vQ; flat in vec4 vK; in vec3 vP,vN; flat in vec3 vX,vY;
float ta(vec2 q, float n){ vec2 p=clamp(vec2(.5+.5*q.x,.5-.5*q.y),.008,.992); return texture(uTa,(vec2(mod(n,4.),floor(n/4.))+p)*.25).r; }
void main(){ int k=int(vK.x+.5); float sd=vK.y, age=uNow-vK.z; float r=length(vQ), an=atan(vQ.y,vQ.x); vec4 n=texture(uNoise,vQ*.18+sd*vec2(3.1,7.7)), m=texture(uNoise,vQ*.6+sd*5.3); float w=r+(n.x-.5)*.5+(m.y-.5)*.25; vec3 li=ambient(vN)*indoor(vP)+uSunCol*sat(dot(vN,uSunDir))*sunShadow(vP,vN,gl_FragCoord.xy,1.)*terrainShadow(vP); vec3 c=vec3(0.); float a=0., e=0.;
 if(k==0){ float h=smoothstep(.36,.28,r); float ring=smoothstep(.30,.38,r)*smoothstep(.72,.46,w); c=mix(vec3(.42,.40,.37),vec3(.008),h); a=max(h,ring*.9); }
 else if(k==1){ float h=smoothstep(.30,.20,w); float sp=smoothstep(.95,.25,r+.35*abs(vQ.x)*3.*(.4+n.z))*step(.35,m.x+.25*(1.-r)); c=mix(vec3(.36,.255,.15),vec3(.015,.010,.007),h); a=max(h,sp*.85); }
 else if(k==2){ float h=smoothstep(.26,.14,w); float sp=smoothstep(.80,.58,w); c=mix(vec3(.46,.44,.40)*(.7+.6*m.x),vec3(.045,.04,.035),h); a=max(h,sp*.8); }
 else if(k==3){ float h=smoothstep(.95,.25,w); c=vec3(.040,.030,.020); a=h*.8; }
 else if(k==4){ float h=smoothstep(1.,.15,w); float ray=.7+.3*sin(an*11.+sd*20.+n.x*6.); c=vec3(.016,.013,.011); a=h*(.55+.45*ray)*.93; e=0.; }
 else if(k==5){ float h=smoothstep(.62,.1,w); c=vec3(.010,.008,.007); a=smoothstep(1.,.35,w)*.9; float hot=exp(-age*1.5)*h; c+=vec3(1.,.36,.08)*uGlow*hot*1.6/max(dot(li,vec3(.33)),.02); }
 else if(k==7){ float rr=r+(n.x-.5)*.10; float h=smoothstep(.13,.09,rr); float cr=0.; for(int i=0;i<9;i++){ float t=float(i)*.698+sd*6.+.35*sin(sd*40.+float(i)*2.4); vec2 q=vec2(cos(t),sin(t)); float al=dot(vQ,q), pe=abs(dot(vQ,vec2(-q.y,q.x))+.05*sin(al*9.+float(i))); float len=.45+.5*fract(sd*17.3+float(i)*.37); cr=max(cr,smoothstep(.030,.004,pe)*step(.05,al)*smoothstep(len,len*.55,al)); } float ring=smoothstep(.030,.004,abs(rr-.30-.05*sin(an*5.+sd*9.)))*.7+smoothstep(.026,.004,abs(rr-.55-.06*sin(an*4.+sd*5.)))*.4; float fr=smoothstep(.34,.10,rr)*.55; float w2=max(max(cr,ring),fr); c=mix(vec3(.78,.82,.80),vec3(.015),h); a=max(h*.95,w2*.80); }
 else if(k==8){ float h=smoothstep(.17,.03,abs(vQ.y)+.05*n.x)*smoothstep(1.,.35,abs(vQ.x)); float sp=smoothstep(.42,.10,abs(vQ.y)+(m.x-.5)*.3)*smoothstep(1.,.2,abs(vQ.x))*.6; c=mix(vec3(.50,.47,.42),vec3(.10,.09,.08),h*.7); a=max(h,sp); }
 else if(k==9||k==10){ float cn=floor(sd), g=k==10?.06+.86*(1.-exp(-age*.16)):0., e2=.022; float t=ta(vQ,cn), tx=ta(vQ+vec2(e2,0.),cn), ty=ta(vQ+vec2(0.,e2),cn); float th=1.-g; float q=k==10?smoothstep(th,th+.055,t):smoothstep(.10,.34,t); if(q*vK.w<.02) discard; float tk=k==10?smoothstep(th,th+.35,t):t; float dry=k==10?smoothstep(25.,150.,age):smoothstep(6.,55.,age)*(1.-.35*tk); vec3 bl=mix(mix(vec3(.062,.0038,.0028),vec3(.021,.0016,.0014),smoothstep(.15,.85,tk)),vec3(.024,.0062,.0044),dry)*(.80+.40*m.x);
   float ed=k==10?smoothstep(th+.09,th,t)*.9:0.; vec3 nn=normalize(vN+(-vX*(tx-t)-vY*(ty-t))*(k==10?ed*6.:5.)*(1.-dry*.6)); vec3 V=normalize(uCam-vP); float sh=sunShadow(vP,vN,gl_FragCoord.xy,1.)*terrainShadow(vP); vec3 o=shade(vP,V,Surf(bl,nn,mix(k==10?.09:.17,.72,dry),0.,indoor(vP),0.),sh); a=q*vK.w*mix(.86,.97,tk); oCol=vec4(fogged(o,vP)*a,a); return; }
 else if(k==11){ float h=smoothstep(.62,.30,abs(vQ.y)+.10*n.x+.22*abs(vQ.x))*smoothstep(1.,.75,abs(vQ.x)); float in2=smoothstep(.34,.05,abs(vQ.y)); c=mix(vec3(.52,.36,.20),vec3(.34,.21,.11),in2)*(.7+.6*m.x); a=h; }
 else { float h=smoothstep(.14,.02,abs(vQ.y+.05*sin(vQ.x*4.)))*smoothstep(1.,.6,abs(vQ.x)); c=vec3(.03,.022,.016); a=h*.85; }
 a*=vK.w; if(a<.02) discard; vec3 o=c*li*a; oCol=vec4(mix(o,fogged(c*li,vP)*a,.9),a); }`, { ...BLEND, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 100; this.mesh.visible = false; scene.add(this.mesh);
  }
  // tag : nom commun à plusieurs traces, pour les retirer ensemble ; dir : sens d'une éraflure
  add(k, p, n, s, str = 1, tag = null, dir = null, cell = -1) {
    if (!Number.isFinite(p.x + p.y + p.z + n.x + n.y + n.z)) return; const A = this.ib.array, o = this.i * 12, q = Decals.q.setFromUnitVectors(Decals.z, n); let an = k === 6 || k === 11 ? (Math.random() - 0.5) * (k === 11 ? 0.5 : 1.6) : Math.random() * 6.28; if (dir) { const l = Decals.v.copy(dir).applyQuaternion(Decals.r.copy(q).invert()); an = Math.atan2(l.y, l.x); } q.multiply(Decals.r.setFromAxisAngle(Decals.z, an));
    if (cell < 0 && (k === 9 || k === 10)) cell = k === 10 ? 14 + (Math.random() < 0.5 ? 1 : 0) : 4 + Math.floor(Math.random() * 7); A.set([p.x, p.y, p.z, s, q.x, q.y, q.z, q.w, k, (cell > 0 ? cell : 0) + Math.random() * 0.98, this.uT.value, str], o); this.tags[this.i] = tag; this.i = (this.i + 1) % this.max; this.n = Math.min(this.max, this.n + 1); this.mesh.geometry.instanceCount = this.n; this.mesh.visible = true; this.ib.needsUpdate = true;
  }
  drop(tag) { let u = false; for (let i = 0; i < this.n; i++) if (this.tags[i] === tag) { this.ib.array[i * 12 + 11] = 0; this.tags[i] = null; u = true; } if (u) this.ib.needsUpdate = true; }
  clear() { this.n = this.i = 0; this.mesh.geometry.instanceCount = 0; this.mesh.visible = false; }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); }
}
Decals.q = new THREE.Quaternion(); Decals.r = new THREE.Quaternion(); Decals.v = new THREE.Vector3(); Decals.z = new THREE.Vector3(0, 0, 1);

// faisceau : coeur blanc chaud, gaine ambre qui ondule
export class Beam {
  constructor(q, S, scene) { this.scene = scene; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.a = { value: new THREE.Vector4() }; this.b = { value: new THREE.Vector4() }; this.mat = mat(q, S, { uBa: this.a, uBb: this.b }, /* glsl */`
${COMMON}
in vec3 position; uniform vec4 uBa,uBb; out vec2 vQ; out float vL; void main(){ vec3 p=mix(uBa.xyz,uBb.xyz,position.y), ax=normalize(uBb.xyz-uBa.xyz), V=normalize(uCam-p), s=normalize(cross(ax,V)); float d=distance(p,uCam); p+=s*position.x*(uBa.w+d*.004); vQ=vec2(position.x,position.y); vL=distance(uBa.xyz,uBb.xyz); gl_Position=uVP*vec4(p,1.); }`, /* glsl */`
${COMMON}
${OUT}
uniform float uGlow; uniform vec4 uBb; in vec2 vQ; in float vL; void main(){ float x=abs(vQ.x), z=vQ.y*vL; float n=texture(uNoise,vec2(z*.10-uTime*3.1,uTime*.7)).y; float co=smoothstep(.16+.05*n,.02,x), sh=pow(max(0.,1.-x),3.)*(.35+.9*texture(uNoise,vec2(z*.22-uTime*6.,vQ.x*.2+uTime)).x); vec3 c=vec3(1.,.90,.70)*co*3.2+vec3(1.,.46,.13)*sh*1.4; oCol=vec4(c*uGlow*uBb.w*smoothstep(0.,.35,z),0.); }`, BLEND); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 4100; this.mesh.visible = false; scene.add(this.mesh); }
  set(a, b, w, i) { this.a.value.set(a.x, a.y, a.z, w); this.b.value.set(b.x, b.y, b.z, i); this.mesh.visible = i > 0.01; }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); }
}
