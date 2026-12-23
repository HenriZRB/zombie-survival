// Gerbe de sang : fluide SPH avec tension de surface, puis rendu en planche d'images (épaisseur et reflet).
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#define MAXN 60000
static float GA=1.1f;
static float X[MAXN][3],V[MAXN][3],F[MAXN][3],R[MAXN],P[MAXN]; static int N=0;
static int *head,*nxt; static const float h=0.0032f, sp=0.0017f; static float mass;
static uint32_t sd=1; static float rn(){ sd^=sd<<13; sd^=sd>>17; sd^=sd<<5; return (sd&0xffffff)/16777216.f; }
static float gs(){ float a=rn()+1e-6f,b=rn(); return sqrtf(-2*logf(a))*cosf(6.2831853f*b); }
static float lat[17][17][17][3]; static void nin(){ for(int i=0;i<17*17*17*3;i++) ((float*)lat)[i]=gs(); }
static void smooth_noise(const float*p,float f,float*o){ float q[3]; int I[3]; float u[3]; for(int k=0;k<3;k++){ q[k]=p[k]*f+400.3f; I[k]=(int)floorf(q[k]); u[k]=q[k]-I[k]; u[k]=u[k]*u[k]*(3-2*u[k]); I[k]&=15; } for(int c=0;c<3;c++){ float s=0; for(int a=0;a<8;a++){ int x=I[0]+(a&1),y=I[1]+((a>>1)&1),z=I[2]+((a>>2)&1); s+=lat[x][y][z][c]*((a&1)?u[0]:1-u[0])*(((a>>1)&1)?u[1]:1-u[1])*(((a>>2)&1)?u[2]:1-u[2]); } o[c]=s; } }
#define HS (1<<18)
static inline int key(int a,int b,int c){ return ((a*73856093)^(b*19349663)^(c*83492791))&(HS-1); }
static void forces(){ const float h2=h*h, W0=315.f/(64*M_PI*powf(h,9)), Sg=-45.f/(M_PI*powf(h,6)), Vl=45.f/(M_PI*powf(h,6)), r0=1050; memset(head,-1,HS*4); for(int i=0;i<N;i++){ int k=key((int)floorf(X[i][0]/h),(int)floorf(X[i][1]/h),(int)floorf(X[i][2]/h)); nxt[i]=head[k]; head[k]=i; }
  #pragma omp parallel for schedule(dynamic,256)
  for(int i=0;i<N;i++){ float d=0; int a=floorf(X[i][0]/h),b=floorf(X[i][1]/h),c=floorf(X[i][2]/h); for(int u=-1;u<2;u++)for(int v=-1;v<2;v++)for(int w=-1;w<2;w++) for(int j=head[key(a+u,b+v,c+w)];j>=0;j=nxt[j]){ float x=X[i][0]-X[j][0],y=X[i][1]-X[j][1],z=X[i][2]-X[j][2],r2=x*x+y*y+z*z; if(r2<h2){ float q=h2-r2; d+=mass*W0*q*q*q; } } R[i]=fmaxf(d,r0*0.3f); P[i]=fmaxf(0,220.f*(R[i]-r0)); }
  const float C32=32.f/(M_PI*powf(h,9)), hq=powf(h,6)/64, gam=GA, mu=0.05f;
  #pragma omp parallel for schedule(dynamic,256)
  for(int i=0;i<N;i++){ float fx=0,fy=0,fz=0; int a=floorf(X[i][0]/h),b=floorf(X[i][1]/h),c=floorf(X[i][2]/h); for(int u=-1;u<2;u++)for(int v=-1;v<2;v++)for(int w=-1;w<2;w++) for(int j=head[key(a+u,b+v,c+w)];j>=0;j=nxt[j]){ if(j==i)continue; float x=X[i][0]-X[j][0],y=X[i][1]-X[j][1],z=X[i][2]-X[j][2],r2=x*x+y*y+z*z; if(r2>=h2||r2<1e-14f)continue; float r=sqrtf(r2),q=h-r; float pf=-mass*(P[i]/(R[i]*R[i])+P[j]/(R[j]*R[j]))*Sg*q*q/r; float C=(2*r>h)?q*q*q*r*r*r:2*q*q*q*r*r*r-hq; pf-=gam*mass*C32*C/r*2.f*r0/(R[i]+R[j]); float vf=mu*mass/(R[i]*R[j])*Vl*q; fx+=pf*x+vf*(V[j][0]-V[i][0]); fy+=pf*y+vf*(V[j][1]-V[i][1]); fz+=pf*z+vf*(V[j][2]-V[i][2]); }
    float s=sqrtf(V[i][0]*V[i][0]+V[i][1]*V[i][1]+V[i][2]*V[i][2]), dg=0.35f*s*(R[i]<700?2.2f:0.7f); F[i][0]=fx-V[i][0]*dg*0.35f; F[i][1]=fy-4.2f-V[i][1]*dg*0.35f; F[i][2]=fz-V[i][2]*dg*0.35f; } }
