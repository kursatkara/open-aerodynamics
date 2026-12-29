md(r"""
# The wake of a swinging capsule in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/capsule-wake.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/capsule-wake.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The Strouhal number of a swing
2. The loop of the moment and its work
3. Average over many swings, and the error that is left
4. Pushed: a pulsation in resonance
5. Driven: a moment that comes late
6. A curve instead of a slope: the limit cycle
7. POD of a forced swing, one swing as one column
8. Exercises

All data here are synthetic. Nothing is a simulation of a flow or a measurement.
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
from scipy.signal import welch
from scipy.special import ive

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#b3261e", "#7d8894"
""")

md(r"""
## 1. The Strouhal number of a swing

**Intuition first.** The capsule is a mass on a spring, and the spring is the static stability $C_{m\alpha}<0$. A faster stream makes the spring stiffer, but it also carries the capsule farther in the same time. Counted in diameters, the length of one swing does not depend on the speed:

$$St_s=\frac{f_s d}{V}=\frac1{2\pi}\sqrt{\frac{-C_{m\alpha}\,\rho Sd^3}{2I}}$$

We compare it with two motions that Y. Ohmichi and others (2019) found in the wake of a capsule at rest at Mach 0.4: a pulsation at 0.0136 to 0.0159 and vortex shedding near 0.2.
""")
code(r'''
def swing_strouhal(rho, d, S, I, Cma):
    return np.sqrt(-Cma * rho * S * d**3 / (2 * I)) / (2 * np.pi)


model = swing_strouhal(1.2, 0.07, 0.00385, 1.55e-4, -0.09)
print(f"range model: St = {model:.4f}, one swing = {1 / model:.0f} diameters")

rho = np.linspace(0.01, 1.225, 300)
flight = swing_strouhal(rho, 0.9, np.pi * 0.45**2, 2.4, -0.1)
fig, ax = plt.subplots()
ax.plot(rho, flight, color=ORANGE, label="swing of a 0.9 m capsule")
ax.axhspan(0.0136, 0.0159, color=RED, alpha=0.2, label="pulsation, another shape, Mach 0.4")
ax.set(xlabel="density, kg/m³", ylabel="Strouhal number")
ax.legend()
plt.show()
''')

md(r"""
## 2. The loop of the moment

In a forced swing $\alpha=A\sin\phi$ the moment is $C_m=C_{m\alpha}\alpha+C\,\pi St_sA\cos\phi$. Its work over one swing is the area of the loop:

$$\oint C_m\,d\alpha=\pi^2St_sA^2C$$
""")
code(r'''
ST, A, CMA, C_TRUE = 0.0096, np.radians(13.2), -0.154, -0.29      # close to the forced swing of Kobayashi and others (2019)
phi = np.linspace(0, 2 * np.pi, 721)


def moment(phi, C):
    return CMA * A * np.sin(phi) + C * np.pi * ST * A * np.cos(phi)


fig, ax = plt.subplots()
for C, c in ((C_TRUE, BLUE), (0.29, RED)):
    alpha, cm = A * np.sin(phi), moment(phi, C)
    work = np.trapezoid(cm, alpha)
    print(f"C = {C:+.2f}: work by integration {work:+.3e}, by the formula {np.pi**2 * ST * A**2 * C:+.3e}")
    ax.plot(np.degrees(alpha), cm, color=c, label=f"C = {C:+.2f}")
    ax.annotate("", (np.degrees(alpha[190]), cm[190]), (np.degrees(alpha[165]), cm[165]), arrowprops={"color": c, "arrowstyle": "-|>"})
ax.set(xlabel="angle from trim, degrees", ylabel=r"$C_m$")
ax.legend()
plt.show()
''')
md(r"""
Clockwise loops feed the swing, counterclockwise loops damp it.
""")

