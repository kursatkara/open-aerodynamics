# Simulations behind the sections on turbulence and wind

Run in an empty folder with these files. One workstation with four cores is enough; the longest run takes about fifteen minutes.
Needs Python with numpy and scipy, gcc and FFTW in single precision.

```sh
# direct simulation of decaying isotropic turbulence, filtered fields, LES of the same flow -> src/shared/hit.js
python hit.py 192 0.0031 2.8 4 1.6,2.2,2.8 && python post.py && python apost.py && python tojs.py hit

# channel flow: direct at Re_tau = 180, LES with a wall model at 5208 -> src/shared/channel.js
gcc -O3 -march=native -ffast-math -fopenmp les.c -o les -lfftw3f_omp -lfftw3f -lm && mkdir -p r
./les nx=96 ny=80 nz=96 wall=0 sgs=0 stretch=1 beta=1.9 nu=0.0055556 T=10 Tavg=1 zmean=1 out=r/start save=dns.start
./les nx=96 ny=80 nz=96 wall=0 sgs=0 stretch=1 beta=1.9 nu=0.0055556 T=18 Tavg=15 zmean=1 start=dns.start out=r/dns
W="nx=64 ny=48 nz=48 wall=1 nu=0.000192 kap=0.384 B=4.27 T=24 Tavg=16 zmean=1"
for m in 1 3; do
  ./les $W match=$m sgs=0 out=r/w0m$m; ./les $W match=$m sgs=1 Cs=0.1 out=r/w1m$m; ./les $W match=$m sgs=1 Cs=0.17 out=r/w17m$m
  ./les $W match=$m sgs=2 out=r/w2m$m; ./les $W match=$m sgs=3 out=r/w3m$m
done
G="wall=1 nu=0.000192 kap=0.384 B=4.27 zmean=1 sgs=3 T=24 Tavg=16"
./les $G nx=32 ny=24 nz=24 match=2 out=r/g24; ./les $G nx=54 ny=40 nz=40 match=3 out=r/g40; ./les $G nx=96 ny=72 nz=72 match=5 out=r/g72
python tojs.py chan
```

Wind over open ground, neutral and without rotation, driven by a constant pressure gradient. The top is a plane without friction:

```sh
# -> src/shared/windles.js
A="nx=96 ny=64 nz=64 Lx=6 Ly=1 Lz=3 top=0 wall=2 nu=1e-6 sgs=3 match=3 T=30 Tavg=20 dtp=0.004"
P="10,2,10;10,4,10;10,7,10;10,13,10;10,26,10;10,39,10;10,51,10;42,7,42;42,13,42;42,26,42;70,7,30;70,13,30;70,26,30"
./les $A z0=1e-4 probes="$P" out=r/abl4 && ./les $A z0=2e-3 probes="$P" out=r/abl3 && python towind.py
```

`les.c` explains its keys at the top. `rd.py` reads its output.
