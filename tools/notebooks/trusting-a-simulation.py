# Cells of notebooks/trusting-a-simulation.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Trusting a simulation with Python: start-up, error bars, noisy grids, validation

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/trusting-a-simulation.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/how-long-to-average.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The records here are made by a random process, so we know the true mean. The functions work in the same way on a drag history from your own code.

1. A drag record with a start-up
2. Where to begin the average
3. An error bar from batch means
4. A grid study with noise
5. Chaos: two runs that differ in the last digit
6. Validation with uncertainty
7. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")

code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.signal import lfilter
from scipy.stats import t as student

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GREEN, GRAY, RED = "#c9450c", "#1f5fae", "#3f6f5a", "#7d8894", "#b3261e"
rng = np.random.default_rng(3)
""")

md(r"""
## 1. A drag record with a start-up

The true mean is 1, the rms value 0.1. The correlation falls like $e^{-t/T_{\text{int}}}$, and time is in units of $T_{\text{int}}$. The start-up adds $0.5\,e^{-t/20}$.
""")

code(r'''
def record(T=400.0, dt=0.1, rms=0.1, a=0.5, b=20.0, rng=rng):
    n = round(T / dt)
    r = np.exp(-dt)
    noise = np.sqrt(1 - r**2) * rng.standard_normal(n)
    noise[0] = rng.standard_normal()
    t = dt * np.arange(n)
    return t, 1 + rms * lfilter([1], [1, -r], noise) + a * np.exp(-t / b)


t, cd = record()
fig, ax = plt.subplots()
ax.plot(t, cd, color=GRAY, lw=0.6)
ax.plot(t, np.cumsum(cd) / np.arange(1, len(cd) + 1), color=ORANGE, lw=2.5, label="mean from the first moment")
ax.axhline(1, color="k", ls="--", lw=1, label="true mean")
ax.set(xlabel="time in integral time scales", ylabel="$c_d$")
ax.legend()
plt.show()
print(f"mean of all: {cd.mean():.4f}")
''')

md(r"""
## 2. Where to begin

White's rule cuts the part whose removal makes $\frac{1}{(N-d)^2}\sum_{j>d}(u_j-\overline u_d)^2$ smallest. We try it on 200 records and compare it with a later start.
""")

code(r'''
def white_start(u, step=10):
    n = len(u)
    s, q = np.cumsum(u[::-1])[::-1], np.cumsum(u[::-1] ** 2)[::-1]
    k = n - np.arange(n)
    g = (q / k - (s / k) ** 2) / k
    d = np.arange(0, n // 2, step)
    return d[np.argmin(g[d])]


starts, errors = [], {"all": [], "White": [], "60": []}
for _ in range(200):
    _, u = record()
    d = white_start(u)
    starts.append(d / 10)
    errors["all"].append(u.mean() - 1)
    errors["White"].append(u[d:].mean() - 1)
    errors["60"].append(u[600:].mean() - 1)
print(f"White's rule starts at {np.mean(starts):.0f} +- {np.std(starts):.0f}")
for k, e in errors.items():
    print(f"start {k:>5}: bias {np.mean(e):+.4f}, scatter {np.std(e):.4f}")
''')

md(r"""
The rule removes most of the bias, but not all of it. It treats the values as independent, so it stops too early for a correlated record.

## 3. Batch means

Cut the record into pieces, average each, and treat the means as independent. The pieces must be longer than the memory of the flow.
""")

code(r'''
def batch_error(u, m):
    """Standard error of the mean of u from pieces of m values."""
    k = len(u) // m
    means = u[: k * m].reshape(k, m).mean(axis=1)
    return means.std(ddof=1) / np.sqrt(k), k


u = cd[600:]
sizes = np.unique(np.geomspace(1, len(u) / 4, 25).astype(int))
fig, ax = plt.subplots()
ax.semilogx(sizes / 10, [100 * batch_error(u, m)[0] for m in sizes], "o-", color=ORANGE, label="this record")
ax.axhline(100 * 0.1 * np.sqrt(2 / (len(u) / 10)), color=GRAY, ls="--", label="$u'\\sqrt{2T_{int}/T}$")
ax.set(xlabel="length of a piece in integral time scales", ylabel="error bar, % of the mean", ylim=(0, None))
ax.legend()
plt.show()
s, k = batch_error(u, len(u) // 10)
print(f"c_d = {u.mean():.3f} +- {student.ppf(0.975, k - 1) * s:.3f} (95%, {k} pieces)")

# does a 95% interval contain the truth in 95% of the cases?
inside = {m: 0 for m in (1, 10, 100, 340)}
for _ in range(400):
    _, v = record(a=0)
    for m in inside:
        s, k = batch_error(v, m)
        inside[m] += abs(v.mean() - 1) < student.ppf(0.975, k - 1) * s
for m, c in inside.items():
    print(f"pieces of {m / 10:5.1f} T_int: the interval contains the true mean in {c / 4:.0f}% of the records")
''')

md(r"""
## 4. A grid study with noise

