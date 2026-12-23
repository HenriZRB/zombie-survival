// Matériau des objets durs : bibliothèque de matières + usure logique calculée par le shader
// (arêtes, coulures de rouille, mousse au nord et au pied, poussière sur le dessus, saleté dans les creux).
import * as THREE from 'three';
import { mat, COMMON, LIGHT, OUT } from './shared.js';
import { INST, FADE_VS, FADE_FS } from './flora.js';
import { L, SIGN, LIB } from './library.js';

const VS = /* glsl */`
${COMMON}
#ifdef INSTANCED
${INST}
${FADE_VS}
#else
uniform mat4 modelMatrix;
#endif
#ifdef SKIN
in vec4 skinIndex, skinWeight; uniform sampler2D uBones; uniform vec3 uRoot; uniform vec4 uCut; // tête repliée dans le col en vue subjective : actif, os de la tête, hauteur du cou
mat4 bone(float i){ int k=int(i)*4; return mat4(texelFetch(uBones,ivec2(k,0),0),texelFetch(uBones,ivec2(k+1,0),0),texelFetch(uBones,ivec2(k+2,0),0),texelFetch(uBones,ivec2(k+3,0),0)); }
#endif
#ifdef FUR
uniform vec4 uFur; flat out float vH; // couches, longueur, finesse
#endif
in vec3 position; in vec4 normal, aF, aM, aC; out vec3 vP,vN,vO,vON; out vec4 vF; flat out vec4 vI; out vec4 vC; out vec3 vG;
void main(){ vO=position; vON=normal.xyz; vec3 p=position, n=normal.xyz; float hu=.5; vec3 b;
#ifdef SKIN
  if(uCut.x>.5&&position.y>uCut.z&&abs(position.x)<.16) p=vec3(position.x*.25,uCut.z-.05,-.02+position.z*.1);
  #ifdef FUR
  { float h=(float(gl_InstanceID)+1.)/uFur.x, l=aF.x*uFur.y; vH=h; vec3 cb=vec3(0.,-.42,-1.); cb-=n*dot(cb,n); p+=n*l*h*(1.-.30*h)+cb*l*h*h*.62; }
#endif
  mat4 sk=bone(skinIndex.x)*skinWeight.x+bone(skinIndex.y)*skinWeight.y+bone(skinIndex.z)*skinWeight.z+bone(skinIndex.w)*skinWeight.w; vP=(sk*vec4(p,1.)).xyz+uRoot; vN=mat3(sk)*n; b=vP;
#elif defined(INSTANCED)
  vP=iA.xyz+qrot(iQ,p*iA.w); vN=qrot(iQ,n); hu=fract(sin(dot(iA.xz,vec2(39.3,11.1)))*4751.3); vO=position*iA.w; lodFade(iA.xyz); b=iA.xyz;
#else
  vP=(modelMatrix*vec4(p,1.)).xyz; vN=mat3(modelMatrix)*n; b=vP;
#ifdef WIRE
  { float d=distance(vP,uCam); vP+=vN*max(0.,d*.62/uRes.y-.014); }
#endif
#endif
  vF=aF; vI=vec4(aM.x,aM.y,aM.z/255.,hu); vC=vec4(aC.rgb,aM.w/255.); vec4 t1=textureLod(uT1,map2Uv(b.xz),0.); vG=vec3(vP.y-groundH(vP.xz),t1.r,normal.w);
  gl_Position=uVP*vec4(vP,1.); }`;

