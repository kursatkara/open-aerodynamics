md(r"""
# Sonic boom and low-boom shaping in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/sonic-boom.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/mach-waves-sonic-boom.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. From the area of the airplane to Whitham's function
2. The wave on its way
3. The advance in the atmosphere
4. The least boom
5. A shape for a flat top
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
from scipy.integrate import quad
from scipy.special import erf

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#b3261e", "#2e6f57", "#7d8894"
G = 1.4
""")

md(r"""
## 1. From the area to Whitham's function

$$F(y)=\frac1{2\pi}\int_0^y\frac{A_e''(x)}{\sqrt{y-x}}\,dx$$

The slope $A_e'$ is given on a grid. Between two points $A_e''$ is constant, and the integral of $1/\sqrt{y-x}$ is known. So no point of the integral is singular. All lengths are parts of the airplane length.
""")
code(r'''
def whitham(x, slope, y):
    """F at the points y from the slope of the equivalent area at the points x (straight lines between them)."""
    second = np.diff(slope) / np.diff(x)
    left = np.sqrt(np.maximum(y[:, None] - x[:-1], 0))
    right = np.sqrt(np.maximum(y[:, None] - x[1:], 0))
    return (left - right) @ second / np.pi


def bump(x, a, b):
    """Smooth hill between a and b with the area 1."""
    return np.where((x > a) & (x < b), (1 - np.cos(2 * np.pi * (x - a) / (b - a))) / (b - a), 0)


# test: a cone with the slope 0.1 has F = 0.02 sqrt(y)
x = np.linspace(0, 1, 201)
print("cone, F(0.5):", whitham(x, 2 * np.pi * 0.01 * x, np.array([0.5]))[0], "exact:", 0.02 * np.sqrt(0.5))

AREA = 0.0045                                                        # equivalent area at the end over length squared
y = np.linspace(0, 4, 4001)
ordinary = AREA * (0.3 * bump(x, 0, 0.55) + 0.7 * bump(x, 0.3, 1))
F1 = whitham(x, ordinary, y)

fig, ax = plt.subplots(1, 2, figsize=(10, 3.6))
ax[0].plot(x, np.concatenate([[0], np.cumsum((ordinary[1:] + ordinary[:-1]) / 2 * np.diff(x))]), color=BLUE)
ax[1].plot(y, F1, color=BLUE)
ax[0].set(xlabel="x / l", ylabel="$A_e/l^2$")
ax[1].set(xlabel="y / l", ylabel=r"$F/\sqrt{l}$", xlim=(0, 2))
plt.tight_layout()
plt.show()
''')

md(r"""
## 2. The wave on its way

The point $y$ of the wave moves forward by $\alpha F(y)$. Where the curve would fold over, a shock cuts off equal areas. There is a neat way to find all shocks at once: at the place $x$ take the $y$ for which

$$\int_0^yF\,dy-\frac{(x-y)^2}{2\alpha}$$

is largest. Then $F=(y-x)/\alpha$. This is the solution of Lax and Oleinik for the Burgers equation.
""")
code(r'''
def travel(y, F, alpha, x):
    """The wave after the advance alpha, at the places x."""
    I = np.concatenate([[0], np.cumsum((F[1:] + F[:-1]) / 2 * np.diff(y))])
    value = I - (x[:, None] - y) ** 2 / (2 * alpha)
    best = value.argmax(axis=1)
    undisturbed = (x < 0) & (value.max(axis=1) <= 0)                 # ahead of the bow shock
    return np.where(undisturbed, 0, (y[best] - x) / alpha)


def advance(M, r):
    return (G + 1) * M**4 / (np.sqrt(2) * (M**2 - 1) ** 0.75) * np.sqrt(r)


M = 1.4
place = np.linspace(-1.2, 2.2, 1701)
fig, ax = plt.subplots()
ax.plot(y, F1, color=GRAY, ls="--", label="near the airplane")
for r, c in ((30, BLUE), (300, GREEN), (3000, RED)):
    ax.plot(place, travel(y, F1, advance(M, r), place), color=c, label=f"{r} lengths")
ax.set(xlabel="place along the wave, in lengths", ylabel=r"$F/\sqrt{l}$", xlim=(-1.2, 2.2), title="An ordinary airplane at Mach 1.4")
ax.legend(fontsize=10)
plt.show()
''')

md(r"""
## 3. The advance in the atmosphere

Below the airplane the air gets denser, the wave gets relatively weaker, and its advance slows down. For an exponential atmosphere the factor is

$$\frac{1}{\sqrt h}\int_0^h\frac{e^{-z/2H}}{2\sqrt z}\,dz=\frac{\sqrt{2\pi H}\,\mathrm{erf}\sqrt{h/2H}}{2\sqrt h}$$
""")
code(r'''
def air(h):
    """Standard atmosphere up to 20 km: pressure in Pa, speed of sound in m/s."""
    T = max(216.65, 288.15 - 0.0065 * h)
    p = 101325 * (T / 288.15) ** 5.25588 if h < 11000 else 22632 * np.exp(-(h - 11000) / 6341.62)
    return p, np.sqrt(G * 287.053 * T)


def ageing(h):
    H = h / np.log(101325 / air(h)[0])
    return np.sqrt(2 * np.pi * H) * erf(np.sqrt(h / 2 / H)) / (2 * np.sqrt(h))


h, H = 16800, 16800 / np.log(101325 / air(16800)[0])
check = quad(lambda s: np.exp(-s**2 / 2 / H), 0, np.sqrt(h))[0] / np.sqrt(h)
print(f"factor from 16.8 km: {ageing(h):.4f}, by quadrature {check:.4f}")
print(f"cutoff Mach number at 15 km: {air(0)[1] / air(15000)[1]:.3f}")
''')

