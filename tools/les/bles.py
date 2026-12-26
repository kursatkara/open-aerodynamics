# mean flow around the cube and the tower for src/shared/blockles.js
import numpy as np, json, sys, os
from scipy.ndimage import map_coordinates
from contourpy import contour_generator
def load(fn):
    f=open(fn+'.mean','rb'); h=np.fromfile(f,'i4',6); nx,ny,nz,nd,nf,_=h; y=np.fromfile(f,'f8',ny); return np.fromfile(f,'f4').reshape(nd,nf,ny,nx,nz)
def simple(P,e):   # Douglas and Peucker
    P=np.asarray(P)
    if len(P)<3: return P
    a,b=P[0],P[-1]; d=b-a; L=np.hypot(*d); r=np.abs(d[0]*(P[:,1]-a[1])-d[1]*(P[:,0]-a[0]))/L if L>1e-9 else np.hypot(*(P-a).T); i=int(r.argmax())
    return np.vstack([simple(P[:i+1],e)[:-1],simple(P[i:],e)]) if r[i]>e else np.array([a,b])
def lines(U,V,seeds,solid,h,x0,x1,y0,y1,n=620,ds=.15,e=.035):
    """streamlines in the plane (first index x, second y), in cells; solid(x, y) = inside the body"""
    o=[]
    for s in seeds:
        parts=[]
        for sg in (1,-1):
            p=np.array(s,float); l=[p.copy()]; g=lambda q:np.array([map_coordinates(U,[[q[0]-.5],[q[1]-.5]],order=1,mode='nearest')[0],map_coordinates(V,[[q[0]-.5],[q[1]-.5]],order=1,mode='nearest')[0]])
            for _ in range(n):
                k=g(p); m=np.hypot(*k)
                if m<1e-3: break
                q=p+sg*ds/2*k/m; k=g(q); m=np.hypot(*k)
                if m<1e-3: break
                p=p+sg*ds*k/m
                if solid(*p) or not(x0<=p[0]<=x1 and y0<=p[1]<=y1): break
                l.append(p.copy())
                if len(l)>60 and np.hypot(*(p-l[0]))<ds*.8: l.append(l[0]); break
            parts.append(l)
        L=np.array(parts[1][::-1]+parts[0][1:]) if len(parts[0])<len(range(n)) else np.array(parts[0]); o.append(np.round(simple(L,e)/h,3).tolist())
    return o
def bands(F,levels,h,cx,cz,e=.15):   # F[x,z] at cell centers -> polygons in units of h around (cx,cz)
    g=contour_generator(np.arange(F.shape[0])+.5,np.arange(F.shape[1])+.5,np.ma.masked_invalid(F).T,fill_type='OuterOffset'); o=[]
    for a,b in zip(levels[:-1],levels[1:]):
        P,Of=g.filled(a,b); q=[]
        for p,of in zip(P,Of):
            rings=[simple(p[i:j],e) for i,j in zip(of[:-1],of[1:])]; rings=[np.round((r-[cx,cz])/h,3).tolist() for r in rings if len(r)>3]
            if rings: q.append(rings)
        o.append(q)
    return o
def fill(F,n=3):   # continue a field into the blocks (nan), so that no edge of a zone follows a wall
    F=F.copy()
    for _ in range(n):
        P=np.pad(F,1,mode='edge'); S=np.stack([P[1+i:P.shape[0]-1+i,1+k:P.shape[1]-1+k] for i in(-1,0,1) for k in(-1,0,1)]); m=~np.isnan(S); c=m.sum(0); f=np.isnan(F)&(c>0); F[f]=(np.nansum(S,0)/np.maximum(c,1))[f]
    return np.where(np.isnan(F),np.nanmean(F),F)
