# Cells of notebooks/similarity-and-atmosphere.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Similarity and the atmosphere in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/similarity-and-atmosphere.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/low-speed-wind-tunnel.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes find the numbers that describe a flow and the state of the air at altitude. Here we compute both.

1. The standard atmosphere, from the hydrostatic equation
2. A formula against a numerical integration
3. Dimensionless groups from the rank of a matrix
4. Which tunnel reaches the Reynolds number of flight?
5. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")

code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "sympy==@sympy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from fractions import Fraction
from scipy.integrate import solve_ivp
import sympy as sp

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. The standard atmosphere

**Intuition first.** Each layer of air carries the weight of the air above it, so pressure falls with height. How fast it falls depends on the density, and the density depends on the temperature. If the temperature is given, everything else follows from

$$\frac{dp}{dh}=-\rho g_0,\qquad p=\rho RT$$

The U.S. Standard Atmosphere 1976 prescribes $T(h)$: it falls by 6.5 K per kilometer up to 11 km, is constant up to 20 km, and rises by 1 K per kilometer up to 32 km.
""")

code(r'''
g0, R, gam = 9.80665, 287.05287, 1.4
BASE = [(0.0, 288.15, -0.0065), (11000.0, 216.65, 0.0), (20000.0, 216.65, 0.001)]      # height, temperature, gradient


def temperature(h):
    h = np.asarray(h, dtype=float)
    return np.where(h < 11000, 288.15 - 0.0065 * h, np.where(h < 20000, 216.65, 216.65 + 0.001 * (h - 20000)))


def atmosphere(h):
    """T, p, rho, a, mu at the geopotential height h in meters (0 to 32 km)."""
    h = np.atleast_1d(np.asarray(h, dtype=float))
    p = np.empty_like(h)
    p0 = 101325.0
    for i, (hb, Tb, L) in enumerate(BASE):
        top = BASE[i + 1][0] if i + 1 < len(BASE) else 32000.0
        ratio = (lambda z: (1 + L * (z - hb) / Tb) ** (-g0 / (R * L))) if L else (lambda z: np.exp(-g0 * (z - hb) / (R * Tb)))
        here = (h >= hb) & (h <= top)
        p[here] = p0 * ratio(h[here])
        p0 = p0 * ratio(top)
    T = temperature(h)
    return T, p, p / (R * T), np.sqrt(gam * R * T), 1.458e-6 * T**1.5 / (T + 110.4)


print("   h/km     T/K     p/Pa    rho/(kg/m3)  a/(m/s)   mu/1e-5")
for h in (0, 5000, 11000, 15000, 20000, 30000):
    T, p, rho, a, mu = (float(q[0]) for q in atmosphere(h))
    print(f"{h/1000:7.0f} {T:8.2f} {p:9.1f} {rho:10.4f} {a:10.1f} {1e5*mu:9.3f}")
''')

md(r"""
## 2. A check: integrate the hydrostatic equation

The formulas come from an integration by hand. `solve_ivp` knows nothing about them, so an agreement means something.
""")

code(r'''
s = solve_ivp(lambda h, p: -g0 * p / (R * temperature(h)), (0, 32000), [101325.0], rtol=1e-10, atol=1e-6, dense_output=True, max_step=250)
h = np.linspace(0, 32000, 200)
err = np.max(np.abs(s.sol(h)[0] / atmosphere(h)[1] - 1))
print(f"largest relative difference: {err:.1e}")
assert err < 1e-6

T, p, rho, a, mu = atmosphere(h)
fig, ax = plt.subplots()
for q, c, l in ((T / 288.15, ORANGE, "$T/T_0$"), (p / 101325, BLUE, "$p/p_0$"), (rho / 1.225, GREEN, r"$\rho/\rho_0$")):
    ax.plot(q, h / 1000, color=c, lw=2.5, label=l)
ax.set(xlabel="value relative to sea level", ylabel="height, km")
ax.legend()
plt.show()
''')

md(r"""
## 3. Dimensionless groups

