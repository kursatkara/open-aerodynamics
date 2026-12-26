# Cells of notebooks/wind-tunnels-and-measurement.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Uncertainty and wind-tunnel corrections in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/wind-tunnels-and-measurement.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/low-speed-wind-tunnel.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes state formulas for the uncertainty of a result, for the effect of the walls, and for the averaging time. Here random numbers and sums over images test them.

1. Uncertainty of a lift coefficient: formula against random numbers
2. How often does a 95% interval miss?
3. The walls: images one by one
4. How long to average a turbulent signal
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
from scipy.stats import t as student

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. The formula against random numbers

**Intuition first.** Imagine that the whole test is repeated 200 000 times, each time with other random errors. The scatter of the results is their uncertainty. The computer can do this. The formula

$$u_R^2=\sum_i\left(\frac{\partial R}{\partial x_i}u_i\right)^2$$

gives the same number without the repetitions, if the errors are small and independent.
""")

code(r'''
rng = np.random.default_rng(0)
values = {"L": (60.0, 0.4), "q": (500.0, 6.0), "S": (0.200, 0.0005)}
R = lambda L, q, S: L / (q * S)


def propagate(R, values, h=1e-6):
    """Contributions |dR/dx| u of each input, with central differences."""
    x = {k: v[0] for k, v in values.items()}
    out = {}
    for k, (v, u) in values.items():
        up, dn = dict(x), dict(x)
        up[k], dn[k] = v * (1 + h), v * (1 - h)
        out[k] = abs(R(**up) - R(**dn)) / (2 * h * v) * u
    return R(**x), out


c, part = propagate(R, values)
u = np.sqrt(sum(p**2 for p in part.values()))
sample = R(**{k: rng.normal(v, s, 200_000) for k, (v, s) in values.items()})
print(f"c_L = {c:.3f}, contributions:", {k: round(float(p), 5) for k, p in part.items()})
print(f"formula: {u:.5f}   random numbers: {sample.std():.5f}")
''')

md(r"""
**When the formula fails.** It assumes that $R$ is nearly a straight line over the range of the errors. Take $V=\sqrt{2\Delta p/\rho}$ at a very low speed, where the error is no longer small compared with the pressure.
""")

code(r'''
for dp in (100.0, 10.0, 3.0):
    s = np.maximum(rng.normal(dp, 1.0, 200_000), 0)
    V = np.sqrt(2 * s / 1.225)
    print(f"dp = {dp:5.1f} Pa +- 1 Pa: formula {100*0.5/dp:5.2f}%, random numbers {100*V.std()/V.mean():5.2f}%, mean shifted by {100*(V.mean()/np.sqrt(2*dp/1.225)-1):5.2f}%")
''')

md(r"""
## 2. How often does an interval miss?

Take $N$ readings, compute $\bar x\pm t\,s/\sqrt N$, and look whether the true value is inside. Repeat this many times. With the right factor $t$ the interval misses in 5% of the cases. With a factor of 2 it misses more often when there are few readings. With a bias it misses almost always, and more so the more readings there are.
""")

code(r'''
def missed(N, factor, bias=0.0, trials=40_000):
    x = rng.normal(bias, 1.0, (trials, N))
    half = factor * x.std(axis=1, ddof=1) / np.sqrt(N)
    return np.mean(np.abs(x.mean(axis=1)) > half)


print("  N     t     missed with t   with 2   with t and a bias of 0.5 s")
for N in (3, 5, 10, 30, 100):
    f = student.ppf(0.975, N - 1)
    print(f"{N:3d} {f:6.2f} {100*missed(N, f):11.1f}% {100*missed(N, 2.0):9.1f}% {100*missed(N, f, 0.5):14.1f}%")
''')

md(r"""
## 3. The walls, image by image

