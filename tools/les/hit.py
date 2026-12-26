# Decaying isotropic turbulence, pseudo-spectral DNS, box 2 pi. Integrating factor for viscosity, RK2, 2/3-type spherical dealiasing with phase none.
import numpy as np, scipy.fft as sf, sys, time
def run(N=192,nu=0.0016,T=3.0,k0=3.0,u0=1.0,W=2,seed=3,model=None,Cs=0.17,u_init=None,times=(),dtfix=None):
    k1=np.fft.fftfreq(N,1/N).astype('f4'); kz=np.arange(N//2+1,dtype='f4'); KX,KY,KZ=np.meshgrid(k1,k1,kz,indexing='ij',sparse=True); K2=KX**2+KY**2+KZ**2; K2i=1/np.where(K2==0,1,K2); mask=(K2<(N/2*0.943)**2) if model is None else (K2<(N/2*0.943)**2)
    K=(KX,KY,KZ); fw=lambda a: sf.rfftn(a,workers=W,overwrite_x=True); bw=lambda a: sf.irfftn(a,s=(N,)*3,workers=W)
    def proj(f):
        d=(KX*f[0]+KY*f[1]+KZ*f[2])*K2i; return [f[i]-K[i]*d for i in range(3)]
    if u_init is None:
        rng=np.random.default_rng(seed); f=[fw(rng.standard_normal((N,)*3,dtype='f4')) for _ in range(3)]; f=proj(f); kk=np.sqrt(K2); amp=(kk*k0**-1)**1*np.exp(-(kk/k0)**2/1.0); f=[a*amp for a in f]
        e=sum(np.mean(bw(a.copy())**2) for a in f)/3; f=[a*(u0/np.sqrt(e))*mask for a in f]
    else: f=[a.copy() for a in u_init]
    def rhs(f):
        u=[bw(a.copy()) for a in f]
        w=[bw(1j*(KY*f[2]-KZ*f[1])),bw(1j*(KZ*f[0]-KX*f[2])),bw(1j*(KX*f[1]-KY*f[0]))]
        cm=max(np.abs(a).max() for a in u); n=[fw(u[1]*w[2]-u[2]*w[1]),fw(u[2]*w[0]-u[0]*w[2]),fw(u[0]*w[1]-u[1]*w[0])]
        if model:
            S=[[bw(0.5j*(K[i]*f[j]+K[j]*f[i])) if j>=i else None for j in range(3)] for i in range(3)]; g=lambda i,j:S[min(i,j)][max(i,j)]
            nt=(Cs*2*np.pi/N)**2*np.sqrt(2*sum(g(i,j)**2 for i in range(3) for j in range(3))); t={(i,j):fw(2*nt*S[i][j]) for i in range(3) for j in range(i,3)}
            for i in range(3): n[i]=n[i]+1j*sum(K[j]*t[(min(i,j),max(i,j))] for j in range(3))
        n=[a*mask for a in n]; return proj(n),cm
    t=0; out=[]; log=[]; times=list(times); st=0
    while t<T-1e-9:
        n,cm=rhs(f); dt=0.9/(cm*N/2/1.6) if True else 0
        nxt=times[0] if times else T; dt=min(dt,nxt-t); E=np.exp(-nu*K2*dt).astype('f4')
        g=[(a+dt*b)*E for a,b in zip(f,n)]; m,_=rhs(g); f=[(a+0.5*dt*b)*E+0.5*dt*c for a,b,c in zip(f,n,m)]; t+=dt; st+=1
        if times and t>=times[0]-1e-7: out.append([a.copy() for a in f]); times.pop(0)
        if st%20==0:
            wt=np.where((KZ==0),1,2)*np.ones_like(K2); e2=sum(np.abs(a)**2 for a in f)*wt/N**6; en=0.5*e2.sum(); ep=nu*(K2*e2).sum(); up=np.sqrt(2*en/3); lam=np.sqrt(15*nu/ep)*up; log.append((t,en,ep,up*lam/nu,N/2*.943*(nu**3/ep)**.25)); print(st,*['%.4f'%q for q in log[-1]],flush=True)
    return f,out,log
def spectrum(f):
    N=f[0].shape[0]; k1=np.fft.fftfreq(N,1/N); kz=np.arange(N//2+1); K=np.sqrt(k1[:,None,None]**2+k1[None,:,None]**2+kz[None,None,:]**2); wt=np.where(kz==0,1,2)*np.ones(K.shape); e=0.5*sum(np.abs(a)**2 for a in f)*wt/N**6; b=np.rint(K).astype(int); return np.bincount(b.ravel(),e.ravel())[:N//2]
if __name__=='__main__':
    N=int(sys.argv[1]); nu=float(sys.argv[2]); t0=time.time(); f,out,log=run(N,nu,T=float(sys.argv[3]),W=int(sys.argv[4]),times=[float(x) for x in sys.argv[5].split(',')]); np.save('hit.npy',np.array(out)); np.save('hitlog.npy',np.array(log)); print(time.time()-t0)
