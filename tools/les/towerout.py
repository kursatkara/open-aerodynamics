import sys; from bles import *
R=lambda a,d=4:[float(f'%.{d}g'%x) for x in np.ravel(a)]
def spec(Uh,t0,b=10/80,npr=9,fn='r/tower'):
    d=np.fromfile(fn+'.probe','f4'); d=d[:len(d)//(1+3*npr)*(1+3*npr)].reshape(-1,1+3*npr); d=d[d[:,0]>t0]; t=d[:,0]; dt=np.diff(t).mean(); o={}
    N=len(d); n=min(1024,N//2); print('T',t[-1]-t[0],'dt',dt,'cycles at .1:',.1*Uh/b*(t[-1]-t[0]))
    for k,P in (('spec',(4,5,1,2)),('axis',(3,))):
        S=0;c=0
        for q in P:
            w=d[:,3+3*q]; 
            for s in range(0,N-n+1,n//4):
                h=np.hanning(n); x=w[s:s+n]-w[s:s+n].mean(); S=S+abs(np.fft.rfft(h*x))**2*2*dt/(h**2).sum(); c+=1
        S/=c; f=np.fft.rfftfreq(n,dt); m=f*b/Uh; y=f*S/Uh**2; e=np.concatenate([m[1:12]*.999,np.geomspace(m[12]*.999,min(3,m[-1]),20)]); X=[];Y=[]
        for a,z in zip(e[:-1],e[1:]):
            j=(m>=a)&(m<z)
            if j.any(): X.append(m[j].mean());Y.append(y[j].mean())
        o[k]=dict(n=R(X,3),s=R(Y,3)); i=int(np.argmax(y[1:]))+1; print(k,'peak',m[i],y[i],[(round(a,3),round(z,4)) for a,z in zip(X,Y)][:16])
    return o,t[-1]-t[0]
if __name__=='__main__':
    if len(sys.argv)>1: spec(float(sys.argv[1]),.3); sys.exit()
    m=load('r/tower'); a=m[1]; e=m[0].mean((2,3)); Uh=.5*(e[0][39]+e[0][40]); o,T=spec(Uh,.6); j=1
    q=np.sqrt(a[0][j]**2+a[2][j]**2)/e[0][j]; q=.5*(q+q[:,::-1]); F=q.copy(); F[60:70,55:65]=np.nan; w=F[35:150,30:90]   # both sides averaged
    lev=[0,.4,.8,1.2,1.5,2,99]; G=fill(F)[35:150,30:90]; B=bands(np.pad(G,1,mode='edge'),lev,10,26,31,.12)
    n=np.array(o['spec']['n']); s=np.array(o['spec']['s']); k=(n>.04)&(n<.25); st=float(n[k][s[k].argmax()])
    cd=float((a[8][:40,59,55:65]-a[8][:40,70,55:65]).mean()/(.5*Uh**2)); print('max',np.nanmax(w),np.unravel_index(np.nanargmax(w),w.shape),'area>1.5',(w[~np.isnan(w)]>1.5).mean(),'Cd',cd,'Uh',Uh,'st',st)
    g=a[0][j,70:195,59:61].mean(1); print('near ground wake',np.round(g[::5]/e[0][j],2)); up=a[0][20]; print('mid wake',np.round(up[70:195:6,59:61].mean(1)/e[0][20],2)); np.set_printoptions(linewidth=200); print(np.round(w[::6,::5],2))
    r=dict(foot=B,z=.15,max=round(float(np.nanmax(w)),3),area=round(float((w[~np.isnan(w)]>1.5).mean()),4),roof=round(float(np.nanmax(w)*e[0][j]/Uh),3),st=round(st,3),cycles=round(float(st*Uh/.125*T),1),behind=3.25,cd=round(cd,3),**o); json.dump(r,open('tower.json','w')); print(len(json.dumps(r)))
