md(r"""
# Compressibility corrections and transonic flow in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/transonic-flow.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/compressibility-corrections.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Correction rules and the critical Mach number
2. Airfoils of the NACA four-digit series
3. A solver for transonic flow (Murman and Cole)
4. Where does the drag come from?
5. Similarity and the drag rise
6. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.linalg import solve_banded
from scipy.optimize import brentq
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#b3261e", "#2e6f57", "#7d8894"
G = 1.4
""")

md(r"""
## 1. Correction rules and the critical Mach number

The critical Mach number is where the corrected lowest pressure meets

$$C_{p,cr}=\frac2{\gamma M_\infty^2}\left[\left(\frac{2+(\gamma-1)M_\infty^2}{\gamma+1}\right)^{\gamma/(\gamma-1)}-1\right]$$
""")
code(r'''
def prandtl_glauert(cp0, M):
    return cp0 / np.sqrt(1 - M**2)


def karman_tsien(cp0, M):
    b = np.sqrt(1 - M**2)
    return cp0 / (b + M**2 / (1 + b) * cp0 / 2)


def laitone(cp0, M):
    b = np.sqrt(1 - M**2)
    return cp0 / (b + M**2 * (1 + 0.2 * M**2) / (2 * b) * cp0)


def cp_critical(M):
    return (((2 + (G - 1) * M**2) / (G + 1)) ** (G / (G - 1)) - 1) * 2 / (G * M**2)


def critical_mach(cp0, rule):
    """First crossing of the corrected pressure and the critical one."""
    M = np.linspace(0.05, 0.999, 4000)
    above = rule(cp0, M) > cp_critical(M)
    i = np.argmin(above)                                             # first point that is no longer subsonic
    return brentq(lambda m: rule(cp0, m) - cp_critical(m), M[i - 1], M[i])


for cp0 in (-0.3, -0.8, -1.5):
    print(f"Cp0 = {cp0}: " + ", ".join(f"{r.__name__} {critical_mach(cp0, r):.3f}" for r in (prandtl_glauert, karman_tsien, laitone)))
''')

md(r"""
## 2. Airfoils of the NACA four-digit series

At zero lift a symmetric airfoil needs only sources on its surface. A small panel method gives the lowest $C_{p,0}$.
""")
code(r'''
def lowest_cp(t, n=160):
    """Lowest incompressible Cp of a symmetric NACA airfoil at zero angle, from constant source panels."""
    x = (1 + np.cos(2 * np.pi * np.arange(n + 1) / n)) / 2
    y = 5 * t * (0.2969 * np.sqrt(x) - 0.126 * x - 0.3516 * x**2 + 0.2843 * x**3 - 0.1036 * x**4)
    y[: n // 2 + 1] *= -1                                            # from the trailing edge along the lower side, clockwise
    dx, dy = np.diff(x), np.diff(y)
    s = np.hypot(dx, dy)
    c, e, xm, ym = dx / s, dy / s, (x[1:] + x[:-1]) / 2, (y[1:] + y[:-1]) / 2
    X = (xm[:, None] - x[:-1]) * c + (ym[:, None] - y[:-1]) * e
    Y = -(xm[:, None] - x[:-1]) * e + (ym[:, None] - y[:-1]) * c
    u = np.log((X**2 + Y**2) / ((X - s) ** 2 + Y**2)) / (4 * np.pi)
    w = (np.arctan2(Y, X - s) - np.arctan2(Y, X)) / (2 * np.pi)
    np.fill_diagonal(u, 0)
    np.fill_diagonal(w, 0.5)
    U, V = u * c - w * e, u * e + w * c
    q = np.linalg.solve(-U * e[:, None] + V * c[:, None], e)
    return np.min(1 - ((1 + U @ q) * c + (V @ q) * e) ** 2)


t = np.linspace(0.04, 0.20, 9)
cp0 = [lowest_cp(ti) for ti in t]
fig, ax = plt.subplots()
for rule, c in ((prandtl_glauert, BLUE), (karman_tsien, ORANGE), (laitone, GREEN)):
    ax.plot(100 * t, [critical_mach(ci, rule) for ci in cp0], "o-", color=c, ms=4, label=rule.__name__.replace("_", "–").title())
ax.set(xlabel="thickness, % of chord", ylabel="critical Mach number", title="Symmetric NACA airfoils at zero lift")
ax.legend()
plt.show()
print(f"NACA 0012: lowest Cp0 = {lowest_cp(0.12):.3f}")
''')

