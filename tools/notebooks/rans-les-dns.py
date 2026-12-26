# Cells of notebooks/rans-les-dns.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# RANS, LES and DNS in Python: what is on the grid, and what it costs

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/rans-les-dns.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/what-the-grid-sees.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The energy that a grid resolves
2. Cells for a wing: resolved walls against a wall model
3. A small RANS solver: the $k$–$\varepsilon$ model in a channel
4. Three grids: observed order and grid convergence index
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
from scipy.linalg import solve_banded
from scipy.optimize import brentq, fsolve

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, RED = "#c9450c", "#1f5fae", "#7d8894", "#b3261e"
""")

md(r"""
## 1. The energy that a grid resolves

**Intuition first.** The energy sits in the large eddies. A grid with cells of size $h$ holds waves down to the length $2h$, that is up to $\kappa=\pi/h$. With the model spectrum of the first section ($k=1$, $L=k^{3/2}/\varepsilon=1$) the resolved share is

$$\frac{k_{\text{res}}}{k}=\frac1k\int_0^{\pi/h}E(\kappa)\,d\kappa .$$
""")

code(r'''
def spectrum(Re):
    """Pope's model spectrum for k = 1, L = 1, eps = 1, nu = 1/Re."""
    nu, eta = 1 / Re, Re**-0.75
    q = np.geomspace(1e-3, 40 / eta, 4000)

    def E(c):
        fL = (q / np.sqrt(q**2 + c[0])) ** (11 / 3)
        fe = np.exp(-5.2 * (((q * eta) ** 4 + c[1] ** 4) ** 0.25 - c[1]))
        return 1.5 * q ** (-5 / 3) * fL * fe

    area = lambda y: np.trapezoid(y * q, np.log(q))
    c = fsolve(lambda c: [area(E(c)) - 1, area(2 * nu * q**2 * E(c)) - 1], [6.0, 0.4])
    return q, E(c), eta


def share(n, Re):
    """Share of the energy on a grid with n cells per L."""
    q, E, _ = spectrum(Re)
    steps = 0.5 * (E[1:] * q[1:] + E[:-1] * q[:-1]) * np.diff(np.log(q))
    return np.interp(np.pi * n, q, np.concatenate([[0], np.cumsum(steps)]))


n = np.geomspace(1, 300, 60)
fig, ax = plt.subplots()
for Re, col in ((1e3, BLUE), (1e5, ORANGE), (1e7, RED)):
    ax.semilogx(n, 100 * share(n, Re), color=col, lw=2.5, label=f"Re = {Re:.0e}")
ax.axhline(80, color=GRAY, ls="--")
ax.set(xlabel="cells per L", ylabel="resolved energy, %")
ax.legend()
plt.show()
for target in (0.8, 0.9, 0.95):
    print(f"{100 * target:.0f}%: h = L/{brentq(lambda n: share(n, 1e7) - target, 1, 1000):.1f}")
''')

md(r"""
At a high Reynolds number the curves fall on each other: away from walls, the cost of LES does not depend on the Reynolds number.

## 2. Cells for a wing

The turbulent layer grows as $\delta=0.16\,x\,Re_x^{-1/7}$ with $c_f=0.027\,Re_x^{-1/7}$. We integrate numerically along the chord.

* **Wall model:** $n$ cells in each cube $\delta^3$, so the plate needs $\int n\,b\,dx/\delta^2$.
* **Resolved wall:** in addition $n_y$ layers of cells with the area $\Delta x\,\Delta z$, where $\Delta x^+=50$ and $\Delta z^+=20$.
""")

code(r'''
def cells(Re, b=0.25, x0=0.05, n=2500, dxp=50, dzp=20, ny=30):
    """Cells for a plate of length 1 and span b, turbulent from x0."""
    x = np.geomspace(x0, 1, 2000)
    Rx = Re * x
    delta = 0.16 * x * Rx ** (-1 / 7)
    u_tau = np.sqrt(0.027 * Rx ** (-1 / 7) / 2)           # in units of U
    outer = np.trapezoid(n * b / delta**2, x)
    wall = np.trapezoid(ny * b * (u_tau * Re) ** 2 / (dxp * dzp), x)
    return outer, outer + wall


