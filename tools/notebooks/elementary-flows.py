# Cells of notebooks/elementary-flows.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Superposition of elementary flows in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/elementary-flows.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/potential-flow-builder.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes add simple flows by hand. Here we add as many as we want, and let a linear system find their strengths.

1. A library of elementary flows, tested by differences
2. Half-body and Rankine oval from the velocity field
3. A body of a prescribed shape from sources on its axis
4. The source panel method for any closed body
5. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")

code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. A library of elementary flows

**Intuition first.** The equations are linear, so velocities add. Every flow below is a function that returns $(u,v)$. A flow is a list of such functions.

For each flow we test two properties by central differences: $\nabla\cdot\mathbf V=0$ (mass is conserved) and $\omega_z=0$ (no rotation).
""")

code(r'''
def uniform(V, alpha=0.0):
    return lambda x, y: (V * np.cos(alpha) + 0 * x, V * np.sin(alpha) + 0 * x)


def source(L, x0=0.0, y0=0.0):
    def vel(x, y):
        dx, dy = x - x0, y - y0
        k = L / (2 * np.pi * (dx**2 + dy**2))
        return k * dx, k * dy
    return vel


def vortex(G, x0=0.0, y0=0.0):
    """Clockwise for G > 0."""
    def vel(x, y):
        dx, dy = x - x0, y - y0
        k = G / (2 * np.pi * (dx**2 + dy**2))
        return k * dy, -k * dx
    return vel


def doublet(K, x0=0.0, y0=0.0):
    def vel(x, y):
        dx, dy = x - x0, y - y0
        r2 = dx**2 + dy**2
        return -K / (2 * np.pi) * (dx**2 - dy**2) / r2**2, -K / (2 * np.pi) * 2 * dx * dy / r2**2
    return vel


def total(flows):
    return lambda x, y: tuple(sum(c) for c in zip(*(f(x, y) for f in flows)))


h, rng = 1e-4, np.random.default_rng(1)
px, py = rng.uniform(0.5, 2, 5), rng.uniform(0.5, 2, 5)
for name, f in (("source", source(3.0)), ("vortex", vortex(3.0)), ("doublet", doublet(3.0))):
    div = (f(px + h, py)[0] - f(px - h, py)[0] + f(px, py + h)[1] - f(px, py - h)[1]) / (2 * h)
    rot = (f(px + h, py)[1] - f(px - h, py)[1] - f(px, py + h)[0] + f(px, py - h)[0]) / (2 * h)
    print(f"{name:8s} largest divergence {abs(div).max():.1e}   largest vorticity {abs(rot).max():.1e}")
    assert abs(div).max() < 1e-6 and abs(rot).max() < 1e-6
''')

md(r"""
## 2. Half-body and Rankine oval

A source in a stream makes a half-body whose width tends to $\Lambda/V_\infty$. A source and a sink of equal strength make a closed body, the Rankine oval. We find the front stagnation point with a root search and compare it with the formula

$$x_s=\tfrac12\left(L-\sqrt{L^2+\frac{2\Lambda L}{\pi V_\infty}}\right),$$

for a source at the origin and a sink at $x=L$.
""")

code(r'''
from scipy.optimize import brentq

V, Lam, L = 10.0, 12.0, 1.5
half = total([uniform(V), source(Lam)])
oval = total([uniform(V), source(Lam), source(-Lam, L)])

xs_half = brentq(lambda x: half(x, 0.0)[0], -5, -1e-3)
xs_oval = brentq(lambda x: oval(x, 0.0)[0], -5, -1e-3)
print(f"half-body: {xs_half:.4f} m, formula {-Lam/(2*np.pi*V):.4f} m")
print(f"oval:      {xs_oval:.4f} m, formula {(L - np.sqrt(L**2 + 2*Lam*L/(np.pi*V)))/2:.4f} m")

x, y = np.meshgrid(np.linspace(-1.5, 3, 300), np.linspace(-1.5, 1.5, 200))
fig, axes = plt.subplots(1, 2, figsize=(11, 3.8))
for ax, flow, name in zip(axes, (half, oval), ("half-body", "Rankine oval")):
    u, v = flow(x, y)
    cp = 1 - (u**2 + v**2) / V**2
    m = ax.pcolormesh(x, y, np.clip(cp, -1, 1), cmap="RdBu_r", vmin=-1, vmax=1, shading="auto")
    ax.streamplot(x, y, u, v, color="k", linewidth=0.6, density=1.1, arrowsize=0.7)
    ax.set(title=name, xlabel="x, m", ylabel="y, m", aspect="equal")
fig.colorbar(m, ax=axes, label="$C_p$")
plt.show()
''')

md(r"""
## 3. A prescribed shape from sources on the axis

Now the inverse question: which sources make a given body? Put $N$ segments of sources on the axis, and ask that the stream function be zero on the contour. We use more points than segments and solve by least squares. One more equation closes the body: the sum of all strengths is zero.

