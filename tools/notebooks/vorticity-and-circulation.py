# Cells of notebooks/vorticity-and-circulation.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Vorticity and circulation in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/vorticity-and-circulation.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/potential-flow-builder.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes define vorticity and circulation and follow vortices through the air. Here we compute them from velocity data.

1. Vorticity on a grid, and Stokes' theorem as a check
2. A vortex with a core: pressure in the center
3. Vortices that move each other
4. The $Q$ criterion, and why a coarse grid hides vortices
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
from scipy.integrate import solve_ivp, quad

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. Vorticity on a grid

**Intuition first.** Vorticity is the turning of a small element. On a grid we get it from differences of the velocity between neighbors. Circulation is the sum of the velocity around a curve. Stokes' theorem says that the two must agree, so we can test one with the other.

The sign convention is the one of the notes: $\Gamma$ is positive clockwise, $\omega_z$ is positive counterclockwise.
""")

code(r'''
def lamb(x, y, G, rc, x0=0.0, y0=0.0):
    """Velocity of a clockwise vortex with a viscous core. rc is the radius of the largest speed."""
    dx, dy = x - x0, y - y0
    r2 = dx**2 + dy**2 + 1e-30
    k = G / (2 * np.pi * r2) * -np.expm1(-1.2564312 * r2 / rc**2)
    return k * dy, -k * dx


x = np.linspace(-3, 3, 241)
X, Y = np.meshgrid(x, x, indexing="ij")
u1, v1 = lamb(X, Y, 10.0, 0.5, -1.0, 0.0)
u2, v2 = lamb(X, Y, -6.0, 0.4, 1.2, 0.5)
u, v, h = u1 + u2, v1 + v2, x[1] - x[0]
omega = np.gradient(v, h, axis=0) - np.gradient(u, h, axis=1)


def circulation(vel, xa, xb, ya, yb, n=2000):
    """Clockwise circulation around a rectangle, from the velocity on its sides (midpoint rule)."""
    t = (np.arange(n) + 0.5) / n
    xs, ys = xa + (xb - xa) * t, ya + (yb - ya) * t
    top, bottom = vel(xs, np.full(n, yb))[0].mean() * (xb - xa), vel(xs, np.full(n, ya))[0].mean() * (xb - xa)
    left, right = vel(np.full(n, xa), ys)[1].mean() * (yb - ya), vel(np.full(n, xb), ys)[1].mean() * (yb - ya)
    return top - bottom + left - right


both = lambda a, b: tuple(p + q for p, q in zip(lamb(a, b, 10.0, 0.5, -1.0, 0.0), lamb(a, b, -6.0, 0.4, 1.2, 0.5)))
for name, box in (("around the first vortex", (-2.5, 0, -1.5, 1.5)), ("around both", (-2.5, 2.5, -2, 2)), ("beside them", (-1, 1, 1.8, 2.8))):
    a, b, c, d = box
    inside = (X >= a) & (X <= b) & (Y >= c) & (Y <= d)
    print(f"{name:25s} line integral {circulation(both, *box):7.3f}   area integral {-omega[inside].sum()*h*h:7.3f}")

fig, ax = plt.subplots(figsize=(6, 5))
m = ax.pcolormesh(X, Y, omega, cmap="RdBu_r", vmin=-15, vmax=15, shading="auto")
ax.streamplot(x, x, u.T, v.T, color="k", linewidth=0.5, density=1.1, arrowsize=0.7)
fig.colorbar(m, label=r"$\omega_z$, 1/s"); ax.set(aspect="equal", xlabel="x, m", ylabel="y, m")
plt.show()
''')

md(r"""
## 2. The pressure in a vortex

Along a radius $dp/dr=\rho V_\theta^2/r$. For the viscous core the notes state a pressure drop of $1.70\,\rho V_{\max}^2$, and for the Rankine vortex $1.00\,\rho V_c^2$. Two integrals confirm it.
""")

code(r'''
s = 1.2564312
speed = lambda r: -np.expm1(-s * r * r) / r                        # r in core radii, Gamma/(2 pi rc) = 1
drop = quad(lambda r: speed(r) ** 2 / r, 1e-6, np.inf)[0] / speed(1.0) ** 2
rankine = quad(lambda r: r, 0, 1)[0] + quad(lambda r: r**-3, 1, np.inf)[0]
print(f"viscous core: {drop:.3f}, by formula {s*np.log(2)/speed(1.0)**2:.3f};  Rankine: {rankine:.3f}")
''')

md(r"""
## 3. Vortices that move each other