Re = np.geomspace(1e5, 1e9, 60)
wm, wr = np.array([cells(R) for R in Re]).T
fig, ax = plt.subplots()
ax.loglog(Re, wr, color=RED, lw=2.5, label="LES with resolved walls")
ax.loglog(Re, wm, color=ORANGE, lw=2.5, label="LES with a wall model")
ax.set(xlabel="Reynolds number of the chord", ylabel="cells")
ax.legend()
plt.show()
for R in (1e6, 1e7, 1e8):
    a, c = cells(R)
    print(f"Re = {R:.0e}: wall model {a:.2e}, resolved {c:.2e}, ratio {c / a:.0f}")
''')

md(r"""
The integral of the wall layer runs from $x_0$ here, and from the leading edge in the formula of the notes. The difference is a few percent.

## 3. A small RANS solver

A channel has two walls at the distance $2h$. In wall units ($u_\tau=1$, $h=1$, $\nu=1/Re_\tau$) the mean flow obeys

$$0=1+\frac{d}{dy}\left[(\nu+\nu_t)\frac{dU}{dy}\right].$$

The $k$–$\varepsilon$ model gives $\nu_t=C_\mu k^2/\varepsilon$ with

$$0=P-\varepsilon+\frac{d}{dy}\left[\left(\nu+\frac{\nu_t}{\sigma_k}\right)\frac{dk}{dy}\right],\qquad
0=\frac{\varepsilon}{k}\left(C_{\varepsilon1}P-C_{\varepsilon2}\varepsilon\right)+\frac{d}{dy}\left[\left(\nu+\frac{\nu_t}{\sigma_\varepsilon}\right)\frac{d\varepsilon}{dy}\right].$$

The model is not valid in the viscous sublayer. We start at $y^+=40$ with a **wall function**: the values of the logarithmic layer,

$$U=\tfrac1\kappa\ln y^++B,\qquad k=\frac{1}{\sqrt{C_\mu}}\left(1-y\right),\qquad \varepsilon=\frac{1-y}{\kappa y},$$

where $1-y$ is the total stress. At the center all slopes are zero.
""")

code(r'''
Cmu, C1, C2, sk, se = 0.09, 1.44, 1.92, 1.0, 1.3
kap, B = 0.41, 5.2


def channel(Re_tau, n=120, y_plus=40, iterations=4000, relax=0.3):
    nu = 1 / Re_tau
    y0 = y_plus * nu
    y = y0 * (1 / y0) ** np.linspace(0, 1, n)             # points crowd near the wall
    f = 0.5 * (y[1:] + y[:-1])                            # faces between the points
    vol = np.diff(np.concatenate([[y[0]], f, [y[-1]]]))
    stress = 1 - y
    k = np.maximum(stress, 0.2) / np.sqrt(Cmu)
    eps = np.maximum(stress, 0.2) / (kap * y)

    def solve(D, source, sink, wall):
        """- d/dy(D dq/dy) + sink q = source, q(0) = wall, zero slope at the center."""
        g = 0.5 * (D[1:] + D[:-1]) / np.diff(y)
        a = np.zeros((3, n))
        a[0, 1:] = -g
        a[2, :-1] = -g
        a[1, :-1] += g
        a[1, 1:] += g
        a[1] += sink * vol
        rhs = source * vol
        a[1, 0], a[0, 1], rhs[0] = 1, 0, wall
        return solve_banded((1, 1), a, rhs)

    for _ in range(iterations):
        nt = Cmu * k**2 / eps
        dU = stress / (nu + nt)                           # the momentum equation, integrated once
        P = nt * dU**2
        k_new = solve(nu + nt / sk, P, eps / k, stress[0] / np.sqrt(Cmu))
        eps_new = solve(nu + nt / se, C1 * P * eps / k, C2 * eps / k, stress[0] / (kap * y0))
        change = np.abs(k_new - k).max() / k.max()
        k += relax * (k_new - k)
        eps += relax * (eps_new - eps)
        if change < 1e-8:
            break
    U = np.log(y_plus) / kap + B + np.concatenate([[0], np.cumsum(0.5 * (dU[1:] + dU[:-1]) * np.diff(y))])
    return y, U, k, eps, Cmu * k**2 / eps, change