md(r"""
## 3. A solver for transonic flow

The transonic small disturbance equation, in the form that conserves mass:

$$\frac{\partial}{\partial x}\left[(1-M_\infty^2)\,u-\tfrac12(\gamma+1)M_\infty^2\,u^2\right]+\frac{\partial v}{\partial y}=0,\qquad u=\phi_x,\;v=\phi_y$$

On the surface $v=dy_t/dx$, and $C_p=-2u$. We solve column by column in the direction of the flow. The rule of Murman and Cole:

- **subsonic point:** centered differences,
- **supersonic point:** differences taken one column upstream,
- **shock point** (supersonic behind, subsonic here): both together, so that nothing is lost.
""")
code(r'''
def grid(cells, far=8.0):
    h = 1 / cells
    x = list(-0.1 + h * np.arange(round(1.3 * cells) + 1))
    s = h
    while x[0] > -far:
        s *= 1.22; x.insert(0, x[0] - s)
    s = h
    while x[-1] < 1 + far:
        s *= 1.22; x.append(x[-1] + s)
    y, s = [0.0], 1.2 * h
    while y[-1] < 5 * far:
        y.append(y[-1] + s); s *= 1.13
    return np.array(x), np.array(y)


def transonic(M, half_thickness, cells=50, tol=2e-6, max_sweeps=4000):
    """half_thickness(x) of a symmetric section at zero angle. Returns x, y, u and the wave drag coefficient."""
    x, y = grid(cells)
    nx, ny = len(x), len(y)
    A, B = 1 - M**2, (G + 1) * M**2
    xm = (x[1:] + x[:-1]) / 2
    yt = np.where((xm > 0) & (xm < 1), half_thickness(np.clip(xm, 0, 1)), 0)
    slope = np.r_[0, np.diff(yt) / np.diff(xm), 0]
    a, b = np.diff(y)[:-1], np.diff(y)[1:]
    dn, up = np.r_[0, 2 / a / (a + b)], np.r_[2 / y[1] ** 2, 2 / b / (a + b)]
    phi = np.zeros((nx, ny))
    band = np.zeros((3, ny - 1))
    band[0, 1:], band[2, :-1] = up[:-1], dn[1:]
    for sweep in range(max_sweeps):
        largest, step = 0.0, np.zeros(ny - 1)
        for i in range(2, nx - 1):
            h0, h1, h2 = x[i - 1] - x[i - 2], x[i] - x[i - 1], x[i + 1] - x[i]
            q, l, ll, r = phi[i, :-1], phi[i - 1, :-1], phi[i - 2, :-1], phi[i + 1, :-1]
            here = A - B * ((r - q) / h2 + (q - l) / h1) / 2          # local 1 - M^2 at this column
            before = A - B * ((q - l) / h1 + (l - ll) / h0) / 2       # and one column upstream
            e, s = np.maximum(here, 0) / ((h1 + h2) / 2), np.minimum(before, 0) / ((h0 + h1) / 2)
            damp = np.where((here < 0) | (before < 0), 0.3 * np.abs(np.where(before < 0, before, here)) / h1**2, 0)
            band[1] = -(up + dn) - e * (1 / h1 + 1 / h2) + s / h1 - damp
            rhs = -e * (l / h1 + r / h2) + s * (l / h1 + (l - ll) / h0) - damp * (q + step)
            rhs[0] += 2 / y[1] * slope[i]
            new = solve_banded((1, 1), band, rhs)
            relax = np.where(A - B * (r - l) / (h1 + h2) > 0, 1.7, 1.0)
            step = relax * (new - q)
            phi[i, :-1] += step
            largest = max(largest, np.abs(step).max())
        if largest < tol:
            break
    u = np.zeros_like(phi)
    u[1:-1] = (phi[2:] - phi[:-2]) / (x[2:] - x[:-2])[:, None]
    cd = np.sum(2 * -2 * u[1:-1, 0] * slope[1:-1] * (x[2:] - x[:-2]) / 2)
    return x, y, u, cd, sweep + 1


arcs = lambda t: (lambda x: 2 * t * x * (1 - x))
fig, ax = plt.subplots()
for M, c in [(0.80, BLUE), (0.87, ORANGE), (0.90, GREEN)]:
    x, y, u, cd, sweeps = transonic(M, arcs(0.06))
    on = (x > 0.015) & (x < 0.985)
    ax.plot(x[on], -2 * u[on, 0], color=c, label=f"Mach {M:.2f}, wave drag {max(cd, 0):.4f}")
    ax.axhline(-2 * (1 - M**2) / (G + 1) / M**2, color=c, ls=":", lw=1)
    print(f"M = {M:.2f}: {sweeps} sweeps, lowest Cp {-2 * u[:, 0].max():.3f}, Prandtl-Glauert {-8 * 0.06 / np.pi / np.sqrt(1 - M**2):.3f}")
ax.invert_yaxis()
ax.set(xlabel="x/c", ylabel="$C_p$", title="Two arcs, 6% thick. Dotted: speed of sound")
ax.legend(fontsize=10)
plt.show()
''')

