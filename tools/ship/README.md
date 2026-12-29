# Simulations behind the sections on ship airwakes

Run in an empty folder. One workstation with four cores is enough: each run with 12 cells per hangar height takes 15 to 30 minutes and 1.1 GB of memory, the one with 16
cells about an hour. Needs gcc and Python with numpy and scipy.

```sh
gcc -O3 -march=native -ffast-math -fopenmp deck.c -o deck -lm
# cells per hangar height, wind angle in degrees, start and end of the average in H/U, name, turbulence of the wind (rms / U)
./deck 12 0 40 170 a0n12;  ./deck 12 30 40 170 a30n12;  ./deck 12 45 40 170 a45n12
./deck 12 0 40 170 t0n12 0.1;  ./deck 16 0 40 160 a0n16
# all results and the laminar flow over a step (step.py) -> src/shared/ship.js
python3 tojs.py . a0=a0n12 a30=a30n12 a45=a45n12 t0=t0n12 b0=a0n16
```

- `deck.c`: large-eddy simulation of the flow over a simple ship. Lattice Boltzmann method, 19 velocities, recursive regularized collision, Smagorinsky model with
  0.12, Reynolds number 10 000 with the hangar height. Wind from starboard for angles above zero. The flow is started at once and the first 40 H/U are left out.
- `step.py`: steady laminar flow over a backward-facing step, stream function and vorticity, second order, Newton's method.
- `cut.py`: writes one level plane of the first run, 642 snapshots, to `notebooks/data/ship-wake.npz` for the notebook "Bring Your Own Snapshots":
  `python3 cut.py a0n12 ship-wake.npz`. It is a coarse simulation and no measurement.
- `ship.template.js`: the functions of `ship.js`. After a change to them alone the data need not be computed again.
