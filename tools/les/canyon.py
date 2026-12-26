import sys; from bles import *
from contourpy import contour_generator
R=lambda a,d=2:[round(float(x),d) for x in np.ravel(a)]
def street(fn,w,n):
    m=load('r/'+fn)[0]; a=m.mean(3); per=16+w; av=lambda F:np.mean([np.roll(F,-i*per,1)[:,:per] for i in range(n)],0)
    U,V=av(a[0]),av(a[1]); k=.5*(av(a[3])+av(a[4])+av(a[5])-0); uu=av(m[3].mean(2))-av((m[0]**2).mean(2)); 
    su=np.sqrt(av((m[3]-0).mean(2))-U**2); sw=np.sqrt(av(m[4].mean(2))-V**2); sv=np.sqrt(av(m[5].mean(2)))
    x0=w//2; sh=lambda F:np.roll(F,-x0,1)      # building first (16), then the street (w)
    U,V,su,sw,sv=map(sh,(U,V,su,sw,sv)); sp=np.sqrt(U**2+V**2+0)
    return U,V,su,sw,sv
if __name__=='__main__':
    for fn,w,n in (('c05',8,6),('c1',16,4),('c2',32,3),('c4',64,2),('c8',128,1)):
        U,V,su,sw,sv=street(fn,w,n); s=slice(16,16+w); g=1
        U2=U[31].mean(); ur=U[15:17,s].mean()
        print(fn,'AR',16/w,'U2H %.2f'%U2,'roof',round(ur,2),'ground U min/max/mean',U[g,s].min().round(2),U[g,s].max().round(2),np.abs(U[g,s]).mean().round(2),'sig ground',su[g,s].mean().round(2),sv[g,s].mean().round(2),'sw roof',(.5*(sw[15,s]+sw[16,s])).mean().round(2),'Vroof max',V[15,s].max().round(2),V[15,s].min().round(2))
        z=(np.arange(64)+.5)/64; prof=U.mean(1); j=np.arange(26,52); 
        # d,z0 with u* corrected by stress 1-z
        best=min(((np.std(prof[j]-np.log((j+.5-d))/.4)),d) for d in np.arange(0,20,.25)); d=best[1]; print('   d/h',d/16,'z0/h',np.exp(-(prof[j]-np.log((j+.5-d)/16)/.4).mean()*.4), 'rms',best[0])