Three grids with the errors 1%, 4% and 16% have the order 2 exactly. Add a small random error to each result and compute the order again.
""")

code(r'''
def observed_order(f1, f2, f3, r=2.0):
    with np.errstate(invalid="ignore", divide="ignore"):
        q = (f3 - f2) / (f2 - f1)
        return np.where(q > 0, np.log(q) / np.log(r), np.nan)


fig, ax = plt.subplots()
for noise, c in ((0.002, BLUE), (0.005, ORANGE), (0.02, GRAY)):
    f = 1 + 0.01 * np.array([1, 4, 16])[:, None] + noise * rng.standard_normal((3, 20000))
    p = observed_order(*f)
    ok = p[np.isfinite(p)]
    ax.hist(ok, bins=np.arange(-1, 5.1, 0.1), histtype="step", lw=2, color=c, density=True, label=f"noise {100 * noise:.1f}%")
    print(f"noise {100 * noise:.1f}%: 80% of the orders lie between {np.quantile(ok, 0.1):.1f} and {np.quantile(ok, 0.9):.1f}, no order in {100 * np.mean(np.isnan(p)):.0f}%")
ax.set(xlabel="observed order", ylabel="density")
ax.legend()
plt.show()

f0 = f[0] - (f[1] - f[0]) / 3
print(f"two grids and p = 2 with noise 2.0%: f0 = {f0.mean():.3f} +- {f0.std():.3f}")
''')

md(r"""
## 5. Chaos

E. N. Lorenz's equations are not a turbulent flow, but they show the same property. Two runs differ in the 15th digit at the start.
""")

code(r'''
def lorenz(x, dt=0.01, n=6000):
    f = lambda q: np.array([10 * (q[1] - q[0]), q[0] * (28 - q[2]) - q[1], q[0] * q[1] - 8 / 3 * q[2]])
    out = np.empty((n, 3))
    for i in range(n):
        a = f(x)
        b = f(x + dt / 2 * a)
        c = f(x + dt / 2 * b)
        d = f(x + dt * c)
        x = x + dt / 6 * (a + 2 * b + 2 * c + d)
        out[i] = x
    return out


one = lorenz(np.array([1.0, 1.0, 20.0]))
two = lorenz(np.array([1.0 + 1e-15, 1.0, 20.0]))
time = 0.01 * np.arange(1, 6001)
gap = np.linalg.norm(one - two, axis=1)
fig, ax = plt.subplots()
ax.semilogy(time, np.maximum(gap, 1e-16), color=ORANGE)
ax.semilogy(time[:3500], 1e-15 * np.exp(0.906 * time[:3500]), "--", color=GRAY, label="growth rate 0.906")
ax.set(xlabel="time", ylabel="distance between the runs", ylim=(1e-16, 1e3))
ax.legend()
plt.show()
print(f"means of z after the start: {one[500:, 2].mean():.2f} and {two[500:, 2].mean():.2f}")
''')

md(r"""
## 6. Validation

$$E=S-D,\qquad u_{\text{val}}=\sqrt{u_{\text{num}}^2+u_{\text{input}}^2+u_D^2}$$
""")

code(r'''
def validate(S, D, u_num, u_input, u_D, k=2):
    E = S - D
    u = np.sqrt(u_num**2 + u_input**2 + u_D**2)
    verdict = "within the uncertainty" if abs(E) <= k * u else "the model is wrong"
    print(f"E = {E:+.3f}, u_val = {u:.3f}, model error from {E - k * u:+.3f} to {E + k * u:+.3f}: {verdict}")


validate(1.28, 1.35, 0.015, 0.025, 0.020)
validate(1.28, 1.35, 0.015, 0.010, 0.020)
''')

md(r"""
## 7. Exercises

**1. Your data.** Load a force history from your own code. Find the start with White's rule and by eye, plot the batch error against the length of the pieces, and look for the plateau.

**2. The error of a variance.** Apply `batch_error` to $(u-\overline u)^2$. How much longer must the record be, to know the variance with the same relative error as the mean?

**3. Overlapping pieces.** Let the pieces overlap by half. Does the estimate scatter less? Repeat it for 400 records.

**4. A fourth grid.** Add a grid with the error 0.25% to section 4 and fit $f_0$, $C$ and $p$ by least squares. How much does it help with a noise of 0.5%?
""")
