import numpy as np
def mean(fn):
    f=open(fn+'.mean','rb'); h=np.fromfile(f,'i4',6); nx,ny,nz,nd,nf,_=h; y=np.fromfile(f,'f8',ny)
    return y,np.fromfile(f,'f4').reshape(nd,nf,ny,nx,nz)
def prof(fn,d=0):
    y,m=mean(fn); m=m[d].mean((2,3)); U,V,W,uu,vv,ww,uv,nt,p,uw,pp=m
    return y,U,uu-U**2,vv,ww,uv,nt