A quantity such as density has the dimensions $\text{M}^1\text{L}^{-3}\text{T}^0$. Put the exponents of all variables into the columns of a matrix $\mathbf D$. A product $\rho^aV^bc^d\cdots$ has no dimensions exactly if its exponents satisfy $\mathbf D\,\mathbf e=\mathbf 0$. So the dimensionless groups are the **null space** of $\mathbf D$, and there are $n-\operatorname{rank}\mathbf D$ of them. This is Buckingham's theorem in the language of linear algebra.
""")

code(r'''
names = ["F", "rho", "V", "c", "mu", "a"]
D = sp.Matrix([[1, 1, 0, 0, 1, 0],            # mass
               [1, -3, 1, 1, -1, 1],          # length
               [-2, 0, -1, 0, -1, -1]])       # time
print("rank", D.rank(), "-> number of groups:", D.cols - D.rank())


def group(free):
    """The group that contains the variable `free` to the power 1 and otherwise only rho, V, c."""
    i = names.index(free)
    base = [names.index(n) for n in ("rho", "V", "c")]
    e = D[:, base].solve(-D[:, i])
    return {free: 1, **{names[j]: e[k] for k, j in enumerate(base) if e[k] != 0}}


for name in ("F", "mu", "a"):
    print(" * ".join(f"{k}^{v}" for k, v in group(name).items()))
''')

md(r"""
These are the force coefficient without its factor $\tfrac12$, the inverse of the Reynolds number, and the inverse of the Mach number.

## 4. Which tunnel reaches flight?

A model at the scale $s$ in the same air has $1/s$ of the Reynolds number at equal speed. Pressure and temperature can make up for it. At a fixed Mach number

$$\frac{Re}{c}=\frac{\rho V}{\mu}=\frac{p\,M}{\mu(T)}\sqrt{\frac{\gamma}{RT}}$$
""")

code(r'''
def unit_reynolds(M, p, T, gas=(287.05, 1.458e-6, 110.4)):
    R_, b, S = gas
    return p * M * np.sqrt(gam / (R_ * T)) / (b * T**1.5 / (T + S))


NITROGEN = (296.8, 1.401e-6, 107.0)           # gas constant and Sutherland constants
T, p, rho, a, mu = (float(q[0]) for q in atmosphere(11000))
flight = unit_reynolds(0.8, p, T) * 4.0
print(f"flight: M = 0.8 at 11 km, chord 4 m: Re = {flight/1e6:.1f} million")
for name, pr, Tm, gas in (("normal tunnel", 1.0e5, 300, (287.05, 1.458e-6, 110.4)), ("pressure tunnel, 5 bar", 5.0e5, 300, (287.05, 1.458e-6, 110.4)),
                          ("cryogenic, nitrogen at 110 K, 1 bar", 1.0e5, 110, NITROGEN), ("cryogenic at 3 bar", 3.0e5, 110, NITROGEN)):
    print(f"{name:38s} chord 0.2 m: Re = {unit_reynolds(0.8, pr, Tm, gas)*0.2/1e6:6.1f} million")
''')

md(r"""
## 5. Exercises

**1. Density altitude.** An airfield lies at 1600 m, and the air has 32 °C at the standard pressure of this height. Write a function that finds the height with the same density in the standard atmosphere (`scipy.optimize.brentq`). How much longer does the takeoff run become, if it is proportional to $1/\rho^2$?

**2. One more variable.** Add a frequency $f$ to the matrix. Which new group appears? Where in aerodynamics is it used?

**3. Mars.** The atmosphere there is carbon dioxide with $R=188.9$ J/(kg K), $\gamma\approx1.3$, a pressure of about 700 Pa and a temperature of about 210 K. Compare Reynolds and Mach number of a rotor blade ($V=150$ m/s, $c=0.10$ m) with those on Earth. For $\mu$ use $1.06\times10^{-5}$ Pa s.
""")
