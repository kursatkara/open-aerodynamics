# Cells of notebooks/vortex-lattice-and-swept-wings.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# A vortex lattice code in 40 lines

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/vortex-lattice-and-swept-wings.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/finite-wing.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes describe the vortex lattice method step by step. Here we write it with NumPy arrays, test it, and use it for swept wings.

1. The code
2. Tests against results that are known
3. Sweep, load and center of lift
4. Mach number
5. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")

code(r"""
# !pip install -q "numpy==@numpy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. The code

**Intuition first.** Every panel has one unknown circulation and one condition: no flow through the surface at its control point. The matrix entry $(i,j)$ is the vertical velocity at point $i$ due to the horseshoe of panel $j$ with $\Gamma=1$.

All vortices of a flat wing lie in the plane $z=0$. For a piece from $\mathbf a$ to $\mathbf b$ in this plane only the vertical velocity remains. Lengths are in spans, $x$ is downstream.
""")

code(r'''
def piece(ax, ay, bx, by, px, py):
    """Vertical velocity of a straight vortex from a to b with unit circulation. All arrays broadcast."""
    x1, y1, x2, y2 = px - ax, py - ay, px - bx, py - by
    cross = x1 * y2 - y1 * x2
    r1, r2 = np.hypot(x1, y1), np.hypot(x2, y2)
    dot = (bx - ax) * (x1 / r1 - x2 / r2) + (by - ay) * (y1 / r1 - y2 / r2)
    safe = np.where(np.abs(cross) < 1e-13, np.inf, cross)
    return dot / (4 * np.pi * safe)


def vlm(AR, taper=1.0, sweep=0.0, nx=4, ny=24, alpha=None, inset=0.25):
    """Flat wing, sweep of the quarter-chord line in degrees. alpha(y, x/c): local angle in radians, default 1."""
    d = 1 / (ny + 2 * inset)                                 # even strips, a quarter strip left out at each tip
    Y = (np.arange(ny + 1) - ny / 2) * d
    chord = lambda y: 2 / (AR * (1 + taper)) * (1 - (1 - taper) * 2 * np.abs(y))
    X = lambda y, q: np.abs(y) * np.tan(np.radians(sweep)) + (q - 0.25) * chord(y)
    j, i = [v.ravel() for v in np.meshgrid(np.arange(ny), np.arange(nx), indexing="ij")]
    ya, yb, ym = Y[j], Y[j + 1], (Y[j] + Y[j + 1]) / 2
    xa, xb, xm = X(ya, (i + 0.25) / nx), X(yb, (i + 0.25) / nx), X(ym, (i + 0.75) / nx)
    P, Q, far = xm[:, None], ym[:, None], 1e4
    M = piece(far, ya, xa, ya, P, Q) + piece(xa, ya, xb, yb, P, Q) + piece(xb, yb, far, yb, P, Q)
    a = np.ones_like(ym) if alpha is None else alpha(ym, (i + 0.75) / nx)
    G = np.linalg.solve(M, -a)
    load = G.reshape(ny, nx).sum(1)                          # Gamma of each strip
    y = (Y[1:] + Y[:-1]) / 2
    CL = 2 * AR * load.sum() * d
    shed = np.diff(np.concatenate(([0], load, [0])))
    down = (shed / (2 * np.pi * (y[:, None] - Y))).sum(1)    # wake plane
    CDi = AR * (load * down).sum() * d
    x_lift = (G * (xa + xb) / 2).sum() / G.sum()
    return dict(CL=CL, CDi=CDi, e=CL**2 / (np.pi * AR * CDi), y=y, load=load, cl=2 * load / chord(y), x=x_lift, G=G)
''')

md(r"""
## 2. Tests

A code is only useful after tests. The first is one horseshoe with a formula, the second a published example ($A\!R=5$, $45^\circ$ sweep, no taper, $1\times4$ panels per half-wing: slope 3.443 per radian). The published lattice reaches to the tips, so this test sets `inset=0`. The inset makes the results converge faster. The third test is convergence.
""")

code(r'''
published = 3.443
ours = vlm(5, sweep=45, nx=1, ny=8, inset=0)["CL"]
print(f"swept wing, 1 x 8 panels: {ours:.3f}, published lattice {published}")
assert abs(ours - published) < 0.005
print("\nrectangular wing, AR = 6")
for nx, ny in ((1, 8), (2, 16), (4, 32), (8, 64)):
    r = vlm(6, nx=nx, ny=ny)
    print(f"  {nx} x {ny:2d}: slope {r['CL']:.4f}, e = {r['e']:.4f}")
assert abs(vlm(6, nx=4, ny=32)["CL"] - vlm(6, nx=8, ny=64)["CL"]) < 0.02

# very slender wing: slope pi AR / 2
slender = vlm(0.1, taper=1e-3, sweep=np.degrees(np.arctan(3 / 0.1)), nx=8, ny=16)["CL"]
print(f"\ndelta wing with AR = 0.1: {slender:.4f}, slender-wing theory {np.pi*0.1/2:.4f}")
assert abs(slender / (np.pi * 0.05) - 1) < 0.05
''')

