// Bibliothèque de matières PBR, calculées sur la carte graphique au chargement.
// Deux tableaux de textures : A = couleur + relief, B = normale + rugosité + occlusion.
import * as THREE from 'three';
import { HASH, TILE_NOISE, FULL_VS, HEAD } from './glsl.js';

// nom, taille du motif en mètres, amplitude du relief en mètres, teintable au-dessus de ce relief (0 = tout, 2 = jamais)
export const LIB = [
  ['bois', 'Raw Wood', 1.6, 0.006, 2], ['bois_peint', 'Peeling Painted Wood', 1.6, 0.006, 0.5], ['planches', 'Grey Planks', 2, 0.012, 2],
  ['brique', 'Brick', 1.8, 0.014, 2], ['crepi', 'Cracked Render', 3, 0.012, 0.42], ['beton', 'Stained Concrete', 3, 0.008, 0],
  ['tole', 'Corrugated Iron', 2, 0.018, 2], ['metal_peint', 'Painted Metal', 1.2, 0.0022, 0.5], ['rouille', 'Rust', 1.2, 0.004, 2],
  ['tuile', 'Roof Tile', 1.5, 0.045, 2], ['ardoise', 'Slate', 1.6, 0.016, 2], ['bitume', 'Cracked Asphalt', 3.5, 0.012, 2],
  ['terre', 'Soil', 3, 0.05, 2], ['boue', 'Mud', 3, 0.05, 2], ['gravier', 'Gravel', 2, 0.05, 2],
  ['herbe', 'Grass', 2.4, 0.06, 2], ['mousse', 'Moss', 1.4, 0.03, 2], ['roche', 'Rock', 4, 0.22, 2],
  ['neige', 'Snow', 4, 0.06, 2], ['tissu', 'Cloth', 0.24, 0.00080, 0], ['cuir', 'Leather', 0.17, 0.00054, 0],
  ['papier_peint', 'Wallpaper', 1.06, 0.0015, 0.4], ['carrelage', 'Tiles', 1.2, 0.005, 2], ['verre', 'Dirty Glass', 1.5, 0.0006, 2],
  ['peau', 'Skin', 0.28, 0.0008, 0], ['sable', 'Sand', 3, 0.04, 2], ['pierre', 'Cut Stone', 2.4, 0.03, 2], ['litiere', 'Dead Leaves', 1.8, 0.03, 2],
  ['acier', 'Blued Steel', 0.5, 0.0005, 0], ['laiton', 'Aged Brass', 0.5, 0.0005, 0], ['polymere', 'Polymer', 0.14, 0.00019, 0], ['noyer', 'Varnished Walnut', 0.7, 0.0008, 0], ['camo', 'Camouflage Cloth', 1.15, 0.0085, 0],
  ['pelage', 'Fur', 0.42, 0.0130, 0],
];
export const SIGN = LIB.length;   // calque réservé aux panneaux
export const L = Object.fromEntries(LIB.map((m, i) => [m[0], i]));

