md(r"""
# Drones in urban wind, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/drones-in-urban-wind.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/hover-in-gusts.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. One gust
2. Turbulence and the load factor
3. A drone that holds its place
4. How often a landing site is closed
5. Graduate: the fastest route
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. SI units throughout.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import quad
from scipy.optimize import brentq
from scipy.signal import welch
from scipy.special import gamma

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#3d6b54", "#7d8894"
RHO, G0 = 1.225, 9.81
""")
md(r"""
## 1. One gust

**Intuition first.** A sudden vertical gust $w$ raises the angle of attack by $w/V_a$ and pushes the aircraft up. The aircraft gives way, and after the time $\tau_h$ it moves with the air. Light aircraft are pushed hard and give way fast.

$$\Delta n=\frac{\rho aV_a}{2\,m/S}\,\frac wg,\qquad\tau_h=\frac{2\,m/S}{\rho aV_a}$$
""")
code(r'''
heave = lambda V, q, a=5.0: 2 * q / (RHO * a * V)                 # q = m/S
craft = {"small wing drone": (5, 15), "large drone": (29, 35), "light aircraft": (60, 45), "airliner, landing": (550, 75)}
for name, (q, V) in craft.items():
    t = heave(V, q); print(f"{name:18s} tau_h = {t:5.2f} s   load factor for 1 m/s: {1 / (G0 * t):.3f}")
''')
md(r"""
## 2. Turbulence and the load factor

We make artificial turbulence with the correlation $e^{-t/T_w}$, let the aircraft answer, and compare the standard deviation with

$$\sigma_n=\frac{\sigma_w}{g\tau_h}\sqrt{\frac{\tau_h}{\tau_h+T_w}},\qquad T_w=\frac L{V_a}.$$
""")
code(r'''
def turbulence(sigma, T, dt, n, rng):
    """Gaussian signal with the autocorrelation exp(-t/T) (exact update)."""
    a = np.exp(-dt / T); noise = rng.normal(size=n) * sigma * np.sqrt(1 - a**2); u = np.empty(n); u[0] = sigma * rng.normal()
    for i in range(1, n):
        u[i] = a * u[i - 1] + noise[i]
    return u


def load_factor(w, tau, dt):
    """Vertical motion of the aircraft and the load factor beyond 1."""
    z, k, n = w[0], 1 - np.exp(-dt / tau), np.empty_like(w)
    for i, g in enumerate(w):
        n[i] = (g - z) / (tau * G0); z += k * (g - z)
    return n


rng = np.random.default_rng(1); dt, sw, L = 0.005, 1.5, 20.0
fig, ax = plt.subplots(1, 2, figsize=(12, 4))
for (name, (q, V)), c in zip(list(craft.items())[:3], (ORANGE, GREEN, BLUE)):
    tau, T = heave(V, q), L / V; w = turbulence(sw, T, dt, 200_000, rng); n = load_factor(w, tau, dt)
    formula = sw / (G0 * tau) * np.sqrt(tau / (tau + T)); print(f"{name:18s} sigma_n: signal {n.std():.3f}, formula {formula:.3f}")
    f, S = welch(n, 1 / dt, nperseg=8192); ax[0].semilogx(f[1:], (f * S)[1:], color=c, label=name)
    if name == "small wing drone":
        t = np.arange(4000) * dt; ax[1].plot(t, 1 + n[:4000], color=c, lw=0.9); ax[1].axhline(0, color=RED, ls="--"); worst = 1 + n.min()
ax[0].set(xlabel="frequency, Hz", ylabel="$f\\,S_n$"); ax[0].legend(); ax[1].set(xlabel="time, s", ylabel="load factor $n$", title="small wing drone"); plt.show()
print(f"lowest load factor of the small drone in {200_000 * dt / 60:.0f} minutes: {worst:.2f}")
''')
md(r"""
The spectrum $fS_n$ shows at which frequencies the load is made. For the small drone it lies above 1 Hz, where controllers and structures respond as well.

## 3. A drone that holds its place

Mass $m$, drag area $f$, a controller with the bandwidth $\omega_c$ and a largest tilt. The tilt follows its command within 0.12 s.
""")
code(r'''
def hold(U=8.0, intensity=0.25, L=20.0, m=1.5, f=0.03, wc=1.5, tilt=35.0, dt=0.02, T=150.0, seed=4):
    """Path of the drone (m) and its tilt (degrees). The wind has the mean U along x."""
    rng = np.random.default_rng(seed); n = int(T / dt); c = 0.5 * RHO * f / m; limit = G0 * np.tan(np.radians(tilt))
    wind = np.c_[U + turbulence(intensity * U, L / U, dt, n, rng), turbulence(0.8 * intensity * U, L / U, dt, n, rng)]
    p, v, I = np.zeros(2), np.zeros(2), np.array([-c * U**2, 0.0]); a = I.copy(); path = np.empty((n, 3))
    for i, W in enumerate(wind):
        drag = c * np.linalg.norm(W - v) * (W - v)
        want = I - wc**2 * p - 1.6 * wc * v; size = np.linalg.norm(want)
        if size > limit:
            want *= limit / size                                       # at the largest tilt
        else:
            I = I - 0.15 * wc**3 * p * dt                              # slow part that learns the mean wind
        a = a + (1 - np.exp(-dt / 0.12)) * (want - a); v = v + dt * (a + drag); p = p + dt * v
        path[i] = *p, np.degrees(np.arctan(np.linalg.norm(a) / G0))
    return path[int(30 / dt):], wind


fig, ax = plt.subplots(1, 2, figsize=(12, 4.5))
for U, c in ((14, ORANGE), (8, BLUE)):
    path, _ = hold(U); ax[0].plot(path[:, 0], path[:, 1], color=c, lw=0.8, label=f"{U} m/s: rms {path[:, 0].std():.2f} m along, {path[:, 1].std():.2f} m across")
ax[0].set(aspect="equal", xlabel="along the wind, m", ylabel="across, m"); ax[0].legend(fontsize=9)
speeds = np.arange(2, 17, 2); dev = [np.mean([hold(U, seed=s)[0][:, 0].std() for s in range(3)]) for U in speeds]
ax[1].loglog(speeds, dev, "o-", color=ORANGE); ax[1].loglog(speeds, dev[2] * (speeds / speeds[2])**2, "--", color=GRAY, label="$U^2$"); ax[1].set(xlabel="mean wind, m/s", ylabel="rms deviation, m"); ax[1].legend(); plt.show()
print("largest steady wind:", round(np.sqrt(2 * 1.5 * G0 * np.tan(np.radians(35)) / (RHO * 0.03)), 1), "m/s")
''')
md(r"""
## 4. How often a landing site is closed

Weibull distribution of the hourly mean wind with the shape $k=2$.
""")
code(r'''
def above(u, mean, k=2.0):
    return np.exp(-(u * gamma(1 + 1 / k) / mean)**k)


u = np.linspace(0, 20, 200)
for mean, c in ((4, GREEN), (5, BLUE), (7, ORANGE)):
    plt.semilogy(u, 100 * above(u, mean), color=c, lw=2.5, label=f"mean {mean} m/s"); print(f"mean {mean} m/s: above 12 m/s for {100 * above(12, mean):.2f}% of the time, {365 * above(12, mean):.1f} days a year")
plt.axvline(12, color=RED, ls="--"); plt.ylim(1e-2, 100); plt.xlabel("hourly mean wind, m/s"); plt.ylabel("time above, %"); plt.legend(); plt.show()
''')
md(r"""
## 5. Graduate: the fastest route

With $\cos\theta/(V_a+U\cos\theta)$ constant and $\theta=0$ at the top $z_t$, the route follows from two integrals. We choose $z_t$ so that the distance is 1 km. The substitution $z=z_t-(z_t-z_0)s^2$ removes the singularity at the top.
""")
code(r'''
Va, z0, D = 15.0, 20.0, 1000.0
U = lambda z: 8 * (z / 60)**0.3


def half(zt):
    """Distance and time from the start to the top of the route."""
    c = 1 / (Va + U(zt))

    def rates(s):
        z = zt - (zt - z0) * s**2; C = min(1 - 1e-15, c * Va / (1 - c * U(z)))
        return z, C, 2 * (zt - z0) * s / (Va * np.sqrt(1 - C**2))         # dt/ds

    x = quad(lambda s: rates(s)[2] * (U(rates(s)[0]) + Va * rates(s)[1]), 1e-6, 1)[0]
    return x, quad(lambda s: rates(s)[2], 1e-6, 1)[0]


zt = brentq(lambda z: 2 * half(z)[0] - D, z0 + 0.1, 400); t = 2 * half(zt)[1]
print(f"top at {zt:.0f} m, time {t:.1f} s, straight along 20 m: {D / (Va + U(z0)):.1f} s")
theta0 = np.degrees(np.arccos((1 / (Va + U(zt))) * Va / (1 - U(z0) / (Va + U(zt))))); print(f"angle of the airspeed at the start: {theta0:.0f} degrees")
print(f"against the wind: {D / (Va - U(z0)):.0f} s at 20 m, {D / (Va - U(120)):.0f} s at 120 m")
''')
md(r"""
## 6. Exercises

1. Add the energy of the climb: a drone of 1.5 kg needs 120 W in cruise and $mg\dot z/0.6$ more in a climb. For which distance does it pay to climb from 20 to 100 m in the wind of part 5?
2. In part 3, find the bandwidth $\omega_c$ that keeps the drone within 0.3 m (rms) at 14 m/s. What happens if the tilt follows only within 0.4 s?
3. Count how often per hour the load factor of the small drone falls below zero, and compare with Rice's formula. Why does the count depend on the time step?
4. A route crosses three wakes, each 40 m long, with $\sigma_w=2.5$ m/s and quiet air between them. Compare the distribution of $n$ with a normal distribution of the same standard deviation.
5. *Graduate.* Solve part 5 with dynamic programming on a grid of heights and compare the time. Which angles between grid points do you need?
""")
