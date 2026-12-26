# Cells of notebooks/conservation-laws.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Conservation laws in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/conservation-laws.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/pitot-tube-venturi.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes find forces from the flow far away from a body. Here we do it with data on a grid, and then let a small finite-volume program apply the same balance to every cell.

1. Drag from a wake, and why the control volume does not matter
2. The drag of a plate from a velocity profile
3. The actuator disk
4. A finite-volume solution of the channel flow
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
from scipy.integrate import trapezoid

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. Drag from a wake

**Intuition first.** The body takes momentum out of the air. The missing momentum is carried away in the wake. So we can measure the drag far behind the body.

A wake in plane flow spreads and its velocity defect becomes smaller, but the integral

$$D'=\rho\int_{-\infty}^{\infty}u\,(V_\infty-u)\,dy$$

stays the same at every station. We build a wake that conserves it, add measurement noise, and compute the drag from "measured" data.
""")

code(r'''
rho, V, D_true = 1.225, 30.0, 6.0            # drag per unit span in N/m


def wake(x, y):
    """Velocity in a Gaussian wake whose momentum defect belongs to D_true. The width grows like sqrt(x)."""
    b = 0.03 * np.sqrt(x)
    # rho * integral of u (V - u) = rho (V u0 b sqrt(pi) - u0^2 b sqrt(pi/2)) = D  ->  solve for the defect u0
    A, B, C = np.sqrt(np.pi / 2) * b, -V * np.sqrt(np.pi) * b, D_true / rho
    u0 = (-B - np.sqrt(B * B - 4 * A * C)) / (2 * A)
    return V - u0 * np.exp(-(y / b) ** 2)


rng = np.random.default_rng(1)
y = np.linspace(-0.4, 0.4, 161)
fig, ax = plt.subplots()
for x, c in ((1.0, ORANGE), (4.0, BLUE), (9.0, GRAY)):
    u = wake(x, y) + rng.normal(0, 0.05, y.size)
    D = rho * trapezoid(u * (V - u), y)
    linear = rho * V * trapezoid(V - u, y)
    print(f"x = {x:3.0f} m: smallest speed {u.min():5.1f} m/s, drag {D:5.2f} N/m, with V instead of u in front: {linear:5.2f} N/m")
    ax.plot(u, y, color=c, label=f"x = {x:.0f} m")
ax.set(xlabel="u, m/s", ylabel="y, m")
ax.legend()
plt.show()
''')

md(r"""
The drag comes out the same at all stations, within the noise of about 3%. The linear formula, with $V_\infty$ in place of $u$, is too large close to the body and improves downstream.

## 2. The drag of a plate from one velocity profile

$$D'=\rho V_\infty^2\,\theta,\qquad\theta=\int_0^\delta\frac u{V_\infty}\left(1-\frac u{V_\infty}\right)dy$$
""")

code(r'''
eta = np.linspace(0, 1, 2001)
profiles = {"linear": eta, "parabola": 2 * eta - eta**2, "sine": np.sin(np.pi * eta / 2), "1/7 power (turbulent)": eta ** (1 / 7)}
for name, f in profiles.items():
    th, ds = trapezoid(f * (1 - f), eta), trapezoid(1 - f, eta)
    print(f"{name:24s} theta/delta = {th:.4f}   delta*/delta = {ds:.4f}   shape factor H = {ds/th:.2f}")
assert abs(trapezoid(eta * (1 - eta), eta) - 1 / 6) < 1e-6
''')

md(r"""
## 3. The actuator disk

