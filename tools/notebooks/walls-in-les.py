# Cells of notebooks/walls-in-les.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Walls in LES with Python: wall models, their errors, and an immersed boundary

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/walls-in-les.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/inside-the-wall-model.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. An algebraic wall model for smooth and rough walls
2. The equilibrium wall model as a differential equation
3. How an error of the LES velocity becomes an error of the stress
4. The choice of the height that feeds the model
5. An immersed boundary: steps against the true distance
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
from scipy.optimize import brentq
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, RED = "#c9450c", "#1f5fae", "#7d8894", "#b3261e"
nu, rho, kappa, B = 1.5e-5, 1.2, 0.41, 5.2
""")

md(r"""
## 1. An algebraic wall model

**Intuition first.** The LES knows one velocity $U_m$ at the height $y_m$. Only one profile of the law of the wall passes through this point. Its slope at the wall is the stress.

$$\frac{U_m}{u_\tau}=\frac1\kappa\ln\frac{y_mu_\tau}{\nu}+B\quad\text{(smooth)},\qquad\frac{U_m}{u_\tau}=\frac1\kappa\ln\frac{y_m}{z_0}\quad\text{(rough)}$$
""")

code(r'''
def friction_velocity(U, y, z0=0.0):
    if z0 > 0:
        return kappa * U / np.log(y / z0)
    f = lambda u: u * (np.log(y * u / nu) / kappa + B) - U
    return brentq(f, nu / y, U)


for z0 in (0, 1e-5, 1e-4, 1e-3):
    u = friction_velocity(20, 0.01, z0)
    print(f"z0 = {1e3 * z0:5.2f} mm: u_tau = {u:.3f} m/s, wall stress {rho * u**2:5.2f} Pa, y+ = {0.01 * u / nu:.0f}")
print(f"slope on the grid: {rho * nu * 20 / 0.01:.3f} Pa")
''')

md(r"""
## 2. The equilibrium model as a differential equation

Without convection and pressure gradient the stress is the same at all heights below $y_m$:

$$(\nu+\nu_w)\frac{dU}{dy}=u_\tau^2,\qquad\nu_w=\kappa yu_\tau\left(1-e^{-y^+/A^+}\right)^2.$$

We integrate from the wall to $y_m$ and adjust $u_\tau$ until $U(y_m)=U_m$. With $A^+=17$ the result agrees with the logarithmic law and also holds in the buffer layer.
""")

code(r'''
def wall_layer(u_tau, y_m, n=400, A=17.0):
    y = y_m * np.linspace(0, 1, n) ** 3                   # points crowd at the wall
    yc = 0.5 * (y[1:] + y[:-1])
    nu_w = kappa * yc * u_tau * (1 - np.exp(-yc * u_tau / nu / A)) ** 2
    return y, np.concatenate([[0], np.cumsum(u_tau**2 / (nu + nu_w) * np.diff(y))])


def equilibrium_model(U, y_m):
    return brentq(lambda u: wall_layer(u, y_m)[1][-1] - U, 1e-4 * U, U)


u = equilibrium_model(20, 0.01)
y, U = wall_layer(u, 0.01)
fig, ax = plt.subplots()
ax.semilogx(y[1:] * u / nu, U[1:] / u, color=ORANGE, lw=2.5, label="equilibrium model")
yp = np.geomspace(5, 700, 50)
ax.semilogx(yp, np.log(yp) / kappa + B, "--", color=GRAY, label="logarithmic law")
ax.set(xlabel="$y^+$", ylabel="$U^+$", xlim=(0.5, 1000))
ax.legend()
plt.show()
print(f"u_tau: equation {u:.3f}, algebraic {friction_velocity(20, 0.01):.3f} m/s")
''')

md(r"""
## 3. A wrong input

A log-layer mismatch means that $U_m$ is wrong. The stress then follows

$$\frac{d\tau_w}{\tau_w}=\frac{2}{1+u_\tau/(\kappa U_m)}\,\frac{dU_m}{U_m}.$$
""")

code(r'''
error = np.linspace(-0.2, 0.2, 21)
stress = np.array([friction_velocity(20 * (1 + e), 0.01) ** 2 for e in error])
slope = 2 / (1 + friction_velocity(20, 0.01) / kappa / 20)
fig, ax = plt.subplots()
ax.plot(100 * error, 100 * (stress / stress[10] - 1), color=ORANGE, lw=2.5, label="wall model")
ax.plot(100 * error, 100 * slope * error, "--", color=GRAY, label=f"linear, factor {slope:.2f}")
ax.set(xlabel="error of the LES velocity, %", ylabel="error of the wall stress, %")
ax.legend()
plt.show()
''')

md(r"""
## 4. Which height?