**Where it fails.** The sources must reach just to the focal points of the ellipse. For other shapes we do not know this point. And the condition number grows quickly with the number of segments: sources on the axis are far from the surface, and there their differences are hard to see.
""")

code(r'''
def psi_segment(x, y, a, b, n=200):
    """Stream function of a source segment from a to b on the axis, total strength 1."""
    x0 = a + (b - a) * (np.arange(n) + 0.5) / n
    return (np.arctan2(y, x - x0) / (2 * np.pi)).mean()


tc = 0.24
shape = lambda x: tc / 2 * np.sqrt(np.clip(1 - (2 * x - 1) ** 2, 0, None))  # ellipse with the chord 1

def axis_sources(N):
    f = np.sqrt(0.5**2 - (tc / 2) ** 2)                                     # half-distance of the focal points
    s = 0.5 - f * np.cos(np.linspace(0, np.pi, N + 1))                      # short segments near the ends
    xc = 0.5 - 0.5 * np.cos(np.pi * (np.arange(4 * N) + 0.5) / (4 * N))     # four points per segment, least squares
    A = np.array([[psi_segment(xi, shape(xi), a, b) for a, b in zip(s, s[1:])] for xi in xc])
    M, rhs = np.vstack([A, np.ones(N)]), np.append(-shape(xc), 0.0)
    return s, np.linalg.lstsq(M, rhs, rcond=None)[0], np.linalg.cond(M)

for N in (4, 8, 16, 24):
    s, q, cond = axis_sources(N)
    h = 1e-4
    top = lambda y: y + sum(qi * psi_segment(0.5, y, a, b) for qi, a, b in zip(q, s, s[1:]))
    um = (top(tc / 2 + h) - top(tc / 2 - h)) / (2 * h)
    print(f"N = {N:2d}  speed at the thickest point {um:.4f} V (exact {1+tc:.4f})  condition number {cond:.1e}  largest strength {abs(q).max():.3f}")
''')

md(r"""
## 4. The source panel method

Sources on the axis work only for slender bodies. Put them on the **surface** instead: $N$ straight panels with constant strengths $\sigma_j$. At the middle of each panel the normal velocity must vanish:

$$\frac{\sigma_i}{2}+\sum_{j\ne i}\frac{\sigma_j}{2\pi}\int_j\frac{\partial}{\partial n_i}\ln r_{ij}\,ds_j=-\mathbf V_\infty\cdot\mathbf n_i.$$

The term $\sigma_i/2$ is the panel's own effect: half of its flow leaves on each side. It makes the matrix well conditioned, in contrast to the last part.
""")

code(r'''
def panel_velocity(xa, ya, xb, yb, x, y):
    """Velocity of a straight source panel of strength 1 per length at the points (x, y)."""
    S = np.hypot(xb - xa, yb - ya)
    tx, ty = (xb - xa) / S, (yb - ya) / S
    X, Y = (x - xa) * tx + (y - ya) * ty, -(x - xa) * ty + (y - ya) * tx
    U = np.log((X**2 + Y**2) / ((X - S) ** 2 + Y**2)) / (4 * np.pi)
    W = (np.arctan2(Y, X - S) - np.arctan2(Y, X)) / (2 * np.pi)
    return U * tx - W * ty, U * ty + W * tx


def source_panels(X, Y, alpha=0.0):
    """Closed contour, counterclockwise, last point = first point. Returns middle points, strengths and Cp."""
    xa, ya, xb, yb = X[:-1], Y[:-1], X[1:], Y[1:]
    S = np.hypot(xb - xa, yb - ya)
    tx, ty = (xb - xa) / S, (yb - ya) / S
    nx, ny = ty, -tx                                   # outward normal
    xm, ym = (xa + xb) / 2, (ya + yb) / 2
    n = len(S)
    U, W = np.empty((n, n)), np.empty((n, n))
    for j in range(n):
        U[:, j], W[:, j] = panel_velocity(xa[j], ya[j], xb[j], yb[j], xm, ym)
        U[j, j], W[j, j] = nx[j] / 2, ny[j] / 2        # own effect on the outer side
    A = U * nx[:, None] + W * ny[:, None]
    sig = np.linalg.solve(A, -(np.cos(alpha) * nx + np.sin(alpha) * ny))
    vt = (np.cos(alpha) + U @ sig) * tx + (np.sin(alpha) + W @ sig) * ty
    return xm, ym, sig, S, 1 - vt**2, np.linalg.cond(A)


def ellipse(n, tc):
    t = np.linspace(0, 2 * np.pi, n + 1)
    return 0.5 + 0.5 * np.cos(t), 0.5 * tc * np.sin(t)


print(" n   mean error of Cp  sum of sigma*S   condition number")
for n in (10, 20, 40, 80, 160):
    xm, ym, sig, S, cp, cond = source_panels(*ellipse(n, 0.24))
    t = np.arctan2(ym / 0.12, (xm - 0.5) / 0.5)
    exact = 1 - 1.24**2 * np.sin(t) ** 2 / (np.sin(t) ** 2 + 0.24**2 * np.cos(t) ** 2)
    print(f"{n:4d}   {abs(cp - exact).mean():.5f}       {np.sum(sig*S):+.1e}        {cond:.1f}")
assert abs(np.sum(sig * S)) < 1e-3 and abs(cp - exact).mean() < 0.01

fig, ax = plt.subplots(figsize=(6.5, 3.6))
o = np.argsort(xm)
ax.plot(xm[o], exact[o], "k-", lw=1.2, label="exact")
xm, ym, *_, cp, _ = source_panels(*ellipse(40, 0.24))
ax.plot(xm, cp, "o", ms=4, color=ORANGE, label="40 source panels")
ax.invert_yaxis(); ax.set(xlabel="x/c", ylabel="$C_p$"); ax.legend(); plt.show()
''')

md(r"""
Sources alone give no lift: the circulation around the body is zero. For lift a vortex strength has to be added, and one more condition. The section on panel methods does this.

## 5. Exercises

1. Replace the ellipse by a square with rounded corners. Where are most panels needed?
2. Place a source at a height $h$ above a wall with its image. Compute the force on the wall from the pressure and compare it with $\rho\Lambda^2/(4\pi h)$.
3. *Graduate.* Plot the error of part 4 against $n$ on logarithmic axes. What is the order of the method? What happens for $t/c=0.02$?
4. *Graduate.* Write part 3 for a body of revolution, with point sources of strength $\Lambda_3$ and the stream function of Stokes.
""")
