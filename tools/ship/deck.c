/* Large-eddy simulation of the flow over a simple ship shape: lattice Boltzmann, D3Q19, regularized collision, Smagorinsky model.
   Units: H = height of the hangar above the deck, U = wind over deck. x aft, y to starboard, z up. The origin of the output is the foot of
   the hangar door on the centerline of the deck.  usage: ship N(cells per H) angle(deg) Tstart Tend(in H/U) out turb(rms) */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
#define Q 19
static const int cx[Q]={0,1,-1,0,0,0,0,1,-1,1,-1,1,-1,1,-1,0,0,0,0},cy[Q]={0,0,0,1,-1,0,0,1,-1,-1,1,0,0,0,0,1,-1,1,-1},cz[Q]={0,0,0,0,0,1,-1,0,0,0,0,1,-1,-1,1,1,-1,-1,1};
static const int op[Q]={0,2,1,4,3,6,5,8,7,10,9,12,11,14,13,16,15,18,17};
static const float w[Q]={1.f/3,1.f/18,1.f/18,1.f/18,1.f/18,1.f/18,1.f/18,1.f/36,1.f/36,1.f/36,1.f/36,1.f/36,1.f/36,1.f/36,1.f/36,1.f/36,1.f/36,1.f/36,1.f/36};
static int mz[Q];
int NX,NY,NZ; size_t S; float *A,*B; unsigned char *sol;
#define ID(i,j,k) ((size_t)(k)*NY*NX+(size_t)(j)*NX+(i))
static inline float feq(int q,float r,float u,float v,float ww){float c=cx[q]*u+cy[q]*v+cz[q]*ww;return w[q]*r*(1+3*c+4.5f*c*c-1.5f*(u*u+v*v+ww*ww));}
/* synthetic turbulence: Fourier modes, divergence free, carried by the mean flow */
#define NM 160
static float mk[NM][3],ma[NM][3],mp[NM];
static double rn(){return (rand()+0.5)/(RAND_MAX+1.0);} static double gs(){return sqrt(-2*log(rn()))*cos(2*M_PI*rn());}
static void modes(double L,double kmax,double rms){ /* von Karman spectrum with length L (cells) */
  srand(7); double tot=0; double k0=0.15/L*2*M_PI,E[NM],kk[NM]; for(int m=0;m<NM;m++){ double a=log(k0/ 2),b=log(kmax),k=exp(a+(b-a)*(m+rn())/NM); kk[m]=k; double x=k*L*1.339/1.0; E[m]=pow(x,4)/pow(1+x*x,17./6)*k; tot+=E[m]; }
  for(int m=0;m<NM;m++){ double c=2*rn()-1,p=2*M_PI*rn(),s=sqrt(1-c*c),n[3]={s*cos(p),s*sin(p),c},g[3]={gs(),gs(),gs()},d=g[0]*n[0]+g[1]*n[1]+g[2]*n[2],l=0; for(int i=0;i<3;i++){g[i]-=d*n[i];l+=g[i]*g[i];} l=sqrt(l); double a=rms*sqrt(3*2*E[m]/tot); for(int i=0;i<3;i++){mk[m][i]=kk[m]*n[i];ma[m][i]=a*g[i]/l;} mp[m]=2*M_PI*rn(); } }