md(r"""
## 3. Average over many swings

The wake has motions that do not know the phase of the swing. We make them as oscillators that noise drives: a pulsation, shedding, and turbulence. The size is chosen, not measured.

The coefficient follows from the part of the moment in phase with the rate. Its standard error is

$$\sigma_C=\frac1{\pi St_sA}\sqrt{\frac{St_s\,G(St_s)}{N}}$$

where $G$ is the one-sided spectrum of the fluctuation.
""")
code(r'''
PARTS = [(0.016, 0.25, 0.25), (0.18, 0.12, 0.70), (0.6, 1.0, 0.67)]      # Strouhal number, damping ratio, share of the standard deviation


def G(f, size):
    """One-sided spectrum of the fluctuation per unit of Strouhal number."""
    total = 0.0
    for f0, zeta, share in PARTS:
        w, wn = 2 * np.pi * f, 2 * np.pi * f0
        total = total + (size * share) ** 2 * 8 * zeta * wn**3 / ((wn**2 - w**2) ** 2 + (2 * zeta * wn * w) ** 2)
    return total


def fluctuation(n, ds, size, rng):
    """A random record with this spectrum: noise is shaped in Fourier space. Twice the length avoids a periodic record."""
    f = np.fft.rfftfreq(2 * n, ds)
    z = rng.normal(size=f.size) + 1j * rng.normal(size=f.size)
    z[0] = 0
    return np.fft.irfft(z * np.sqrt(G(f, size) * 2 * n / (4 * ds)), 2 * n)[:n]


rng = np.random.default_rng(1)
SIZE, M, N = 0.0025, 200, 30
ds = 1 / ST / M
phase = 2 * np.pi * np.arange(N * M) / M
record = moment(phase, C_TRUE) + fluctuation(N * M, ds, SIZE, rng)


def damping(record, A):
    phase = 2 * np.pi * np.arange(record.size) / M
    return 2 * np.mean(record * np.cos(phase)) / (np.pi * ST * A)


mean = record.reshape(N, M).mean(axis=0)
fig, (left, right) = plt.subplots(1, 2, figsize=(11, 4))
a = np.degrees(A * np.sin(phase[:M]))
for one in record.reshape(N, M)[:8]:
    left.plot(a, one, color=GRAY, lw=0.6)
left.plot(np.append(a, a[0]), np.append(mean, mean[0]), color=ORANGE, lw=2.5)
left.set(xlabel="angle from trim, degrees", ylabel=r"$C_m$", title="single swings and their average")
long = fluctuation(400 * M, ds, SIZE, rng)
f, P = welch(long, fs=1 / ds, nperseg=8192)
right.loglog(f[1:], P[1:], color=GRAY, lw=0.8, label="from a long record")
right.loglog(f[1:], G(f[1:], SIZE), color=BLUE, label="formula")
right.axvline(ST, color=ORANGE, ls="--", label="swing")
right.set(xlabel="Strouhal number", ylabel="G", xlim=(2e-3, 1)); right.legend(fontsize=9)
plt.tight_layout(); plt.show()
print(f"C put in {C_TRUE}, C from {N} swings {damping(record, A):.3f}")
''')
code(r'''
def scatter(N, A, runs=300):
    base = CMA * A * np.sin(2 * np.pi * np.arange(N * M) / M) + C_TRUE * np.pi * ST * A * np.cos(2 * np.pi * np.arange(N * M) / M)
    return np.std([damping(base + fluctuation(N * M, ds, SIZE, rng), A) for _ in range(runs)])


print("amplitude   N   scatter of C   formula")
for deg, n in ((13.2, 1), (13.2, 30), (5, 30), (2, 30)):
    a = np.radians(deg)
    print(f"{deg:7.1f}   {n:3d} {scatter(n, a):12.3f} {np.sqrt(ST * G(ST, SIZE) / n) / (np.pi * ST * a):11.3f}")
''')
md(r"""
Small swings are the ones that a wake drives most, and their damping is the hardest to measure.
""")

