# Simulations behind the sections on turbulence and wind

Run in an empty folder with these files. One workstation with four cores is enough; the longest of the first runs takes about fifteen minutes, those of the last part up to two hours.
Needs Python with numpy and scipy, gcc and FFTW in single precision.

```sh
# direct simulation of decaying isotropic turbulence, filtered fields, LES of the same flow -> src/shared/hit.js
python hit.py 192 0.0031 2.8 4 1.6,2.2,2.8 && python post.py && python apost.py && python tojs.py hit

# channel flow: direct at Re_tau = 180, LES with a wall model at 5208 -> src/shared/channel.js
gcc -O3 -march=native -ffast-math -fopenmp les.c -o les -lfftw3f_omp -lfftw3f -lm && mkdir -p r
./les nx=96 ny=80 nz=96 wall=0 sgs=0 stretch=1 beta=1.9 nu=0.0055556 T=10 Tavg=1 zmean=1 out=r/start save=dns.start
./les nx=96 ny=80 nz=96 wall=0 sgs=0 stretch=1 beta=1.9 nu=0.0055556 T=18 Tavg=15 zmean=1 start=dns.start out=r/dns
W="nx=64 ny=48 nz=48 wall=1 nu=0.000192 kap=0.384 B=4.27 T=74 Tavg=24 zmean=1"
for m in 1 3; do
  ./les $W match=$m sgs=0 out=r/w0m$m; ./les $W match=$m sgs=1 Cs=0.1 out=r/w1m$m; ./les $W match=$m sgs=1 Cs=0.17 out=r/w17m$m
  ./les $W match=$m sgs=2 out=r/w2m$m; ./les $W match=$m sgs=3 out=r/w3m$m
done
G="wall=1 nu=0.000192 kap=0.384 B=4.27 zmean=1 sgs=3 T=74 Tavg=24"
./les $G nx=32 ny=24 nz=24 match=2 out=r/g24; ./les $G nx=54 ny=40 nz=40 match=3 out=r/g40; ./les $G nx=96 ny=72 nz=72 match=5 out=r/g72
python tojs.py chan
```

The bulk velocity of the channel settles slowly, with a time of about `U_b/2 = 12` in units of h/u_tau. So the first 50 are left out. A start of 8, as we
had at first, left errors of up to 0.6 in U+. `tojs.py` prints the test for each run: in a steady mean the resolved, modeled and viscous stress
together are `1 - y/h`. With Smagorinsky's model up to 0.03 is missing also in a long run (`T=150 Tavg=100`), because the mean of the viscosity is
stored and not that of viscosity times strain rate. The rough walls of the street canyons settle much faster: in a run on half the grid the bulk velocity
after 5 H/u* was within 2% of its final value.

Wind over open ground, neutral and without rotation, driven by a constant pressure gradient. The top is a plane without friction:

```sh
# -> src/shared/windles.js
A="nx=96 ny=64 nz=64 Lx=6 Ly=1 Lz=3 top=0 wall=2 nu=1e-6 sgs=3 match=3 T=30 Tavg=20 dtp=0.004"
P="10,2,10;10,4,10;10,7,10;10,13,10;10,26,10;10,39,10;10,51,10;42,7,42;42,13,42;42,26,42;70,7,30;70,13,30;70,26,30"
./les $A z0=1e-4 probes="$P" out=r/abl4 && ./les $A z0=2e-3 probes="$P" out=r/abl3 && python towind.py
```

Inflow, street canyons, a cube, a tower and a small town (about nine hours on one core):

```sh
# -> src/shared/inles.js, streets.js
S="nx=288 ny=40 nz=48 Lx=18 Ly=1 Lz=2 top=0 wall=2 z0=1e-4 nu=1e-6 sgs=3 match=2 inflow=1 T=10 Tavg=6 zmean=1"
./les $S synth=0 out=r/s0; ./les $S synth=1 out=r/s1; ./les $S synth=2 out=r/s2; ./les $S synth=3 len=0.15 out=r/s3; ./les $S synth=3 len=0.05 out=r/s3a
C="Ly=1 ny=64 nz=64 Lz=1 top=0 wall=2 z0=0.0005 nu=5e-5 sgs=3 T=14 Tavg=9 zmean=0"
b() { python3 -c "print(';'.join('%d,%d,0,64,16'%(i*(16+$2)+$2//2,i*(16+$2)+$2//2+16) for i in range($1)))"; }
./les $C nx=144 Lx=2.25 blocks="$(b 6 8)" out=r/c05; ./les $C nx=128 Lx=2 blocks="$(b 4 16)" out=r/c1; ./les $C nx=144 Lx=2.25 blocks="$(b 3 32)" out=r/c2
./les $C nx=160 Lx=2.5 blocks="$(b 2 64)" out=r/c4; ./les $C nx=144 Lx=2.25 blocks="$(b 1 128)" out=r/c8
python inles.py; python streetsout.py
# -> src/shared/blockles.js, town.js. The start files are made by mkstart.py from the last field of an open wind (save=...).
C="top=0 wall=2 nu=1e-6 sgs=3 match=2 inflow=1 zmean=0"
./les $C nx=192 ny=72 nz=72 Lx=2.6667 Ly=1 Lz=1 z0=1.7e-3 start=r/cube.start blocks="48,60,30,42,12" T=3.2 Tavg=2.2 dtp=0.002 probes="40,12,36;40,24,36;66,6,36;78,6,36;96,6,36;78,12,24" out=r/cube12
./les $C nx=240 ny=80 nz=120 Lx=3 Ly=1 Lz=1.5 z0=1e-3 start=r/tower.start blocks="60,70,55,65,40" T=2.2 Tavg=1.4 dtp=0.0005 probes="50,20,60;100,20,50;100,20,70;100,20,60;85,20,45;85,20,75;140,20,50;100,36,50;70,20,78" out=r/tower
./les $C nx=240 ny=64 nz=128 Lx=3.75 Ly=1 Lz=2 z0=1e-3 start=r/city.start blocks="$(cat town.blocks)" T=2.4 Tavg=1.6 dtp=0.002 probes="50,4,60;50,12,60;88,3,60;106,3,60;130,4,60;150,4,60;180,4,60;150,24,60" out=r/city
python cubeout.py; python towerout.py; python mkbles.py; python cityout.py; python mktown.py
```