const RECIPES = /* glsl */`
struct M{ vec3 c; float h; float r; };
// fil du bois le long de u : relief des veines, fibres et noeuds
float grain(vec2 uv, float k, ivec2 per, int s, out float fib, out float knot){
  vec2 c; vec4 v=vor(uv,ivec2(max(per.x,1),max(per.y,2)),s+40,.9,c); float has=step(.62,v.z); vec2 q=c*vec2(1.5,.85); float kd=dot(q,q)*9.;
  knot=has*exp(-kd*3.2); float w=.55*fb(uv,per*ivec2(1,1),3,s)+.12*fb(uv,per*ivec2(4,4),2,s+9);
  float l=uv.y*k+w*1.6+has*exp(-kd)*1.1; float r=.5+.5*sin(6.28318*l); fib=fb01(uv,ivec2(per.x*3,per.y*70),3,s+21);
  return mix(r*r*(3.-2.*r),.35,.25)*(1.-knot*.6)+.0;
}
M bois(vec2 uv){ M m; float f,k; float g=grain(uv,11.,ivec2(2,4),3,f,k); float cr=smoothstep(.72,.95,fb01(uv,ivec2(2,46),2,77));
  m.c=mix(vec3(.40,.29,.185),vec3(.63,.49,.325),g*.65+f*.35); m.c*=.86+.28*fb01(uv,ivec2(3,3),3,5); m.c=mix(m.c,vec3(.235,.155,.095),k*.9); m.c*=1.-.62*cr;
  m.h=.55+.22*g+.18*(f-.5)-.5*cr-.1*k; m.r=.74+.1*f; return m; }
M bois_peint(vec2 uv){ M b=bois(uv.xy+vec2(.13,.37)); M m=b; float p=fb01(uv,ivec2(4,9),5,60)*.62+fb01(uv,ivec2(3,40),3,66)*.38; float e=smoothstep(.405,.44,p);
  float cr=smoothstep(.035,.0,abs(fb(uv,ivec2(5,22),4,90)))*.55; float lay=fb01(uv,ivec2(6,30),2,31);
  vec3 pc=vec3(.83,.81,.76)*(.88+.16*fb01(uv,ivec2(5,5),4,12))*(.95+.07*lay); pc*=1.-.35*cr; m.c=mix(b.c*vec3(.86,.85,.85),pc,e); m.c*=1.-.35*(1.-abs(e*2.-1.))*step(.02,e);
  m.h=mix(b.h*.36,.74+.05*lay-.12*cr,e); m.r=mix(.82,.52+.12*lay,e); return m; }
M planches(vec2 uv){ M m; float R=12.; float y=uv.y*R; float row=floor(y), fy=y-row; int ri=int(row); vec3 h=hash3(ivec2(ri,3),9); float fx=fract(uv.x+h.x), ju=min(fx,1.-fx)*2.;
  float ed=min(fy,1.-fy)/R*2.; float wob=.0016*fb(uv,ivec2(12,24),2,8); float gap=smoothstep(.0045+wob,.0085+wob,ed)*smoothstep(.002,.004,ju); vec2 q=vec2(uv.x,(row+fy)/R);
  float f,k; float g=grain(vec2(q.x,q.y)+vec2(h.y,0.),46.,ivec2(2,12),12+0,f,k); float cr=smoothstep(.76,.97,fb01(uv,ivec2(3,90),2,33)); float cup=pow(abs(fy*2.-1.),3.);
  vec3 a=mix(vec3(.45,.43,.395),vec3(.62,.605,.57),g*.5+f*.5); a=mix(a,vec3(.52,.44,.34),.45*h.z*fb01(uv,ivec2(3,12),2,4)); a*=.80+.34*h.y; a=mix(a,vec3(.27,.235,.20),k*.75); a*=1.-.6*cr;
  float n1=0.; for(int i=0;i<2;i++){ float nx=i==0?.022:.978; vec2 d=vec2((fx-nx)*2.,(fy-.5)/R*2.); d.y=abs(d.y)-.042; float dn=length(d); n1=max(n1,smoothstep(.0052,.0036,dn)); a=mix(a,vec3(.30,.18,.12),.65*exp(-dn*70.)); }
  a=mix(a,vec3(.16,.13,.12),n1); m.c=mix(vec3(.10,.085,.07),a,gap); m.h=mix(.02,.66+.12*h.z+.08*cup+.13*g+.1*(f-.5)-.4*cr-.2*n1,gap); m.r=.86-.05*f; return m; }
M brique(vec2 uv){ M m; const float R=24.,C=8.; float y=uv.y*R,row=floor(y),fy=y-row; float x=uv.x*C+.5*mod(row,2.); float col=floor(x),fx=x-col; ivec2 id=wrp(ivec2(int(col),int(row)),ivec2(8,24)); vec3 h=hash3(id,5), h2=hash3(id,6);
  float n=fb(uv,ivec2(30,30),3,1); vec2 e=vec2(min(fx,1.-fx)*1.8/C,min(fy,1.-fy)*1.8/R); float d=min(e.x,e.y)-.0052-.0030*n-.002*h.x; float b=smoothstep(0.,.0045,d); float rnd=smoothstep(0.,.013,d);
  vec3 c=mix(vec3(.545,.315,.225),vec3(.43,.235,.17),h.x); c=mix(c,vec3(.64,.43,.31),step(.72,h.y)*.7); c=mix(c,vec3(.29,.195,.17),step(.9,h.z)*.75); float p=fb01(uv,ivec2(40,40),3,14); c*=.82+.33*p; c=mix(c,vec3(.70,.63,.56),smoothstep(.62,.9,fb01(uv,ivec2(5,5),4,2))*.42);
  vec3 mo=vec3(.60,.565,.51)*(.72+.4*fb01(uv,ivec2(60,60),2,9)); float ch=smoothstep(.74,.8,fb01(uv,ivec2(24,30),2,55))*step(.6,h2.x); b*=1.-ch*.8;
  m.c=mix(mo,c,b); m.h=mix(.24+.12*p,.62+.1*h2.y+.12*rnd+.09*(p-.5),b); m.r=mix(.93,.84,b); return m; }
M crepi(vec2 uv){ M m; float g=fb01(uv,ivec2(90,90),3,2), w=fb01(uv,ivec2(18,18),4,7), l=fb01(uv,ivec2(3,3),4,3); vec2 wuv=uv+.018*vec2(fb(uv,ivec2(6,6),3,20),fb(uv,ivec2(6,6),3,25)); vec4 v=vor(wuv,ivec2(4,4),8), v2=vor(wuv,ivec2(11,11),18);
  float mk=smoothstep(.60,.74,fb01(uv,ivec2(3,3),3,30)); float ck=.62*smoothstep(.0085,.0018,v.w)*mk; ck=max(ck,.5*smoothstep(.014,.004,v2.w)*smoothstep(.66,.80,fb01(uv,ivec2(4,4),3,35)));
  float fall=smoothstep(.665,.685,fb01(uv,ivec2(3,3),5,71)); vec3 c=vec3(.80,.765,.69)*(.86+.13*w+.12*(l-.5)); c=mix(c,vec3(.61,.565,.48),.5*smoothstep(.5,.8,fb01(uv,ivec2(5,2),4,44))); c*=1.-.5*ck; c*=mix(1.,.86+.2*fb01(uv,ivec2(7,2),4,52),.8);
  vec3 u=vec3(.55,.51,.45)*(.68+.6*g); m.c=mix(c,u,fall); m.h=mix(.7+.14*(g-.5)+.16*(w-.5)-.3*ck,.24+.2*g,fall); m.r=.92; return m; }
M beton(vec2 uv){ M m; float g=fb01(uv,ivec2(70,70),3,1), l=fb01(uv,ivec2(2,2),5,2), s=fb01(uv,ivec2(9,2),4,6); vec2 c; vec4 p=vor(uv,ivec2(56,56),4,1.,c); float hole=step(.8,p.z)*smoothstep(.24*fract(p.z*37.)+.06,.02,p.x); vec2 wuv=uv+.02*vec2(fb(uv,ivec2(5,5),3,11),fb(uv,ivec2(5,5),3,13)); vec4 v=vor(wuv,ivec2(3,3),21); float ck=smoothstep(.0075,.0018,v.w)*smoothstep(.45,.62,fb01(uv,ivec2(3,3),2,40));
  vec3 a=mix(vec3(.495,.485,.455),vec3(.625,.615,.58),l); a*=.88+.22*g; a=mix(a,vec3(.36,.345,.31),.55*smoothstep(.55,.85,s)); a=mix(a,vec3(.53,.44,.33),.35*smoothstep(.62,.85,fb01(uv,ivec2(4,3),4,15))); a*=1.-.5*hole; a*=1.-.62*ck; m.c=a; m.h=.7+.1*(g-.5)+.12*(l-.5)-.5*hole-.45*ck; m.r=.86-.06*l; return m; }
M rouille(vec2 uv){ M m; float a=fb01(uv,ivec2(5,5),6,1), b=fb01(uv,ivec2(22,22),4,4), g=fb01(uv,ivec2(120,120),2,8); vec3 c=mix(vec3(.265,.165,.125),vec3(.495,.295,.20),smoothstep(.25,.7,a)); c=mix(c,vec3(.635,.42,.27),smoothstep(.58,.86,b)*.65); c=mix(c,vec3(.185,.13,.11),smoothstep(.62,.8,fb01(uv,ivec2(9,9),4,19))*.7); c*=.8+.38*g; m.c=c; m.h=.45+.35*(b-.5)+.3*(a-.5)+.16*(g-.5); m.r=.9; return m; }
M tole(vec2 uv){ M m; M ru=rouille(uv*1.); const float W=26.; float w=.5+.5*cos(uv.x*W*6.28318); float a=fb01(uv,ivec2(6,3),5,31), st=fb01(uv,ivec2(52,2),3,37); float r=smoothstep(.47,.66,a*.62+st*.42+.10*(1.-w)); float g=fb01(uv,ivec2(80,80),2,3); vec4 sp=vor(uv,ivec2(26,26),61);
  vec3 z=vec3(.60,.605,.595)*(.86+.14*sp.z+.08*g); z=mix(z,vec3(.45,.445,.42),.5*fb01(uv,ivec2(4,4),4,8)); float scr=0.; for(int i=0;i<2;i++){ vec2 q=vec2((fract(uv.x*W/2.)-.0)*2./W*2.,(uv.y-(i==0?.12:.62))*2.); q.x=min(q.x,4./W-q.x); scr=max(scr,smoothstep(.0085,.006,length(q))); ru.c=mix(ru.c,ru.c,0.); r=max(r,.75*exp(-abs(q.x)*90.)*smoothstep(0.,.02,-q.y)*exp(q.y*5.)*step(q.y,0.)); }
  m.c=mix(z,ru.c,r); m.c=mix(m.c,vec3(.36,.34,.32),scr); m.c*=.72+.28*w; m.h=.1+.72*w+.05*r*(ru.h-.5)+.14*scr; m.r=mix(.46,.9,r); return m; }
M metal_peint(vec2 uv){ M m; M ru=rouille(uv.yx); float a=fb01(uv,ivec2(6,6),6,3), s=fb01(uv,ivec2(40,40),3,9); float e=smoothstep(.69,.72,a*.84+s*.2); vec2 c; vec4 v=vor(uv,ivec2(17,17),5,1.,c); e=max(e,step(.86,v.z)*smoothstep(.2*fract(v.z*91.)+.05,.03,v.x+.12*(s-.5))); float ha=smoothstep(.55,.72,a*.84+s*.2);
  float sc=smoothstep(.012,.0,abs(fb(uv*vec2(1.,1.),ivec2(2,26),2,70)))*step(.6,fb01(uv,ivec2(5,5),2,71)); vec3 p=vec3(.80,.80,.79)*(.9+.13*fb01(uv,ivec2(3,3),4,1)); p=mix(p,vec3(.60,.43,.31),ha*.42); p=mix(p,vec3(.52,.50,.48),sc*.6); m.c=mix(p,ru.c,e); m.h=mix(.8+.03*(s-.5)-.12*sc,.2+.24*ru.h,e); m.r=mix(.36+.18*fb01(uv,ivec2(7,7),4,17)+.15*ha,.9,e); return m; }
M tuile(vec2 uv){ M m; const float R=6.,C=8.; float y=uv.y*R,row=floor(y),fy=y-row,x=uv.x*C,col=floor(x),fx=x-col; ivec2 id=wrp(ivec2(int(col),int(row)),ivec2(8,6)); vec3 h=hash3(id,3); fx+=(h.x-.5)*.05; float yy=fy+(h.y-.5)*.09; float pr=sqrt(max(0.,1.-pow(clamp((fx-.5)/.36,-1.,1.),2.))); float valley=.32*(1.-smoothstep(.0,.16,min(fx,1.-fx)))+0.; float low=clamp(yy,0.,1.);
  float e=smoothstep(0.,.05,yy)*1.; float g=fb01(uv,ivec2(60,60),3,2), l=fb01(uv,ivec2(6,6),4,4); vec3 c=mix(vec3(.62,.37,.25),vec3(.48,.285,.205),h.z); c=mix(c,vec3(.70,.50,.36),step(.7,h.x)*.6); c*=.78+.36*g; c=mix(c,vec3(.33,.30,.255),.5*smoothstep(.45,.8,l)); vec4 li=vor(uv,ivec2(20,20),9); c=mix(c,vec3(.63,.62,.50),step(.8,li.z)*smoothstep(.3,.2,li.x+.2*(g-.5))*.7);
  float hh=(.18+.5*pr)*(.62+.38*(1.-low))+valley*.2; m.h=clamp(mix(.12,hh+.06*(g-.5)+.05*h.y,e),0.,1.); m.c=c*(.5+.5*smoothstep(.05,.3,m.h))*mix(.42,1.,e); m.r=.88; return m; }
M ardoise(vec2 uv){ M m; const float R=8.,C=7.; float y=uv.y*R,row=floor(y),fy=y-row,x=uv.x*C+.5*mod(row,2.),col=floor(x),fx=x-col; ivec2 id=wrp(ivec2(int(col),int(row)),ivec2(7,8)); vec3 h=hash3(id,3); float n=fb(uv,ivec2(24,24),3,2); fy+=(h.y-.5)*.08+.025*n; float ex=min(fx,1.-fx)/C; float e=smoothstep(.0012,.0034,ex+.0008*n)*smoothstep(.0,.035,fy); float s=fb01(uv+h.xy,ivec2(3,20),4,6), g=fb01(uv,ivec2(80,80),2,8);
  vec3 c=mix(vec3(.335,.35,.385),vec3(.45,.455,.47),h.z); c=mix(c,vec3(.43,.405,.375),step(.75,h.x)*.7); c*=.8+.25*s+.12*g; c=mix(c,vec3(.52,.53,.45),.35*smoothstep(.66,.8,fb01(uv,ivec2(9,9),3,12))); m.c=mix(vec3(.09),c,e); m.h=mix(.05,.38+.42*(1.-fy)+.12*h.y+.1*(s-.5),e); m.r=.62+.2*s; return m; }
M bitume(vec2 uv){ M m; vec2 c; vec4 a=vor(uv,ivec2(170,170),2,1.,c); vec4 b=vor(uv,ivec2(84,84),12,1.,c); float st=smoothstep(.55,.2,a.x)*step(.3,a.z), st2=smoothstep(.5,.28,b.x)*step(.72,b.z); float l=fb01(uv,ivec2(3,3),5,3), g=fb01(uv,ivec2(160,160),2,5);
  vec3 k=vec3(.30,.298,.29)*(.8+.4*g); vec3 s=mix(vec3(.44,.435,.42),vec3(.58,.56,.52),fract(a.z*17.)); vec3 q=mix(k,s,st*.75); q=mix(q,mix(vec3(.38),vec3(.62,.60,.56),fract(b.z*29.)),st2*.8); q*=.86+.3*l;
  vec2 wuv=uv+.012*vec2(fb(uv,ivec2(9,9),3,20),fb(uv,ivec2(9,9),3,25)); vec4 v=vor(wuv,ivec2(6,6),8), v2=vor(wuv,ivec2(22,22),18); float m1=smoothstep(.40,.56,fb01(uv,ivec2(2,2),3,30)), m2=smoothstep(.55,.66,fb01(uv,ivec2(3,3),3,36)); float ck=smoothstep(.028,.006,v.w)*m1; ck=max(ck,smoothstep(.065,.016,v2.w)*m2); q*=1.-.7*ck;
  m.c=q; m.h=.62+.13*st+.12*st2+.1*(g-.5)-.55*ck+.1*(l-.5); m.r=.88-.05*st; return m; }
void stones(vec2 uv, ivec2 per, int s, float prob, float flat_, inout float h, inout float id, inout float msk){ vec2 c; vec4 v=vor(uv,per,s,.85,c); float r=.30+.16*fract(v.z*13.7); float a=6.28*fract(v.z*7.3); vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*c; q.x*=1.+.55*fract(v.z*31.); float d=length(q)/r; float o=step(v.z,prob)*max(0.,1.-d*d); float hh=pow(o,.5)*flat_*(.55+.45*fract(v.z*5.1)); if(hh>h){ h=hh; id=v.z*17.+float(s); msk=smoothstep(0.,.12,o); } }
M terre(vec2 uv){ M m; float l=fb01(uv,ivec2(3,3),6,3), f=fb01(uv,ivec2(26,26),4,6), g=fb01(uv,ivec2(130,130),2,9); float cl=1.-abs(fb(uv,ivec2(14,14),4,12)); vec3 c=mix(vec3(.365,.305,.235),vec3(.515,.445,.355),l*.7+f*.3); c*=.78+.34*g; float h=.0,id=0.,k=0.; stones(uv,ivec2(30,30),4,.26,.5,h,id,k); stones(uv,ivec2(64,64),7,.34,.3,h,id,k); vec3 sc=mix(vec3(.47,.44,.385),vec3(.64,.60,.53),fract(id*3.7))*(.82+.3*g); m.c=mix(c,sc,k*.85); m.h=.32+.2*(l-.5)+.16*(f-.5)+.14*(cl-.7)+.05*(g-.5)+h*.55; m.r=.95; return m; }
M boue(vec2 uv){ M m; float l=fb01(uv,ivec2(4,4),5,3), f=fb01(uv,ivec2(16,16),4,6), g=fb01(uv,ivec2(90,90),2,9); float rp=.5+.5*sin(40.*uv.y*6.283+6.*fb(uv,ivec2(5,5),3,2)); vec3 c=mix(vec3(.225,.195,.135),vec3(.365,.315,.215),l*.6+f*.4); c*=.88+.2*g; float h=0.,id=0.,k=0.; stones(uv,ivec2(38,38),4,.1,.4,h,id,k); m.c=mix(c,vec3(.44,.41,.355),k*.7); m.h=.4+.34*(l-.5)+.26*(f-.5)+.012*rp+.3*h; m.r=mix(.22,.78,smoothstep(.3,.55,m.h)); return m; }
M gravier(vec2 uv){ M m; float g=fb01(uv,ivec2(120,120),2,9), l=fb01(uv,ivec2(3,3),4,1); float h=.03,id=0.,k=0.; stones(uv,ivec2(17,17),1,.5,.95,h,id,k); stones(uv,ivec2(27,27),2,.8,.72,h,id,k); stones(uv,ivec2(27,27),12,.8,.62,h,id,k); stones(uv,ivec2(48,48),3,.95,.42,h,id,k); stones(uv,ivec2(48,48),13,.95,.36,h,id,k); vec3 c=mix(vec3(.45,.43,.39),vec3(.68,.645,.58),fract(id*5.3)); c=mix(c,vec3(.56,.45,.34),step(.72,fract(id*9.1))*.7); c=mix(c,vec3(.36,.36,.355),step(.8,fract(id*3.3))*.8); c*=.8+.3*g; m.c=mix(vec3(.31,.255,.19)*(.7+.5*g),c,k)*(.45+.55*smoothstep(.0,.4,h)); m.c*=.9+.2*l; m.h=h; m.r=.86; return m; }
void blades(vec2 uv, int n, int s, float len, float wd, float lift, inout float h, inout vec3 q){ vec2 p=uv*float(n); vec2 f0=floor(p); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec2 o=ivec2(f0)+ivec2(x,y); vec3 r=hash3(wrp(o,ivec2(n)),s), r2=hash3(wrp(o,ivec2(n)),s+50); vec2 a=vec2(o)+r.xy; float an=6.2832*r.z; vec2 d=vec2(cos(an),sin(an))*len*(.6+.6*r2.x); vec2 pa=p-a; float t=clamp(dot(pa,d)/dot(d,d),0.,1.); vec2 nrm=vec2(-d.y,d.x); vec2 off=nrm*(r2.y-.5)*.7*t*t; float ds=length(pa-d*t-off); float w=wd*(1.-t*.85); float e=smoothstep(w,w*.45,ds); float hh=lift+.32*sin(t*2.6)*(.6+.5*r2.z); if(e>.1&&hh>h){ h=hh; q=vec3(t,r2.z,e); } } }
M herbe(vec2 uv){ M m; float l=fb01(uv,ivec2(3,3),4,3), g=fb01(uv,ivec2(100,100),2,9), t=fb01(uv,ivec2(9,9),3,12); float h=.10+.12*g; vec3 q=vec3(0,.2,0.); blades(uv,30,1,1.5,.15,.08,h,q); blades(uv,30,2,1.5,.15,.18,h,q); blades(uv,34,3,1.5,.14,.28,h,q); blades(uv,34,4,1.55,.135,.38,h,q); blades(uv,30,5,1.5,.12,.48,h,q); blades(uv,26,6,1.45,.105,.58,h,q);
  vec3 soil=vec3(.255,.225,.145)*(.7+.6*g); vec3 c=mix(vec3(.30,.345,.195),vec3(.50,.53,.325),q.x*.5+.5*q.y); c=mix(c,vec3(.63,.555,.37),smoothstep(.66,.95,q.y*.8+.35*t)*.75); c*=.86+.24*l; m.c=mix(soil,c,smoothstep(0.,.4,q.z)); m.c*=.60+.46*smoothstep(.08,.78,h); m.h=h; m.r=.82; return m; }
M mousse(vec2 uv){ M m; vec2 c; float w=fb(uv,ivec2(8,8),3,2)*.02; vec4 a=vor(uv+w,ivec2(13,13),2,1.,c), b=vor(uv+w,ivec2(46,46),6,1.,c), d=vor(uv,ivec2(120,120),9,1.,c); float l=fb01(uv,ivec2(3,3),4,4); float h=.5*sqrt(max(0.,1.-a.x*a.x))+.26*(1.-b.x)+.2*(1.-d.x); vec3 q=mix(vec3(.20,.235,.105),vec3(.44,.47,.235),smoothstep(.35,.85,h)); q=mix(q,vec3(.50,.475,.27),.4*smoothstep(.5,.8,l)); q*=.82+.3*d.z; m.c=q; m.h=h; m.r=.93; return m; }
M roche(vec2 uv){ M m; vec2 w=vec2(fb(uv,ivec2(2,3),5,20),fb(uv,ivec2(2,3),5,25)); vec2 wuv=uv+.09*w; vec2 c; vec4 a=vor(wuv,ivec2(2,3),2,1.,c); vec2 na=hash3(ivec2(int(a.z*977.),3),4).xy-.5; float pa=dot(c,na)*1.5; vec4 b=vor(wuv+.03*w.yx,ivec2(6,8),6,1.,c); float pb=dot(c,hash3(ivec2(int(b.z*977.),5),4).xy-.5); float l=fb01(uv,ivec2(3,3),7,3), g=fb01(uv,ivec2(50,50),4,9), rid=1.-abs(fb(wuv,ivec2(4,6),6,14)), st=1.-abs(fb(wuv*vec2(1.,1.),ivec2(3,13),5,17));
  float ck=smoothstep(.035,.004,a.w)*smoothstep(.35,.6,fb01(uv,ivec2(4,4),3,41)), ck2=smoothstep(.03,.006,b.w)*.55*smoothstep(.45,.65,fb01(uv,ivec2(4,4),3,47));
  float h=.40+.17*(a.z-.5)+.13*(b.z-.5)+.26*pa+.16*pb+.26*(l-.5)+.36*(rid-.74)+.22*(st-.74)+.13*(g-.5)-.26*ck-.15*ck2; vec3 q=mix(vec3(.37,.355,.335),vec3(.605,.59,.55),smoothstep(.12,.72,h)); q=mix(q,vec3(.50,.425,.335),.42*smoothstep(.55,.8,fb01(uv,ivec2(3,4),5,31))); q*=.80+.36*g; vec4 li=vor(uv+.01*fb(uv,ivec2(30,30),3,3),ivec2(13,13),19); q=mix(q,vec3(.63,.62,.53),step(.8,li.z)*smoothstep(.36,.16,li.x+.4*(g-.5))*.55); q*=1.-.42*ck-.2*ck2; m.c=q; m.h=clamp(h,0.,1.); m.r=.88; return m; }
M neige(vec2 uv){ M m; float l=fb01(uv,ivec2(3,2),5,3), f=fb01(uv,ivec2(14,22),4,6), g=fb01(uv,ivec2(160,160),2,9); float rp=.5+.5*sin(6.283*(9.*uv.y+1.3*fb(uv,ivec2(3,3),4,2))); m.c=mix(vec3(.80,.835,.88),vec3(.93,.94,.95),l*.5+f*.3+.2*g); m.h=.4+.36*(l-.5)+.2*(f-.5)+.12*rp+.05*g; m.r=.55+.25*g; return m; }
M tissu(vec2 uv){ M m; const float N=128.; vec2 p=uv*N; vec2 f=fract(p)-.5; ivec2 i=ivec2(floor(p)); bool ov=((i.x+i.y)&1)==0; float a=1.-4.*f.y*f.y, b=1.-4.*f.x*f.x; float wx=.5+.5*cos(3.1416*(p.x+(ov?0.:1.))); float h=ov?a*(.65+.35*cos(3.1416*f.x)):b*(.65+.35*cos(3.1416*f.y)); vec3 r=hash3(ivec2(ov?i.y:i.x,ov?1:2),3); float l=fb01(uv,ivec2(4,4),5,3); vec3 c=vec3(.80)*(.84+.18*r.x)*(.80+.28*l)*(.62+.42*h); m.c=mix(c,c*vec3(.92,.86,.76),smoothstep(.55,.85,fb01(uv,ivec2(5,5),4,8))*.6); m.h=.35+.4*h+.3*(l-.5); m.r=.94; return m; }
M camo(vec2 uv){ M m=tissu(fract(uv*2.)); float w=.62+.16*fb01(uv,ivec2(40,40),4,91), th=.5+.2*(fb01(uv,ivec2(60,60),3,95)-.5); vec2 q=uv+.016*vec2(fb(uv,ivec2(9,9),3,71),fb(uv,ivec2(9,9),3,77)); vec3 c=vec3(.545,.515,.420); float a=fb01(q,ivec2(5,8),4,51), b=fb01(q,ivec2(6,9),4,57), d=fb01(q,ivec2(7,13),3,63), e=fb01(q,ivec2(11,26),2,69); c=mix(c,vec3(.430,.440,.335),smoothstep(.450,.468,a)); c=mix(c,vec3(.310,.335,.250),smoothstep(.540,.558,a)); c=mix(c,vec3(.365,.305,.235),smoothstep(.560,.578,b)); c=mix(c,vec3(.215,.205,.175),smoothstep(.612,.630,d)); c=mix(c,vec3(.600,.575,.485),smoothstep(.695,.712,e));
  float f1=fb(uv+.03*fb(uv,ivec2(4,4),2,31),ivec2(7,11),4,13), f2=fb(uv,ivec2(15,9),3,19); float rd=1.-min(1.,abs(f1)*3.2), r2=1.-min(1.,abs(f2)*3.4); float wo=fb01(uv,ivec2(4,5),5,87), di=smoothstep(.52,.82,wo); c=mix(c,vec3(.385,.335,.255),di*.50); c=mix(c,c*1.22+.02,smoothstep(.30,.12,wo)*.5); m.c=c*(.66+.46*w)*(.80+.26*rd)*(.90+.14*r2); m.h=.42+.055*(th-.5)+.34*rd*rd+.16*r2; m.r=.95; return m; }
M pelage(vec2 uv){ M m; vec2 w=uv+vec2(.030,.012)*vec2(fb(uv,ivec2(5,5),3,2),fb(uv,ivec2(5,5),3,5)); float a=fb01(w,ivec2(70,7),4,3), b=fb01(w,ivec2(150,12),3,8), t=fb01(w,ivec2(22,5),4,14), l=fb01(uv,ivec2(4,4),4,21); float h=a*.55+b*.25+t*.35; m.c=vec3(.74)*(.34+1.02*h)*(.86+.24*l); m.h=clamp(h*.92,0.,1.); m.r=.96; return m; }
M cuir(vec2 uv){ M m; vec2 wuv=uv+.008*vec2(fb(uv,ivec2(12,12),3,2),fb(uv,ivec2(12,12),3,5)); vec4 v=vor(wuv,ivec2(58,58),3), w=vor(wuv,ivec2(9,9),7); float cr=smoothstep(.16,.02,v.w), fo=smoothstep(.05,.0,w.w)*smoothstep(.45,.7,fb01(uv,ivec2(3,3),3,9)); float l=fb01(uv,ivec2(4,4),5,4); vec3 c=vec3(.72)*(.74+.42*l)*(1.-.32*cr)*(1.-.35*fo); c=mix(c,vec3(.80,.70,.58),.4*smoothstep(.62,.85,fb01(uv,ivec2(6,6),5,14))); m.c=c; m.h=.62-.3*cr-.3*fo+.2*(l-.5); m.r=.5+.22*l+.12*cr; return m; }
M papier_peint(vec2 uv){ M m; float l=fb01(uv,ivec2(3,3),5,3), g=fb01(uv,ivec2(150,150),2,4); vec2 q=uv*vec2(4.,4.); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q)-.5; float a=atan(f.y,f.x), r=length(f); float fl=smoothstep(.02,-.01,r-.17*(1.+.45*cos(a*6.))); float ri=smoothstep(.012,.0,abs(r-.30-.05*cos(a*4.)))*.8; float st=smoothstep(.02,.0,abs(abs(f.x)-.5)-.028); float pt=max(max(fl,ri),st*.55); vec3 c=mix(vec3(.72,.67,.54),vec3(.475,.50,.40),pt); c*=.95+.07*g; c=mix(c,vec3(.55,.44,.29),.6*smoothstep(.56,.85,fb01(uv,ivec2(3,2),5,13))); float te=smoothstep(.70,.712,fb01(uv,ivec2(3,2),6,43)); float ed=smoothstep(.675,.70,fb01(uv,ivec2(3,2),6,43)); c=mix(c,vec3(.82,.79,.71),ed*.6); m.c=mix(c*(.86+.18*l),vec3(.66,.63,.57)*(.75+.35*g),te); m.h=mix(.72+.05*pt+.25*(ed-te),.18+.1*g,te); m.r=.86; return m; }
M carrelage(vec2 uv){ M m; vec2 p=uv*8.; ivec2 i=ivec2(floor(p)); vec2 f=p-floor(p); vec3 h=hash3(i,3), h2=hash3(i,8); vec2 e=min(f,1.-f)*.15; float d=min(e.x,e.y); float t=smoothstep(.0016,.003,d); float rd=smoothstep(.0016,.0075,d); float g=fb01(uv,ivec2(60,60),3,2), l=fb01(uv,ivec2(3,3),5,4); vec4 v=vor(uv+.01*fb(uv,ivec2(8,8),2,3),ivec2(18,18),5); float ck=smoothstep(.03,.008,v.w)*step(.80,h.y); float mis=step(.965,h2.x); vec3 c=vec3(.80,.795,.755)*(.90+.12*h.x)*(.95+.06*g); c=mix(c,vec3(.56,.50,.40),.5*smoothstep(.5,.85,l)); c*=1.-.65*ck; vec3 gr=vec3(.36,.335,.295)*(.7+.5*g); m.c=mix(gr,c,t*(1.-mis)); m.c=mix(m.c,mix(gr,m.c,.75),1.-rd); m.h=mix(.2+.1*g,.7+.12*rd-.3*ck+.03*h.z,t*(1.-mis)); m.r=mix(.92,.2+.3*l+.4*ck,t*(1.-mis)); return m; }
M verre(vec2 uv){ M m; float l=fb01(uv,ivec2(3,3),6,3), s=fb01(uv,ivec2(24,3),5,6), g=fb01(uv,ivec2(120,120),2,9); vec4 v=vor(uv,ivec2(34,34),5); float dr=step(.7,v.z)*smoothstep(.36,.28,v.x)*.35; float d=clamp(.15+.75*smoothstep(.35,.85,l)+.35*smoothstep(.5,.8,s)+dr+.2*(g-.5),0.,1.); m.c=mix(vec3(.50,.53,.52),vec3(.55,.51,.43),d); m.h=d; m.r=.06+.6*d; return m; }
M peau(vec2 uv){ M m; vec4 v=vor(uv,ivec2(74,74),3), w=vor(uv+.01*fb(uv,ivec2(9,9),3,2),ivec2(30,30),6); float l=fb01(uv,ivec2(3,3),5,4), f=fb01(uv,ivec2(18,18),4,9); float cr=smoothstep(.12,.02,v.w), po=smoothstep(.2,.05,w.x); vec3 c=mix(vec3(.80,.625,.52),vec3(.90,.745,.64),l*.6+f*.4); c=mix(c,vec3(.80,.52,.44),.35*smoothstep(.5,.85,fb01(uv,ivec2(4,4),4,15))); c*=1.-.07*cr; c*=1.-.1*po; m.c=c; m.h=.6-.2*cr-.3*po+.2*(f-.5); m.r=.52+.12*f; return m; }
M sable(vec2 uv){ M m; float l=fb01(uv,ivec2(3,3),5,3), g=fb01(uv,ivec2(190,190),2,9); float wv=fb(uv,ivec2(3,3),4,2); float rp=.5+.5*sin(6.283*(17.*uv.y+2.2*wv)); rp=pow(rp,1.4)*smoothstep(.25,.6,l); vec3 c=mix(vec3(.60,.525,.395),vec3(.76,.685,.545),.45*l+.35*rp+.2*g); c*=.86+.24*g; float h=0.,id=0.,k=0.; stones(uv,ivec2(44,44),4,.07,.35,h,id,k); m.c=mix(c,mix(vec3(.50,.47,.42),vec3(.82,.79,.72),fract(id*3.)),k*.8); m.h=.3+.3*(l-.5)+.26*rp+.06*g+.4*h; m.r=.92; return m; }
M pierre(vec2 uv){ M m; const float R=8.; float y=uv.y*R, row=floor(y), fy=y-row; int ri=int(row); float nC=5.+floor(3.*hash1(ivec2(ri,7),2)); float x=uv.x*nC+hash1(ivec2(ri,2),3); float col=floor(x), fx=x-col; float jl=(hash1(ivec2(int(mod(col,nC)),ri),4)-.5)*.42, jr=(hash1(ivec2(int(mod(col+1.,nC)),ri),4)-.5)*.42; float w=1.+jr-jl; if(fx<jl){ col-=1.; } else if(fx>1.+jr){ col+=1.; }
  jl=(hash1(ivec2(int(mod(col,nC)),ri),4)-.5)*.42; jr=(hash1(ivec2(int(mod(col+1.,nC)),ri),4)-.5)*.42; fx=x-col; float ex=min(fx-jl,1.+jr-fx)/nC*2.4, ey=min(fy,1.-fy)/R*2.4; vec3 h=hash3(ivec2(int(mod(col,nC)),ri),5); float n=fb(uv,ivec2(20,20),4,1), g=fb01(uv,ivec2(80,80),3,9), l=fb01(uv,ivec2(5,5),5,6); vec2 e2=max(vec2(.035)-vec2(ex,ey),0.); float d=min(min(ex,ey),.035-length(e2))+.0085*n-.007; float b=smoothstep(0.,.006,d), rd=smoothstep(0.,.035,d);
  vec3 c=mix(vec3(.565,.53,.455),vec3(.70,.665,.585),h.x); c=mix(c,vec3(.50,.485,.45),step(.7,h.y)*.7); c=mix(c,vec3(.60,.50,.375),step(.82,h.z)*.5); c*=.80+.32*g; c=mix(c,vec3(.41,.39,.345),.45*smoothstep(.5,.85,l)); vec3 mo=vec3(.52,.485,.42)*(.62+.5*g); m.c=mix(mo,c,b); m.h=mix(.2+.1*g,.46+.2*rd+.16*h.y+.22*n*.6+.1*(g-.5),b); m.r=.92; return m; }
void leaves(vec2 uv, int n, int s, float lift, inout float h, inout vec4 q){ vec2 p=uv*float(n), f0=floor(p); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec2 o=ivec2(f0)+ivec2(x,y); vec3 r=hash3(wrp(o,ivec2(n)),s), r2=hash3(wrp(o,ivec2(n)),s+50); vec2 a=p-vec2(o)-r.xy; float an=6.2832*r.z; a=mat2(cos(an),-sin(an),sin(an),cos(an))*a; float L=.52+.26*r2.x; float t=a.x/L+.5; if(t<0.||t>1.) continue; float lob=1.+.22*r2.x*sin(t*19.+r2.y*6.); float w=L*.40*sin(3.1416*pow(t,.8))*lob; a.y+=.12*(r2.z-.5)*sin(t*3.); float d=abs(a.y)/max(w,.001); if(d<1.){ float hh=lift+.12*r2.y+.16*(1.-d*d)*(.4+r2.z)-.0; if(hh>h){ h=hh; q=vec4(t,d,r2.y,r2.z); } } } }
M litiere(vec2 uv){ M m; float g=fb01(uv,ivec2(90,90),2,9), l=fb01(uv,ivec2(3,3),4,3); float h=.08+.08*g; vec4 q=vec4(-1); leaves(uv,9,1,.06,h,q); leaves(uv,10,2,.15,h,q); leaves(uv,11,3,.24,h,q); leaves(uv,12,5,.33,h,q); leaves(uv,11,6,.42,h,q); leaves(uv,10,4,.5,h,q); vec3 c=vec3(.265,.21,.15)*(.7+.6*g); if(q.x>=0.){ c=mix(vec3(.325,.25,.175),vec3(.50,.395,.275),q.z); c=mix(c,vec3(.585,.495,.35),step(.80,q.w)*.65); c=mix(c,vec3(.36,.33,.185),step(q.w,.14)*.6); float ve=smoothstep(.10,.03,q.y)+.45*smoothstep(.12,.0,abs(fract(q.x*7.-q.y*1.2)-.5)-.38)*.6; c*=1.+.16*ve; c*=.72+.3*(1.-q.y*.5)+.14*g; }
  float tw=0.; for(int i=0;i<5;i++){ vec3 r=hash3(ivec2(i,3),70); vec2 a=fract(uv-r.xy+.5)-.5; float an=6.28*r.z; a=mat2(cos(an),-sin(an),sin(an),cos(an))*a; a.y+=.012*sin(a.x*24.+r.x*9.); float e=smoothstep(.0075,.0045,abs(a.y))*step(abs(a.x),.17); if(e>.1){ tw=e; h=max(h,.62+.2*e); c=mix(c,vec3(.36,.29,.215)*(.75+.5*g),e); } } m.c=c*(.5+.62*smoothstep(.05,.6,h))*(.88+.2*l); m.h=h; m.r=.88; return m; }
M acier(vec2 uv){ M m; float br=fb01(uv,ivec2(3,90),3,5), g=fb01(uv,ivec2(120,120),2,9), l=fb01(uv,ivec2(4,4),5,3); float sc=smoothstep(.012,.0,abs(fb(uv,ivec2(3,26),2,70)))*step(.56,fb01(uv,ivec2(6,6),2,71)); vec3 c=vec3(.80,.815,.84)*(.84+.18*br)*(.90+.14*l)*(.94+.1*g); c=mix(c,vec3(.97,.95,.92),sc*.6); float r=smoothstep(.735,.80,fb01(uv,ivec2(6,6),5,31)*.9+.1*g); c=mix(c,vec3(.50,.33,.24),r*.6); m.c=c; m.h=.6+.06*(br-.5)-.12*sc-.08*r; m.r=mix(.27+.17*l+.07*br,.80,r); return m; }
M laiton(vec2 uv){ M m; float br=fb01(uv,ivec2(4,60),3,5), l=fb01(uv,ivec2(3,3),5,3), p=fb01(uv,ivec2(9,9),5,14); vec3 c=vec3(.88,.735,.46)*(.80+.24*br)*(.88+.18*l); float pa=smoothstep(.50,.72,p); c=mix(c,vec3(.44,.36,.235),pa*.7); c=mix(c,vec3(.38,.44,.37),smoothstep(.70,.80,fb01(uv,ivec2(5,5),5,41))*.5); m.c=c; m.h=.6+.1*(br-.5)-.14*pa; m.r=.26+.10*br+.30*pa; return m; }
M polymere(vec2 uv){ M m; vec4 v=vor(uv,ivec2(110,110),3); float l=fb01(uv,ivec2(4,4),4,3), g=fb01(uv,ivec2(60,60),2,5); float sc=smoothstep(.010,.0,abs(fb(uv,ivec2(5,22),2,70)))*step(.62,fb01(uv,ivec2(5,5),2,71)); vec3 c=vec3(.74)*(.88+.14*l)*(.94+.1*g); c=mix(c,vec3(.95),sc*.35); m.c=c; m.h=.45+.4*(1.-v.x)-.15*sc; m.r=.58+.12*l-.1*sc; return m; }
M noyer(vec2 uv){ M m; float f,k; float g=grain(uv,16.,ivec2(2,5),9,f,k); float l=fb01(uv,ivec2(3,3),4,5), p=fb01(uv,ivec2(5,130),2,17); vec3 c=mix(vec3(.50,.335,.205),vec3(.80,.575,.37),g*.6+f*.4); c*=.80+.34*l; c=mix(c,vec3(.27,.165,.10),k*.8); c*=1.-.35*smoothstep(.62,.85,p); m.c=c; m.h=.6+.08*g-.14*smoothstep(.62,.85,p); m.r=.32+.16*l+.1*(1.-g); return m; }
`;

