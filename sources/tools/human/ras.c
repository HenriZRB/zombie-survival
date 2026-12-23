#include <math.h>
#include <stdint.h>
#include <stdlib.h>
// remplit A (h*w*k) avec les attributs interpolés ; M : numéro de triangle + 1
void raster(int w,int h,int nt,const float*uv,const float*at,int k,float*A,int32_t*M){
  for(int t=0;t<nt;t++){ const float*a=uv+t*6,*b=a+2,*c=a+4; double ar=(b[0]-a[0])*(double)(c[1]-a[1])-(b[1]-a[1])*(double)(c[0]-a[0]); if(fabs(ar)<1e-9) continue;
    int x0=floor(fmin(a[0],fmin(b[0],c[0]))-1),x1=ceil(fmax(a[0],fmax(b[0],c[0]))+1),y0=floor(fmin(a[1],fmin(b[1],c[1]))-1),y1=ceil(fmax(a[1],fmax(b[1],c[1]))+1); if(x0<0)x0=0; if(y0<0)y0=0; if(x1>w-1)x1=w-1; if(y1>h-1)y1=h-1;
    for(int y=y0;y<=y1;y++) for(int x=x0;x<=x1;x++){ double px=x+.5,py=y+.5; double wb=((px-a[0])*(c[1]-a[1])-(py-a[1])*(c[0]-a[0]))/ar, wc=((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]))/ar, wa=1-wb-wc; const double e=-1e-4; if(wa<e||wb<e||wc<e) continue; int i=y*w+x; M[i]=t+1; const float*p=at+t*3*k; for(int j=0;j<k;j++) A[i*k+j]=wa*p[j]+wb*p[k+j]+wc*p[2*k+j]; } } }
static int P[512]; static int init=0;
static void ini(){ uint32_t s=1234567; int p[256]; for(int i=0;i<256;i++)p[i]=i; for(int i=255;i>0;i--){ s=s*1664525u+1013904223u; int j=(s>>8)%(i+1); int t=p[i];p[i]=p[j];p[j]=t; } for(int i=0;i<512;i++)P[i]=p[i&255]; init=1; }
static inline float gr(int h,float x,float y,float z){ h&=15; float u=h<8?x:y,v=h<4?y:(h==12||h==14)?x:z; return ((h&1)?-u:u)+((h&2)?-v:v); }
static inline float fa(float t){ return t*t*t*(t*(t*6-15)+10); }
static float perlin(float x,float y,float z){ int X=(int)floorf(x),Y=(int)floorf(y),Z=(int)floorf(z); x-=X;y-=Y;z-=Z; X&=255;Y&=255;Z&=255; float u=fa(x),v=fa(y),w=fa(z); int A=P[X]+Y,AA=P[A]+Z,AB=P[A+1]+Z,B=P[X+1]+Y,BA=P[B]+Z,BB=P[B+1]+Z;
#define L(t,a,b) ((a)+(t)*((b)-(a)))
  return L(w,L(v,L(u,gr(P[AA],x,y,z),gr(P[BA],x-1,y,z)),L(u,gr(P[AB],x,y-1,z),gr(P[BB],x-1,y-1,z))),L(v,L(u,gr(P[AA+1],x,y,z-1),gr(P[BA+1],x-1,y,z-1)),L(u,gr(P[AB+1],x,y-1,z-1),gr(P[BB+1],x-1,y-1,z-1)))); }