A vortex moves with the velocity that all the others cause at its center. For $N$ line vortices this gives $2N$ ordinary differential equations. The ground is a mirror: below it stands an image of each vortex with the opposite circulation.
""")

code(r'''
def velocity(z, G, ground=True):
    """z: positions x + i y. Returns u + i v at each vortex. G is clockwise positive."""
    src, g = (np.concatenate([z, z.conj()]), np.concatenate([G, -G])) if ground else (z, G)
    d = z[:, None] - src[None, :]
    with np.errstate(divide="ignore", invalid="ignore"):
        w = np.where(np.abs(d) > 1e-12, 1j * g / (2 * np.pi * d), 0)       # u - i v of a clockwise vortex
    return w.sum(axis=1).conj()


def track(z0, G, t_end, ground=True):
    f = lambda t, q: (lambda w: np.concatenate([w.real, w.imag]))(velocity(q[:len(G)] + 1j * q[len(G):], G, ground))
    return solve_ivp(f, (0, t_end), np.concatenate([np.real(z0), np.imag(z0)]), rtol=1e-9, atol=1e-9, dense_output=True)


b0, G0 = 26.7, 257.0
z0, G = np.array([-b0 / 2 + 80j, b0 / 2 + 80j]), np.array([G0, -G0])     # seen from behind: the left vortex is clockwise
w = velocity(z0, G, ground=False)
print(f"without ground the pair moves with {w[0].imag:.2f} m/s, formula {-G0/(2*np.pi*b0):.2f} m/s")
sol = track(z0, G, 90)
t = np.linspace(0, 90, 400)
q = sol.sol(t)
fig, ax = plt.subplots()
ax.plot(q[0], q[2], color=BLUE, lw=2.5); ax.plot(q[1], q[3], color=ORANGE, lw=2.5)
ax.plot(q[:2, ::44], q[2:, ::44], "ko", ms=4)
ax.axhline(0, color="k", lw=3); ax.set(aspect="equal", xlabel="m", ylabel="height, m", title="A wake near the ground, a dot every 10 s")
plt.show()
inv = 1 / q[1] ** 2 + 1 / q[3] ** 2
print(f"1/x^2 + 1/y^2 along the path: {inv.min():.6f} to {inv.max():.6f}")
''')

md(r"""
The pair comes no closer to the ground than about half of its original distance. The last line tests the calculation with a quantity that must stay constant.

## 4. The $Q$ criterion

Compare rotation and strain, $Q=\tfrac12(\|\boldsymbol\Omega\|^2-\|\mathbf S\|^2)$. In a Burgers vortex $Q$ in the center is known: $\omega_z=\Gamma a/(4\pi\nu)$ there, and the strain is only that of the inflow, so

$$Q(0)=\left(\frac{\omega_z}2\right)^2-\frac34a^2$$
""")

code(r'''
G, a, nu = 0.05, 10.0, 1.5e-5
rc = np.sqrt(4 * 1.2564312 * nu / a)


def burgers(x, y):
    r2 = x**2 + y**2 + 1e-30
    k = G / (2 * np.pi * r2) * -np.expm1(-a * r2 / (4 * nu))
    return -a * x / 2 - k * y, -a * y / 2 + k * x                         # counterclockwise


def q_criterion(n_core):
    """Q in the center from differences on a grid with n_core cells per core radius."""
    h = rc / n_core
    X, Y = np.meshgrid(np.arange(-3, 4) * h, np.arange(-3, 4) * h, indexing="ij")
    u, v = burgers(X, Y)
    A = np.zeros((3, 3)); c = 3
    A[0, 0], A[0, 1] = (u[c + 1, c] - u[c - 1, c]) / (2 * h), (u[c, c + 1] - u[c, c - 1]) / (2 * h)
    A[1, 0], A[1, 1] = (v[c + 1, c] - v[c - 1, c]) / (2 * h), (v[c, c + 1] - v[c, c - 1]) / (2 * h)
    A[2, 2] = a
    S, O = (A + A.T) / 2, (A - A.T) / 2
    return 0.5 * ((O**2).sum() - (S**2).sum())


Q0 = (G * a / (8 * np.pi * nu)) ** 2 - 0.75 * a**2
for n in (1, 2, 4, 8, 16):
    print(f"{n:3d} cells per core radius: Q is {100*q_criterion(n)/Q0:5.1f}% of the exact value")
''')

md(r"""
With two cells per core radius a fourth of $Q$ is lost already. A surface of constant $Q$ then shows fewer and thinner vortices, although the flow is the same.

## 5. Exercises

**1. Four vortices.** Put a second pair into `track`, with 20% of the circulation and opposite sign, inside the first one, as from a horizontal tail. What happens to the paths?

**2. Noise.** Add random noise of 2% of the largest speed to `u` and `v` in part 1. Compare the noise in `omega` with the noise in the circulation. Why does integration help and differentiation hurt?

**3. Wind.** Add a crosswind of 2 m/s to `velocity` in part 3. Which of the two vortices can stay over the runway? This is a real problem for airports with parallel runways.
""")