md(r"""
## 3. Sweep

We compare three wings with the same planform except the sweep, at the same $C_L=0.5$.
""")

code(r'''
fig, ax = plt.subplots(1, 2, figsize=(10, 4))
c4 = lambda y, AR=8, t=0.4: 2 / (AR * (1 + t)) * (1 - (1 - t) * 2 * np.abs(y))
for L, c in ((-25, BLUE), (0, GRAY), (35, ORANGE)):
    r = vlm(8, 0.4, L, nx=4, ny=40)
    k = 0.5 / r["CL"]
    ax[0].plot(2 * r["y"], r["cl"] * k, color=c, lw=2.4, label=f"sweep {L}°")
    ax[1].plot(2 * r["y"], r["load"] * k * 2 * 8, color=c, lw=2.4)
    print(f"sweep {L:4d}: slope {r['CL']:.3f}, e = {r['e']:.3f}, angle of attack {np.degrees(k):.2f} deg, largest c_l at 2y/b = {abs(2*r['y'][np.argmax(r['cl'])]):.2f}")
ax[0].set(xlabel="2y/b", ylabel=r"section $c_l$", xlim=(0, 1)); ax[0].legend()
ax[1].set(xlabel="2y/b", ylabel=r"load, $c\,c_l$ over mean chord", xlim=(0, 1)); plt.tight_layout(); plt.show()
''')

md(r"""
**Twist for a swept wing.** The local angle is an input, so the twist that gives a nearly elliptic load is a least-squares problem. The unknowns are the mean angle and a twist with three terms along the span. All solutions are sums of basic solutions.
""")

code(r'''
from numpy.polynomial import polynomial as poly
powers = (0, 1, 2, 3)
sols = [vlm(8, 0.4, 35, ny=40, alpha=lambda y, x, p=p: np.abs(2 * y) ** p) for p in powers]
y = sols[0]["y"]
goal = 0.5 * 2 / (np.pi * 8) * np.sqrt(1 - 4 * y**2)          # elliptic Gamma/(b V) with CL = 0.5
B = np.array([s["load"] for s in sols]).T
q, *_ = np.linalg.lstsq(B, goal, rcond=None)
load = B @ q
s = np.linspace(0, 1, 6)
print("twist in degrees at 2y/b =", s, ":", np.round(np.degrees(poly.polyval(s, q)), 2))
final = vlm(8, 0.4, 35, ny=40, alpha=lambda y, x: poly.polyval(np.abs(2 * y), q))
print(f"CL = {final['CL']:.4f}, e = {final['e']:.4f}")
assert final["e"] > 0.99
''')

md(r"""
The tips need a smaller angle than the root: **washout**. It also moves the first stall inward.

## 4. Mach number

The rule of Prandtl and Glauert for wings: compute an equivalent wing with $A\!R'=\beta A\!R$ and $\tan\Lambda'=\tan\Lambda/\beta$, and divide its slope by $\beta$.
""")

code(r'''
M = np.linspace(0, 0.8, 17)
def slope(M, AR=9, t=0.3, L=28):
    b = np.sqrt(1 - M**2)
    return vlm(AR * b, t, np.degrees(np.arctan(np.tan(np.radians(L)) / b)), nx=3, ny=30)["CL"] / b
wing = [slope(m) for m in M]
plt.plot(M, 2 * np.pi / np.sqrt(1 - M**2), color=GRAY, ls="--", lw=2, label=r"airfoil, $2\pi/\beta$")
plt.plot(M, wing, color=ORANGE, lw=2.5, label="wing, AR 9, sweep 28°")
plt.xlabel("Mach number"); plt.ylabel("lift slope, per radian"); plt.legend(); plt.show()
print(f"increase from Mach 0 to 0.8: wing {100*(wing[-1]/wing[0]-1):.0f}%, airfoil {100*(1/0.6-1):.0f}%")
''')

md(r"""
## 5. Exercises

**1.** Find the taper with the largest $e$ for a sweep of $35^\circ$ and $A\!R=8$, without twist. Compare it with the straight wing.

**2.** Deflect a flap: give the panels behind 75% of the chord and between $2y/b=0.1$ and $0.6$ a larger angle. How much does $C_L$ rise at a constant angle of attack?

**3.** *Graduate.* Compute the induced drag from the forces on the bound vortices, $\rho\,\mathbf V\times\boldsymbol\Gamma$, and compare with the wake plane while the lattice gets finer.

**4.** *Graduate.* Measure the time for the matrix and for its solution with 500, 1000, 2000 and 4000 panels. Which part grows as $N^2$ and which as $N^3$?
""")
