import sys; from bles import *
R=lambda a,d=2:[round(float(x),d) for x in np.ravel(a)]
def cube():
    m=load('r/cube12'); a=m[1]; e=m[0].mean((2,3)); h=12; Uh=.5*(e[0][11]+e[0][12]); q=.5*Uh**2; c=lambda F:F[:,:,35:37].mean(2); U,V,W=a[0],a[1],a[2]; Uc,Vc,pc=c(U),c(V),c(a[8]); pr=a[8][:,10:22].mean((1,2)); cp=(pc-pr[:,None])/q; cs=(a[8]-pr[:,None,None])/q
    v=Vc[:12,47]; j=np.where((v[:-1]<0)&(v[1:]>=0))[0][-1]; stag=(j+.5-v[j]/(v[j+1]-v[j]))/h; g=Uc[0,60:110]; i=np.where((g[:-1]<0)&(g[1:]>=0))[0][-1]; wake=(i+.5-g[i]/(g[i+1]-g[i]))/h
    mk=lambda F,k:np.where(k,np.nan,F); sol=np.zeros(Uc.shape,bool); sol[:12,48:60]=1
    X0,X1=26,110; S=[(26.5,y) for y in (1,3,5.5,8,10,12.5,15.5,19,23)]+[(46.5,1.2),(45.8,2.2),(68,8),(66,5)]
    side=lines(Uc.T,Vc.T,S,lambda x,y:48<x<60 and y<12,h,X0,X1,.25,27); side=[[[round(p[0]-4,3),p[1]] for p in l] for l in side if len(l)>2]
    jj=2; Ut,Wt=a[0][jj],a[2][jj]   # x,z
    S=[(26.5,36+s*d) for d in (.6,2.5,5,8,11.5,16,21) for s in (1,-1)]+[(64,36+s*3) for s in (1,-1)]+[(70,36+s*2) for s in (1,-1)]+[(75,36+s*4) for s in (1,-1)]
    top=lines(Ut,Wt,S,lambda x,y:48<x<60 and 30<y<42,h,X0,X1,10,62); top=[[[round(p[0]-4,3),round(p[1]-3,3)] for p in l] for l in top if len(l)>2]
    rev=bands(np.where(sol,0,Uc).T,[-99,0],h,48,0)[0]; revt=bands(Ut,[-99,0],h,48,36)[0]
    roofrev=bool((Uc[12,48:60]<0).any()); cd=float((cs[:12,47,30:42]-cs[:12,60,30:42]).mean())
    print('stag',stag,'wake',wake,'roof reversed',roofrev,'side reversed',np.round(U[6,48:60,29],1),'Cd',cd,'Iu',(e[3][11]-e[0][11]**2)**.5/Uh, len(json.dumps(side)),len(json.dumps(top)))
    return dict(n=12,z0=round(1.7e-3*72,4),stag=round(stag,3),wake=round(wake,3),roof=0,behind=(192-48-60-28)/12,cd=round(cd,3),iu=.15,front=R(cp[:12,47]),roofcp=R(cp[12,48:60]),back=R(cp[:12,60]),side=R(.5*(cs[6,48:60,29]+cs[6,48:60,42])),lines=side,top=top,rev=rev,revt=revt)
if __name__=='__main__':
    o={'cube':cube()}; json.dump(o,open('cube.json','w')); print(len(json.dumps(o)))
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    f,ax=plt.subplots(2,1,figsize=(11,8))
    for k,(L,r) in enumerate(((o['cube']['lines'],'rev'),(o['cube']['top'],'revt'))):
        for l in L: ax[k].plot(*np.array(l).T,'b',lw=1)
        for p in o['cube'][r]:
            ax[k].fill(*np.array(p[0]).T,color='orange',alpha=.3)
        ax[k].set_aspect('equal')
    plt.savefig('shots/cube.png',dpi=70)