const GROUPS = [[0, 1, 2, 3], [4, 5, 8, 6, 7], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20, 32, 33], [21, 22, 23, 24], [25, 26, 27], [28, 29, 30, 31]];

export class Library {
  constructor(renderer, size, anisotropy) {
    this.r = renderer; this.size = size;
    const mk = () => {
      const rt = new THREE.WebGLArrayRenderTarget(size, size, LIB.length, { depthBuffer: false, stencilBuffer: false, format: THREE.RGBAFormat, type: THREE.UnsignedByteType, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
      const t = rt.texture; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = anisotropy; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false;
      return rt;
    };
    this.A = mk(); this.B = mk();
    this.meta = LIB.map(m => new THREE.Vector4(1 / m[2], m[3], m[4], m[2]));
  }

  async build(tick) {
    const r = this.r, size = this.size, prev = r.getRenderTarget();
    const tmp = new THREE.WebGLRenderTarget(size, size, { count: 2, depthBuffer: false, type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    tmp.textures[0].generateMipmaps = false; tmp.textures[0].minFilter = THREE.LinearFilter;
    for (const t of tmp.textures) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const quad = new FullQuad();
    const copyA = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: HEAD + FULL_VS, uniforms: { a: { value: tmp.textures[0] }, b: { value: tmp.textures[1] } }, fragmentShader: HEAD + `uniform sampler2D a,b; in vec2 vUv; out vec4 o; void main(){ o=vec4(texture(a,vUv).rgb,texture(b,vUv).x); }` });
    const copyB = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: HEAD + FULL_VS, uniforms: { b: { value: tmp.textures[1] }, amp: { value: 1 }, n: { value: size } }, fragmentShader: HEAD + `uniform sampler2D b; uniform float amp,n; in vec2 vUv; out vec4 o; void main(){ float e=1./n;
      #define H(X,Y) texture(b,vUv+vec2(X,Y)*e).r
      float dx=(H(1,0)-H(-1,0))*2.+H(1,1)-H(-1,1)+H(1,-1)-H(-1,-1), dy=(H(0,1)-H(0,-1))*2.+H(1,1)-H(1,-1)+H(-1,1)-H(-1,-1); vec2 g=-vec2(dx,dy)*.125*amp*n; vec3 nn=normalize(vec3(g,1.));
      float h=textureLod(b,vUv,0.).x, m=log2(n/64.); float oc=max(0.,textureLod(b,vUv,m-1.).x-h)*1.1+max(0.,textureLod(b,vUv,m+1.).x-h)*1.3; o=vec4(nn.xy*.5+.5,textureLod(b,vUv,0.).y,clamp(1.-oc*1.25,.12,1.)); }` });
    for (let g = 0; g < GROUPS.length; g++) {
      const ids = GROUPS[g];
      const need = new Set(ids.map(i => LIB[i][0]));
      const mat = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: HEAD + FULL_VS, uniforms: { id: { value: 0 } },
        fragmentShader: HEAD + HASH + TILE_NOISE + pick(RECIPES, need) + `uniform int id; in vec2 vUv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){ M m; ${ids.map(i => `if(id==${i}) m=${LIB[i][0]}(vUv);`).join(' else ')} o0=vec4(clamp(m.c,0.,1.),1.); o1=vec4(clamp(m.h,0.,1.),clamp(m.r,.04,1.),0.,1.); }`,
      });
      for (const i of ids) {
        mat.uniforms.id.value = i;
        r.setRenderTarget(tmp); quad.draw(r, mat);
        copyB.uniforms.amp.value = LIB[i][3] / LIB[i][2] * 1.0;
        r.setRenderTarget(this.A, i); quad.draw(r, copyA);
        r.setRenderTarget(this.B, i); quad.draw(r, copyB);
      }
      mat.dispose();
      if (tick) await tick('Materials', (g + 1) / GROUPS.length);
    }
    const gl = r.getContext();
    for (const t of [this.A, this.B]) { r.setRenderTarget(null); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(t.texture).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); r.state.unbindTexture(); }
    copyA.dispose(); copyB.dispose(); tmp.dispose(); quad.dispose(); r.setRenderTarget(prev);
  }
  dispose() { this.A.dispose(); this.B.dispose(); }
}

// ne garde que les recettes utiles (compilation plus rapide sur téléphone)
function pick(src, need) {
  const parts = src.split(/\n(?=M |void |float |struct )/);
  const name = p => (p.match(/^(?:M|void|float|struct)\s+(\w+)/) || [])[1];
  const all = parts.map(p => ({ n: name(p.trimStart()), t: p })), keep = new Set(need);
  let grew = true;
  while (grew) { grew = false; for (const p of all) if (p.n && keep.has(p.n)) for (const q of all) if (q.n && !keep.has(q.n) && new RegExp('\\b' + q.n + '\\(').test(p.t)) { keep.add(q.n); grew = true; } }
  return all.filter(p => !p.n || p.n === 'M' || keep.has(p.n)).map(p => p.t).join('\n');
}

const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export class FullQuad {
  constructor() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.mesh = new THREE.Mesh(g); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; this.scene.add(this.mesh);
  }
  draw(r, mat) { this.mesh.material = mat; const a = r.autoClear; r.autoClear = false; r.render(this.scene, cam); r.autoClear = a; }
  dispose() { this.mesh.geometry.dispose(); }
}
