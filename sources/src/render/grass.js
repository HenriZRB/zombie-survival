// Champ d'herbe : chaque brin est placé par le shader à partir des cartes du terrain.
// 3 anneaux (près, moyen, loin) découpés en dalles ; seules les dalles visibles sont dessinées.
import * as THREE from 'three';
import { mat, COMMON, LIGHT, OUT } from './shared.js';
import { HASH } from './glsl.js';

const VS = T => /* glsl */`
${COMMON}
${LIGHT}
${HASH}
in vec3 position; uniform vec4 uTile[${T}]; uniform vec4 uGr; uniform vec4 uGs; // tufs par dalle, côté, début, fin ; largeur, nb brins, éventail, hauteur
uniform sampler2D uNm;
#ifdef PC
out vec3 vP, vN; out vec3 vCol; out vec3 vS;
#else
out vec3 vCol; out float vS;
#endif
void main(){ int per=int(uGr.x), id=gl_InstanceID; vec4 tl=uTile[id/per]; int k=id%per, n=int(uGr.y); ivec2 c=ivec2(k%n,k/n); ivec2 wc=ivec2(round(tl.xy/tl.z))*n+c; vec3 h=hash3(wc,17), h2=hash3(wc,18); vec2 xz=tl.xy+(vec2(c)+.08+.84*h.xy)/float(n)*tl.z; float d=distance(xz,uCam.xz);
  float bi=position.z; float fa=1.-smoothstep(uGr.w*.72,uGr.w,d+h.z*uGr.w*.16); fa*=smoothstep(uGr.z-1.,uGr.z*1.22+.01,d-h.z*uGr.z*.12);
  vec4 t1=textureLod(uT1,map2Uv(xz),0.), t2=textureLod(uT2,map2Uv(xz),0.), nm=textureLod(uNm,mapUv(xz),1.); vec2 ns=nm.xy*2.-1.; float ny=sqrt(max(.05,1.-dot(ns,ns))); vec4 n1=textureLod(uNoise,xz*.037,0.), n2=textureLod(uNoise,xz*.0137,0.);
  float forest=t1.r, field=t1.g, wet=t1.b; float H, den, wheat=smoothstep(.86,.95,field), fri=smoothstep(.22,.3,field)*(1.-smoothstep(.4,.5,field)), lab=smoothstep(.5,.6,field)*(1.-smoothstep(.72,.82,field));
  float tall=smoothstep(.50,.72,n1.x)*.8; H=mix(.24,.60,tall)*(.7+.6*h2.x); den=.96; H=mix(H,(.52+.34*n1.y)*(.75+.45*h2.x),fri); H=mix(H,.74+.16*h2.x+.12*n1.x,wheat); den*=1.-lab*.93; H=mix(H,.18,lab);
  H*=mix(1.,.62,forest); den*=1.-.74*smoothstep(.25,.85,forest)*(.55+.9*n1.z); H=mix(H,.34+.34*h2.x,wet*.8);
  float ru=t2.y, pu=t2.w; float verge=smoothstep(4.4,5.4,ru)*smoothstep(10.,7.,ru); H=max(H,verge*(.30+.28*h2.x)*(1.-forest*.5)); den*=smoothstep(4.0,4.9,ru+(n1.y-.5)*1.6); float pe=pu+(n1.y-.5)*.9; float mid=smoothstep(.34,.12,abs(pu)); den*=max(smoothstep(1.0,1.75,pe),mid*.35); H*=mix(1.,.36,mid*step(pu,.5)); H*=mix(.55,1.,smoothstep(1.2,3.2,pu));
  den*=smoothstep(.62,.80,ny)*(1.-smoothstep(.12,.45,t1.a)); float bare=smoothstep(.62,.80,textureLod(uNoise,xz*.0127,0.).y*.6+textureLod(uNoise,xz*.083,0.).x*.4+(1.-ny)*.7); den*=1.-bare*.8*(1.-forest);
  den*=1.-smoothstep(.965,.997,wet); float gy=groundH(xz); den*=1.-smoothstep(84.,104.,gy+18.*(n2.x-.5)); 
  if(h2.y>den||fa<.02){ gl_Position=vec4(2.,2.,2.,1.); 
#ifdef PC
    vP=vN=vCol=vS=vec3(0);
#else
    vCol=vec3(0); vS=0.;
#endif
    return; }
  vec3 b=hash3(wc*7+int(bi),19), b2=hash3(wc*7+int(bi),20); float an=b.x*6.2832; vec2 dr=vec2(cos(an),sin(an)); vec2 ro=xz+dr*uGs.z*sqrt(b.y); gy=groundH(ro); 
  H*=(.62+.62*b.z)*uGs.w*mix(.25,1.,fa); float t=position.y; float w=uGs.x*(.7+.6*b2.x)*mix(1.,.62,wheat); float pr=1.-t*t*.92; if(wheat>.5){ pr=t<.76?.42:mix(1.75,.35,smoothstep(.84,1.,t)); }
  vec2 sd=vec2(-dr.y,dr.x); vec2 ln=normalize(dr*.8+(b2.yz-.5)*1.3+1e-3); float bend=(.22+.62*b2.y)*mix(1.,.25,wheat);
  float g=gust(ro); float fl=sin(uWind.w*(2.6+1.4*b2.x)+an+ro.x*.7+ro.y*.5)*(.05+.10*g); vec2 off=ln*bend+uWind.xy*(g*.62)+uWind.xy*fl+ln*fl*.5;
  vec2 tp=ro-uPlayer.xz; float pd=length(tp); float pk=smoothstep(uPlayer.w,.12,pd)*step(abs(uPlayer.y-gy),1.2); off=mix(off,normalize(tp+1e-4)*1.25,pk); float down=1.-.42*pk;
  float ol=length(off); vec3 p=vec3(ro.x,gy-.02,ro.y); p.y+=H*t*down*(1.-.28*min(ol*ol,1.4)*t); p.xz+=off*H*t*t*.85; vec3 tc=uCam-p; vec2 cs=normalize(vec2(-tc.z,tc.x)); vec2 wd=normalize(mix(sd,cs*sign(dot(sd,cs)+1e-3),uGs.x>.02?.85:.45)); float px=length(tc)*.00085; p.xz+=wd*position.x*max(w*pr,px*pr);
  float dry; vec3 col=grassTint(ro,field,wet,forest,dry); vec3 wc3=mix(vec3(.36,.262,.122),vec3(.52,.40,.205),t); col=mix(col,wc3*(.8+.4*b2.z),wheat); col*=.80+.42*b2.z; col=mix(col,col*vec3(1.3,1.12,.70),step(.86,b.y)*.6*(1.-wheat)); 
  float ro0=mix(.34,1.,smoothstep(0.,.62,t)); ro0*=mix(1.,.8,forest); vec3 gn=normalize(vec3(ns.x,ny,ns.y)); vec3 fn=normalize(vec3(ln.x,.35,ln.y)); vec3 N=normalize(gn+fn*.42); col*=mix(.62,1.18,t); 
  gl_Position=uVP*vec4(p,1.); float fs=mix(1.,.34,smoothstep(.3,.8,forest)); 
#ifdef PC
  vP=p; vN=N; vCol=col; vS=vec3(ro0,fs,position.x);
#else
  float sh=sunShadow(p,gn,vec2(0.),fs)*terrainShadow(p)*cloudShadow(p); vec3 V=normalize(tc); float nl=dot(N,uSunDir); vec3 lc=col*uSunCol*sh*(max(nl,0.)*.88+.10+.42*pow(sat(dot(-V,uSunDir)),3.)*t)*mix(.5,1.,ro0); lc+=col*ambient(N)*ro0*mix(1.,.62,forest); float sp=pow(sat(dot(N,normalize(uSunDir+V))),22.); lc+=uSunCol*sh*sp*.045*t; vCol=fogged(lc,p); vS=position.x;
#endif
}`;
const FS = /* glsl */`
#ifdef PC
${COMMON}
${LIGHT}
in vec3 vP, vN, vCol, vS; ${OUT}
void main(){ vec3 V=normalize(uCam-vP), N=normalize(vN); vec3 col=vCol*(.88+.2*abs(vS.z)); float sh=sunShadow(vP,vec3(0.,1.,0.),gl_FragCoord.xy,vS.y)*terrainShadow(vP)*cloudShadow(vP); Surf s=Surf(col,N,.58,0.,vS.x,.75); vec3 c=shade(vP,V,s,sh*mix(.45,1.,vS.x)); oCol=vec4(fogged(c,vP),0.); }
#else
in vec3 vCol; in float vS; ${OUT}
void main(){ oCol=vec4(vCol*(.88+.2*abs(vS)),0.); }
#endif`;

