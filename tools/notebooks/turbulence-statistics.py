# Cells of notebooks/turbulence-statistics.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Turbulence statistics in Python: averages, scales, spectra

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/turbulence-statistics.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/how-long-to-average.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

We make a turbulent record whose true statistics are known. Then we measure it as in a laboratory and see how close we come.

1. A record with a known spectrum
2. Correlation and integral scale
3. The error of an average
4. Spectra: periodogram and Welch's method
5. The model spectrum, and the size of the smallest eddies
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
from scipy import signal
from scipy.optimize import fsolve

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, RED = "#c9450c", "#1f5fae", "#7d8894", "#b3261e"
rng = np.random.default_rng(1)
""")

md(r"""
## 1. A record with a known spectrum

The simplest signal with a memory: each value keeps a part $r$ of the one before and gets a new random part,

$$u'_{n+1}=r\,u'_n+\sigma_u\sqrt{1-r^2}\;z_n,\qquad r=e^{-\Delta t/\mathcal T}.$$

Its correlation is $\rho=e^{-\tau/\mathcal T}$. **Intuition first.** $\mathcal T$ is the time after which the signal has forgotten where it was.
""")

code(r'''
U, sigma, T_int, dt = 10.0, 1.5, 1.0, 0.05                # m/s, m/s, s, s


def record(n, seed=None):
    g = np.random.default_rng(seed)
    r = np.exp(-dt / T_int)
    z = g.standard_normal(n)
    z[0] /= np.sqrt(1 - r**2)                             # so that the first value has the full variance
    return U + sigma * signal.lfilter([np.sqrt(1 - r**2)], [1, -r], z)


u = record(20_000, 3)
t = np.arange(u.size) * dt
fig, ax = plt.subplots()
ax.plot(t[:1200], u[:1200], color=BLUE, lw=1)
ax.axhline(u.mean(), color=GRAY, ls="--")
ax.set(xlabel="time, s", ylabel="speed, m/s")
plt.show()
print(f"mean {u.mean():.2f} m/s, standard deviation {u.std(ddof=1):.2f} m/s, intensity {100 * u.std() / u.mean():.1f}%")
''')

md(r"""
## 2. Correlation and integral scale

The correlation is computed with the FFT. The integral is stopped where $\rho$ first crosses zero, because the tail of a measured correlation is noise.
""")

code(r'''
def autocorrelation(u):
    x = u - u.mean()
    n = x.size
    X = np.fft.rfft(x, 2 * n)                             # zeros behind the record: no wrap-around
    c = np.fft.irfft(np.abs(X) ** 2)[:n] / np.arange(n, 0, -1)
    return c / c[0]


rho = autocorrelation(u)
stop = np.argmax(rho < 0)
T_est = np.trapezoid(rho[:stop], dx=dt)
fig, ax = plt.subplots()
lag = np.arange(400) * dt
ax.plot(lag, rho[:400], color=ORANGE, lw=2.5, label="from the record")
ax.plot(lag, np.exp(-lag / T_int), "--", color=GRAY, label="exact")
ax.set(xlabel=r"time shift $\tau$, s", ylabel=r"$\rho$")
ax.legend()
plt.show()
print(f"integral time scale {T_est:.2f} s (exact {T_int}), length scale {U * T_est:.1f} m")
''')

md(r"""
## 3. The error of an average

Theory: $\sigma_{\langle u\rangle}=\sigma_u\sqrt{2\mathcal T/T}$ for the mean, and a relative error of $\sqrt{2\mathcal T/T}$ for the variance of this signal. We check both with 400 records of each length.
""")

code(r'''
lengths = np.array([5, 10, 20, 50, 100, 200, 500])
means, variances = [], []
for T in lengths:
    many = np.array([record(int(T / dt), 1000 + k) for k in range(400)])
    means.append(many.mean(axis=1).std())
    variances.append((many.var(axis=1) / sigma**2).std())
fig, ax = plt.subplots()
ax.loglog(lengths, np.array(means) / sigma, "o", color=ORANGE, label=r"mean, in units of $\sigma_u$")
ax.loglog(lengths, variances, "s", color=BLUE, label="variance, relative")
ax.loglog(lengths, np.sqrt(2 * T_int / lengths), "--", color=GRAY, label=r"$\sqrt{2\mathcal{T}/T}$")
ax.set(xlabel=r"averaging time / $\mathcal{T}$", ylabel="standard deviation of the result")
ax.legend()
plt.show()
''')

md(r"""
Both follow the same line. But the mean is multiplied by $\sigma_u$, which is small compared with $\overline u$, while the variance is compared with itself. This is why intensities converge so much later than means.

**With real data the truth is unknown.** Cut the record into batches much longer than $\mathcal T$. The scatter of the batch means gives the error without any model of the correlation.
""")

code(r'''
batches = u.reshape(20, -1).mean(axis=1)                  # 20 batches of 50 s
print(f"error of the mean from batches: {batches.std(ddof=1) / np.sqrt(20):.3f} m/s")
print(f"error of the mean from the formula: {sigma * np.sqrt(2 * T_int / t[-1]):.3f} m/s")
''')

md(r"""
## 4. Spectra

