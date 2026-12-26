"""Steady laminar flow over a backward-facing step, expansion ratio 2. h = 1, mean inlet velocity 1, Re = U*(2h)/nu. Stream function and vorticity, Newton."""
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
def grid(n,L,Lin=2):
    h=1.0/n; x=h*np.arange(-Lin*n,int(L*n)+1); y=h*np.arange(2*n+1); return h,x,y
def solve(Re,n=20,L=20,start=None,Lin=2,tol=1e-9):
    h,x,y=grid(n,L,Lin); nx,ny=len(x),len(y); nu=2/Re; X,Y=np.meshgrid(x,y,indexing='ij')
    fluid=(Y>1e-9)&(Y<2-1e-9)&((X>1e-9)|(Y>1+1e-9)); fluid[0]=fluid[-1]=False
    I=np.arange(nx*ny).reshape(nx,ny); N=nx*ny
    s=np.clip(Y-1,0,1); psi_in=3*s**2-2*s**3; psi_in[Y<1]=0
    if start is None: psi=psi_in.copy(); om=np.where(Y>=1,-(6-12*(Y-1)),0.)
    else: psi,om=(a.copy() for a in start)
    inn=I[fluid]; E,W,Nn,S=inn+ny,inn-ny,inn+1,inn-1; one=np.ones(len(inn))
    low=I[(X>1e-9)&(Y<1e-9)][:-1]; top=I[1:-1,-1]; lip=I[(X<-1e-9)&(abs(Y-1)<1e-9)][1:]; face=I[(abs(X)<1e-9)&(Y>1e-9)&(Y<1-1e-9)]; cor=I[(abs(X)<1e-9)&(abs(Y-1)<1e-9)]
    out=I[-1,1:-1]
    walls=[(low,low+1,0.),(top,top-1,1.),(lip,lip+1,0.),(face,face+ny,0.)]
    for it in range(30):
        p,o=psi.ravel(),om.ravel(); R=np.zeros(2*N); r,c,v=[],[],[]
        def add(row,col,val): r.append(row);c.append(col);v.append(np.broadcast_to(val,np.shape(row)).astype(float))
        used=np.zeros(N,bool)
        R[inn]=(p[E]+p[W]+p[Nn]+p[S]-4*p[inn])/h**2+o[inn]
        for q in (E,W,Nn,S): add(inn,q,1/h**2)
        add(inn,inn,-4/h**2); add(inn,N+inn,1.)
        py,px,ox,oy=p[Nn]-p[S],p[E]-p[W],o[E]-o[W],o[Nn]-o[S]; k=1/(4*h*h); m=nu/h**2; row=N+inn
        R[row]=k*(py*ox-px*oy)-m*(o[E]+o[W]+o[Nn]+o[S]-4*o[inn])
        add(row,Nn,k*ox);add(row,S,-k*ox);add(row,E,-k*oy);add(row,W,k*oy)
        add(row,N+E,k*py-m);add(row,N+W,-k*py-m);add(row,N+Nn,-k*px-m);add(row,N+S,k*px-m);add(row,N+inn,4*m); used[inn]=True
        for w,a,val in walls:
            R[w]=p[w]-val; add(w,w,1.); R[N+w]=o[w]+2*(p[a]-val)/h**2; add(N+w,N+w,1.); add(N+w,w*0+w,-2/h**2); add(N+w,a,2/h**2); used[w]=True
        R[cor]=p[cor]; add(cor,cor,1.); R[N+cor]=o[cor]+2*(p[cor+1]+p[cor+ny])/h**2; add(N+cor,N+cor,1.);add(N+cor,cor+1,2/h**2);add(N+cor,cor+ny,2/h**2); used[cor]=True
        for z in (0,N):
            f=p if z==0 else o; R[z+out]=f[out]-2*f[out-ny]+f[out-2*ny]; add(z+out,z+out,1.);add(z+out,z+out-ny,-2.);add(z+out,z+out-2*ny,1.)
        used[out]=True; rest=np.where(~used)[0]; add(rest,rest,1.);add(N+rest,N+rest,1.)
        yr=Y.ravel()[rest]; R[rest]=p[rest]-psi_in.ravel()[rest]; omi=np.where((X.ravel()[rest]<=0)&(yr>=1),-(6-12*(yr-1)),0.); lo=(X.ravel()[rest]>1)&True; omi=np.where(lo,o[rest],omi); R[N+rest]=o[rest]-omi
        A=sp.csc_matrix((np.concatenate(v),(np.concatenate(r),np.concatenate(c))),shape=(2*N,2*N)); d=sl.spsolve(A,-R); psi=psi+d[:N].reshape(nx,ny); om=om+d[N:].reshape(nx,ny)
        if abs(d[:N]).max()<tol: break
    return x,y,psi,om
def zeros(x,w):
    i=np.where(w[:-1]*w[1:]<0)[0]; return x[i]-w[i]*(x[i+1]-x[i])/(w[i+1]-w[i])
def reattach(x,om):       # wall shear ~ -omega at y=0: zero
    s=x>0.35; return zeros(x[s],om[s,0])
if __name__=='__main__':
    for Re in (100,200):
        l=[]
        for n in (10,20,40):
            x,y,p,o=solve(Re,n,L=16); l.append(reattach(x,o)[-1] if len(reattach(x,o)) else None)
        print(Re,l,'extrapolated',l[2]+(l[2]-l[1])/3)
