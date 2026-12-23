// Terrain : grille unique dessinée par morceaux emboîtés (du plus fin au plus large) avec fondu de forme.
import * as THREE from 'three';
import { EXT } from '../data/map.js';
import { mat, COMMON, LIGHT, OUT } from '../render/shared.js';
import { FullQuad, L, LIB } from '../render/library.js';
import { HEAD, FULL_VS } from '../render/glsl.js';

const LEVELS = 5; // tuiles de 32, 64, 128, 256, 512 m

const VS = /* glsl */`
${COMMON}
in vec2 position; in vec4 iN; uniform float uG; uniform vec4 uMr[${LEVELS}]; out vec3 vP;
void main(){ int l=int(iN.w+.5); vec2 g=position; vec2 w=iN.xy+g/uG*iN.z; float d=distance(w,uCam.xz); float m=smoothstep(uMr[l].x,uMr[l].y,d); g-=fract(g*.5)*2.*m; w=iN.xy+g/uG*iN.z; vP=vec3(w.x,groundH(w),w.y); gl_Position=uVP*vec4(vP,1.); }`;

const FS = /* glsl */`
${COMMON}
${LIGHT}
${OUT}
uniform sampler2D uNm; uniform sampler2DArray uLibA,uLibB; uniform vec4 uLibM[${LIB.length}];
in vec3 vP;
const int NL=10; const int ID[NL]=int[NL](${['herbe', 'terre', 'boue', 'gravier', 'roche', 'neige', 'mousse', 'litiere', 'sable', 'bitume'].map(n => L[n]).join(',')});
void lay(int id, vec2 xz, vec2 dx, vec2 dy, out vec4 a, out vec4 b){ float k=uLibM[id].x; a=textureGrad(uLibA,vec3(xz*k,float(id)),dx*k,dy*k); b=textureGrad(uLibB,vec3(xz*k,float(id)),dx*k,dy*k); }
void main(){
  vec2 xz=vP.xz; vec4 nr=texture(uNm,mapUv(xz)); vec3 N0; N0.xz=nr.xy*2.-1.; N0.y=sqrt(max(.02,1.-dot(N0.xz,N0.xz))); N0=normalize(N0);
  vec4 t1=texture(uT1,map2Uv(xz)), t2=texture(uT2,map2Uv(xz)); vec3 V=uCam-vP; float dist=length(V); V/=dist;
  vec4 n1=texture(uNoise,xz*.083), n2=texture(uNoise,xz*.0127), n3=texture(uNoise,xz*.31);
  float forest=t1.r, field=t1.g, wet=t1.b, sand=t1.a, sl=1.-N0.y;
  float W[NL]; float j=(n1.x-.5), k=(n2.x-.5);
  float rock=smoothstep(.20,.34,sl+j*.10+k*.10); float snow=smoothstep(92.,114.,vP.y+34.*k+16.*j)*(1.-smoothstep(.20,.40,sl+j*.2));
  float plough=smoothstep(.45,.6,field)*(1.-smoothstep(.70,.85,field)), wheat=smoothstep(.86,.97,field);
  float ru=t2.y, rs=t2.x, pu=t2.w, ps=t2.z; bool okS=abs(abs(rs)-ru)<.7, okP=abs(abs(ps)-pu)<.7;
  float ed=3.52+.55*(n1.y-.5)+.32*(n3.x-.5); float road=smoothstep(ed+.05,ed-.10,ru); float should=smoothstep(5.4,4.0,ru+j*1.5)*(1.-road);
  float pw=1.28+.8*(n1.y-.5)+.25*(n3.x-.5); float path=smoothstep(pw+.35,pw-.25,pu); float rut=okP?exp(-pow((abs(ps)-.58)/.24,2.)):0.; float mid=okP?exp(-pow(ps/.26,2.)):0.;
  W[4]=rock; W[5]=snow*(1.-rock*.75); W[8]=sand*(1.-rock); float rest=(1.-rock)*(1.-W[5])*(1.-sand);
  W[7]=rest*smoothstep(.25,.75,forest+j*.9)*.95; W[6]=rest*smoothstep(.52,.72,n1.z+forest*.22+wet*.2-.10)*(.25+.75*forest)*.75; float bare=smoothstep(.62,.80,n2.y*.6+n1.x*.4+sl*.7);
  W[1]=rest*max(max(plough,wheat*.75),bare*.8*(1.-forest)); W[2]=rest*smoothstep(.35,.85,wet+j*.5); W[3]=rest*should*.9; W[0]=max(0.,rest*(1.-max(W[1],W[2]))*(1.-W[7]*.85)*(1.-W[6]*.6)*(1.-should*.7)); W[9]=0.;
  if(path>.01){ float g=path*(1.-mid*.62*smoothstep(.4,.6,n1.x+.12)); for(int i=0;i<NL;i++) W[i]*=1.-g; W[1]+=g*.72; W[3]+=g*.42*smoothstep(.35,.7,n1.z); W[2]+=g*rut*smoothstep(.52,.72,n2.z+.10*wet); }
  float hole=smoothstep(.735,.77,n1.x*.62+n2.y*.38+.02*(n3.x-.5))*road; if(road>.01){ for(int i=0;i<NL;i++) W[i]*=1.-road; W[9]=road*(1.-hole); W[3]+=hole*.6; W[1]+=hole*.5; }
  // les 3 matières les plus fortes, mélangées par leur relief
  int a0=0,a1=0,a2=0; float w0=-1.,w1=-1.,w2=-1.; for(int i=0;i<NL;i++){ float w=W[i]; if(w>w0){ a2=a1;w2=w1;a1=a0;w1=w0;a0=i;w0=w; } else if(w>w1){ a2=a1;w2=w1;a1=i;w1=w; } else if(w>w2){ a2=i;w2=w; } }
  vec2 dx=dFdx(xz), dy=dFdy(xz); vec4 A[3], B[3]; float ww[3]; int id[3]; id[0]=a0; id[1]=a1; id[2]=a2; ww[0]=w0; ww[1]=w1; ww[2]=w2; vec3 det=vec3(0); vec3 NN=N0; float mx=-9.;
  vec2 xr=mat2(.8,.6,-.6,.8)*xz; vec2 dxr=mat2(.8,.6,-.6,.8)*dx, dyr=mat2(.8,.6,-.6,.8)*dy; float far=smoothstep(14.,70.,dist);
  for(int i=0;i<3;i++){ A[i]=vec4(0); B[i]=vec4(.5,.5,.9,1.); if(ww[i]<.02) { ww[i]=-9.; continue; } int q=ID[id[i]];
    if(id[i]==4){ vec3 an=pow(abs(N0),vec3(4.)); an/=an.x+an.y+an.z; vec3 px=dFdx(vP), py=dFdy(vP); vec4 s,t; A[i]=vec4(0); B[i]=vec4(0); vec3 sg=sign(N0); vec2 nx=vec2(0),ny=vec2(0),nz=vec2(0);
      if(an.y>.12){ lay(q,xr,dxr,dyr,s,t); A[i]+=s*an.y; B[i]+=t*an.y; ny=t.xy*2.-1.; ny=vec2(.8*ny.x+.6*ny.y,-.6*ny.x+.8*ny.y)*an.y; } if(an.x>.12){ lay(q,vP.zy,px.zy,py.zy,s,t); A[i]+=s*an.x; B[i]+=t*an.x; nx=(t.xy*2.-1.)*an.x; } if(an.z>.12){ lay(q,vP.xy,px.xy,py.xy,s,t); A[i]+=s*an.z; B[i]+=t*an.z; nz=(t.xy*2.-1.)*an.z; }
      float sm=1./max(A[i].a>0.?(an.y>.12?an.y:0.)+(an.x>.12?an.x:0.)+(an.z>.12?an.z:0.):1.,.2); A[i]*=sm; B[i]*=sm; det=vec3(ny.x+nz.x,nx.y+nz.y,ny.y+nx.x)*sm; }
    else { lay(q,i==0?xr:xz,i==0?dxr:dx,i==0?dyr:dy,A[i],B[i]); if(far>.01&&i==0){ vec4 s,t; lay(q,xz*.23,dx*.23,dy*.23,s,t); A[i]=mix(A[i],s,far*.55); B[i]=mix(B[i],t,far*.4); } }
    ww[i]+=A[i].a*.55; mx=max(mx,ww[i]); }
  vec3 col=vec3(0); vec4 bb=vec4(0); float sw=0., wr=0., wAsp=0., wGr=0., wSn=0.; vec3 dn=vec3(0);
  for(int i=0;i<3;i++){ float b=max(0.,ww[i]-mx+.16); if(b<=0.) continue; vec3 c=A[i].rgb*A[i].rgb; int t=id[i]; vec2 nn=B[i].xy*2.-1.;
    if(t==0){ float dry; vec3 gt=grassTint(xz,field,wet,forest,dry); float lum=dot(c,vec3(.33)); c=gt*(.42+.52*lum/.105); c=mix(c,gt*1.02,smoothstep(9.,46.,dist)*.86); wGr+=b; }
    if(t==1) c*=mix(vec3(1.),vec3(.80,.72,.66),plough); if(t==7) c*=mix(1.,.86,far);
    if(t==9){ wAsp+=b; } if(t==5) wSn+=b;
    if(t==4) dn+=det*b; else { if(i==0) nn=vec2(.8*nn.x+.6*nn.y,-.6*nn.x+.8*nn.y); dn+=vec3(nn.x,0.,nn.y)*b; }
    col+=c*b; bb+=vec4(0.,0.,B[i].zw)*b; sw+=b; if(t==4) wr+=b; }
  col/=sw; bb/=sw; dn/=sw; wAsp/=sw; wGr/=sw; wr/=sw; wSn/=sw; float rough=bb.z, ao=bb.w;
  // blé et friches vus de loin
  col=mix(col,vec3(.40,.292,.140)*(.8+.4*n1.y),wheat*smoothstep(18.,70.,dist)*.9);
  // sillons des labours
  if(plough>.05){ vec2 pd=vec2(-.2085,.978); float f=dot(xz+14.*vec2(n2.x-.5,n2.y-.5)*.12,pd)/.86; float fw=fwidth(f); float s=sin(f*6.2832)*plough*(1.-smoothstep(.25,.6,fw)); dn.xz+=pd*cos(f*6.2832)*.62*plough*(1.-smoothstep(.25,.6,fw)); ao*=1.-.35*plough*(.5-.5*s); col*=1.-.22*plough*(.5-.5*s); }
  // route : bandes de roulement, marquage usé, reprises
  if(road>.05&&okS){ float ls=abs(rs); float tr=exp(-pow((ls-1.05)/.32,2.))+exp(-pow((ls-2.55)/.32,2.)); col*=1.-.13*tr*road; float wear=smoothstep(.38,.62,n1.z*.55+n3.y*.45+.03); float aa=max(fwidth(rs),.012); float ln=smoothstep(.065+aa,.065-aa*.3,ls)*min(1.,.13/aa); float le=smoothstep(.055+aa,.055-aa*.3,abs(ls-3.16))*min(1.,.11/aa); float pm=max(ln*.95,le*.7)*wear*wAsp*(1.-hole); col=mix(col,vec3(.47,.455,.41)*(.7+.5*n3.x),pm*.88); rough=mix(rough,.7,pm); float pt=smoothstep(.60,.615,n2.z)*smoothstep(.73,.715,n2.z)*road; col*=1.-.24*pt; col=mix(col,col*vec3(1.16,1.05,.9)+vec3(.018,.014,.008),smoothstep(2.6,3.4,ls+j)*.6); }
  // mouillé et flaques
  float pud=0.; { float lo=smoothstep(.60,.655,n2.z*.72+.28*n1.y+.02*(n3.x-.5)); pud=max(path*rut*lo,max(hole*smoothstep(.45,.6,n2.x+.1),road*smoothstep(.66,.72,n2.z*.6+n1.x*.4)*step(1.6,ru)*.0)); pud=max(pud,plough*0.); pud*=1.-smoothstep(.05,.10,sl); }
  float wt=max(wet*.95,pud*.6+path*rut*.35*smoothstep(.45,.65,n2.z)); wt*=1.-wSn; col*=1.-.52*wt; rough=mix(rough,.30,wt*.75);
  vec3 N=normalize(N0+dn*mix(1.,.55,far)*(1.-.9*pud));
  if(pud>.02){ col=mix(col,vec3(.028,.024,.018),pud*.85); rough=mix(rough,.045,smoothstep(.3,.8,pud)); N=normalize(mix(N,vec3(0,1,0),pud*.95)); ao=mix(ao,1.,pud); }
  float cav=smoothstep(.12,.62,nr.b); ao*=mix(.55,1.,cav); float can=forest*(1.-road*.6); ao*=mix(1.,.62,can);
  ao*=mix(1.,.55,wGr*smoothstep(40.,8.,dist)*.9); dn*=1.-.45*wGr;
  float fs=mix(1.,.34,smoothstep(.3,.8,forest))*mix(.8,1.,smoothstep(.2,.55,nr.b));
  float sh=sunShadow(vP,N0,gl_FragCoord.xy,fs); sh*=terrainShadow(vP+vec3(0.,.6,0.))*cloudShadow(vP);
  Surf s=Surf(col,N,rough,0.,ao,wGr*.25); vec3 c=shade(vP,V,s,sh); oCol=vec4(fogged(c,vP),0.);
}`;

