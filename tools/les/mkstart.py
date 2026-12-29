# start file for a new grid from the last field of an open boundary layer run. args: snap Lx Lz (old) | nx ny nz Lx Ly Lz (new) out [x z of the corner of the new box in the old one]
import numpy as np, sys
from scipy.ndimage import map_coordinates
fn=sys.argv[1]; oLx,oLz=map(float,sys.argv[2:4]); nx,ny,nz=map(int,sys.argv[4:7]); Lx,Ly,Lz=map(float,sys.argv[7:10]); out=sys.argv[10]; X0,Z0=map(float,sys.argv[11:13]) if len(sys.argv)>12 else (0,0)
b=open(fn,'rb'); h=np.fromfile(b,'i4',6); ox,oy,oz=h[:3]; np.fromfile(b,'f8',0)
f=np.fromfile(b,'f4').reshape(3,oy,ox,-1); oz=f.shape[3]   # the header has 1 here after a run with zmean=1
SX,SZ=nx+2,nz+2; o=np.zeros((3,ny+3,SX,SZ),'f4')
for q in range(3):
    y=(np.arange(1,ny+1)-(1 if q==1 else .5))/ny; x=(np.arange(1,nx+1)-(1 if q==0 else .5))/nx*Lx; z=(np.arange(1,nz+1)-(1 if q==2 else .5))/nz*Lz
    g=np.pad(f[q],((1,1),(0,0),(0,0)),mode='edge')
    J,I,K=np.meshgrid(y*oy+.5,x/oLx*ox-.5,z/oLz*oz-.5,indexing='ij')
    o[q,1:ny+1,1:nx+1,1:nz+1]=map_coordinates(g,[J,I+X0/oLx*ox,K+Z0/oLz*oz],order=1,mode='grid-wrap')
o[1,1]=0
o.tofile(out)