md(r"""
## 4. The least boom

The area at the end is $BW/(2q)$. The bow shock on the ground, straight below, is

$$\Delta p=2\sqrt{p_hp_g}\,\frac{\gamma M^2}{\sqrt{2Bh}}\,F_s$$

with $F_s=\sqrt{A_e/(2\alpha\sqrt l)}$ for the best N-wave and $2\alpha\sqrt l\,F_s^2+\frac83l^{3/2}F_s=A_e$ for the best flat top.
""")
code(r'''
def least(M, h, length, mass):
    p, a = air(h)
    B = np.sqrt(M**2 - 1)
    area = B * mass * 9.80665 / (2 * G / 2 * p * M**2)
    alpha = advance(M, h) * ageing(h)
    n_wave = np.sqrt(area / (2 * alpha * np.sqrt(length)))
    b = 8 / 3 * length**1.5
    flat = (np.sqrt(b**2 + 8 * alpha * np.sqrt(length) * area) - b) / (4 * alpha * np.sqrt(length))
    K = 2 * np.sqrt(p * 101325) * G * M**2 / np.sqrt(2 * B * h)
    return dict(area=area, alpha=alpha, n_wave=K * n_wave, flat=K * flat, duration=2 * alpha * n_wave / (M * a))


r = least(2.0, 15850, 62, 140e3)
print(f"airliner of 62 m, 140 t: N-wave {r['n_wave']:.1f} Pa, {r['duration']:.2f} s (Concorde: 93 Pa, NASA)")
r = least(1.4, 16800, 30, 10e3)
print(f"airplane of 30 m, 10 t:  N-wave {r['n_wave']:.1f} Pa, flat top {r['flat']:.1f} Pa")

L = np.linspace(20, 90, 60)
fig, ax = plt.subplots()
for mass, c in ((10e3, GREEN), (40e3, BLUE), (140e3, RED)):
    q = [least(1.6, 16000, l, mass) for l in L]
    ax.plot(L, [k["n_wave"] for k in q], color=c, ls="--")
    ax.plot(L, [k["flat"] for k in q], color=c, label=f"{mass / 1000:.0f} t")
ax.set(xlabel="length, m", ylabel="bow shock, Pa", ylim=(0, None), title="Mach 1.6 at 16 km. Dashed: N-wave, full: flat top")
ax.legend()
plt.show()
''')

md(r"""
## 5. A shape for a flat top

We choose $F$, a spike at the nose and a constant value behind it, and find the area from

$$A_e(x)=4\int_0^xF(y)\sqrt{x-y}\,dy,\qquad A_e'(x)=2\int_0^x\frac{F(y)}{\sqrt{x-y}}\,dy$$

The spike has a small width, so the nose is not blunt. Toward the tail we let the slope go to zero.
""")
code(r'''
def shaped(x, alpha, L=0.82, width=0.03):
    b = 8 / 3 * L**1.5
    C = (np.sqrt(b**2 + 8 * alpha * np.sqrt(L) * AREA) - b) / (4 * alpha * np.sqrt(L))
    root = lambda u: np.sqrt(np.maximum(u, 0))
    slope = 4 * (alpha * C**2 / 2 / width * (root(x) - root(x - width)) + C * root(x - width))
    slope *= np.where(x < L, 1, np.maximum(0, 1 - ((x - L) / (1 - L)) ** 2))
    return slope * AREA / np.sum((slope[1:] + slope[:-1]) / 2 * np.diff(x))


r = 560
al = advance(M, r)
fine = np.unique(np.concatenate([np.linspace(0, 0.06, 121), np.linspace(0.06, 1, 400)]))
F2 = whitham(fine, shaped(fine, al), y)
fig, ax = plt.subplots()
for F, c, name in ((F1, BLUE, "ordinary"), (F2, ORANGE, "shaped")):
    w = travel(y, F, al, place)
    ax.plot(place, w, color=c, label=name)
    front = np.argmax(w > 1e-5)
    print(f"{name}: bow shock F = {w[front:front + 5].max():.5f}")
ax.set(xlabel="place along the wave, in lengths", ylabel=r"$F/\sqrt{l}$", title=f"The same weight and length, {r} lengths below")
ax.legend()
plt.show()
''')

md(r"""
## 6. Exercises

1. **N-wave.** Follow the ordinary wave to 100, 1000, 10 000 and 100 000 lengths. From where on does the bow shock follow $r^{-1/4}$ in $F$?
2. **Off design.** The shaped airplane was designed for 560 lengths. How does its wave look at 200 and at 1500 lengths?
3. **The tail.** Which shape of $A_e$ behind $x=0.8$ gives the weakest tail shock? Vary the closing function in `shaped`.
4. **Heavier.** The airplane of exercise 2 takes off with 15% more fuel, spread as the lift. Change the area and look at the bow shock.
5. **Spectrum.** Give the N-wave and the flat top shocks with a rise time of 1 ms and of 8 ms, with a $\tanh$ profile. Compare the spectra between 100 Hz and 2 kHz.

Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