int main(int ac,char**av){ // sortie graine images colonnes taille vitesse ouverture
  const char*out=av[1]; sd=atoi(av[2])*7919+13; int NF=atoi(av[3]),CO=atoi(av[4]),S=atoi(av[5]); float v0=atof(av[6]),op=atof(av[7]),ext=atof(av[8]); int NT=atoi(av[9]); for(int i=0;i<50;i++)rn(); if(ac>13)GA=atof(av[13]); nin(); head=malloc(HS*4); nxt=malloc(MAXN*4); mass=1050*sp*sp*sp;
  // galette de liquide derrière la plaie : la vitesse varie doucement d'un point à l'autre, ce qui fait naître des doigts
  float Rr=ac>10?atof(av[10]):0.0125f, L=ac>11?atof(av[11]):0.030f; for(float x=-L;x<0&&N<NT;x+=sp)for(float y=-Rr;y<=Rr;y+=sp)for(float z=-Rr;z<=Rr&&N<NT;z+=sp){ float r=sqrtf(y*y+z*z); { float q[3]={x*1.0f,y,z},nn[3]; smooth_noise(q,95,nn); float ed=1+0.42f*nn[2]; float uu=(x+L*0.5f)/(L*0.5f); if(r*r/(Rr*Rr*ed*ed)+uu*uu>1.0f)continue; } float p[3]={x,y,z},n1[3],n2[3]; smooth_noise(p,110,n1); smooth_noise(p,270,n2); float u=1+x/L, k=r/Rr; float vx=v0*(0.30f+0.85f*u)*(1-0.30f*k*k)*(1+0.42f*n1[0]+0.22f*n2[0]); float rad=v0*op*(0.25f+0.9f*k)*(0.45f+0.7f*u)*(1+0.45f*n1[1]); float iy=r>1e-6f?y/r:0,iz=r>1e-6f?z/r:0; X[N][0]=x+gs()*1.2e-4f; X[N][1]=y+gs()*1.2e-4f; X[N][2]=z+gs()*1.2e-4f; V[N][0]=vx; V[N][1]=iy*rad+v0*(0.13f*n1[1]+0.08f*n2[1])+0.5f; V[N][2]=iz*rad+v0*(0.13f*n1[2]+0.08f*n2[2]); N++; }
  { double s2=0; int q=0; const float W0=315.f/(64*M_PI*powf(h,9)); for(int i=0;i<N;i+=37){ float d=0; for(int j=0;j<N;j++){ float x=X[i][0]-X[j][0],y=X[i][1]-X[j][1],z=X[i][2]-X[j][2],r2=x*x+y*y+z*z; if(r2<h*h){ float u=h*h-r2; d+=W0*u*u*u; } } s2=d>s2?d:s2; q++; } mass=1040/s2; } fprintf(stderr,"particules %d\n",N); int RW=(NF+CO-1)/CO; int W=CO*S,H=RW*S; float*T=calloc(W*H,4),*G=calloc(W*H,4); const int SS=2; int Z=S*SS; float*b=malloc(Z*Z*4),*t=malloc(Z*Z*4); double tm=0; int f=0; float dt=6e-5f; const float T1=0.42f; int it=0; const float shut=ac>12?1.f/atof(av[12]):1/140.f;
  while(f<NF){ float u=(f+0.6f)/NF, tf=0.008f+T1*(0.42f*u+0.58f*u*u); if(tm>=tf){ memset(b,0,Z*Z*4); float px=ext/Z; // image : origine à 12 % du bord gauche
      for(int i=0;i<N;i++){ float vx=V[i][0],vy=V[i][1]; float len=sqrtf(vx*vx+vy*vy)*shut/px; int m=1+(int)(len*0.8f); if(m>40)m=40; float rad=(R[i]<620?0.75f:1.0f)*0.0021f/px*(1+0.25f*sinf(i*12.9f)); if(rad<0.62f)rad=0.62f; for(int q=0;q<m;q++){ float s=m>1?(q/(float)(m-1)-0.5f):0; float cx=(X[i][0]+vx*shut*s+0.12f*ext)/px, cy=Z*0.44f-(X[i][1]+vy*shut*s)/px; int r=ceilf(rad*2.2f); int x0=cx-r,x1=cx+r,y0=cy-r,y1=cy+r; if(x1<0||y1<0||x0>=Z||y0>=Z)continue; float w=1.f/m*(R[i]<620?1.0f:1.0f)*(0.0021f/px)*0.55f/ (rad); for(int y=y0<0?0:y0;y<=y1&&y<Z;y++)for(int x=x0<0?0:x0;x<=x1&&x<Z;x++){ float dx=(x+.5f-cx)/rad,dy=(y+.5f-cy)/rad,d=dx*dx+dy*dy; if(d<4.8f)b[y*Z+x]+=w*expf(-d*1.1f); } } }
      int cx=f%CO,cy=f/CO; // léger lissage puis reflet venant d'en haut
      for(int k=0;k<2;k++){ memcpy(t,b,Z*Z*4); for(int y=1;y<Z-1;y++)for(int x=1;x<Z-1;x++) b[y*Z+x]=0.5f*t[y*Z+x]+0.125f*(t[y*Z+x-1]+t[y*Z+x+1]+t[y*Z-Z+x]+t[y*Z+Z+x]); }
      for(int y=0;y<S;y++)for(int x=0;x<S;x++){ float a=0,g=0; for(int j=0;j<SS;j++)for(int i=0;i<SS;i++){ int X0=x*SS+i,Y0=y*SS+j; float v=b[Y0*Z+X0]; float al=1-expf(-v*1.9f); a+=al; int xa=X0>0?X0-1:0,xb=X0<Z-1?X0+1:X0,ya=Y0>0?Y0-1:0,yb=Y0<Z-1?Y0+1:Y0; float gx=sqrtf(b[Y0*Z+xb])-sqrtf(b[Y0*Z+xa]),gy=sqrtf(b[yb*Z+X0])-sqrtf(b[ya*Z+X0]); float nz=1/sqrtf(1+3.2f*(gx*gx+gy*gy)), nx=-gx*1.79f*nz, ny=-gy*1.79f*nz; float s=nx*-0.35f+ny*-0.62f+nz*0.70f; s=s>0?powf(s,14):0; g+=s*al; } float e1=fminf(1,(S-1-x)/(S*0.24f)),e2=fminf(1,fminf(y,S-1-y)/(S*0.14f)),e3=fminf(1,x/6.f); float e=e1*e1*(3-2*e1)*e2*e2*(3-2*e2)*e3; a=a/(SS*SS)*e; g=g/(SS*SS)*e; T[(cy*S+y)*W+cx*S+x]=a; G[(cy*S+y)*W+cx*S+x]=g; }
      f++; continue; }
    forces(); for(int i=0;i<N;i++){ float a=0; for(int k=0;k<3;k++)a+=F[i][k]*F[i][k]; a=sqrtf(a); float m=a>9e4f?9e4f/a:1; for(int k=0;k<3;k++){ V[i][k]+=F[i][k]*m*dt; X[i][k]+=V[i][k]*dt; } } tm+=dt; it++; }
  FILE*fo=fopen(out,"wb"); int hd[2]={W,H}; fwrite(hd,4,2,fo); fwrite(T,4,W*H,fo); fwrite(G,4,W*H,fo); fclose(fo); fprintf(stderr,"pas %d\n",it); return 0; }
