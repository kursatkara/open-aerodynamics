import numpy as np, json, sys
from hit import *
f3=np.load('hit.npy'); N=f3.shape[2]; nu=0.0031; W=2
k1=np.fft.fftfreq(N,1/N); kz=np.arange(N//2+1); K=np.meshgrid(k1,k1,kz,indexing='ij',sparse=True); K2=K[0]**2+K[1]**2+K[2]**2; bw=lambda a:sf.irfftn(a,s=(N,)*3,workers=W); fw=lambda a:sf.rfftn(a,workers=W)
o={'N':N,'nu':nu,'t':[1.6,2.2,2.8]}
o['E']=[[float('%.4g'%x) for x in spectrum(f)] for f in f3]
f=f3[1]; E=spectrum(f); k=np.arange(len(E)); en=E.sum(); 
G=[[bw(1j*K[j]*f[i]) for j in range(3)] for i in range(3)]; S=lambda i,j:0.5*(G[i][j]+G[j][i])
eps=2*nu*sum(np.mean(S(i,j)**2) for i in range(3) for j in range(3)); up=np.sqrt(2*en/3); lam=up*np.sqrt(15*nu/eps); eta=(nu**3/eps)**.25
ll=np.concatenate([G[i][i].ravel() for i in range(3)]); s=ll.std(); h,b=np.histogram(ll/s,bins=np.arange(-8.25,8.5,.5),density=True)
o.update(eps=float(eps),k=float(en),Rl=float(up*lam/nu),eta=float(eta),lam=float(lam),sur=float(15*nu*np.mean(ll**2)/eps),skew=float(np.mean(ll**3)/s**3),flat=float(np.mean(ll**4)/s**4),pdf=[float('%.3g'%x) for x in h])
L11=np.pi/2*sum(E[1:]/k[1:])/up**2; o['L11']=float(L11*1.0)   # L11 = pi/(2u'^2) * int E/k
u=[bw(a.copy()) for a in f]; Lk=en**1.5/eps; o['L']=float(Lk)
# a priori: filters. box of side D = m*h and Gaussian with the same second moment
res=[]
def sinc(x): return np.sinc(x/np.pi)
hgrid=2*np.pi/N
def test(name,m,keep=False):
    D=m*hgrid
    if name=='gauss': F=np.exp(-K2*D*D/24)
    elif name=='box': F=sinc(K[0]*D/2)*sinc(K[1]*D/2)*sinc(K[2]*D/2)
    else: F=(np.sqrt(K2)<np.pi/D)*1.0
    F=F.astype('f4'); flt=lambda a:bw(fw(a)*F); ub=[bw(a*F) for a in f]; Gb=[[bw(1j*K[j]*f[i]*F) for j in range(3)] for i in range(3)]; Sb={(i,j):0.5*(Gb[i][j]+Gb[j][i]) for i in range(3) for j in range(i,3)}; wt={(i,j):1 if i==j else 2 for i in range(3) for j in range(i,3)}
    t={q:flt(u[q[0]]*u[q[1]])-ub[q[0]]*ub[q[1]] for q in Sb}; tr=(t[0,0]+t[1,1]+t[2,2])/3; kr=float(1.5*tr.mean()); t={q:(v-tr if q[0]==q[1] else v) for q,v in t.items()}
    Sm=np.sqrt(2*sum(wt[q]*Sb[q]**2 for q in Sb)); P=-sum(wt[q]*t[q]*Sb[q] for q in Sb); mod={q:-2*D*D*Sm*Sb[q] for q in Sb}; Pm=-sum(wt[q]*mod[q]*Sb[q] for q in Sb); C2=float(P.mean()/Pm.mean())
    cor=lambda a,b:float(np.corrcoef(a.ravel(),b.ravel())[0,1]); c=np.mean([cor(t[q],mod[q]) for q in Sb]); cP=cor(P,Pm)
    # scale-similarity / gradient (Clark) model
    cl={(i,j):D*D/12*sum(Gb[i][l]*Gb[j][l] for l in range(3)) for (i,j) in Sb}; ct=(cl[0,0]+cl[1,1]+cl[2,2])/3; cl={q:(v-ct if q[0]==q[1] else v) for q,v in cl.items()}; cc=np.mean([cor(t[q],cl[q]) for q in Sb])
    r=dict(name=name,m=m,De=D/eta,kr=kr/en,Pi=float(P.mean()/eps),back=float((P<0).mean()),backE=float(-P[P<0].sum()/P[P>0].sum()),Cs=float(np.sqrt(max(C2,0))),cor=float(c),corP=cP,clark=float(cc),visc=float(2*nu*np.mean(sum(wt[q]*Sb[q]**2 for q in Sb))/eps))
    # dynamic model with a test filter of twice the width, averaged over the box
    if name!='sharp':
        F2=(np.exp(-K2*(2*D)**2/24) if name=='gauss' else sinc(K[0]*D)*sinc(K[1]*D)*sinc(K[2]*D)).astype('f4'); fl2=lambda a:bw(fw(a)*F2); uh=[fl2(a) for a in ub]; Sh={q:fl2(Sb[q]) for q in Sb}; Shm=np.sqrt(2*sum(wt[q]*Sh[q]**2 for q in Sb)); al=5     # the second moments of both filters add: 1 + 4
        LL={q:fl2(ub[q[0]]*ub[q[1]])-uh[q[0]]*uh[q[1]] for q in Sb}; lt=(LL[0,0]+LL[1,1]+LL[2,2])/3; LL={q:(v-lt if q[0]==q[1] else v) for q,v in LL.items()}; M={q:2*D*D*(fl2(Sm*Sb[q])-al*Shm*Sh[q]) for q in Sb}; r['Cd']=float(np.sqrt(max(0,sum(wt[q]*(LL[q]*M[q]).mean() for q in Sb)/sum(wt[q]*(M[q]**2).mean() for q in Sb))))
    if keep: r['slice']=[ub[0][:, :,0],t[0,1][:,:,0],mod[0,1][:,:,0]*C2,P[:,:,0]]
    return r
for nm in ('gauss','box','sharp'):
    for m in (4,6,8,12,16,24,32): r=test(nm,m); res.append(r); print({a:(round(b,4) if not isinstance(b,str) else b) for a,b in r.items()},flush=True)
o['prior']=res; np.save('slice0.npy',u[0][:,:,0]); r=test('box',12,True); np.save('slices.npy',np.array(r['slice']))
json.dump(o,open('hit.json','w')); print({k:v for k,v in o.items() if k not in('E','prior','pdf')})
