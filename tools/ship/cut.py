#!/usr/bin/env python3
"""Cuts one level plane out of the record of deck.c for the notebook "Bring Your Own Snapshots".

    python3 cut.py a0n12 ../../notebooks/data/ship-wake.npz

q: velocity (u, v, w) / U as whole numbers times step, for (time, y, x); x, y, z in hangar heights H from the hangar door; dt in H/U.
The points in x are not evenly spaced: deck.c keeps every second cell and stores two neighbors in turn."""
import re
import sys
import numpy as np

name, out = sys.argv[1:3]
text, STEP, HEIGHT = open(name + ".txt").read(), 0.005, 1.25
nx, ny, nz, every = map(int, re.search(r"ts (\d+) (\d+) (\d+) every\s*(\d+)", text).groups())
number = lambda key: float(re.search(rf"\b{key} (-?[\d.]+)", text)[1])
N, U = number("N"), number("U")
raw = np.memmap(name + ".ts", "<i2", mode="r")
raw = raw[:len(raw) // (nx * ny * nz * 3) * (nx * ny * nz * 3)].reshape(-1, nz, ny, nx, 3)          # velocities times 8000
i = np.arange(nx)
x, y, z = number("tsx0") - 0.5 / N + (2 * i + (i % 2 == 0)) / N, number("y0") + 2 * np.arange(ny) / N, number("tsz0") - 0.5 / N + 2 * np.arange(nz) / N
k = int(np.argmin(abs(z - HEIGHT)))
np.savez_compressed(out, q=np.round(np.asarray(raw[:, k], "f4") / 8000 / STEP).astype("i2"), step=STEP,
                    x=np.round(x, 4), y=np.round(y, 4), z=round(float(z[k]), 4), dt=round(every * U / N, 6))