export class Grass {
  constructor(q, S, scene) {
    this.q = q; this.scene = scene; this.S = S; const G = q.grass, D = q.detail, T = this.T = D ? 128 : 64; this.k = 1; this.tk = 1;
    //            début, fin, densité, dalle, segments, brins, largeur, éventail, hauteur
const r = [[0, G.near[0], G.near[1], 5, D ? (q.lite ? 3 : 5) : 2, D && !q.lite ? 8 : 7, D ? 0.0075 : 0.0098, D ? 0.17 : 0.21, 1], [G.near[0] * 0.80, G.mid[0], G.mid[1], D ? 14 : 11, D ? (q.lite ? 1 : 3) : 1, 6, D ? 0.0145 : 0.024, D ? 0.26 : 0.36, 1.06], [G.mid[0] * 0.80, G.far[0], G.far[1], D ? 32 : 26, 1, 5, D ? 0.045 : 0.078, D ? 0.60 : 0.80, 1.14]];
    this.rings = r.map(([a, b, den, ts, seg, nb, w, fan, hh], l) => {
      const n = Math.max(2, Math.round(Math.sqrt(den) * ts)), pos = [], idx = []; for (let i = 0; i < nb; i++) { const s = pos.length / 3; for (let j = 0; j < seg; j++) pos.push(-1, j / seg, i, 1, j / seg, i); pos.push(0, 1, i); for (let j = 0; j < seg - 1; j++) { const o = s + j * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } const o = s + (seg - 1) * 2; idx.push(o, o + 1, o + 2); }
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.instanceCount = 0;
      const tiles = Array.from({ length: T }, () => new THREE.Vector4()), m = mat(q, S, { uTile: { value: tiles }, uGr: { value: new THREE.Vector4(n * n, n, a, b) }, uGs: { value: new THREE.Vector4(w, nb, fan, hh) } }, VS(T), FS, { side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 60 + l; scene.add(mesh); return { a, b, ts, n, tiles, mesh, m };
    });
  }
  // dalle entièrement en terre battue, sous une maison ou sur la route : aucun brin à calculer
  bare(map, x, z, s, l) { const B = this.bm || (this.bm = new Map()), k = ((x / s + 4000) * 8192 + (z / s + 4000)) * 4 + l; let v = B.get(k); if (v !== undefined) return v; v = true; const n = Math.ceil(s / 2); for (let j = 0; j <= n && v; j++) for (let i = 0; i <= n; i++) { const X = x + s * i / n, Z = z + s * j / n; if (map.pathDist(X, Z) > 0.6 && map.roadDist(X, Z) > 3.2) { v = false; break; } } if (B.size > 20000) B.clear(); B.set(k, v); return v; }
  // k : réduction demandée par la qualité dynamique (1 = tout) ; tk : en ville, où il y a autre chose à dessiner
  update(cam, planes, map) {
    for (const [l, r] of this.rings.entries()) {
      const b = r.b * this.k * this.tk, s = r.ts, i0 = Math.floor((cam.x - b) / s), i1 = Math.floor((cam.x + b) / s), j0 = Math.floor((cam.z - b) / s), j1 = Math.floor((cam.z + b) / s), L = []; const half = s * 0.72;
      r.m.uniforms.uGr.value.w = b;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = i * s, z = j * s, cx = x + s / 2, cz = z + s / 2, dx = Math.max(x - cam.x, 0, cam.x - x - s), dz = Math.max(z - cam.z, 0, cam.z - z - s), d = Math.hypot(dx, dz); if (d > b) continue;
        const fx = Math.max(Math.abs(cam.x - x), Math.abs(cam.x - x - s)), fz = Math.max(Math.abs(cam.z - z), Math.abs(cam.z - z - s)); if (Math.hypot(fx, fz) < r.a - 1) continue;
        if (Math.abs(cx) > 1530 || Math.abs(cz) > 1530 || this.bare(map, x, z, s, l)) continue; const y = map.height(cx, cz) + 0.3; let ok = true; for (let p = 0; p < 4; p++) { const P = planes[p]; if (P.normal.x * cx + P.normal.y * y + P.normal.z * cz + P.constant < -half - (p > 1 ? s * 0.4 : 0)) { ok = false; break; } } if (ok) L.push([d, x, z]);
      }
      L.sort((a, c) => a[0] - c[0]); const n = Math.min(L.length, this.T); for (let i = 0; i < n; i++) r.tiles[i].set(L[i][1], L[i][2], s, 0);
      r.mesh.geometry.instanceCount = n * r.n * r.n; r.mesh.visible = n > 0;
    }
  }
  dispose() { for (const r of this.rings) { this.scene.remove(r.mesh); r.mesh.geometry.dispose(); r.m.dispose(); } }
}