## Standard errors

With `parts=n` the average is also written in n equal pieces (`out.p0.mean`, `out.p1.mean`, ...). `errors.py` computes standard errors from them and writes
`src/shared/simerr.js`. The runs below repeat some of those above, with other starts or for a longer time (about twenty hours on one core). The pages still
show the first runs, and the new ones are compared with them. `simerr.js` also holds ten points of the direct simulation of M. Lee and R. D. Moser at Re_tau = 180
(J. Fluid Mech. 774, 2015, 395-415), from the tables that belong to the paper.

```sh
./les nx=96 ny=80 nz=96 wall=0 sgs=0 stretch=1 beta=1.9 nu=0.0055556 T=28 Tavg=15 zmean=1 parts=15 out=r/dns
./les nx=144 ny=108 nz=144 wall=0 sgs=0 stretch=1 beta=1.9 nu=0.0055556 T=22 Tavg=12 zmean=1 parts=12 out=r/dnsfine
L="nx=64 ny=48 nz=48 wall=1 nu=0.000192 kap=0.384 B=4.27 T=290 Tavg=240 zmean=1 parts=80"
./les $L match=3 sgs=3 out=r/c3long; ./les $L match=1 sgs=0 out=r/c0long
./les nx=96 ny=64 nz=64 Lx=6 Ly=1 Lz=3 top=0 wall=2 nu=1e-6 sgs=3 match=3 T=130 Tavg=120 zmean=1 parts=60 z0=1e-4 out=r/abl4long
./les $S parts=12 synth=0 out=r/s0; ./les $S parts=12 synth=3 len=0.15 out=r/s3                                     # S, C, b: as above
./les $C parts=9 nx=128 Lx=2 blocks="$(b 4 16)" out=r/c1; ./les $C parts=9 nx=160 Lx=2.5 blocks="$(b 2 64)" out=r/c4
# fields of open wind, from which the start files are cut. The last two numbers are the corner (x, z) of the cut
O="nx=96 ny=64 nz=64 Lx=6 Ly=1 Lz=3 top=0 wall=2 nu=1e-6 sgs=3 match=3 T=10 Tavg=2 zmean=1"
./les $O z0=1.7e-3 save=r/w17.snap out=r/w17; ./les $O z0=1e-3 save=r/w10.snap out=r/w10
Q="192 72 72 2.6667 1 1"; python mkstart.py r/w17.snap 6 3 $Q r/cube1.start; python mkstart.py r/w17.snap 6 3 $Q r/cube2.start 3 1; python mkstart.py r/w17.snap 6 3 $Q r/cube3.start 1.5 2
python mkstart.py r/w10.snap 6 3 240 80 120 3 1 1.5 r/tower.start; python mkstart.py r/w10.snap 6 3 240 64 128 3.75 1 2 r/city.start
B="top=0 wall=2 nu=1e-6 sgs=3 match=2 inflow=1 zmean=0"
for i in 1 2 3; do ./les $B nx=192 ny=72 nz=72 Lx=2.6667 Ly=1 Lz=1 z0=1.7e-3 start=r/cube$i.start blocks="48,60,30,42,12" T=3.2 Tavg=2.2 parts=11 out=r/cube$i; done
./les $B nx=240 ny=80 nz=120 Lx=3 Ly=1 Lz=1.5 z0=1e-3 start=r/tower.start blocks="60,70,55,65,40" T=2.2 Tavg=1.4 parts=7 out=r/tower
./les $B nx=240 ny=64 nz=128 Lx=3.75 Ly=1 Lz=2 z0=1e-3 start=r/city.start blocks="$(cat town.blocks)" T=2.4 Tavg=1.6 parts=8 out=r/city
python hitseeds.py 11 16                                             # isotropic turbulence on 128^3 points from other random fields -> seeds.json
(cd ship && ./deck 12 0 40 170 a0n12)                                 # the ship, see tools/ship
python errors.py                                                     # -> src/shared/simerr.js
```

Pieces of one run show only what changes during this run. Slow streaks in the wind stay longer than our averages, so for the cube the scatter between runs
from other starts is larger than the pieces say (`near` and `cd` in `simerr.js`). A run whose start file is missing now stops.

`les.c` explains its keys at the top. `rd.py` reads its output.