Momentum and Bernoulli's equation give $T=2\rho A(V_\infty+v)v$ and the ideal efficiency $\eta=1/(1+v/V_\infty)$. The same thrust can be made with a large or a small disk.
""")

code(r'''
def disk(T, d, V, rho=1.225):
    A = np.pi * d**2 / 4
    v = -V / 2 + np.sqrt(V**2 / 4 + T / (2 * rho * A))
    return v, T * (V + v)


d = np.linspace(0.8, 4, 100)
fig, ax = plt.subplots()
for V0, c in ((0, ORANGE), (20, BLUE), (50, GRAY)):
    ax.plot(d, disk(2000, d, V0)[1] / 1000, color=c, lw=2.5, label=f"flight at {V0} m/s")
ax.set(xlabel="diameter, m", ylabel="ideal power, kW", title="Thrust of 2000 N at sea level")
ax.legend()
plt.show()
v, P = disk(2000, 2.0, 50)
print(f"example 2 of the notes: v = {v:.2f} m/s, P = {P/1000:.1f} kW")
''')

md(r"""
## 4. A finite-volume solution

Divide the gap between two walls into $N$ cells. For each cell the balance of the $x$ momentum says: pressure force plus friction at the upper and the lower face is zero.

$$\tau_{i+1/2}-\tau_{i-1/2}=\frac{dp}{dx}\,\Delta y,\qquad\tau_{i+1/2}=\mu\,\frac{u_{i+1}-u_i}{\Delta y}$$

The friction that leaves one cell enters the next one. So the sum over all cells is the balance of the whole channel, **exactly**, on any grid.
""")

code(r'''
def channel(N, P, mu=1.0, U=1.0, h=1.0):
    """Cell averages of u for the pressure parameter P = -(h^2/(2 mu U)) dp/dx. Half cells at the walls."""
    dy, dpdx = h / N, -2 * mu * U * P / h**2
    K, r = np.zeros((N, N)), np.full(N, dpdx * dy)
    for i in range(N):
        for side, wall in ((-1, 0.0), (1, U)):
            j = i + side
            if 0 <= j < N:
                K[i, i] -= mu / dy; K[i, j] += mu / dy
            else:                                     # the wall is half a cell away
                K[i, i] -= 2 * mu / dy; r[i] -= 2 * mu / dy * wall
    u = np.linalg.solve(K, r)
    lower, upper = 2 * mu * u[0] / dy, 2 * mu * (U - u[-1]) / dy
    return (np.arange(N) + 0.5) * dy, u, lower, upper, dpdx


exact = lambda y, P: y + P * y * (1 - y)
fig, ax = plt.subplots()
yy = np.linspace(0, 1, 200)
for P, c in ((-2, ORANGE), (0, GRAY), (2, BLUE)):
    y, u, lo, up, g = channel(10, P)
    ax.plot(exact(yy, P), yy, color=c)
    ax.plot(u, y, "o", color=c, label=f"P = {P}")
    print(f"P = {P:2d}: balance of the channel, friction - pressure = {up - lo - g:.1e}")
ax.set(xlabel="u/U", ylabel="y/h", title="lines: exact, points: 10 cells")
ax.legend()
plt.show()
for N in (5, 10, 20, 40):
    y, u, *_ = channel(N, -2)
    print(f"N = {N:3d}: largest error {np.max(np.abs(u - exact(y, -2))):.2e}")
''')

md(r"""
The balance holds to round-off already with 10 cells, although the velocity still has an error. The error falls by a factor of 4 when the cells are halved: the method has second order.

## 5. Exercises

**1. A box that is too narrow.** In part 1 integrate only over $|y|<0.05$ m at $x=4$ m. How large is the error of the drag? How would you notice it in an experiment?

**2. A real rotor.** A figure of merit of 0.6 means that the real power in hover is $1/0.6$ of the ideal one. A drone has a mass of 2 kg and a battery with 80 Wh. How long can it hover with four rotors of 0.25 m? How long with rotors of 0.38 m?

**3. Turbulent viscosity.** Let $\mu$ in `channel` vary with $y$, $\mu=\mu_0\,[1+50\,y(1-y)]$, evaluated at the faces. Check that the balance still holds to round-off. How does the profile for $P=0$ change?
""")
