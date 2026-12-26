md(r"""
# A helicopter in the airwake, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/helicopter-in-the-airwake.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/hover-in-airwake.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Thrust from a vertical wind
2. Power behind the hangar
3. Which gusts the rotor feels
4. The motion of the deck and quiet periods
5. Graduate: a pilot holds the height
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.optimize import brentq
from scipy.special import j1, erf
from scipy.signal import TransferFunction, lsim

plt.rcParams.update({"figure.figsize": (9, 3.2), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#3d6b54", "#7d8894"

m, R, sigma, tip, a, cd, rho, g = 9500, 8.2, 0.082, 220, 5.7, 0.01, 1.225, 9.81      # our example helicopter, SI units
A, W = np.pi * R**2, m * g
""")
md(r"""
## 1. Thrust from a vertical wind

**Intuition first.** Wind from below raises the angle of attack of a blade element at the radius $r$ by $w/\Omega r$. The lift grows by an amount proportional to $(\Omega r)^2\,w/(\Omega r)=\Omega r\,w$. Added up over the blades and over one turn:

$$\Delta T=\frac{\rho A\,\Omega R\,\sigma a}4\;\frac1A\int_A w\,dA.$$

We check this with a sum over blade elements in a wind that is not uniform.
""")
code(r"""
k = rho * A * tip * sigma * a / 4
r = R * (np.arange(200) + 0.5) / 200; psi = 2 * np.pi * (np.arange(360) + 0.5) / 360; rr, pp = np.meshgrid(r, psi, indexing="ij")
w = -1.3 + 0.8 * np.cos(rr * np.sin(pp) / 5)                                            # some vertical wind over the disk, m/s

chord = sigma * np.pi * R                                                             # chord of all blades together
dL = 0.5 * rho * (tip * rr / R)**2 * chord * a * w / (tip * rr / R)                    # change of lift per length
blades = dL.mean(1).sum() * R / 200
average = (w * rr).sum() / rr.sum()
print(f"k = {k:.0f} N per m/s")
print(f"blade elements: {blades:8.1f} N")
print(f"k times average: {k * average:7.1f} N")
print(f"behind the hangar, w = -1.31 m/s: {100 * k * -1.31 / W:.1f} % of the weight")
""")
md(r"""
## 2. Power behind the hangar

The thrust equals the weight again. The induced velocity follows from momentum theory with the wind $V$ in the plane of the rotor and $w_r$ through it:

$$v_i\sqrt{V^2+(v_i-w_r)^2}=v_h^2,\qquad P=T\,(1.15\,v_i-w_r)+P_0.$$
""")
code(r"""
vh = np.sqrt(W / (2 * rho * A))

def induced(V, w=0.0):
    return brentq(lambda v: v * np.hypot(V, v - w) - vh**2, 0, 60)

def power(V, w=0.0):
    P0 = rho * A * tip**3 * sigma * cd / 8 * (1 + 4.65 * (V / tip)**2)
    return W * (1.15 * induced(V, w) - w) + P0

U = 15.0
for name, V, w_ in [("no wind", 0, 0), ("beside the ship", 1.09 * U, -0.023 * U), ("above the deck", 1.00 * U, -0.087 * U)]:
    print(f"{name:16s} v_i = {induced(V, w_):5.2f} m/s   P = {power(V, w_) / 1e6:.2f} MW")

V = np.linspace(0, 25, 60)
plt.plot(V, [power(v) / 1e6 for v in V], color=GRAY, label="no vertical wind")
plt.plot(V, [power(v, -0.087 * v) / 1e6 for v in V], color=ORANGE, label=r"$w_r=-0.087\,U$")
plt.xlabel("wind, m/s"); plt.ylabel("power, MW"); plt.legend(); plt.show()
""")
md(r"""
## 3. Which gusts the rotor feels

A wave $w=\hat w\cos(2\pi x/\lambda)$ averaged over a disk leaves the part $|2J_1(\xi)/\xi|$ with $\xi=2\pi R/\lambda$. The numerical average shows the same.
""")
code(r"""
lam = np.linspace(0.3, 8, 300) * 2 * R; xi = 2 * np.pi * R / lam
exact = np.abs(2 * j1(xi) / xi)
number = [abs((np.cos(2 * np.pi * rr * np.cos(pp) / l) * rr).sum() / rr.sum()) for l in lam[::25]]
plt.plot(lam / (2 * R), exact, color=ORANGE, label="formula"); plt.plot(lam[::25] / (2 * R), number, "o", color=BLUE, label="sum over the disk")
plt.xlabel("wavelength / rotor diameter"); plt.ylabel("part that remains"); plt.legend(); plt.show()
print("largest difference:", np.abs(exact[::25] - number).max())
""")
md(r"""
**Look at the curve.** An eddy as long as the diameter has lost more than four fifths of its effect. This is why a helicopter hardly feels the small eddies behind the hangar in its thrust, while a small drone feels them all.

## 4. The motion of the deck and quiet periods

We add 60 waves with random phases around a period of 9 s. The velocity of the deck is what counts at touchdown. How long are the periods in which it stays below 0.5 m/s?
""")
code(r"""
rng = np.random.default_rng(3)
t = np.arange(0, 3600, 0.1); s, Tp = 0.6, 9.0

x = np.linspace(0.6, 1.5, 61); x = 0.5 * (x[1:] + x[:-1]) + rng.uniform(-0.5, 0.5, 60) * (x[1] - x[0])
amp = np.exp(-0.25 * ((x - 1) / 0.13)**2) ; amp *= s / np.sqrt((amp**2).sum() / 2); om = 2 * np.pi * x / Tp; ph = rng.uniform(0, 2 * np.pi, 60)
h = sum(b * np.cos(o * t + p) for b, o, p in zip(amp, om, ph)); v = sum(-b * o * np.sin(o * t + p) for b, o, p in zip(amp, om, ph))

calm = np.abs(v) < 0.5; edge = np.flatnonzero(np.diff(np.r_[0, calm.astype(int), 0])); length = (edge[1::2] - edge[::2]) * 0.1
print(f"sigma_v = {v.std():.3f} m/s, simple formula {2 * np.pi * s / Tp:.3f}")
print(f"slower than 0.5 m/s: {100 * calm.mean():.0f} % of the time, normal distribution {100 * erf(0.5 / np.sqrt(2) / v.std()):.0f} %")
print(f"calm periods of at least 6 s: {(length >= 6).sum()} in one hour, {100 * length[length >= 6].sum() / 3600:.0f} % of the time, longest {length.max():.0f} s")

j = t < 180
plt.plot(t[j], v[j], color=ORANGE); plt.axhline(0.5, color=RED, ls="--", lw=1); plt.axhline(-0.5, color=RED, ls="--", lw=1)
plt.fill_between(t[j], -1.5, 1.5, where=calm[j], color=GREEN, alpha=0.15); plt.xlabel("time, s"); plt.ylabel("velocity of the deck, m/s"); plt.show()
""")
md(r"""
## 5. Graduate: a pilot holds the height

$$\ddot h=\frac{w-\dot h}\tau-\omega_c^2h-2\zeta\omega_c\dot h,\qquad\tau=\frac mk,\qquad\frac{\hat h}{\hat w}=\frac{1/\tau}{\omega_c^2-\omega^2+i\omega(1/\tau+2\zeta\omega_c)}.$$

The artificial gusts below have a standard deviation of 0.35 m/s, as in our simulation with wind from 30° at 15 m/s, and a time scale of 0.5 s.
""")
code(r"""
tau = m / k; dt = 0.02; t = np.arange(0, 600, dt); T = 0.5; rng = np.random.default_rng(1)
q = np.exp(-dt / T); w = np.zeros(len(t)); e = rng.normal(size=len(t))
for i in range(1, len(t)): w[i] = q * w[i - 1] + np.sqrt(1 - q**2) * e[i]
w *= 0.35 / w.std()

print(f"tau = {tau:.2f} s\nbandwidth   height rms   command rms")
rows = []
for wc in [0.3, 0.7, 1.0, 2.0, 3.0]:
    den = [1, 1 / tau + 1.4 * wc, wc**2]
    _, h, _ = lsim(TransferFunction([1 / tau], den), w, t); _, p, _ = lsim(TransferFunction([1.4 * wc / tau, wc**2 / tau], den), w, t)
    rows.append((wc, h.std(), p.std())); print(f"{wc:6.1f}     {h.std():8.3f} m   {100 * p.std() / g:6.2f} % g")
rows = np.array(rows)
plt.plot(100 * rows[:, 2] / g, 100 * rows[:, 1], "o-", color=ORANGE); [plt.annotate(f"  {r_[0]:.1f} rad/s", (100 * r_[2] / g, 100 * r_[1])) for r_ in rows]
plt.xlabel("command of the pilot, % of g (rms)"); plt.ylabel("height, cm (rms)"); plt.show()
""")
md(r"""
**Look at the curve.** Precision has a price. Each step to a higher bandwidth buys less height and costs more work. A pilot chooses a point on this curve, and wind and deck motion decide which points are acceptable.

## 6. Exercises

1. Repeat part 1 with a wind that is up on one half of the disk and down on the other. What is left of the thrust? Compute the rolling moment as well.
2. Which wind speed gives the lowest power in part 2, without vertical wind? Compare it with the wind at which gusts reach a limit of 1.75 m/s.
3. Change the width 0.13 of the wave spectrum in part 4. What happens to the groups of waves and to the calm periods?
4. Add a delay of 0.3 s to the pilot in part 5 by integrating the equation step by step. At which bandwidth does the motion become unstable?
""")
