import json,numpy as np,os,sys
from rd import *
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/shared/')
r=lambda a,d=4:[float(f'%.{d}g'%x) for x in a]
def prf(fn,Re,sym=True):
    y,m=mean('r/'+fn); a=m[0].mean((2,3)).astype('f8'); U,V,W,uu,vv,ww,uv,nt,p,uw,pp=a; uu=uu-U**2; n=len(y)//2
    f=lambda q,s=1:0.5*(q[:n]+s*q[::-1][:n]) if sym else q
    d=dict(y=f(y*0+np.minimum(y,2-y))*Re if sym else y*Re,U=f(U),uu=f(uu),vv=f(vv),ww=f(ww),uv=-f(uv,-1),nt=f(nt)*Re); return {k:r(v) for k,v in d.items()}
if 'hit' in sys.argv:
    o=json.load(open('hit.json')); a=json.load(open('apost.json')); o['kmax']=int(192/2*.943)
    for q in o['prior']: q.pop('corP',None); [q.__setitem__(k,float('%.4g'%v)) for k,v in q.items() if not isinstance(v,(str,int))]
    o['E3']=o['E']; o['E']=o['E3'][1]
    o['les']={k:[r(e) for e in v] for k,v in a.items()}; o={k:(float('%.5g'%v) if isinstance(v,float) else v) for k,v in o.items()}
    s=np.load('slices.npy'); q=np.load('slice0.npy'); m=lambda a,l:''.join(chr(68+int(np.clip(np.rint(20*x/l),-20,20))) for x in a[::3,::3].T.ravel()); us=q.std(); sd=np.abs(s[3]).std(); o['map']={'u':m(q,3*us),'ub':m(s[0],3*us),'P':m(s[3],5*o['eps']),'n':64}
    
    open(R+'hit.js','w').write('''/* Our direct simulation of decaying isotropic turbulence, written by tools/les/hit.py and tools/les/post.py: 192^3 points in a box with the
   side 2 pi, pseudo-spectral, viscosity 0.0031, statistics at the time 2.2. E = energy per unit wavenumber at k = 0, 1, 2, ...; E3 = the same at
   the times 1.6, 2.2, 2.8; pdf = density of the velocity gradient in steps of half a standard deviation from -8;
   prior = filtered fields: name of the filter, width m in cells, De = width/eta, kr = residual energy / energy, Pi = transfer / dissipation,
   back = share of the volume with transfer to larger eddies, backE = its strength against the forward transfer, Cs from the transfer,
   cor = correlation of the stress with the Smagorinsky model, clark = with the gradient model, Cd = constant of the dynamic model;
   map = a cut of 64 x 64 points: u and the filtered velocity ub (box, 12 cells) in steps of 0.15 rms values, the transfer P in steps of a quarter
   of the dissipation, as letters with D for zero;
   les = spectra of the simulations with 32^3, 48^3 and 64^3 points at the times 2.2 and 2.8, and of the filtered direct simulation (ref) at 1.6, 2.2, 2.8. */
const HIT = '''+json.dumps(o,separators=(',',':'))+";\nif (typeof module !== 'undefined') module.exports = HIT;\n")
if 'chan' in sys.argv:
    o={'dns':prf('dns',180)}
    names={'w0':'none','w1':'smag10','w17':'smag17','w2':'wale','w3':'vreman'}
    for a,n in names.items():
        for m in (1,3):
            if os.path.exists(f'r/{a}m{m}.mean'): o[f'{n}{m}']=prf(f'{a}m{m}',5208.33)
    for g in (24,40,72):
        if os.path.exists(f'r/g{g}.mean'): o[f'g{g}']=prf(f'g{g}',5208.33)
    for k,d in o.items():      # a steady mean carries 1 - y/h
        y,Re=np.array(d['y']),180 if k=='dns' else 5208.33; t=np.array(d['uv'])+(1+np.array(d['nt']))*np.gradient(np.array(d['U']),y)-1+y/Re; print(k,'total stress - (1 - y/h):',t[y>.25*Re].min().round(3),t[y>.25*Re].max().round(3))
    open(R+'channel.js','w').write('''/* Our simulations of turbulent channel flow, written by tools/les/les.c (friction velocity 1, half height 1). All values in wall units, y+ from
   the wall to the center: U mean velocity, uu, vv, ww, uv (with a minus sign) resolved stresses, nt = subgrid viscosity / viscosity.
   dns = 96 x 80 x 96 cells at Re_tau = 180 without a model. The others: LES with a wall model at Re_tau = 5208 in a box 2 pi x 2 x pi with
   64 x 48 x 48 cells: the subgrid model (none, Smagorinsky with 0.10 and 0.17, WALE, Vreman) and the number of the cell that feeds the wall model.
   g24, g40, g72 = Vreman's model, 24, 40 and 72 cells between the walls, wall model fed at y = 0.125 of the half height. */
const CHAN = '''+json.dumps(o,separators=(',',':'))+";\nif (typeof module !== 'undefined') module.exports = CHAN;\n"); print(list(o))