// mode 0 : fbm, 1 : crêtes (veines), sortie 0..1 environ
void noise(int n,const float*p,float fx,float fy,float fz,float sd,int oct,int mode,float*o){ if(!init)ini(); for(int i=0;i<n;i++){ float x=p[i*3]*fx+sd*17.3f+100,y=p[i*3+1]*fy+sd*7.7f+100,z=p[i*3+2]*fz+sd*3.1f+100,a=.5f,s=0,t=0; for(int q=0;q<oct;q++){ float v=perlin(x,y,z); if(mode==1) v=1-fabsf(v)*2; s+=v*a; t+=a; a*=.5f; x=x*2.03f+1.7f; y=y*2.03f+9.2f; z=z*2.03f+4.4f; } o[i]=mode==1?s/t:.5f+s/t*.75f; } }
// occlusion : profondeur vue depuis nd directions, moyenne des points visibles, pondérée par l'inclinaison
void occl(int nv,const float*v,int nt,const int32_t*t,int np_,const float*p,const float*n,int nd,const float*dir,float bias,float*o){ const int Z=384; float*z=malloc(Z*Z*4); float*q=malloc(nv*12); float*w=calloc(np_,4); for(int i=0;i<np_;i++)o[i]=0;
  for(int d=0;d<nd;d++){ float D[3]={dir[d*3],dir[d*3+1],dir[d*3+2]}; float U[3]={fabsf(D[1])<.9f?0:1,fabsf(D[1])<.9f?1:0,0}; float X[3]={U[1]*D[2]-U[2]*D[1],U[2]*D[0]-U[0]*D[2],U[0]*D[1]-U[1]*D[0]}; float l=sqrtf(X[0]*X[0]+X[1]*X[1]+X[2]*X[2]); X[0]/=l;X[1]/=l;X[2]/=l; float Y[3]={D[1]*X[2]-D[2]*X[1],D[2]*X[0]-D[0]*X[2],D[0]*X[1]-D[1]*X[0]};
    float a0=1e9,a1=-1e9,b0=1e9,b1=-1e9; for(int i=0;i<nv;i++){ const float*a=v+i*3; float x=a[0]*X[0]+a[1]*X[1]+a[2]*X[2],y=a[0]*Y[0]+a[1]*Y[1]+a[2]*Y[2]; q[i*3]=x;q[i*3+1]=y;q[i*3+2]=a[0]*D[0]+a[1]*D[1]+a[2]*D[2]; a0=fminf(a0,x);a1=fmaxf(a1,x);b0=fminf(b0,y);b1=fmaxf(b1,y);} float s=(Z-3)/fmaxf(a1-a0,b1-b0); for(int i=0;i<Z*Z;i++)z[i]=-1e9;
    for(int k=0;k<nt;k++){ const float*a=q+t[k*3]*3,*b=q+t[k*3+1]*3,*c=q+t[k*3+2]*3; float ax=(a[0]-a0)*s+1,ay=(a[1]-b0)*s+1,bx=(b[0]-a0)*s+1,by=(b[1]-b0)*s+1,cx=(c[0]-a0)*s+1,cy=(c[1]-b0)*s+1; float ar=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax); if(fabsf(ar)<1e-6f)continue; int x0=fminf(ax,fminf(bx,cx)),x1=fmaxf(ax,fmaxf(bx,cx))+1,y0=fminf(ay,fminf(by,cy)),y1=fmaxf(ay,fmaxf(by,cy))+1; if(x0<0)x0=0;if(y0<0)y0=0;if(x1>Z-1)x1=Z-1;if(y1>Z-1)y1=Z-1;
      for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){ float px=x+.5f,py=y+.5f,wb=((px-ax)*(cy-ay)-(py-ay)*(cx-ax))/ar,wc=((bx-ax)*(py-ay)-(by-ay)*(px-ax))/ar,wa=1-wb-wc; if(wa<0||wb<0||wc<0)continue; float h=wa*a[2]+wb*b[2]+wc*c[2]; if(h>z[y*Z+x])z[y*Z+x]=h; } }
    for(int i=0;i<np_;i++){ const float*a=p+i*3,*m=n+i*3; float c=m[0]*D[0]+m[1]*D[1]+m[2]*D[2]; if(c<=0.02f)continue; int x=((a[0]*X[0]+a[1]*X[1]+a[2]*X[2])-a0)*s+1,y=((a[0]*Y[0]+a[1]*Y[1]+a[2]*Y[2])-b0)*s+1; float h=a[0]*D[0]+a[1]*D[1]+a[2]*D[2]; w[i]+=c; if(x<0||y<0||x>=Z||y>=Z||h+bias>=z[y*Z+x])o[i]+=c; } }
  for(int i=0;i<np_;i++)o[i]=w[i]>0?o[i]/w[i]:1; free(z);free(q);free(w); }
