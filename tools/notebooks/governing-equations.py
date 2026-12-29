md(r"""
# Discovering governing equations in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/governing-equations.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/find-the-law.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Sparse regression in twenty lines
2. Noise and derivatives
3. The weak form
4. How vortex shedding begins: our cylinder wake
5. Graduate: which terms are certain? An ensemble
6. Exercises
""")
md(r"""
## 0. Setup and data

The commented line installs the versions this notebook was tested with. The first data set is synthetic: a capsule-like model with the scaled pitch angle $x$ and its rate $y$,

$$\dot x=y,\qquad\dot y=-x+0.1\,y-x^2y$$

Small oscillations grow, large ones shrink, and the motion ends on a closed loop.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.signal import savgol_filter
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
rng = np.random.default_rng(3)


def capsule(t, u):
    x, y = u
    return [y, -x + 0.1 * y - x**2 * y]


h = 0.05
t = h * np.arange(601)
clean = solve_ivp(capsule, (0, t[-1]), [1.6, 0], t_eval=t, rtol=1e-10, atol=1e-10).y.T      # rows: times, columns: x, y
data = clean + 0.02 * rng.standard_normal(clean.shape)

fig, ax = plt.subplots(1, 2, figsize=(11, 3.8), gridspec_kw={"width_ratios": [2, 1]})
ax[0].plot(t, data[:, 0], ".", ms=3, color=ORANGE, label="angle x"); ax[0].plot(t, data[:, 1], ".", ms=3, color=BLUE, label="rate y")
ax[0].set_xlabel("time"); ax[0].legend()
ax[1].plot(*data.T, ".", ms=3, color=GRAY); ax[1].set(xlabel="x", ylabel="y", aspect="equal")
plt.tight_layout(); plt.show()
''')
md(r"""
## 1. Sparse regression in twenty lines

**Intuition first.** Write down many possible terms. Fit all of them. Throw out the small ones. Fit again.

The law is nonlinear in $x$ and $y$, but linear in the coefficients, so each fit is ordinary least squares:

$$\dot{\boldsymbol x}\approx\boldsymbol\Theta\,\boldsymbol c$$
""")
code(r'''
NAMES = ["1", "x", "y", "x^2", "x y", "y^2", "x^3", "x^2 y", "x y^2", "y^3"]


def library(u):
    x, y = u.T
    return np.column_stack([np.ones_like(x), x, y, x**2, x*y, y**2, x**3, x**2*y, x*y**2, y**3])


def sparse(Theta, rhs, cut):
    """Least squares with a threshold, for each column of rhs."""
    C = np.linalg.lstsq(Theta, rhs, rcond=None)[0]
    for _ in range(20):
        small = np.abs(C) < cut
        C[small] = 0
        for j in range(rhs.shape[1]):
            keep = ~small[:, j]
            if keep.any():
                C[keep, j] = np.linalg.lstsq(Theta[:, keep], rhs[:, j], rcond=None)[0]
        if np.array_equal(np.abs(C) < cut, small):
            break
    return C


def show(C):
    for j, name in enumerate("xy"):
        text = "".join(rf"{c:+.3f}\,{n}\;" for c, n in zip(C[:, j], NAMES) if c != 0) or "0"
        display(Math(rf"\dot {name}={text}"))


inner = data[1:-1]                                  # the two ends have no central difference
rate = (data[2:] - data[:-2]) / (2 * h)
print("all ten terms:"); show(sparse(library(inner), rate, 0.0))
print("threshold 0.05:"); show(sparse(library(inner), rate, 0.05))
''')
md(r"""
The found law is a differential equation. The real test is to solve it from a **new** start and to compare it with the truth.
""")
code(r"""
C = sparse(library(inner), rate, 0.05)
law = lambda t, u: (library(np.array([u])) @ C)[0]
new = [0.05, 0.0]                                   # a small disturbance, never seen in the data
T = np.linspace(0, 80, 1600)
a = solve_ivp(capsule, (0, 80), new, t_eval=T, rtol=1e-9).y[0]
b = solve_ivp(law, (0, 80), new, t_eval=T, rtol=1e-9).y[0]
plt.figure(figsize=(10, 3.2))
plt.plot(T, a, color="k", lw=1, label="truth"); plt.plot(T, b, "--", color=ORANGE, label="law found")
plt.xlabel("time"); plt.ylabel("x"); plt.legend(); plt.show()
""")
md(r"""
## 2. Noise and derivatives

A central difference turns noise $\sigma$ into an error of $\sigma/(\sqrt2\,h)$. A parabola through $2k+1$ points (the Savitzky-Golay filter) averages, but it also flattens the peaks. Which half width $k$ is best depends on the noise.

The first and last $k$ points have no full window around them. Their one-sided slopes are much worse, and a few bad points can decide which terms are kept. So we leave them out. Try it with them: the central differences then fail far more often.
""")
code(r"""
TRUE = np.zeros((10, 2)); TRUE[2, 0] = 1; TRUE[[1, 2, 7], 1] = -1, 0.1, -1


def with_window(u, k):
    if k == 0:
        return u[1:-1], (u[2:] - u[:-2]) / (2 * h)
    return savgol_filter(u, 2*k + 1, 2, axis=0)[k:-k], savgol_filter(u, 2*k + 1, 2, deriv=1, delta=h, axis=0)[k:-k]


widths = [0, 2, 3, 4, 5, 7, 10, 12, 15]
for sigma, color in [(0.01, BLUE), (0.05, ORANGE), (0.10, RED)]:
    err = np.zeros((30, len(widths)))
    for i in range(30):
        u = clean + sigma * rng.standard_normal(clean.shape)
        for j, k in enumerate(widths):
            v, dv = with_window(u, k)
            err[i, j] = np.linalg.norm(sparse(library(v), dv, 0.05) - TRUE)
    plt.plot(widths, np.median(err, axis=0), "o-", color=color, label=f"noise {100*sigma:.0f}%")
plt.xlabel("half width of the window k"); plt.ylabel("error of the coefficients"); plt.ylim(0, 1); plt.legend(); plt.show()
""")
md(r"""
## 3. The weak form

Multiply the law by a test function $\varphi$ that vanishes at the ends of its interval, and integrate by parts:

$$-\int\dot\varphi\,x\,dt=\sum_jc_j\int\varphi\,\theta_j(x,y)\,dt$$

The data are never differentiated. Each position of $\varphi$ gives one row of a new least-squares problem.
""")
code(r'''
def weak_system(u, w=25, every=4):
    """Rows for test functions (1 - s^2)^3 of the half width w, centered at every 4th time."""
    s = np.arange(-w, w + 1) / w
    phi, dphi = (1 - s**2)**3, -6 * s * (1 - s**2)**2 / (w * h)
    centers = np.arange(w, len(u) - w, every)
    windows = centers[:, None] + np.arange(-w, w + 1)
    return h * np.einsum("i,kij->kj", phi, library(u)[windows]), -h * np.einsum("i,kij->kj", dphi, u[windows])


noises = [0.01, 0.02, 0.03, 0.05, 0.07, 0.1]
result = {"differences": [], "smoothed, k = 5": [], "weak form": []}
for sigma in noises:
    e = {name: [] for name in result}
    for _ in range(30):
        u = clean + sigma * rng.standard_normal(clean.shape)
        for name, k in [("differences", 0), ("smoothed, k = 5", 5)]:
            v, dv = with_window(u, k)
            e[name].append(np.linalg.norm(sparse(library(v), dv, 0.05) - TRUE))
        e["weak form"].append(np.linalg.norm(sparse(*weak_system(u), 0.05) - TRUE))
    for name in result:
        result[name].append(np.median(e[name]))
for (name, v), c in zip(result.items(), [GRAY, BLUE, ORANGE]):
    plt.plot(100 * np.array(noises), v, "o-", color=c, label=name)
    print(f"{name:16}", np.round(v, 3))
plt.xlabel("noise, percent"); plt.ylabel("error of the coefficients"); plt.legend(); plt.show()
''')
md(r"""
## 4. How vortex shedding begins: our cylinder wake

The numbers below are the times and sizes of the extremes of the lift coefficient behind a cylinder at $Re=100$ that starts from rest, computed by us with a lattice Boltzmann method. The growth rate between two extremes is a function of the squared amplitude:

$$g(A^2)=\frac1A\frac{dA}{dt}=c_0+c_1A^2+c_2A^4+\dots$$

Two terms give the Landau equation.
""")
code(r"""
tp = np.array([41.52, 45.63, 49.75, 53.84, 57.96, 62.03, 66.00, 69.77, 73.32, 76.68, 79.91, 83.07,
               86.17, 89.23, 92.27, 95.29, 98.31, 101.31, 104.31, 107.30, 110.30, 113.29, 116.28, 119.26,
               122.25, 125.24, 128.23, 131.21, 134.20, 137.19, 140.17, 143.16, 146.14, 149.13])
A  = np.array([0.00141, 0.00237, 0.00402, 0.00684, 0.01162, 0.01973, 0.03319, 0.05405, 0.08253, 0.11646, 0.15275, 0.18882,
               0.22190, 0.25030, 0.27354, 0.29166, 0.30521, 0.31506, 0.32216, 0.32707, 0.33051, 0.33282, 0.33446, 0.33559,
               0.33634, 0.33688, 0.33723, 0.33748, 0.33767, 0.33781, 0.33787, 0.33798, 0.33803, 0.33805])
growth = np.diff(np.log(A)) / np.diff(tp)
A2 = A[1:] * A[:-1]

fig, ax = plt.subplots(1, 2, figsize=(12, 4))
ax[0].plot(A2, growth, "ko", ms=5); ax[1].plot(tp, A, "ko", ms=4)
s = np.linspace(0, 0.118, 100)
for n, color in [(2, BLUE), (3, GRAY), (4, ORANGE)]:
    c = np.linalg.lstsq(np.vander(A2 / 0.1, n, increasing=True), growth, rcond=None)[0] / 0.1**np.arange(n)
    g = lambda a2: np.polyval(c[::-1], a2)
    path = solve_ivp(lambda t, a: a * g(a**2), (tp[0], 150), [A[0]], t_eval=np.linspace(tp[0], 150, 400), rtol=1e-9)
    print(f"{n} terms: c0 = {c[0]:.3f}, largest error {np.abs(g(A2) - growth).max():.3f}, amplitude at t = 150: {path.y[0, -1]:.3f} (computed flow {A[-1]:.3f}), smallest growth rate up to A = 0.6: {g(np.linspace(0, 0.36, 2000)).min():.4f}")
    ax[0].plot(s, g(s), color=color, label=f"{n} terms"); ax[1].plot(path.t, path.y[0], color=color)
ax[0].set(xlabel="squared amplitude", ylabel="growth rate"); ax[0].legend(); ax[1].set(xlabel="time, D/U", ylabel="lift amplitude"); plt.tight_layout(); plt.show()
""")
md(r"""
The law with three terms fits better than the one with two, but its growth rate never reaches zero. Its amplitude at $t=150$ looks right, and later it grows without limit. A law must be integrated for much longer than the data before we trust it.
""")
md(r"""
## 5. Graduate: which terms are certain? An ensemble

Repeat the fit on many random halves of the weak equations, and count how often each term survives. A term that appears in only some of them is doubtful.
""")
code(r"""
u = clean + 0.05 * rng.standard_normal(clean.shape)
Theta, rhs = weak_system(u)
fits = []
for _ in range(500):
    pick = rng.choice(len(Theta), len(Theta) // 2, replace=False)
    fits.append(sparse(Theta[pick], rhs[pick], 0.05))
fits = np.array(fits)
share = (fits != 0).mean(axis=0)
print("term     in x'   in y'")
for name, s in zip(NAMES, share):
    print(f"{name:6} {100*s[0]:5.0f}%  {100*s[1]:5.0f}%")
""")
md(r"""
## 6. Exercises

1. Start the capsule at $x=0.65$, on the closed loop, and add noise of 1%. Which law do you find? Compute the condition number of `library(data)` with scaled columns.
2. Let only the angle be measured. Compute $y$ and $\dot y$ from it by smoothing. How much noise is allowed now?
3. Combine runs from two different starts: stack their rows. Does the law improve?
4. Add $\sin x$ and $\sin2x$ to the library and use data of a pendulum, $\ddot x=-\tfrac12\sin2x-0.05\dot x$. Is the sine chosen, or the powers?
5. Fit the wake growth rate only for $A<0.2$, and predict the final amplitude.

<details><summary><b>Expected numbers</b></summary>

1. With $k=5$ and the threshold 0.05 one trial gives @@one.x@@ and @@one.y@@. The right terms were found in @@one.n@@ of 50 trials. On the loop $x$ and $y$ are not free: the scaled library has the condition number @@one.k@@, for the first data set @@one.k0@@. Many laws share this loop. Only data away from it can tell them apart.
2. The right terms of $\dot y$ are found in at least 80% of the trials up to @@two.a@@% noise. With the rate measured too, up to @@two.b@@%.
3. Median error of the coefficients with 5% noise and $k=5$: one run @@three.a@@, the same run twice @@three.b@@, with a run from $x=0.05$ @@three.c@@, with a run from $x=3$ @@three.d@@. More data help if they show something new. A small motion hides in the noise.
4. We released the pendulum at 1.2 rad with 1% noise and used $k=5$ and the threshold 0.04. With all twelve terms the right two are never found (@@four.a@@ of 50 trials). For these angles $x$, $x^3$, $\sin x$ and $\sin2x$ are nearly dependent (condition number about $@@four.k@@$), so coefficients of about @@four.big@@ cancel each other. With only $y$, $\sin x$ and $\sin2x$ the right two are found in @@four.b@@ of 50. The library is a claim about the physics.
5. From the first @@five.n@@ growth rates, two terms predict @@five.2@@. The flow reaches @@five.all@@. With three terms the growth never stops. Early data say how the instability begins, not where it ends.

</details>

**Sources:** S. L. Brunton, J. L. Proctor and J. N. Kutz, PNAS 113, 2016. D. A. Messenger and D. M. Bortz, Multiscale Modeling & Simulation 19, 2021. U. Fasel et al., Proc. R. Soc. A 478, 2022. B. R. Noack et al., J. Fluid Mech. 497, 2003.
""")