Rt = 5200
y, U, k, eps, nt, change = channel(Rt)
print(f"last change {change:.1e}; velocity at the center {U[-1]:.2f} u_tau")
fig, ax = plt.subplots(1, 2, figsize=(11, 4))
ax[0].semilogx(y * Rt, U, color=ORANGE, lw=2.5, label=r"$k$–$\varepsilon$ model")
ax[0].semilogx(y * Rt, np.log(y * Rt) / kap + B, "--", color=GRAY, label="logarithmic law")
ax[0].set(xlabel="$y^+$", ylabel="$U^+$")
ax[0].legend()
ax[1].plot(y, nt, color=ORANGE, lw=2.5, label=r"$\nu_t$ of the model")
ax[1].plot(y, kap * y * (1 - y), "--", color=GRAY, label=r"$\kappa u_\tau y(1-y/h)$")
ax[1].set(xlabel="$y/h$", ylabel=r"$\nu_t/(u_\tau h)$")
ax[1].legend()
plt.show()
print(f"the eddy viscosity at y/h = 0.3 is {np.interp(0.3, y, nt) * Rt:.0f} times the viscosity")
''')

md(r"""
The profile follows the logarithm and rises above it near the center, as in measurements. The model does not know the fluctuations. It returns $k$, and from Boussinesq's relation three **equal** normal stresses $\tfrac23k$. In a real channel they are not equal: see the graduate page of the notes.

**Which $\kappa$ does the model itself contain?** Fit the slope in the logarithmic layer.
""")

code(r'''
part = (y * Rt > 100) & (y < 0.1)
slope = np.polyfit(np.log(y[part]), U[part], 1)[0]
print(f"kappa from the slope: {1 / slope:.3f}; from the constants: {np.sqrt(se * np.sqrt(Cmu) * (C2 - C1)):.3f}")
''')

md(r"""
The slope lies between the value of the wall function (0.41) and that of the constants, because the wall function holds one end of the layer.

## 4. Three grids

Three results $f_1$ (fine), $f_2$, $f_3$ with the ratio $r$ of the cell sizes give the observed order and an estimate for infinitely small cells:

$$p=\frac{\ln\left|\dfrac{f_3-f_2}{f_2-f_1}\right|}{\ln r},\qquad f_0=f_1+\frac{f_1-f_2}{r^p-1},\qquad \text{GCI}=1.25\,\frac{|(f_2-f_1)/f_1|}{r^p-1}.$$

We test it where the answer can be checked: the velocity at the center from our own solver.
""")

code(r'''
def three_grids(f1, f2, f3, r):
    p = np.log(abs((f3 - f2) / (f2 - f1))) / np.log(r)
    return p, f1 + (f1 - f2) / (r**p - 1), 1.25 * abs((f2 - f1) / f1) / (r**p - 1)


points = (81, 41, 21)
f = [channel(Rt, n)[1][-1] for n in points]
p, f0, gci = three_grids(*f, 2)
best = channel(Rt, 641)[1][-1]
for n, v in zip(points, f):
    print(f"{n:4d} points: {v:.4f}   error {v - best:+.4f}")
print(f"observed order {p:.2f}, estimate {f0:.4f}, with 641 points {best:.4f}, GCI {100 * gci:.3f}%")
''')

md(r"""
The order is close to 2, that of the scheme. The estimate from three coarse grids is much better than the finest of them.

This is **verification**: it says that the model equations are solved well. It says nothing about the error of the model. That needs an experiment or a DNS: **validation**.

## 5. Exercises

**1. Eighty percent of what?** Your scheme damps all waves shorter than $5h$. How many cells per $L$ are now needed for 80% of the energy?

**2. A better wall model grid.** With $n$ cells per $\delta^3$, how many cells are across $\delta$ in each direction for $n=2500$, if the cells are twice as long as they are high and wide?

**3. The constants.** Change $C_{\varepsilon2}$ to 1.83. Which $\kappa$ and which decay exponent $n=1/(C_{\varepsilon2}-1)$ belong to it? What happens to the velocity at the center?

**4. Where the wall function stands.** Start the solver at $y^+=30$, 60 and 200. How much does the velocity at the center change? Compare this with the GCI. Which error is larger?
""")