md(r"""
## 4. Where does the drag come from?

Multiply the equation by $u$ and integrate over the whole flow. Everything cancels except the shocks, and

$$c_{d,w}=\frac{(\gamma+1)M_\infty^2}3\int_0^{\infty}[\Delta u]^3\,dy$$

for both sides together, where $\Delta u$ is the jump across the shock. The drag from the surface pressure must agree.
""")
code(r'''
M = 0.89
x, y, u, cd, _ = transonic(M, arcs(0.06), cells=50)
star = (1 - M**2) / ((G + 1) * M**2)
total = 0.0
for j in range(len(y) - 1):
    if u[:, j].max() <= star:
        break
    i = u[:, j].argmax()
    jump = u[i, j] - u[i:i + 6, j].min()
    total += jump**3 * ((y[j + 1] - y[j - 1]) / 2 if j else y[1] / 2)
print(f"from the surface pressure: {cd:.4f}")
print(f"from the shock:            {(G + 1) * M**2 / 3 * total:.4f}")
''')
md(r"""
The two agree within the smearing of the shock over a few cells. There is no friction in this flow. All of the drag is lost in the shock.
""")

md(r"""
## 5. Similarity and the drag rise

Sections of one family with the same

$$\mathcal K=\frac{1-M_\infty^2}{[(\gamma+1)M_\infty^2\tau]^{2/3}}$$

have the same scaled drag. So the drag of all thicknesses should fall on one curve.
""")
code(r'''
fig, axes = plt.subplots(1, 2, figsize=(10, 4))
for tau, Ms, c in [(0.06, np.arange(0.84, 0.901, 0.015), ORANGE), (0.09, np.arange(0.80, 0.871, 0.0175), BLUE), (0.12, np.arange(0.77, 0.841, 0.0175), RED)]:
    cd = np.array([transonic(M, arcs(tau), cells=40, tol=1e-5)[3] for M in Ms])
    K = (1 - Ms**2) / ((G + 1) * Ms**2 * tau) ** (2 / 3)
    axes[0].plot(Ms, cd, "o-", color=c, ms=4, label=f"{tau:.0%}")
    axes[1].plot(K, cd * ((G + 1) * Ms**2) ** (1 / 3) / tau ** (5 / 3), "o-", color=c, ms=4)
axes[0].set(xlabel="$M_\\infty$", ylabel="wave drag coefficient")
axes[1].set(xlabel="$\\mathcal{K}$", ylabel="scaled wave drag")
axes[0].legend()
plt.tight_layout()
plt.show()
''')

md(r"""
## 6. Exercises

1. **Grid.** Repeat the case Mach 0.87 with 25, 50 and 100 cells per chord. What changes, the place of the shock or its thickness?
2. **Wrong differences.** Use centered differences everywhere (set `s` to zero and `e` to the full factor). What happens at Mach 0.87? Why?
3. **Another section.** Give the solver a section with its thickest point at 40% and one with it at 60% of the chord. Which one has less wave drag at Mach 0.88?
4. **Graduate.** Find the free-stream Mach number at which $dc_d/dM_\infty=0.1$ for 6, 9 and 12% and compare it with the critical Mach number from section 1, using $C_{p,0}=-8\tau/\pi$. How large is the distance in terms of $\mathcal K$?

Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
