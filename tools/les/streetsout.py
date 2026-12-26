# mean flow in the five streets for src/shared/streets.js
import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from bles import *; from canyon import street; from contourpy import contour_generator
R=lambda a,d=3:[round(float(x),d) for x in np.ravel(a)]
o=[]
for fn,w,n in (('c05',8,6),('c1',16,4),('c2',32,3),('c4',64,2),('c8',128,1)):
    U,V,su,sw,sv=street(fn,w,n); U2=.5*(U[31]+U[32]).mean(); U,V,su,sw,sv=[q/U2 for q in (U,V,su,sw,sv)]; s=slice(16,16+w)
    psi=np.zeros((25,w)); psi[1:]=np.cumsum(U[:24,s],0)/16               # stream function at the top faces of the cells
    x=(np.arange(w)+.5)/16; z=np.arange(25)/16; psi=np.concatenate([np.zeros((25,1)),psi,np.zeros((25,1))],1); psi[17:,0]=np.cumsum(U[16:24,15])/16; psi[17:,-1]=np.cumsum(U[16:24,(16+w)%U.shape[1]])/16; x=np.concatenate([[0],x,[w/16]])
    g=contour_generator(x,z,psi); m=psi[:17].min(); L=[]
    lev=[m*q for q in (.9,.7,.5,.3,.12)]+([v for v in (.03,) if psi[:17].max()>.03])+[.05,.12,.22]
    for v in lev:
        for l in g.lines(v): 
            if len(l)>4: L.append(np.round(simple(l,.0015),3).tolist())
    t=max(1,w//32); f=lambda q:[R(q[j,s].reshape(-1,t).mean(1)) for j in (0,1,2,4,7,10,13,15,16,19,23)]
    d=dict(w=w/16,k=round(float(U2),2),we=round(float((.5*(sw[15,s]+sw[16,s])).mean()),4),U=f(U),V=f(V),s=f(np.sqrt(su**2+sv**2+sw**2)),lines=L)
    o.append(d); z2=1.1; print(fn,'psi min',m.round(4),'at',np.unravel_index(psi[:17].argmin(),psi[:17].shape),'ground/U2',np.round(U[1,s][::max(1,w//16)],2),'we',d['we'],len(L),len(json.dumps(d)))
open(os.environ.get('OUT','streets.js'),'w').write('''/* Our large-eddy simulations of five long streets across the wind, written by tools/les/streetsout.py from runs of tools/les/les.c. Buildings of the
   height h = 16 cells and the width h, layer of the depth 4 h. Lengths in units of h, velocities in units of the mean speed at 2 h. For each street:
   w = width, k = speed at 2 h in friction velocities, we = rms value of the vertical velocity at the roof, lines = mean streamlines [[x, z], ...],
   U, V, s = mean velocity across the street, upward, and rms value of all fluctuations: one row for each height in Z, values at equal steps over the width */
const STREETS = (() => { const Z = [0.03125, 0.09375, 0.15625, 0.28125, 0.46875, 0.65625, 0.84375, 0.96875, 1.03125, 1.21875, 1.46875], D = '''+json.dumps(o,separators=(',',':'))+''';
  // value of a field q at x (0 to w) and z (0 to 1.47): linear between the stored points
  const at = (d, q, x, z) => { const n = d[q][0].length, s = Math.max(0, Math.min(n - 1, x / d.w * n - 0.5)), i = Math.min(n - 2, Math.floor(s)), a = s - i; let j = 0; while (j < Z.length - 2 && z > Z[j + 1]) j++; const b = Math.max(0, Math.min(1, (z - Z[j]) / (Z[j + 1] - Z[j]))), r = k => d[q][k][i] * (1 - a) + d[q][k][i + 1] * a; return r(j) * (1 - b) + r(j + 1) * b; };
  return { Z, D, at }; })();
if (typeof module !== 'undefined') module.exports = STREETS;
''')
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
f,ax=plt.subplots(5,1,figsize=(12,10))
for a,d in zip(ax,o):
    for l in d['lines']: a.plot(*np.array(l).T,lw=1)
    a.set_aspect('equal'); a.set_xlim(0,8); a.plot([0,0,d['w'],d['w']],[1,0,0,1],'k')
plt.savefig('shots/st.png',dpi=60)