The exact one-sided spectrum of the sampled signal is known:

$$S(f)=\frac{2\Delta t\,\sigma_u^2(1-r^2)}{1+r^2-2r\cos(2\pi f\Delta t)}$$
""")

code(r'''
r = np.exp(-dt / T_int)
exact = lambda f: 2 * dt * sigma**2 * (1 - r**2) / (1 + r**2 - 2 * r * np.cos(2 * np.pi * f * dt))
f1, S1 = signal.periodogram(u, fs=1 / dt)
f2, S2 = signal.welch(u, fs=1 / dt, nperseg=1024, window="hann", noverlap=512)
fig, ax = plt.subplots()
ax.loglog(f1[1:], S1[1:], color=GRAY, lw=0.5, label="periodogram")
ax.loglog(f2[1:], S2[1:], color=ORANGE, lw=2.5, label="Welch, 1024 samples")
ax.loglog(f2[1:], exact(f2[1:]), "k--", lw=1.5, label="exact")
ax.set(xlabel="frequency, Hz", ylabel=r"$S_u$, m$^2$/s", ylim=(1e-5, 1e2))
ax.legend()
plt.show()
print(f"variance {u.var():.3f}, sum of the periodogram {S1[1:].sum() * f1[1]:.3f}, sum of Welch {S2[1:].sum() * f2[1]:.3f}")
print(f"relative scatter of the periodogram: {np.std(S1[1:-1] / exact(f1[1:-1])):.2f}")
''')

md(r"""
The periodogram scatters by 100%, no matter how long the record is. The sum over all frequencies returns the variance. Welch loses a little at the low end, because pieces of 51 s cannot contain slower changes.

## 5. The model spectrum

S. B. Pope's model joins the energetic, inertial and dissipative ranges:

$$E(\kappa)=1.5\,\varepsilon^{2/3}\kappa^{-5/3}\,f_L(\kappa L)\,f_\eta(\kappa\eta),\quad f_L=\left(\frac{\kappa L}{\sqrt{(\kappa L)^2+c_L}}\right)^{11/3},\quad f_\eta=e^{-5.2\left\{[(\kappa\eta)^4+c_\eta^4]^{1/4}-c_\eta\right\}}$$

$c_L$ and $c_\eta$ follow from two conditions: the area is $k$, and the area of $2\nu\kappa^2E$ is $\varepsilon$. We use $L=k^{3/2}/\varepsilon$, $k=1$ and $L=1$, so $\varepsilon=1$ and $\nu=1/Re$.
""")

code(r'''
def model(Re):
    nu = 1 / Re
    eta = nu**0.75
    q = np.geomspace(1e-3, 40 / eta, 4000)

    def E(c):
        fL = (q / np.sqrt(q**2 + c[0])) ** (11 / 3)
        fe = np.exp(-5.2 * (((q * eta) ** 4 + c[1] ** 4) ** 0.25 - c[1]))
        return 1.5 * q ** (-5 / 3) * fL * fe

    area = lambda y: np.trapezoid(y * q, np.log(q))
    c = fsolve(lambda c: [area(E(c)) - 1, area(2 * nu * q**2 * E(c)) - 1], [6.0, 0.4])
    return q, E(c), eta, c


fig, ax = plt.subplots()
for Re, col in ((1e3, BLUE), (1e5, ORANGE), (1e7, RED)):
    q, E, eta, c = model(Re)
    ax.loglog(q, E, color=col, lw=2.5, label=f"Re = {Re:.0e}, $L/\\eta$ = {1/eta:.0f}")
    print(f"Re = {Re:.0e}: c_L = {c[0]:.2f}, c_eta = {c[1]:.3f}, Re_lambda = {np.sqrt(20 / 3 * Re):.0f}")
ax.set(xlabel=r"$\kappa L$", ylabel="$E$", ylim=(1e-12, 1), xlim=(0.1, 1e6))
ax.legend()
plt.show()
''')

md(r"""
A higher Reynolds number does not change the large eddies. It only makes the tail longer.

**How much of the energy does a grid hold?** A grid with cells of size $h$ shows no waves shorter than $2h$.
""")

code(r'''
q, E, eta, _ = model(1e6)
part = np.cumsum(E * q * np.log(q[1] / q[0]))
for h in (1, 0.3, 0.1, 0.03, 0.01):
    print(f"cells of {h:5.2f} L: {100 * np.interp(np.pi / h, q, part):5.1f}% of the energy")
print("cells per L for eta-size waves:", round(1 / (2 * eta)))
''')

md(r"""
## 6. Exercises

**1. Oversampling.** Sample the signal of section 1 ten times as often, for the same time $T$. Does the error of the mean change? Explain with $\mathcal T$.

**2. Aliasing.** Add a sine of 13 Hz with an amplitude of 0.5 m/s to the record. At which frequency does it appear in the spectrum when $\Delta t=0.05$ s?

**3. The dissipation peak.** At which $\kappa\eta$ is $\kappa^2E$ largest in the model spectrum? How many $\eta$ is this wavelength? What does this say about the cells of a direct simulation?
""")