A flat plate is represented by one vortex at the quarter chord, and the condition of no flow through the plate is applied at three quarters of the chord. This gives $c_l=2\pi\alpha$ in free air. Between walls the images are added. Their signs alternate.
""")

code(r'''
def lift_ratio(k, images=2000):
    """Lift between walls over lift in free air. k = c/h. Chord 1, vortex at 0, control point at 1/2."""
    n = np.arange(1, images + 1)
    x, h = 0.5, 1 / k
    own = 1 / (2 * np.pi * x)
    others = np.sum((-1.0) ** n * 2 * x / (2 * np.pi * (x**2 + (n * h) ** 2)))
    return own / (own + others)


k = np.linspace(0.02, 0.8, 60)
ratio = np.array([lift_ratio(q) for q in k])
exact = np.sinh(np.pi * k / 2) / (np.pi * k / 2)
sigma = np.pi**2 / 48 * k**2
print(f"largest difference between the sum and sinh(s)/s: {np.max(np.abs(ratio - exact)):.1e}")
fig, ax = plt.subplots()
ax.plot(k, 100 * (ratio - 1), color=ORANGE, lw=2.5, label="sum over the images")
ax.plot(k, 200 * sigma, "--", color=BLUE, label=r"$2\sigma$, first order")
ax.set(xlabel="chord / height", ylabel="lift too large by, %")
ax.legend()
plt.show()
''')

md(r"""
## 4. How long to average

A turbulent signal remembers its past for about one integral time scale $T_u$. The notes give the standard uncertainty of a mean over the time $T$ as $\sigma_u\sqrt{2T_u/T}$. We make many records of an artificial signal with a known $T_u$ and look at the scatter of their means. Then we act as if we had only **one** record.
""")

code(r'''
def signal(Tu, T, dt, n):
    """n records of a first-order autoregressive process with standard deviation 1."""
    a = np.exp(-dt / Tu)
    x = np.empty((n, int(round(T / dt))))
    x[:, 0] = rng.normal(size=n)
    e = rng.normal(size=x.shape) * np.sqrt(1 - a * a)
    for i in range(1, x.shape[1]):
        x[:, i] = a * x[:, i - 1] + e[:, i]
    return x


Tu, T, dt = 0.02, 20.0, 0.002
x = signal(Tu, T, dt, 400)
print(f"scatter of 400 means: {x.mean(axis=1).std():.4f}   formula: {np.sqrt(2*Tu/T):.4f}   wrong, sigma/sqrt(number of samples): {1/np.sqrt(x.shape[1]):.4f}")


def integral_scale(y, dt):
    """Integral of the autocorrelation up to its first zero, with FFT."""
    y = y - y.mean()
    n = len(y)
    f = np.fft.rfft(y, 2 * n)
    r = np.fft.irfft(f * f.conj())[:n] / np.arange(n, 0, -1)
    r /= r[0]
    stop = np.argmax(r <= 0)
    return dt * (r[:stop].sum() - 0.5)


print("time scale from single records:", np.round([integral_scale(y, dt) for y in x[:6]], 4), " true:", Tu)

one = x[0]
sizes = np.unique(np.logspace(0, 3, 25).astype(int))
err = [one[: len(one) // m * m].reshape(-1, m).mean(axis=1).std(ddof=1) / np.sqrt(len(one) // m) for m in sizes]
fig, ax = plt.subplots()
ax.semilogx(sizes * dt / Tu, err, "o-", color=BLUE, label="from blocks of one record")
ax.axhline(np.sqrt(2 * Tu / T), color=ORANGE, lw=2.5, label="formula")
ax.set(xlabel="length of a block / $T_u$", ylabel="uncertainty of the mean")
ax.legend()
plt.show()
''')

md(r"""
Short blocks are correlated and give an uncertainty that is far too small. Once the blocks are longer than about ten integral time scales, the result reaches a plateau. This works for any signal, also for one from a large eddy simulation.

## 5. Exercises

**1. Correlated errors.** Two pressures $p_0$ and $p$ are measured with the same sensor, which has a bias of 5 Pa. What happens to the error of $p_0-p$? Compare with two independent sensors, each with a standard uncertainty of 5 Pa.

**2. An open jet.** At the free edge of an open jet the pressure is constant, and the images of a vortex all have the same sign. Change `lift_ratio`. Does the lift become too large or too small?

**3. Variance.** Estimate from the 400 records how much the standard deviation of $u$ scatters from record to record. How much longer must one average for 1% in $\sigma_u$ than for 1% in $\bar u$, at a turbulence intensity of 10%?
""")