const FS = /* glsl */`
${COMMON}
${LIGHT}
${OUT}
#ifdef INSTANCED
${FADE_FS}
#endif
uniform sampler2DArray uLibA,uLibB; uniform vec4 uLibM[${LIB.length}]; uniform float uGlow; uniform float uDirt; uniform sampler2D uSigns;
#ifdef PAINTED
uniform vec3 uPaint; // couleur de carrosserie
#endif
#ifdef HOME
uniform float uAge; // maison : 1 à l'abandon, 0 remise à neuf
#endif
vec3 paint(float h){ int i=int(h*7.); return i==0?vec3(.44,.50,.54):i==1?vec3(.80,.78,.72):i==2?vec3(.35,.43,.37):i==3?vec3(.63,.57,.45):i==4?vec3(.50,.25,.21):i==5?vec3(.58,.60,.60):vec3(.30,.33,.38); }
#ifdef CLIP
uniform vec2 uClip;
#endif
#ifdef DEAD
uniform vec3 uK[6]; uniform vec4 uPat; uniform vec4 uWd[6];
float N3(vec3 q){ return clamp(((texture(uNoise,q.xy).x+texture(uNoise,q.zy+.37).x+texture(uNoise,q.xz+.71).x)/3.-.5)*1.7+.5,0.,1.); }
#endif
#ifdef COAT
uniform vec3 uK[4]; uniform vec4 uPat; uniform float uSick; uniform vec4 uWd[6]; uniform vec4 uFur;
#ifdef FUR
flat in float vH;
#endif
 // pelage : fond, dos, ventre, extrémités ; taches, fréquence, graine, rayures ; infection ; blessures (position, rayon)
#endif
in vec3 vP,vN,vO,vON; in vec4 vF; flat in vec4 vI; in vec4 vC; in vec3 vG;
#ifdef COAT
// rayures du chat : barres sur le dos, anneaux sur les pattes et la queue, lignes sur le front
float bars(vec3 p, float n){ float w=(n-.5)*2.6; float t=sin(p.z*178.+p.y*52.+w*2.)+.35*sin(p.z*67.+w*4.); float l=sin(p.y*265.+w); float q=sin((p.y-p.z*.65)*190.+w*.6); float h=mix(sin(abs(p.x)*430.+1.2),sin((p.y+p.z*.9)*300.+w),smoothstep(.014,.022,abs(p.x))); float s=mix(t,l,smoothstep(.150,.125,p.y)); s=mix(s,q,step(p.z,-.205)*step(.15,p.y)); s=mix(s,h,smoothstep(.160,.172,p.z)*step(.255,p.y)); return smoothstep(.10,.72,s); }
#endif
void main(){
#ifdef FUR
  float fT; { if(vF.x<.0009) discard; vec3 w=abs(vON); bool fz=w.z>w.x&&w.z>w.y; vec2 q=fz?vO.yx:w.y>=w.x?vO.zx:vO.zy; q+=(texture(uNoise,q*9.*uFur.z).xy-.5)*.010/uFur.z; float px=length(fwidth(q))*.70, fr=430.*uFur.z; fr*=exp2(-max(0.,ceil(log2(px*fr*1.25)))); vec2 g=q*fr*vec2(.40,1.30); float row=floor(g.y); g.x+=fract(sin(row*12.9898)*43758.5453)*7.; vec2 c=vec2(floor(g.x),row), f=vec2(fract(g.x),g.y-row)-.5; vec3 p3=fract(vec3(c.xyx)*vec3(.1031,.1030,.0973)); p3+=dot(p3,p3.yzx+33.33); vec3 h=fract((p3.xxy+p3.yzz)*p3.zyx); float cl=texture(uNoise,q*fr*.030).y; float L=clamp((.40+.60*h.x)*(.55+.90*cl),0.,1.); if(vH>L) discard; f+=(h.yz-.5)*vec2(.6,.5); if(dot(f,f)>.34*(1.06-vH/L)) discard; fT=vH; }
#endif
#ifdef INSTANCED
  fade();
#endif
#ifdef CLIP
  if(vO.z<uClip.x||vO.z>uClip.y) discard;
#endif
  int id=int(vI.x+.5); bool sg=id==${SIGN}; if(sg) id=${L.metal_peint}; vec4 me=uLibM[id]; vec3 N=normalize(vN), Ng=N, V=uCam-vP; float dist=length(V); V/=dist; if(dot(N,V)<0.&&!gl_FrontFacing){ N=-N; Ng=N; } vec4 a,b; vec3 det=vec3(0); float ho=vI.w*7.;
#ifdef FUR
  a=vec4(.90,.90,.90,1.); b=vec4(.5,.5,.88,1.);
#else
  if(sg){ a=vec4(1.); b=vec4(.5,.5,.5,1.); } else if(vI.y>.5){ vec3 w=pow(abs(normalize(vON)),vec3(5.)); w/=w.x+w.y+w.z; 
#ifdef SKIN
  float k=me.x*2.3;
#ifdef COAT
  if(id==33) k*=uFur.z*uFur.z;
#endif
#else
  float k=me.x;
#endif
  vec3 q=vO*k+ho; vec3 dx=dFdx(vO)*k, dy=dFdy(vO)*k; a=vec4(0); b=vec4(0); float l=float(id); vec3 dO=vec3(0);
    if(w.x>.06){ vec4 s=textureGrad(uLibA,vec3(q.zy,l),dx.zy,dy.zy), t=textureGrad(uLibB,vec3(q.zy,l),dx.zy,dy.zy); a+=s*w.x; b+=t*w.x; dO+=vec3(0.,t.y*2.-1.,t.x*2.-1.)*w.x; }
    if(w.y>.06){ vec4 s=textureGrad(uLibA,vec3(q.xz,l),dx.xz,dy.xz), t=textureGrad(uLibB,vec3(q.xz,l),dx.xz,dy.xz); a+=s*w.y; b+=t*w.y; dO+=vec3(t.x*2.-1.,0.,t.y*2.-1.)*w.y; }
    if(w.z>.06){ vec4 s=textureGrad(uLibA,vec3(q.xy,l),dx.xy,dy.xy), t=textureGrad(uLibB,vec3(q.xy,l),dx.xy,dy.xy); a+=s*w.z; b+=t*w.z; dO+=vec3(t.x*2.-1.,t.y*2.-1.,0.)*w.z; }
    float sm=(w.x>.06?w.x:0.)+(w.y>.06?w.y:0.)+(w.z>.06?w.z:0.); a/=sm; b/=sm; dO/=sm; 
    // du repère objet au monde : même rotation que la normale
    vec3 n0=normalize(vON); vec3 ax=cross(n0,Ng); float cw=1.+dot(n0,Ng); det=cw>.05?dO+cross(ax,dO)+cross(ax,cross(ax,dO))/cw:-dO; }
  else { vec2 uv=vF.xy*me.x+vec2(ho*.37,ho*.11)*step(300.,vF.z); a=texture(uLibA,vec3(uv,float(id))); b=texture(uLibB,vec3(uv,float(id))); vec3 dp1=dFdx(vP), dp2=dFdy(vP); vec2 u1=dFdx(uv), u2=dFdy(uv); vec3 p2=cross(dp2,N), p1=cross(N,dp1); vec3 T=p2*u1.x+p1*u2.x, B=p2*u1.y+p1*u2.y; float im=inversesqrt(max(dot(T,T),dot(B,B))+1e-20); vec2 q=b.xy*2.-1.; det=(T*q.x+B*q.y)*im; }
#endif
  vec3 c=a.rgb*a.rgb; float rough=b.z, ao=b.w*vC.a, metal=0., wear=vI.z; vec3 tint=vC.rgb*vC.rgb; 
#ifdef PAINTED
  if(vG.z>.5) tint*=uPaint*uPaint*1.25;
#else
  if(vG.z>.5){ vec3 pc=paint(fract(vI.w*3.7)); tint*=pc*pc*1.25; }
#endif
  if(sg){ vec3 q=texture(uSigns,vF.xy).rgb; a.rgb=vec3(.98); a.a=.9; tint=q*q; b=vec4(.5,.5,.42,1.); det=vec3(0.); } 
#ifdef DEAD
  // uK : chair, cheveux, haut, bas, cuir, par-dessus ; uPat : graine, sang, déchirures, crasse
  float wnd=0., gore=0., skn=0.; { int sl=int(vF.x+.5); bool ht=sl==7; if(ht) sl=5; if(sl<6) tint*=uK[sl]; vec3 dq=vO+uPat.x*vec3(3.1,1.7,2.3); float n1=N3(dq*1.9), n2=N3(dq*5.1+.3), n3=N3(dq*17.); float cl=smoothstep(14.,4.,dist);
    if(sl>1&&sl!=4&&sl<6&&!ht){ float tv=n1*.55+n2*.45+.10*(n3-.5), t0=.700-.075*uPat.z; if(tv>t0){ sl=0; tint=uK[0]*.55; gore=.42*n2; } else tint*=1.-.55*smoothstep(t0-.030,t0-.004,tv); }
    if(sl==0){ skn=1.; tint*=mix(vec3(1.),vec3(.66,.52,.62),smoothstep(.48,.78,n1)*.55); tint*=mix(vec3(1.),vec3(.80,.94,.66),smoothstep(.50,.74,n2)*.45); float v1=abs(texture(uNoise,dq.xy*3.1+dq.z*2.7).z*.6+n2*.4-.5), v2=abs(texture(uNoise,dq.zy*6.1+dq.xy*3.7).x-.5); float vn=max(smoothstep(.024,.003,v1),.55*smoothstep(.014,.002,v2))*cl; tint=mix(tint,vec3(.046,.036,.060),vn*.42); tint*=.80+.40*n3; rough=mix(.52,.68,n2); }
    else if(sl==1){ float ag=atan(vO.x,vO.z+.012), s1=texture(uNoise,vec2(ag*2.3,vO.y*1.3)).x, s2=texture(uNoise,vec2(ag*7.1,vO.y*2.9+.4)).y; if(vF.y>.02&&s2*.6+s1*.4<vF.y*.62) discard; tint*=.18+1.10*s2+.55*(s1-.4); rough=.50; }
    else if(sl<6){ tint*=.70+.60*n1; float gr=smoothstep(.46,.72,n2*.45+n1*.55+uPat.w*.20-.10); tint=mix(tint,vec3(.044,.034,.023),gr*.60); rough=max(rough,.82); if(sl==4) rough=.60; }
    if(sl!=1){ float bw=vF.y+(n2-.5)*.85+(n3-.5)*.45+(texture(uNoise,vec2((vO.x+vO.z)*9.,vO.y*.9)).x-.5)*.55+uPat.y*.14-.05; gore=max(gore*uPat.y,smoothstep(.50,.60,bw)); if(sl>1&&sl<6) gore=max(gore,smoothstep(.700,.735,n2*.7+n1*.3+uPat.y*.05)*.85); if(sl==6) gore*=.25; } wear=0.; }
  for(int i=0;i<6;i++){ if(uWd[i].w<=0.) break; vec3 q=vO-uWd[i].xyz; float dr=smoothstep(.0,-.9,q.y/uWd[i].w)*.55; float d=length(vec3(q.x,q.y*(q.y<0.?.50:1.),q.z)); float nn=texture(uNoise,vO.zy*4.3+vO.x*3.).x; wnd=max(wnd,smoothstep(uWd[i].w,uWd[i].w*.18,d+(nn-.5)*uWd[i].w*1.1-dr*uWd[i].w*.15)); }
#endif
#ifdef COAT
  float wnd=0., fur=0.; if(id==33){ fur=1.; vec3 w=vC.rgb; float n1=texture(uNoise,vO.zy*uPat.y+vO.x*uPat.y*.6+uPat.z).x, n2=texture(uNoise,vO.zy*uPat.y*3.1+uPat.z*1.7).y, np=n1*.72+n2*.28; float sp=uPat.x*smoothstep(.515,.555,np), st=uPat.w>0.?uPat.w*bars(vO,np)*(1.-w.g*.7):0.; vec3 k=mix(uK[0],uK[1],clamp(w.r+sp+st,0.,1.)); k=mix(k,uK[2],clamp(w.g,0.,1.)); k=mix(k,uK[3],clamp(w.b,0.,1.)); float cl=texture(uNoise,vec2(vO.z*1.3+vO.y*.25,(abs(vON.y)>.6?vO.x:vO.y)*7.)*uPat.y*.55+uPat.z*.3).y; tint=k*(.86+.28*n2)*(.72+.56*cl);
    if(uSick>0.){ float q=texture(uNoise,vO.zy*2.3+vO.x+uPat.z*3.1).y*.6+texture(uNoise,vO.xz*7.+uPat.z).x*.4, bald=smoothstep(.50,.60,q)*uSick; tint=mix(tint*mix(1.,.62,uSick),vec3(.135,.062,.052)*(.7+.7*n2),bald*.9); fur=1.-bald; rough=mix(rough,.5,bald); }
    if(wear>.75){ tint=vec3(.20,.045,.040); rough=.35; fur=0.; } else if(wear>.3){ tint=vec3(.016,.014,.014); rough=.30; fur=0.; } wear=0.; } else if(id==${L.polymere}){ if(uSick>.5&&wear>.15) tint=mix(tint,vec3(.42,.40,.30),.85); wear=0.; }
  for(int i=0;i<6;i++){ if(uWd[i].w<=0.) break; vec3 q=vO-uWd[i].xyz; float dr=smoothstep(.0,-.9,q.y/uWd[i].w)*.55; float d=length(vec3(q.x,q.y*(q.y<0.?.62:1.),q.z)); float nn=texture(uNoise,vO.zy*4.3+vO.x*3.).x; wnd=max(wnd,smoothstep(uWd[i].w,uWd[i].w*.18,d+(nn-.5)*uWd[i].w*1.1-dr*uWd[i].w*.15)); }
#endif
  float tm=smoothstep(me.z-.06,me.z+.06,a.a); if(me.z>1.5) tm=.55*step(.001,abs(tint.r-1.)+abs(tint.g-1.)+abs(tint.b-1.)); 
#ifdef HOME
  tm=mix(max(tm,.94*step(me.z,1.5)),tm,uAge); // remise à neuf : la peinture ne s'écaille plus
#ifdef PAINTED
  if(vG.z>.5){ tm=mix(1.,tm,uAge*.5); a.rgb=mix(vec3(dot(a.rgb,vec3(.333))),vec3(.93),1.-uAge*2.); c=a.rgb*a.rgb; ao=mix(vC.a,ao,uAge); }
#endif
#endif
  c*=mix(vec3(1.),tint*(me.z>1.5?1.15:1.),tm);
#ifdef DEAD
  if(skn>.5) c=mix(c,tint*1.05,.72);
#endif


#ifdef SKIN
  if(id==${L.camo}&&dist<9.){ vec3 w=abs(vON); vec3 q=vO*5.2, gx=dFdx(vO)*5.2, gy=dFdy(vO)*5.2; vec4 t; if(w.x>w.y&&w.x>w.z) t=textureGrad(uLibB,vec3(q.zy,${L.tissu}.),gx.zy,gy.zy); else if(w.y>w.z) t=textureGrad(uLibB,vec3(q.xz,${L.tissu}.),gx.xz,gy.xz); else t=textureGrad(uLibB,vec3(q.xy,${L.tissu}.),gx.xy,gy.xy); float f=smoothstep(9.,2.,dist); det+=(cross(Ng,vec3(0.,1.,.01))*(t.x*2.-1.)+vec3(0.,1.,0.)*(t.y*2.-1.))*.55*f; c*=mix(1.,.55+.55*t.w,f*.8); }
#endif
  bool gls=id==${L.verre}; if(gls){ float d=a.a*a.a; c=mix(tint*.55,vec3(.150,.132,.102),d*.50); rough=mix(.05,.72,d); wear=0.; }
  
#ifdef SKIN
  vec3 pW=vO*1.6+ho;
#elif defined(PAINTED)
  vec3 pW=vO+ho; // la saleté reste collée à la voiture
#else
  vec3 pW=vP;
#endif
  vec3 wn=texture(uNoise,pW.xz*.21+pW.y*vec2(.13,.17)).xyz; vec3 wf=texture(uNoise,vec2(pW.x+pW.z,pW.y)*.93).xyz;
  float dz=uDirt;
#ifdef HOME
  dz*=uAge; wear*=.14+.86*uAge;
#endif
  // arêtes usées
  float ed=9.; if(vF.z<300.) ed=min(vF.x,vF.z-vF.x); if(vF.w<300.) ed=min(ed,min(vF.y,vF.w-vF.y)); 
#if defined(COAT)||defined(DEAD)
  ed=9.;
#endif
  float ek=id==${L.acier}||id==${L.laiton}||id==${L.polymere}||id==${L.noyer}?.085:1.; float ew=wear*smoothstep((.004+.030*wf.y*wf.y)*ek,.0,ed-.006*wn.x*ek); if(ek<.5) ew*=.30+.70*smoothstep(.40,.66,wf.z);
  bool pm=id==${L.metal_peint}, wood=id==${L.bois}||id==${L.bois_peint}||id==${L.planches}, tole=id==${L.tole}, rust=id==${L.rouille}; if(tole) metal=smoothstep(.78,.5,rough)*.8; bool ac=id==${L.acier}||id==${L.laiton}; if(ac){ metal=.95*smoothstep(.74,.58,rough); c=mix(c,vec3(.36,.345,.325)*(id==${L.laiton}?vec3(1.05,.86,.52):vec3(1.)),ew*.70); rough=mix(rough,.34,ew); float dk=smoothstep(.20,.09,dot(tint,vec3(.3333)))*(1.-ew*.8); metal*=mix(1.,.30,dk); rough=mix(rough,max(rough,.46),dk); }
  if(pm){ c=mix(c,vec3(.20,.105,.065)*(.6+.8*wf.x),ew*.9); rough=mix(rough,.85,ew); rough=mix(rough,.34+vG.z*-.1,tm*(1.-ew)*.6); }
  else if(id==${L.bois_peint}) c=mix(c,vec3(.30,.235,.16)*(.7+.6*wf.x),ew); else if(wood) c=mix(c,c*1.55,ew*.7); else if(!rust) c=mix(c,c*1.28+.012,ew*.6);
  // coulures sous l'arête haute
  if(vF.w<300.&&vI.y<.5&&abs(Ng.y)<.35){ float dn=vF.w-vF.y; float st=smoothstep(.52,.78,texture(uNoise,vec2(vF.x*1.9+vI.w*3.,dn*.055)).y); float k=st*exp(-dn*1.35)*wear; vec3 sc=(pm||tole||rust)?vec3(.20,.088,.042):vec3(.085,.075,.058); c=mix(c,mix(sc,c*.55,(pm||tole||rust)?0.:.45),k*.78); rough=mix(rough,.9,k); }
  // mousse au nord et au pied, terre éclaboussée en bas
  float gh=vG.x, north=smoothstep(.2,.95,-Ng.z); float low=smoothstep(1.3,.05,gh); float mo=smoothstep(.60,.80,wn.y*.72+.30*north*(.4+.6*vG.y)+.24*low+.10*vG.y+(1.-a.a)*.12-.06*step(.5,metal))*(pm||tole?.45:1.)*dz*smoothstep(-.6,.05,Ng.y+.45); c=mix(c,vec3(.098,.118,.044)*(.6+.8*wf.y),mo*.88); rough=mix(rough,.95,mo); metal*=1.-mo;
  float sp=smoothstep(.55+.35*wn.x,.0,gh)*.55*dz; c=mix(c,vec3(.155,.122,.082)*(.75+.5*wf.x),sp*(1.-mo)); rough=mix(rough,.92,sp);
  // poussière et feuilles sur le dessus
  float du=smoothstep(.55,.95,Ng.y)*dz*(gls?.4:1.)*smoothstep(.30,.70,wn.z*.7+wf.z*.3+.10); c=mix(c,vec3(.215,.185,.135)*(.8+.4*wf.x),du*.50*(1.-mo)); rough=mix(rough,.95,du*.7); metal*=1.-du*.6;
#if defined(HOME) && defined(ROOM)
  // crasse des pièces abandonnées : poussière au sol, coulures et auréoles aux murs ; elle recule par plaques quand on nettoie
  { float hy=vP.y, fl=smoothstep(.75,.96,Ng.y), wl=1.-smoothstep(.2,.6,abs(Ng.y)); float n1=texture(uNoise,vP.xz*.13+hy*.05).x, n2=texture(uNoise,vP.xz*.71).y, n3=texture(uNoise,vec2((vP.x+vP.z)*.43,hy*.045)).y, n4=texture(uNoise,vec2(vP.x-vP.z,hy)*.31).z; float f1=n1*.62+n2*.38, th=1.-uAge; float dst=fl*smoothstep(th*.75+.10,th*.75+.42,f1); float lk=wl*smoothstep(.50+th*.4,.78+th*.4,n3); float mo2=wl*smoothstep(.56+th*.4,.76+th*.4,n4); c=mix(c,vec3(.150,.126,.094)*(.72+.56*n2),dst*.74); c=mix(c,c*vec3(.50,.43,.32),lk*.62); c=mix(c,c*vec3(.44,.45,.36),mo2*.55); rough=mix(rough,.95,max(dst,mo2*.5)); det*=1.-.55*dst; c*=1.+.14*th; }
#endif
#ifdef PAINTED
  if(vG.z<.5) ao=mix(ao,1.,.40);
#endif
  c*=mix(1.,.62,(1.-ao)*.8); c*=.90+.20*fract(vI.w*13.7); if(id==${L.peau}){ det*=.30; ao=mix(ao,vC.a,.7); } 
#ifdef COAT
  
#ifdef FUR
  if(wnd>.35&&fT>.45) discard; { float k=smoothstep(.004,.020,vF.x*uFur.y*sqrt(uFur.z)); c*=mix(mix(.74,.42,k),mix(1.06,1.22,k),fT); ao=mix(ao*mix(.92,.8,k),1.,fT); }
#else
  if(id==33) c*=mix(1.,mix(.84,.62,smoothstep(.004,.020,vF.x*sqrt(uFur.z))),step(.5,uFur.w)*smoothstep(.0006,.0045*min(1.,1./uFur.z),vF.x));
#endif
  c=mix(c,vec3(.085,.0065,.0050)*(.6+.8*wf.x),wnd*.94); rough=mix(rough,.26,wnd*.8); det*=1.-.5*wnd;
#endif
#ifdef DEAD
  c=mix(c,vec3(.030,.0046,.0040)*(.5+1.0*wf.x),gore*.965); rough=mix(rough,.46,gore*.75); c=mix(c,vec3(.080,.0060,.0048)*(.6+.8*wf.x),wnd*.95); rough=mix(rough,.24,wnd*.85); det*=1.-.45*max(wnd,gore);
#endif
  N=normalize(N+det*(pm?.7:1.));
  float can=vG.y*smoothstep(8.,1.,gh); ao*=mix(1.,.66,can);
  float sh=sunShadow(vP,Ng,gl_FragCoord.xy,mix(1.,.4,can))*terrainShadow(vP)*cloudShadow(vP); Surf s=Surf(c,N,clamp(rough,.05,1.),metal,ao,0.);
#ifdef COAT
  float fz=pow(1.-max(dot(Ng,V),0.),2.6)*fur*(1.-wnd);
#endif
  vec3 o=shade(vP,V,s,sh);
#ifdef COAT
  o+=c*fz*(ambient(Ng)*.55+uSunCol*sh*(.12+.30*pow(max(dot(-V,uSunDir),0.),3.)))*ao; // duvet à contre-jour
#endif
  if(vG.z<-.5) o=vC.rgb*vC.rgb*uGlow*(.35+.65*pow(max(dot(N,V),0.),1.5)); oCol=vec4(fogged(o,vP),
#ifdef SKIN
  1.
#else
  0.
#endif
  ); }`;