md(r"""
## 4. Pushed: a pulsation in resonance

We need the motion with an additional moment and with a delay. Per diameter flown, $s=Vt/d$:

$$\alpha''=\kappa\left[C_{m\alpha}\alpha-C_{m,a}(\alpha)+C_{m,a}(\alpha(s-\tau))+\tfrac12C_f\,\alpha'+c\sin(2\pi St_bs)\right],\qquad\kappa=\frac{(2\pi St_s)^2}{-C_{m\alpha}}$$

$C_{m\alpha}$ is the static slope of the whole capsule. The moment of the back, $C_{m,a}$, is taken away at the present angle and added at the earlier one.
""")
code(r'''
def back(a, P, peak):
    """Moment of the back: one peak of size P at the angle 'peak' (radians)."""
    return -P * a / peak * np.exp(0.5 * (1 - (a / peak) ** 2))


def fly(St, Cma, Cf, a0, swings, tau=0.0, P=0.0, peak=np.radians(7), push=0.0, Sb=0.016, steps=1000):
    """Central differences with a delay of whole steps. Returns the time in swings and the angle in radians."""
    h = 1 / St / steps
    k, lag, n = (2 * np.pi * St) ** 2 / -Cma, int(round(tau / h)), swings * steps
    a = np.empty(n + 1); a[0] = a[1] = a0
    g = k * Cf / 4 * h
    for i in range(1, n):
        m = Cma * a[i] - back(a[i], P, peak) + back(a[max(i - lag, 0)], P, peak) + push * np.sin(2 * np.pi * Sb * i * h)
        a[i + 1] = (2 * a[i] - (1 + g) * a[i - 1] + h * h * k * m) / (1 - g)
    return np.arange(n + 1) / steps, a


c = np.sqrt(2) * 2e-4                   # a standard deviation of 0.0002, read from the figure of Ohmichi and others
fig, ax = plt.subplots()
for ratio, col in ((1.0, ORANGE), (0.0159 / ST, BLUE)):
    t, a = fly(ST, CMA, C_TRUE, 0.0, 40, push=c, Sb=ratio * ST)
    ax.plot(t, np.degrees(a), color=col, lw=1, label=f"pulsation / swing = {ratio:.2f}")
    print(f"ratio {ratio:.2f}: steady amplitude {np.degrees(np.abs(a[t > 35]).max()):.2f} degrees")
print(f"formula at resonance: {np.degrees(c / (np.pi * ST * -C_TRUE)):.2f} degrees")
ax.set(xlabel="number of swings", ylabel="angle, degrees"); ax.legend()
plt.show()
''')

md(r"""
## 5. Driven: a moment that comes late

For a sine a delay gives

$$C_{lag}=-2\frac{V\tau}d\,C_{m\alpha,a}\,\frac{\sin\omega\tau}{\omega\tau},\qquad \omega\tau=2\pi St_s\frac{V\tau}d$$

We compare the formula with the growth of the computed motion. The back is weak here, so that it hardly changes the frequency.
""")
code(r'''
def growth_to_C(t, a, St, Cma):
    """Damping coefficient from the logarithm of the peaks, by A_(n+1)/A_n = exp(pi^2 St C / |Cma|)."""
    i = np.where((np.abs(a[1:-1]) > np.abs(a[:-2])) & (np.abs(a[1:-1]) >= np.abs(a[2:])))[0] + 1
    i = i[t[i] > 1]
    return np.polyfit(t[i], np.log(np.abs(a[i])), 1)[0] * -Cma / (np.pi**2 * St)


St, slope, peak = 0.01, -0.005, np.radians(7)
P = -slope * peak / np.exp(0.5)         # the slope of the curve at zero is -P sqrt(e) / peak
taus = np.array([2, 5, 8, 12, 18, 25, 32, 40, 48])
C = [growth_to_C(*fly(St, -0.1, 0.0, np.radians(0.05), 12, tau=t, P=P, peak=peak), St, -0.1) for t in taus]
x = np.linspace(0.01, 50, 200)
fig, ax = plt.subplots()
ax.plot(taus, C, "o", color=ORANGE, label="computed motion")
ax.plot(x, -2 * x * slope * np.sinc(2 * St * x), color=BLUE, label="formula")
ax.plot(x[x < 30], -2 * x[x < 30] * slope, "--", color=GRAY, label="short delay")
ax.set(xlabel=r"delay $V\tau/d$", ylabel="C"); ax.legend()
plt.show()
''')

md(r"""
## 6. A curve instead of a slope

With one peak $-P$ at $\alpha_*$ the back acts, over a swing of amplitude $A$, like a straight line with the slope $-(P/\alpha_*)\,g(A/\alpha_*)$,

$$g(X)=e^{1/2-X^2/4}\left[I_0(X^2/4)-I_1(X^2/4)\right]$$

The swing settles where $C_f+C_a(A)=0$.
""")
code(r'''
def g(X):
    q = X**2 / 4
    return np.exp(0.5) * (ive(0, q) - ive(1, q))        # ive = I exp(-q)


def C_back(A, tau, P, peak, St):
    return 2 * tau * P / peak * np.sinc(2 * St * tau) * g(A / peak)


par = dict(tau=8.0, P=0.003, peak=np.radians(7))
limit = brentq(lambda A: C_back(A, St=0.01, **par) - 0.2, 1e-4, 0.5)
fig, ax = plt.subplots()
for start, col in ((1, ORANGE), (18, BLUE)):
    t, a = fly(0.01, -0.1, -0.2, np.radians(start), 40, **par)
    ax.plot(t, np.degrees(a), color=col, lw=0.8, label=f"start at {start}°")
    print(f"start {start:2d} degrees: ends at {np.degrees(np.abs(a[t > 38]).max()):.2f}")
for y in (1, -1):
    ax.axhline(y * np.degrees(limit), color="k", ls="--")
print(f"averaging: {np.degrees(limit):.2f} degrees (the shift of the frequency is left out)")
ax.set(xlabel="number of swings", ylabel="angle, degrees"); ax.legend()
plt.show()
''')

