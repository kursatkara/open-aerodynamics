# LES of the same decaying turbulence on coarse grids, from the filtered DNS field at t = 1.6
import json; from hit import *
f3=np.load('hit.npy'); N=f3.shape[2]; nu=0.0031
def cut(f,M):
    h=M//2; out=[]
    for a in f:
        b=np.zeros((M,M,h+1),'c8'); idx=[*range(0,h),*range(-h+1,0)]
        for i in idx:
            for j in idx: b[i,j,:h]=a[i,j,:h]
        out.append(b*(M/N)**3)
    k1=np.fft.fftfreq(M,1/M); kz=np.arange(h+1); K2=k1[:,None,None]**2+k1[None,:,None]**2+kz**2; m=K2<(h*.943)**2; return [b*m for b in out]
res={}
for M in (32,48,64):
    ref=[spectrum(cut(f,M)) for f in f3]; res[f'ref{M}']=[r.tolist() for r in ref]
    for nm,mod,Cs in (('none',None,0),('smag',True,.17),('low',True,.1)):
        f,out,log=run(M,nu,T=1.2,W=2,u_init=cut(f3[0],M),model=mod if mod else None,Cs=Cs,times=[.6,1.2]) ; res[f'{nm}{M}']=[spectrum(a).tolist() for a in out]
        print(M,nm,'E',[round(float(spectrum(a).sum()),4) for a in out],'ref',[round(float(r.sum()),4) for r in ref],flush=True)
json.dump(res,open('apost.json','w'))