const DVS = /* glsl */`
uniform mat4 uVP;
#ifdef INSTANCED
${INST}
#else
uniform mat4 modelMatrix;
#endif
#ifdef SKIN
in vec4 skinIndex, skinWeight; uniform sampler2D uBones; uniform vec3 uRoot;
mat4 bone(float i){ int k=int(i)*4; return mat4(texelFetch(uBones,ivec2(k,0),0),texelFetch(uBones,ivec2(k+1,0),0),texelFetch(uBones,ivec2(k+2,0),0),texelFetch(uBones,ivec2(k+3,0),0)); }
#endif
in vec3 position; void main(){
#ifdef SKIN
  mat4 sk=bone(skinIndex.x)*skinWeight.x+bone(skinIndex.y)*skinWeight.y+bone(skinIndex.z)*skinWeight.z+bone(skinIndex.w)*skinWeight.w; gl_Position=uVP*vec4((sk*vec4(position,1.)).xyz+uRoot,1.);
#elif defined(INSTANCED)
  gl_Position=uVP*vec4(iA.xyz+qrot(iQ,position*iA.w),1.);
#else
  gl_Position=uVP*modelMatrix*vec4(position,1.);
#endif
}`;

export function surfaceMaterial(q, S, o = {}) { return mat(q, S, { uDirt: { value: o.dirt ?? 1 }, ...(o.home ? { uAge: { value: 1 } } : {}), ...(o.painted ? { uPaint: { value: new THREE.Vector3(0.6, 0.6, 0.58) } } : {}), uLod: { value: o.lod || new THREE.Vector4() }, ...(o.coat ? { uK: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) }, uPat: { value: new THREE.Vector4() }, uSick: { value: 0 }, uFur: { value: new THREE.Vector4(8, 1, 1, 0) }, uWd: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) } } : {}), ...(o.dead ? { uK: { value: Array.from({ length: 6 }, () => new THREE.Vector3(1, 1, 1)) }, uPat: { value: new THREE.Vector4() }, uWd: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) } } : {}), ...(o.skin ? { uCut: { value: new THREE.Vector4() } } : {}), ...(o.uniforms || {}) }, VS, FS, { side: o.double ? THREE.DoubleSide : THREE.FrontSide, defs: { INSTANCED: !!o.instanced, SKIN: !!o.skin, WIRE: !!o.wire, CLIP: !!o.clip, ROOM: !!o.room, COAT: !!o.coat, DEAD: !!o.dead, FUR: !!o.fur, HOME: !!o.home, WARM: !!o.warm || !!o.home, PAINTED: !!o.painted } }); }
export function surfaceShadow(q, S, o = {}) { return mat(q, S, o.uniforms || {}, DVS, `layout(location=0) out vec4 o; void main(){ o=vec4(1.); }`, { side: THREE.DoubleSide, defs: { INSTANCED: !!o.instanced, SKIN: !!o.skin } }); }