static void turb(float x,float y,float z,float*o){o[0]=o[1]=o[2]=0;for(int m=0;m<NM;m++){float c=cosf(mk[m][0]*x+mk[m][1]*y+mk[m][2]*z+mp[m]);o[0]+=ma[m][0]*c;o[1]+=ma[m][1]*c;o[2]+=ma[m][2]*c;}}
int main(int ac,char**av){
  int N=atoi(av[1]);double ang=atof(av[2])*M_PI/180,T0=atof(av[3]),T1=atof(av[4]);char*out=av[5];float tr=ac>6?atof(av[6]):0;
  const float U=0.09f;double Re=1e4;float nu=U*N/Re,Cs=0.12f;
  double Lbow=3,Lsup=9,Ldeck=4.5,Beam=2.25,Hd=0.75; double xh=4+Lbow+Lsup; int ang0=ang>0.01;
  NX=(int)(28*N);NY=(int)((ang0?20:14)*N);NZ=(int)(7*N)+1; double yc=ang0?NY*0.62:NY*0.5; /* green wind: v<0, wake drifts to small y */
  S=(size_t)NX*NY*NZ; A=aligned_alloc(64,((S*Q*4+63)/64)*64);B=aligned_alloc(64,((S*Q*4+63)/64)*64);sol=calloc(S,1);
  for(int q=0;q<Q;q++)for(int p=0;p<Q;p++)if(cx[p]==cx[q]&&cy[p]==cy[q]&&cz[p]==-cz[q])mz[q]=p;
  for(int k=1;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){double x=(i+0.5)/N-4,y=fabs((j+0.5-yc)/N),z=(k-0.5)/N;double hb=Beam/2;int s=0;
    if(x>=0&&x<Lbow+Lsup+Ldeck){double b=x<Lbow?hb*(x/Lbow):hb; if(y<b&&z<Hd+((x>=Lbow&&x<Lbow+Lsup)?1:0))s=1;} sol[ID(i,j,k)]=getenv("EMPTY")?0:s;}
  float U0=U*cos(ang),V0=-U*sin(ang); modes(3.0*N,2*M_PI/(6.0),tr*U);
  #pragma omp parallel for
  for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){size_t c=ID(i,j,k);for(int q=0;q<Q;q++)A[q*S+c]=B[q*S+c]=feq(q,1,U0,V0,0);}
  int steps=(int)(T1*N/U),s0=(int)(T0*N/U),every=(int)(0.2*N/U+0.5); /* output box */
  int bx0=(int)((xh-1.5)*N),bnx=9*N,by0=(int)(yc-4*N),bny=(int)(7*N),bz0=1,bnz=(int)(3.75*N); if(!ang0){by0=(int)(yc-3.5*N);}
  size_t BS=(size_t)bnx*bny*bnz;double *M=calloc(BS*9,8);long nm=0;char fn[256];sprintf(fn,"%s.ts",out);FILE*ft=fopen(fn,"wb");sprintf(fn,"%s.cp",out);FILE*fc=fopen(fn,"wb");
  #define sub 2
  int tx0=bx0+N,tnx=(int)(7*N)/sub,tny=bny/sub,tnz=(int)(3*N)/sub,tz0=(int)(0.75*N)+1;short*tb=malloc((size_t)tnx*tny*tnz*3*2);short*cb=malloc((size_t)bnx*bnz*2*2+(size_t)bnx*bny*2*2);
  sprintf(fn,"%s.txt",out);FILE*fi=fopen(fn,"w");fprintf(fi,"N %d angle %s U %g box %d %d %d  ts %d %d %d every %d\nx0 %g y0 %g z0 %g  tsx0 %g tsz0 %g sub %d hub plane k %d\n",N,av[2],U,bnx,bny,bnz,tnx,tny,tnz,every,(bx0+0.5)/N-xh,(by0+0.5-yc)/N,(bz0-0.5)/N-Hd,(tx0+0.5*sub)/N-xh,(tz0-1+0.5*sub)/N-Hd,sub,(int)((0.75+0.75)*N)+1);fflush(fi);
  double tic=omp_get_wtime();
  for(int t=1;t<=steps;t++){
    float ramp=1; 
    #pragma omp parallel
    { float f[Q][1024] __attribute__((aligned(64)));
    float e0[Q];for(int q=0;q<Q;q++)e0[q]=feq(q,1,U0,V0,0);
    #pragma omp for schedule(static)
    for(int k=1;k<NZ-1;k++)for(int j=1;j<NY-1;j++){
      size_t c0=ID(0,j,k);
      for(int q=0;q<Q;q++){const float*src=A+q*S+ID(0,j-cy[q],k-cz[q])-cx[q];float*d=f[q];
        #pragma omp simd
        for(int i=1;i<NX-1;i++)d[i]=src[i];}
      const unsigned char*so=sol+c0; float sg[1024],szy=0; {float W=1.8f*N,dt=(k-(NZ-1-W))/W; if(dt>0)szy=0.12f*dt*dt; float d1=(j-(NY-1-W))/W,d0=(W-j)/W; if(d1>0)szy=fmaxf(szy,0.12f*d1*d1); if(d0>0)szy=fmaxf(szy,(ang0?0.f:0.12f)*d0*d0); for(int i=0;i<NX;i++){float d=(W-i)/W; sg[i]=(tr==0&&d>0)?fmaxf(szy,0.12f*d*d):szy;}} float *o[Q]; for(int q=0;q<Q;q++)o[q]=B+q*S+c0;
      #pragma omp simd
      for(int i=1;i<NX-1;i++){
        float r=0,u=0,v=0,z=0;
        #define G(q) f[q][i]
        r=G(0)+G(1)+G(2)+G(3)+G(4)+G(5)+G(6)+G(7)+G(8)+G(9)+G(10)+G(11)+G(12)+G(13)+G(14)+G(15)+G(16)+G(17)+G(18);
        u=G(1)-G(2)+G(7)-G(8)+G(9)-G(10)+G(11)-G(12)+G(13)-G(14);
        v=G(3)-G(4)+G(7)-G(8)-G(9)+G(10)+G(15)-G(16)+G(17)-G(18);
        z=G(5)-G(6)+G(11)-G(12)-G(13)+G(14)+G(15)-G(16)-G(17)+G(18);
        float ir=1/r;u*=ir;v*=ir;z*=ir;
        float pxx=G(1)+G(2)+G(7)+G(8)+G(9)+G(10)+G(11)+G(12)+G(13)+G(14)-r/3-r*u*u;
        float pyy=G(3)+G(4)+G(7)+G(8)+G(9)+G(10)+G(15)+G(16)+G(17)+G(18)-r/3-r*v*v;
        float pzz=G(5)+G(6)+G(11)+G(12)+G(13)+G(14)+G(15)+G(16)+G(17)+G(18)-r/3-r*z*z;
        float pxy=G(7)+G(8)-G(9)-G(10)-r*u*v,pxz=G(11)+G(12)-G(13)-G(14)-r*u*z,pyz=G(15)+G(16)-G(17)-G(18)-r*v*z;
        float tr3=(pxx+pyy+pzz)/3; 
        float P=sqrtf(2*(pxx*pxx+pyy*pyy+pzz*pzz+2*(pxy*pxy+pxz*pxz+pyz*pyz)));
        float n0=nu+ (i>NX-3*N? 0.02f*(i-(NX-3*N))/(3.f*N):0.f); float t0=0.5f+3*n0;
        float tau=0.5f*(t0+sqrtf(t0*t0+18*Cs*Cs*P*ir)); float a=1-1/tau; 
        /* third order, recursive: a = equilibrium + (1 - 1/tau) nonequilibrium */
        float xxy=r*u*u*v+a*(2*u*pxy+v*pxx),yzz=r*v*z*z+a*(2*z*pyz+v*pzz),xzz=r*u*z*z+a*(2*z*pxz+u*pzz),xyy=r*u*v*v+a*(2*v*pxy+u*pyy),yyz=r*v*v*z+a*(2*v*pyz+z*pyy),xxz=r*u*u*z+a*(2*u*pxz+z*pxx);
        float A1=3*(xxy+yzz),A2=xxy-yzz,B1=3*(xzz+xyy),B2=xzz-xyy,C1=3*(yyz+xxz),C2=yyz-xxz;
        float usq=1.5f*(u*u+v*v+z*z); float b=a*4.5f; int ss=so[i];
        #define COL(q,X,Y,Z) { float c=X*u+Y*v+Z*z; float e=w[q]*r*(1+3*c+4.5f*c*c-usq); float h=X*X*pxx+Y*Y*pyy+Z*Z*pzz+2*(X*Y*pxy+X*Z*pxz+Y*Z*pyz)-tr3; const float T=1.f/3,hxxy=(X*X-T)*Y,hyzz=(Z*Z-T)*Y,hxzz=(Z*Z-T)*X,hxyy=(Y*Y-T)*X,hyyz=(Y*Y-T)*Z,hxxz=(X*X-T)*Z; float n=e+b*w[q]*h+4.5f*w[q]*((hxxy+hyzz)*A1+(hxxy-hyzz)*A2+(hxzz+hxyy)*B1+(hxzz-hxyy)*B2+(hyyz+hxxz)*C1+(hyyz-hxxz)*C2); o[q][i]=ss?G(op[q]):n+sg[i]*(e0[q]-n); }
        COL(0,0,0,0) COL(1,1,0,0) COL(2,-1,0,0) COL(3,0,1,0) COL(4,0,-1,0) COL(5,0,0,1) COL(6,0,0,-1) COL(7,1,1,0) COL(8,-1,-1,0) COL(9,1,-1,0) COL(10,-1,1,0) COL(11,1,0,1) COL(12,-1,0,-1) COL(13,1,0,-1) COL(14,-1,0,1) COL(15,0,1,1) COL(16,0,-1,-1) COL(17,0,1,-1) COL(18,0,-1,1)
      }
    }
    /* sea: mirror; top: free stream; sides and inflow: free stream; outflow: pressure */
    #pragma omp for schedule(static)
    for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++){
      if(k==0||k==NZ-1){ for(int i=0;i<NX;i++){size_t c=ID(i,j,k);if(k==0){size_t n=ID(i,j,1);for(int q=0;q<Q;q++)B[mz[q]*S+c]=0;(void)n;}else{for(int q=0;q<Q;q++)B[q*S+c]=feq(q,1,U0,V0,0);}} continue; }
      for(int side=0;side<2;side++){ int i=side?NX-1:0;size_t c=ID(i,j,k); if(!side){float o[3]={0,0,0};if(tr>0){double s=t*(double)1;turb(-U0*s,j-V0*s,k,o);}for(int q=0;q<Q;q++)B[q*S+c]=feq(q,1,U0+o[0],V0+o[1],o[2]);}
        else {size_t n=c-1;float r=0,u=0,v=0,z=0;for(int q=0;q<Q;q++){float g=B[q*S+n];r+=g;u+=cx[q]*g;v+=cy[q]*g;z+=cz[q]*g;}u/=r;v/=r;z/=r;if(u<0)u=0;for(int q=0;q<Q;q++)B[q*S+c]=feq(q,1,u,v,z)+(B[q*S+n]-feq(q,r,u,v,z))*0.5f;} }
      if(j==0||j==NY-1)for(int i=0;i<NX;i++){size_t c=ID(i,j,k);if(j==0&&ang0&&i>0){size_t n=ID(i,1,k);float r=0,u=0,v=0,z=0;for(int q=0;q<Q;q++){float g=B[q*S+n];r+=g;u+=cx[q]*g;v+=cy[q]*g;z+=cz[q]*g;}u/=r;v/=r;z/=r;for(int q=0;q<Q;q++)B[q*S+c]=feq(q,1,u,v,z);}
        else {float o[3]={0,0,0};if(tr>0){float s=t;turb(i-U0*s,j-V0*s,k,o);}for(int q=0;q<Q;q++)B[q*S+c]=feq(q,1,U0+o[0],V0+o[1],o[2]);}}
    }
    #pragma omp for schedule(static)
    for(int j=0;j<NY;j++)for(int q=0;q<Q;q++){memcpy(B+mz[q]*S+ID(0,j,0),B+q*S+ID(0,j,1),NX*4);}
    if(t>s0&&t%6==0){
      #pragma omp for schedule(static)
      for(int k=0;k<bnz;k++)for(int j=0;j<bny;j++)for(int i=0;i<bnx;i++){size_t c=ID(i+bx0,j+by0,k+bz0),m=((size_t)k*bny+j)*bnx+i;if(sol[c])continue;float r=0,u=0,v=0,z=0;for(int q=0;q<Q;q++){float g=B[q*S+c];r+=g;u+=cx[q]*g;v+=cy[q]*g;z+=cz[q]*g;}u/=r*U;v/=r*U;z/=r*U;double*p=M+m*9;p[0]+=u;p[1]+=v;p[2]+=z;p[3]+=u*u;p[4]+=v*v;p[5]+=z*z;p[6]+=u*z;p[7]+=u*v;p[8]+=(r-1)/3/(0.5*U*U);}
    }}
    if(t>s0&&t%6==0)nm++;
    float*sw=A;A=B;B=sw;
    #define VEL(i,j,k) float r=0,u=0,v=0,z=0;{size_t c=ID(i,j,k);if(!sol[c]){for(int q=0;q<Q;q++){float g=A[q*S+c];r+=g;u+=cx[q]*g;v+=cy[q]*g;z+=cz[q]*g;}u/=r*U;v/=r*U;z/=r*U;}}
    if(t>s0&&t%every==0){
      #pragma omp parallel for
      for(int k=0;k<tnz;k++)for(int j=0;j<tny;j++)for(int i=0;i<tnx;i++){VEL(tx0+sub*i+(i&1?0:1),by0+sub*j,tz0+sub*k)short*p=tb+(((size_t)k*tny+j)*tnx+i)*3;p[0]=u*8000;p[1]=v*8000;p[2]=z*8000;}
      fwrite(tb,2,(size_t)tnx*tny*tnz*3,ft);
    }
    if(t%every==0){ short*p=cb;int jc=(int)yc,kh=(int)(1.5*N)+1; for(int k=0;k<bnz;k++)for(int i=0;i<bnx;i++){VEL(bx0+i,jc,bz0+k)*p++=u*8000;*p++=z*8000;(void)v;} for(int j=0;j<bny;j++)for(int i=0;i<bnx;i++){VEL(bx0+i,by0+j,kh)*p++=u*8000;*p++=v*8000;(void)z;} if(t>s0)fwrite(cb,2,p-cb,fc);}
    if(t%200==0||t==20){VEL((int)((xh+7)*N),(int)yc,N) if(!(r>0.2&&r<3)){fprintf(fi,"unstable at %d\n",t);printf("unstable %d\n",t);return 1;} fprintf(fi,"t %.2f  u %.3f v %.3f w %.3f r %.4f  MLUPS %.1f\n",t*U/N,u,v,z,r,(double)S*t/(omp_get_wtime()-tic)/1e6);fflush(fi);}
  }
  float*mf=malloc(BS*9*4);for(size_t i=0;i<BS*9;i++)mf[i]=M[i]/nm;sprintf(fn,"%s.mean",out);FILE*fm=fopen(fn,"wb");fwrite(mf,4,BS*9,fm);fclose(fm);fclose(ft);fclose(fc);fprintf(fi,"done %ld samples\n",nm);fclose(fi);return 0;}
