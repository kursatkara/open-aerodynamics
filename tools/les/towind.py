# profiles and spectra of the open boundary layers -> ../../src/shared/windles.js
import numpy as np, json, os
from rd import mean
r=lambda a,d=4:[float(f'%.{d}g'%x) for x in np.asarray(a).ravel()]
o={}
for fn,z0 in (('abl3',2e-3),('abl4',1e-4)):
    y,m=mean('r/'+fn); a=m[0].mean((2,3)).astype('f8'); U=a[0]; sel=sorted(set([1,2,3,4,5,6,8,10,13,16,20,25,31,40,50,62]))
    o[fn]=dict(z0=z0,z=r(y[sel]),U=r(U[sel]),uu=r((a[3]-U**2)[sel]),vv=r(a[5][sel]),ww=r(a[4][sel]),uw=r(-a[6][sel]))
    d=np.fromfile('r/'+fn+'.probe','f4').reshape(-1,40); d=d[d[:,0]>10]; t=d[:,0]; dt=np.diff(t).mean(); tt=np.arange(t[0],t[-1],dt)
    pr=[(1,4),(4,13),(5,26)]   # several probes at one height: (10,.), (42,.), (70,.)
    P=[(10,2),(10,4),(10,7),(10,13),(10,26),(10,39),(10,51),(42,7),(42,13),(42,26),(70,7),(70,13),(70,26)]
    o[fn]['S']={}
    for j in (7,13,26):
        z=y[j-1]; S=0; n=512; c=0
        for q,(i,jj) in enumerate(P):
            if jj!=j: continue
            u=np.interp(tt,t,d[:,1+3*q]); u=u-u.mean(); w=np.hanning(n)
            for s in range(0,len(u)-n,n//2): S=S+abs(np.fft.rfft(w*(u[s:s+n]-u[s:s+n].mean())))**2*2*dt/(w**2).sum(); c+=1
        S/=c; f=np.fft.rfftfreq(n,dt); Um=U[j-1]; nn=f*z/Um; e=np.geomspace(nn[1]*.99,nn[-1],22); x=[];s=[]
        for a1,b1 in zip(e[:-1],e[1:]):
            k=(nn>=a1)&(nn<b1)
            if k.any(): x.append(nn[k].mean()); s.append((f*S)[k].mean())
        o[fn]['S'][str(j)]=dict(z=float('%.3g'%z),U=float('%.4g'%Um),n=r(x,3),s=r(s,3))
json.dump(o,open("abl.json","w"))
for fn in o:
    q=o[fn]['S']['13']; print(fn,q['z'],[(a,b,round(105*a/(1+33*a)**(5/3),3)) for a,b in zip(q['n'],q['s'])])

HEAD='''/* Our large-eddy simulations of wind over open ground, written by tools/les/towind.py from runs of tools/les/les.c. Lengths in units of the
   depth H of the layer, velocities in units of the friction velocity.
   abl3, abl4: roughness length z0 = 0.002 H and 0.0001 H: height z, mean U, variances uu (along), vv (across), ww (up), stress uw = -<uw>;
   S[j] = spectrum at one height z with the mean speed U: n = f z / U, s = f S(f) / ut^2 */
'''
open(os.path.dirname(os.path.abspath(__file__))+'/../../src/shared/windles.js','w').write(HEAD+'const WLES = '+json.dumps(o,separators=(',',':'))+''';
if (typeof module !== 'undefined') module.exports = WLES;
''')