md(r"""
## 7. POD of a forced swing

**Intuition first.** The body moves, and the wake moves with it. If each picture is one column, the first modes show this motion and nothing else. K. Kobayashi and others (2019) use a *whole swing* as one column. The mean of the columns is then the flow at each phase, and the modes describe what differs between the swings.

We test this with a synthetic wake along a line: a part that follows the swing with a delay, and shedding with a frequency that wanders.
""")
code(r'''
rng = np.random.default_rng(3)
x = np.linspace(0, 6, 120)
N, m = 30, 100
s = np.arange(N * m) / ST / m
follow = np.outer(np.exp(-((x - 1.5) ** 2)), np.sin(2 * np.pi * ST * (s - 8)))                       # late by 8 diameters
wander = 2 * np.pi * 0.17 * s + np.cumsum(rng.normal(scale=0.5, size=s.size))                        # phase of the shedding
shed = 0.25 * (1 - np.exp(-x))[:, None] * np.cos(2 * np.pi * x[:, None] / 4 - wander[None, :])       # wavelength 4 d
field = follow + shed

plain = np.linalg.svd(field - field.mean(axis=1, keepdims=True), compute_uv=False) ** 2
Y = field.reshape(x.size, N, m).transpose(0, 2, 1).reshape(x.size * m, N)          # one swing = one column
ybar = Y.mean(axis=1, keepdims=True)
U, sv, Vt = np.linalg.svd(Y - ybar, full_matrices=False)

fig, (left, right) = plt.subplots(1, 2, figsize=(11, 4))
left.semilogy(np.arange(1, 11), plain[:10] / plain.sum(), "o-", color=GRAY, label="one picture = one column")
left.semilogy(np.arange(1, 11), sv[:10] ** 2 / np.sum(sv**2), "o-", color=ORANGE, label="one swing = one column")
left.set(xlabel="mode", ylabel="share of the variance", ylim=(1e-3, 1)); left.legend(fontsize=9)
true = follow[:, :m]
right.plot(np.arange(m) / m, true[30], color="k", label="part that follows, put in")
right.plot(np.arange(m) / m, ybar.reshape(x.size, m)[30], "--", color=ORANGE, label="mean column")
right.set(xlabel="phase, swings", ylabel=f"signal at x = {x[30]:.1f} d"); right.legend(fontsize=9)
plt.tight_layout(); plt.show()
print("singular values above round-off:", int(np.sum(sv > 1e-10 * sv[0])), "for", N, "swings")
print(f"shares: plain {plain[0] / plain.sum():.2f} in mode 1, swings {np.sum(sv[:8]**2) / np.sum(sv**2):.2f} in the first eight modes")
''')
md(r"""
The plain POD puts the forced motion into its first mode. With whole swings as columns the forced motion is in the mean column, and the shedding, whose phase differs from swing to swing, is spread over nearly all modes. Here the first eight of 29 modes hold about two thirds of the variance. In the published simulation, with a real wake, they hold only about one third. No single mode is "the shedding", and thirty columns are few to describe it.
""")

md(r"""
## 8. Exercises

1. **A loop with noise.** Take single swings of 2° from section 3 and count how many of 200 give the wrong sign of $C$. Compare with a normal distribution.
2. **Fading memory.** Replace the delay in `fly` by $\tau\,\dot C_{m,a}+C_{m,a}=C_{m,a}(\alpha)$. Find the damping coefficient for several $\tau$ and compare with $-2(V\tau/d)\,C_{m\alpha,a}/[1+(\omega\tau)^2]$.
3. **A crossing.** Let $St_s$ rise slowly through a fixed pulsation, as in a descent. How large does the swing become, and how does it depend on the speed of the crossing?
4. **Two frequencies.** Plan two forced swings that tell a true delay from a fading memory. Which frequencies do you choose, and how many swings do you need?
5. **Graduate: a locked pulsation.** Let the frequency of the pulsation follow the swing when the two are close. When does the swing grow beyond the limit of section 4?

Solutions are left out on purpose. Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
