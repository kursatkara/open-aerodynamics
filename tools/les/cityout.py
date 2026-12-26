# mean wind in the small town for src/shared/town.js
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from bles import *
R=lambda a,d=3:[None if x!=x else round(float(x),d) for x in np.ravel(a)]
B=[tuple(map(int,q.split(','))) for q in open('town.blocks').read().split(';')]; X0,X1,Z0,Z1=44,154,31,91
m=load('r/city'); a=m[1]; e=m[0].mean((2,3)); j=2
q=np.sqrt(a[0][j]**2+a[2][j]**2)/e[0][j]; sol=np.zeros(q.shape,bool)
for x0,x1,z0,z1,h in B: sol[x0:x1,z0:z1]=1
G=fill(np.where(sol,np.nan,q))
crop=np.clip(G[X0:X1,Z0:Z1],.001,None); M=bands(np.pad(crop,1,mode='edge'),[0,.1,.2,.4,.7,1.0,1.3,99],10,1,1,.15)
bl=[[(x0-X0)/10,(z0-Z0)/10,int(round(h*2.5))] for x0,x1,z0,z1,h in B if z0>=Z0 and z1<=Z1]
s=slice(44,200); row=np.zeros(q.shape,bool); k=15; u=a[0][k]/e[0][k]; tw=u[s,56:66].mean(1); xs=np.arange(44,200); tw=np.where((xs>=92)&(xs<102),np.nan,tw); tn=np.stack([u[s,z:z+10].mean(1) for z in (1,19,93,111)]).mean(0)
d=(np.arange(44,200)-120)*2.5; inn=~sol; inn[:56]=0; inn[120:]=0; v=q[inn]
G=[(1,11),(19,29),(38,48),(56,66),(74,84),(93,103),(111,121)]; row=[float(q[92:102,b:c].mean()) for (_,b),(c,_) in zip(G[:-1],G[1:])]   # streets between the blocks of the row of the tower
print('streets mean',v.mean(),'below .4',(v<.4).mean(),'above 1',(v>1).mean(),'max',v.max(),np.argwhere(q==v.max())[0],'row',np.round(row,2))
down=float(a[1][14][88:92,58:64].mean()/e[0][35]); back=float(a[0][2][84:92,58:64].mean()/e[0][2])
top=float(np.where(sol,0,q)[X0:X1,Z0:Z1].max())
rng=np.random.default_rng(0); E=m[0]   # mean of the speed itself, with gusts taken as Gaussian
def speed(b):
    U,W=b[0][j],b[2][j]; u=np.sqrt(np.maximum(b[3][j]-U**2,0)); w=np.sqrt(np.maximum(b[5][j]-W**2,0)); return sum(np.hypot(U+u*rng.standard_normal(U.shape),W+w*rng.standard_normal(U.shape)) for _ in range(400))/400
g=(speed(a)/speed(E).mean())[inn]
o=dict(map=M,blocks=bl,size=[11,6],wake=dict(x=R(d[::2],0),town=R(tn[::2]),tower=R(tw[::2])),mean=round(float(v.mean()),3),max=round(top,2),gmean=round(float(g.mean()),3),glow=round(float((g<.4).mean()),3),low=round(float((v<.4).mean()),3),beside=round(sum(row[2:4])/2,2),others=round((sum(row)-sum(row[2:4]))/4,2),down=round(down,2),back=round(back,2)); json.dump(o,open('town.json','w')); print(len(json.dumps(o)))