Three limits: above $y^+=30$, below about $0.2\delta$, and at least three cells above the wall. We draw them for a flat plate with $\delta=0.16xRe_x^{-1/7}$ and $c_f=0.027Re_x^{-1/7}$ and a grid of 25 cells per $\delta$.
""")

code(r'''
Rx = np.geomspace(1e4, 1e9, 200)
delta_plus = 0.16 * Rx ** (6 / 7) * np.sqrt(0.0135 * Rx ** (-1 / 7))       # delta u_tau / nu
fig, ax = plt.subplots()
ax.loglog(Rx, 0.2 * np.ones_like(Rx), color=GRAY, label=r"$0.2\,\delta$")
ax.loglog(Rx, 30 / delta_plus, color=BLUE, lw=2.5, label="$y^+=30$")
ax.loglog(Rx, 3 / 25 * np.ones_like(Rx), color=ORANGE, lw=2.5, label="three cells, 25 cells per layer")
low = np.maximum(30 / delta_plus, 3 / 25)
ax.fill_between(Rx, low, 0.2, where=low < 0.2, color=ORANGE, alpha=0.2)
ax.set(xlabel="$Re_x$", ylabel=r"$y_m/\delta$", ylim=(1e-4, 1))
ax.legend()
plt.show()
print(f"a height exists above Re_x = {Rx[np.argmax(low < 0.2)]:.1e}")
''')

md(r"""
## 5. An immersed boundary

Laminar flow through a round pipe with the radius 1: $\nabla^2u=-1$, $u=0$ at the wall. The exact solution is $u=(1-r^2)/4$ and the volume flow is $\pi/8$. The grid is square and does not know the circle.

* **Steps:** the velocity is zero at the first grid point outside.
* **True distance:** the difference formula uses the distance $\theta h$ to the wall. For neighbors at the distances $\theta_eh$ and $\theta_wh$

$$\frac{\partial^2u}{\partial x^2}\approx\frac{2}{h^2}\left[\frac{u_e}{\theta_e(\theta_e+\theta_w)}+\frac{u_w}{\theta_w(\theta_e+\theta_w)}-\frac{u}{\theta_e\theta_w}\right].$$
""")

code(r'''
def pipe(n, true_distance):
    h = 2 / n
    x = -1 + h * (np.arange(n + 1) + 0.33)                # the grid is not centered on the pipe
    X, Y = np.meshgrid(x, x, indexing="ij")
    inside = X**2 + Y**2 < 1
    number = -np.ones_like(X, dtype=int)
    number[inside] = np.arange(inside.sum())
    rows, cols, vals = [], [], []

    def theta(a, b):
        """Distance to the wall in the direction of a, in cells, not more than 1."""
        return np.clip((np.sqrt(1 - b**2) - a) / h, 1e-6, 1) if true_distance else 1.0

    def entry(row, col, value):
        rows.append(row)
        cols.append(col)
        vals.append(value)

    for i, j in zip(*np.nonzero(inside)):
        a, b, m = X[i, j], Y[i, j], number[i, j]
        e, w, no, s = theta(a, b), theta(-a, b), theta(b, a), theta(-b, a)
        entry(m, m, 2 / (e * w) + 2 / (no * s))
        for di, dj, one, other in ((1, 0, e, w), (-1, 0, w, e), (0, 1, no, s), (0, -1, s, no)):
            p, q = i + di, j + dj
            if 0 <= p <= n and 0 <= q <= n and inside[p, q]:
                entry(m, number[p, q], -2 / (one * (one + other)))
    u = spsolve(coo_matrix((vals, (rows, cols))).tocsr(), np.full(inside.sum(), h**2))
    return u.sum() * h**2 / (np.pi / 8) - 1


sizes = np.array([8, 16, 32, 64, 128])
steps = np.array([abs(pipe(n, False)) for n in sizes])
true = np.array([abs(pipe(n, True)) for n in sizes])
fig, ax = plt.subplots()
ax.loglog(sizes, steps, "o-", color=BLUE, lw=2.5, label="steps")
ax.loglog(sizes, true, "s-", color=ORANGE, lw=2.5, label="true distance")
ax.loglog(sizes, 2.5 / sizes, "--", color=GRAY, label="first order")
ax.loglog(sizes, 0.3 / sizes**2, ":", color=GRAY, label="second order")
ax.set(xlabel="cells across the pipe", ylabel="error of the volume flow")
ax.legend()
plt.show()
print("steps:        ", np.round(100 * steps, 3), "%")
print("true distance:", np.round(100 * true, 4), "%")
''')

md(r"""
## 6. Exercises

**1. Roughness between smooth and rough.** For $5<k_s^+<70$ both effects count. C. F. Colebrook's formula adds them: $U^+=\frac1\kappa\ln\frac{y^+}{1+0.3k_s^+}+B$. Put it into `friction_velocity` and compare for $k_s=0.1$ mm.

**2. Pressure gradient.** Replace $u_\tau^2$ in `wall_layer` by $u_\tau^2+\frac{y}{\rho}\frac{\partial p}{\partial x}$. How does the stress change for 100 Pa/m? Why is it less than $y_m\,\partial p/\partial x$?

**3. A velocity that fluctuates.** Give $U_m$ a normal distribution with the standard deviation $0.1U_m$. Compare the mean of the stress with the stress of the mean. Which one does an LES use?

**4. A turned square.** Replace the circle by a square that is turned by $30^\circ$. Does the order of the staircase change?
""")
