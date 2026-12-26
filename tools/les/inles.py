# variance along the domain and profiles behind the inlet for src/shared/inles.js
import numpy as np, json, os, sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from bles import load
R=lambda a,d=3:[round(float(x),d) for x in np.ravel(a)]
o={'x':R((np.arange(4,240,6)+3.5)/16,2)}; J=(3,9,19); P={'z':R((np.arange(1,40,2)+.5)/40,4)}
sm=lambda v:np.array([v[i:i+6].mean() for i in range(4,240,6)])
for k in ('s0','s1','s2','s3','s3a'):
    m=load('r/'+k)[...,0]; e=m[0].mean(2); E=e[3]-e[0]**2; a=m[1]; A=a[3]-a[0]**2; uv=a[6]-a[0]*a[1]
    o[k]=dict(uu=[R(sm(A[j]/E[j])) for j in J],U=[R(sm(a[0][j]/e[0][j])) for j in J],uw=R(sm(uv[9]/e[6][9])))
    s=slice(188,197); P[k]=[R(a[0][1::2,s].mean(1),2),R(np.sqrt(A[1::2,s].mean(1)),3)]
o['prof']=P; json.dump(o,open('inles.json','w'))
open(os.environ.get('OUT','inles.js'),'w').write('''/* Our test of five inflows for a large-eddy simulation, written by tools/les/inles.py from runs of tools/les/les.c. Lengths in units of the
   depth H, velocities in units of the friction velocity. s0 second simulation, s1 mean profile only, s2 random numbers, s3 and s3a
   filtered random numbers with the size 0.15 H and 0.05 H.
   x; uu[q] and U[q] = variance and mean along the domain at z/H = 0.0875, 0.2375, 0.4875, divided by those of the periodic simulation;
   uw = shear stress in the same way at 0.2375; prof = z, and for each run [mean, rms value] at x = 12 H */
const INLES = '''+json.dumps(o,separators=(',',':'))+''';
if (typeof module !== 'undefined') module.exports = INLES;
''')