export class Terrain {
  constructor(renderer, map, q, shared) {
    this.map = map; this.q = q; this.shared = shared; this.r = renderer;
    const N = map.N, S = shared;
    const dt = (data, n, fmt, type, mip, lin) => { const t = new THREE.DataTexture(data, n, n, fmt, type); t.minFilter = mip ? THREE.LinearMipmapLinearFilter : lin ? THREE.LinearFilter : THREE.NearestFilter; t.magFilter = lin ? THREE.LinearFilter : THREE.NearestFilter; t.generateMipmaps = mip; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
    this.tex = { H: dt(map.H, N, THREE.RedFormat, THREE.FloatType, false, false), NR: dt(map.NR, N, THREE.RGBAFormat, THREE.UnsignedByteType, true, true), T1: dt(map.T1, map.N2, THREE.RGBAFormat, THREE.UnsignedByteType, true, true), T2: dt(map.T2, map.N2, THREE.RGBAFormat, THREE.HalfFloatType, false, true) };
    this.tex.NR.anisotropy = 2;
    S.uH.value = this.tex.H; S.uNm.value = this.tex.NR; S.uT1.value = this.tex.T1; S.uT2.value = this.tex.T2; S.uHP.value.set(1 / map.step, 1 / N, 0, N);
    // ombre du relief : altitude sous laquelle on est à l'ombre
    this.ts = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    S.uTerSh.value = this.ts.texture; this.strip = 0; this.quad = new FullQuad();
    this.tsMat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: HEAD + FULL_VS, uniforms: { uH: S.uH, uHP: S.uHP, L: { value: new THREE.Vector3() } }, fragmentShader: HEAD + /* glsl */`uniform sampler2D uH; uniform vec4 uHP; uniform vec3 L; in vec2 vUv; out vec4 o; float hh(vec2 p){ return texelFetch(uH,ivec2(clamp((p+${EXT}.)*uHP.x+.5,vec2(0),vec2(uHP.w-1.))),0).r; } void main(){ vec2 p=(vUv*2.-1.)*${EXT}.; float lx=length(L.xz); vec2 d=L.xz/max(lx,1e-4); float tn=L.y/max(lx,1e-4); float m=-50.; float t=9.; for(int i=0;i<52;i++){ vec2 q=p+d*t; if(abs(q.x)>${EXT}.||abs(q.y)>${EXT}.) break; m=max(m,hh(q)-t*tn); t*=1.095; t+=1.5; } o=vec4(m); }` });
    // grille
    const G = this.G = q.terrainGrid, pos = new Float32Array((G + 1) * (G + 1) * 2), idx = [];
    for (let j = 0, k = 0; j <= G; j++) for (let i = 0; i <= G; i++) { pos[k++] = i; pos[k++] = j; }
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const a = j * (G + 1) + i; idx.push(a, a + G + 1, a + 1, a + 1, a + G + 1, a + G + 2); }
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 2)); g.setIndex(idx);
    this.nodes = new THREE.InstancedBufferAttribute(new Float32Array(900 * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iN', this.nodes); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const base = q.terrainGrid === 16 ? 62 : q.lite ? 90 : 120;
    this.R = [0]; let r = base; for (let l = 1; l < LEVELS; l++) { this.R[l] = r; r = (r + 1.5 * 32 * 2 ** l) / 0.72; } this.R[LEVELS] = 1e9;
    const mr = []; for (let l = 0; l < LEVELS; l++) { const e = this.R[l + 1]; mr.push(new THREE.Vector4(e * 0.74, e * 0.985, 0, 0)); }
    this.mat = mat(q, shared, { uG: { value: G }, uMr: { value: mr } }, VS, FS);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false;
    // altitudes min et max de chaque tuile pour le tri
    this.mm = []; for (let l = 0; l < LEVELS; l++) { const n = 96 >> l, a = new Float32Array(n * n * 2); this.mm.push({ n, a }); }
    const m0 = this.mm[0], st = 32 / map.step; for (let j = 0; j < 96; j++) for (let i = 0; i < 96; i++) { let lo = 1e9, hi = -1e9; const e = map.step === 1 ? 2 : 1; for (let v = 0; v <= st; v += e) for (let u = 0; u <= st; u += e) { const h = map.H[(j * st + v) * N + i * st + u]; if (h < lo) lo = h; if (h > hi) hi = h; } m0.a[(j * 96 + i) * 2] = lo; m0.a[(j * 96 + i) * 2 + 1] = hi; }
    for (let l = 1; l < LEVELS; l++) { const p = this.mm[l - 1], c = this.mm[l]; for (let j = 0; j < c.n; j++) for (let i = 0; i < c.n; i++) { let lo = 1e9, hi = -1e9; for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) { const q2 = ((j * 2 + v) * p.n + i * 2 + u) * 2; lo = Math.min(lo, p.a[q2]); hi = Math.max(hi, p.a[q2 + 1]); } c.a[(j * c.n + i) * 2] = lo; c.a[(j * c.n + i) * 2 + 1] = hi; } }
    this.box = new THREE.Box3();
  }
  // choisit les tuiles visibles
  select(cam, frustum) {
    const out = this.nodes.array, R = this.R, box = this.box; let n = 0; const cx = cam.x, cz = cam.z;
    const rec = (l, i, j) => {
      const c = this.mm[l], s = 32 * 2 ** l, x = -EXT + i * s, z = -EXT + j * s, k = (j * c.n + i) * 2;
      box.min.set(x, c.a[k] - 1, z); box.max.set(x + s, c.a[k + 1] + 1, z + s);
      if (!frustum.intersectsBox(box)) return;
      const dx = Math.max(x - cx, 0, cx - x - s), dz = Math.max(z - cz, 0, cz - z - s);
      if (l > 0 && Math.sqrt(dx * dx + dz * dz) < R[l]) { rec(l - 1, i * 2, j * 2); rec(l - 1, i * 2 + 1, j * 2); rec(l - 1, i * 2, j * 2 + 1); rec(l - 1, i * 2 + 1, j * 2 + 1); return; }
      if (n < 900) { out[n * 4] = x; out[n * 4 + 1] = z; out[n * 4 + 2] = s; out[n * 4 + 3] = l; n++; }
    };
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) rec(LEVELS - 1, i, j);
    this.geo.instanceCount = n; this.nodes.clearUpdateRanges(); this.nodes.addUpdateRange(0, n * 4); this.nodes.needsUpdate = true; this.mesh.visible = n > 0;
  }
  shadowStep(dir, full) {
    const r = this.r, prev = r.getRenderTarget(); this.tsMat.uniforms.L.value.copy(dir);
    const K = 16, h = 512 / K; this.ts.scissorTest = !full; this.ts.scissor.set(0, this.strip * h, 512, h); this.strip = (this.strip * 1 + 5) % K;
    r.setRenderTarget(this.ts); this.quad.draw(r, this.tsMat); this.ts.scissorTest = false; r.setRenderTarget(prev);
  }
  dispose() { for (const t of Object.values(this.tex)) t.dispose(); this.ts.dispose(); this.geo.dispose(); this.mat.dispose(); this.tsMat.dispose(); this.quad.dispose(); }
}
