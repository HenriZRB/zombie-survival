// Morceaux GLSL partagés par tous les shaders.

export const HASH = /* glsl */`
uvec3 pcg3(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 hash3(ivec2 c, int s){ return vec3(pcg3(uvec3(uint(c.x+32768), uint(c.y+32768), uint(s))))*(1./4294967295.); }
float hash1(ivec2 c, int s){ return hash3(c,s).x; }
`;

// bruits répétables (textures sans raccord)
export const TILE_NOISE = /* glsl */`
ivec2 wrp(ivec2 c, ivec2 p){ return ((c%p)+p)%p; }
float pn(vec2 p, ivec2 per, int s){
  vec2 f0=floor(p), f=p-f0; ivec2 i=ivec2(f0); vec2 u=f*f*f*(f*(f*6.-15.)+10.);
  #define G(o) dot(hash3(wrp(i+o,per),s).xy*2.-1., f-vec2(o))
  return 1.35*mix(mix(G(ivec2(0,0)),G(ivec2(1,0)),u.x),mix(G(ivec2(0,1)),G(ivec2(1,1)),u.x),u.y);
}
float fb(vec2 uv, ivec2 per, int o, int s){ float a=.5,t=0.,n=0.; vec2 p=uv*vec2(per); for(int i=0;i<o;i++){ t+=a*pn(p,per,s+i); n+=a; a*=.5; p*=2.; per*=2; } return t/n; }
float fb01(vec2 uv, ivec2 per, int o, int s){ return clamp(.5+.8*fb(uv,per,o,s),0.,1.); }
// voronoï : x=F1, y=F2, z=identifiant, w=distance au bord ; c = vecteur vers le centre
vec4 vor(vec2 uv, ivec2 per, int s, float jit, out vec2 c){
  vec2 p=uv*vec2(per), f0=floor(p), f=p-f0; ivec2 i=ivec2(f0); float a=9.,b=9.,id=0.; vec2 mr=vec2(0);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec2 o=ivec2(x,y); vec3 h=hash3(wrp(i+o,per),s); vec2 r=vec2(o)+.5+(h.xy-.5)*jit-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=h.z; mr=r; } else if(d<b) b=d; }
  float e=9.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ ivec2 o=ivec2(x,y); vec3 h=hash3(wrp(i+o,per),s); vec2 r=vec2(o)+.5+(h.xy-.5)*jit-f; vec2 q=r-mr; if(dot(q,q)>1e-5) e=min(e,dot(.5*(mr+r),normalize(q))); }
  c=mr; return vec4(sqrt(a),sqrt(b),id,e);
}
vec4 vor(vec2 uv, ivec2 per, int s){ vec2 c; return vor(uv,per,s,1.,c); }
`;

export const FULL_VS = /* glsl */`
in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;

export const HEAD = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler3D; precision highp sampler2DShadow;
`;
