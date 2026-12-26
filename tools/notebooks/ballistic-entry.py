md(r"""
# Ballistic entry in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/ballistic-entry.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/atmospheric-entry.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The closed solution of Allen and Eggers
2. The equations of motion, integrated
3. Six capsules that have flown
4. Peak heating against heat load
5. The entry corridor, with lift
6. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
from dataclasses import dataclass

import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.optimize import brentq
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#b3261e", "#7d8894"
G0 = 9.81                                # the unit g, m/s^2
""")

md(r"""
## 1. The closed solution

**Intuition first.** The vehicle loses speed by running into air. What counts is how much air it has met, not how long this took. So we use the density $\rho$ in place of the time.

With $\rho=\rho_0e^{-h/H}$, a straight path at the angle $|\gamma_E|$ and no gravity,

$$V=V_E\,e^{-\rho/(2\rho_*)},\qquad \rho_*=\frac{\beta\sin|\gamma_E|}{H},\qquad a=\frac{V_E^2\sin|\gamma_E|}{2H}\,\frac{\rho}{\rho_*}\,e^{-\rho/\rho_*}$$

and the heating at the nose is $\dot q=k\sqrt{\rho/R_n}\,V^3$.
""")
code(r'''
@dataclass(frozen=True)
class Planet:
    rho0: float      # density at the ground, kg/m^3
    H: float         # scale height, m
    g: float         # gravity at the ground, m/s^2
    R: float         # radius, m
    k: float         # constant of the heating law, SI units

    def density(self, h):
        return self.rho0 * np.exp(-np.asarray(h) / self.H)


EARTH = Planet(1.225, 7200.0, 9.81, 6371e3, 1.7415e-4)
MARS = Planet(0.020, 11100.0, 3.71, 3390e3, 1.9027e-4)


def straight_path(planet, beta, V_E, angle, R_n):
    """Peak values of the straight-path solution. The angle is in degrees below the horizon."""
    s = np.sin(np.radians(angle))
    rho_star = beta * s / planet.H
    return {"a": V_E**2 * s / (2 * np.e * planet.H),
            "h_a": planet.H * np.log(planet.rho0 / rho_star),
            "q": planet.k * V_E**3 * np.exp(-0.5) * np.sqrt(rho_star / (3 * R_n)),
            "Q": planet.k * V_E**2 * np.sqrt(np.pi * beta * planet.H / (R_n * s))}


# examples 1 and 2 of the notes: 300 kg, 2 m, C_D = 1.5, 6 km/s, 15 degrees, nose radius 0.5 m
beta = 300 / (1.5 * np.pi)
s = straight_path(MARS, beta, 6000, 15, 0.5)
display(Math(rf"\beta={beta:.1f}\ \text{{kg/m}}^2,\quad a_{{\max}}={s['a'] / G0:.1f}\ \text{{g at }}{s['h_a'] / 1e3:.1f}\ \text{{km}},"
             rf"\quad \dot q_{{\max}}={s['q'] / 1e4:.1f}\ \text{{W/cm}}^2,\quad Q={s['Q'] / 1e4:.0f}\ \text{{J/cm}}^2"))
''')

md(r"""
## 2. The equations of motion

Now with gravity, a round planet and lift:

$$\frac{dV}{dt}=-\frac{\rho V^2}{2\beta}-g\sin\gamma,\qquad
V\frac{d\gamma}{dt}=\frac{\rho V^2}{2\beta}\frac LD-\left(g-\frac{V^2}{r}\right)\cos\gamma,\qquad
\frac{dh}{dt}=V\sin\gamma$$
""")
code(r'''
def fly(planet, beta, V_E, angle, R_n=1.0, LD=0.0, h_E=125e3, t_end=3000.0):
    """Integrate an entry. Returns the path and its peak values."""
    def rate(t, y):
        h, V, gam, _ = y
        r = planet.R + h
        g = planet.g * (planet.R / r) ** 2
        rho = planet.rho0 * np.exp(-h / planet.H)
        D = rho * V**2 / (2 * beta)
        return [V * np.sin(gam), -D - g * np.sin(gam), (LD * D - (g - V**2 / r) * np.cos(gam)) / V,
                planet.k * np.sqrt(rho / R_n) * V**3]

    ground = lambda t, y: y[0]
    slow = lambda t, y: y[1] - 150.0
    away = lambda t, y: y[0] - h_E - 1.0
    for event in (ground, slow, away):
        event.terminal = True
    away.direction = 1

    sol = solve_ivp(rate, (0, t_end), [h_E, V_E, -np.radians(angle), 0.0], events=[ground, slow, away],
                    rtol=1e-8, atol=1e-8, dense_output=True)
    t = np.linspace(0, sol.t[-1], 4000)
    h, V, gam, Q = sol.sol(t)
    rho = planet.density(h)
    a = rho * V**2 / (2 * beta) * np.hypot(1, LD)
    q = planet.k * np.sqrt(rho / R_n) * V**3
    return {"t": t, "h": h, "V": V, "gamma": np.degrees(gam), "a": a, "q": q, "Q": Q[-1],
            "a_max": a.max(), "q_max": q.max(), "left": len(sol.t_events[2]) > 0}


p = fly(MARS, beta, 6000, 15, 0.5)
i, j = p["a"].argmax(), p["q"].argmax()
print(f"deceleration {p['a_max'] / G0:.1f} g at {p['h'][i] / 1e3:.1f} km, angle there {-p['gamma'][i]:.1f} degrees")
print(f"heating      {p['q_max'] / 1e4:.1f} W/cm^2 at {p['h'][j] / 1e3:.1f} km, heat load {p['Q'] / 1e4:.0f} J/cm^2")
''')
code(r"""
h = np.linspace(0, 120e3, 400)
x = MARS.density(h) * MARS.H / (beta * np.sin(np.radians(15)))       # rho / rho_*
fig, (left, right) = plt.subplots(1, 2, figsize=(9, 4.2), sharey=True)
left.plot(6 * np.exp(-x / 2), h / 1e3, color=GRAY, ls="--", label="straight path")
left.plot(p["V"] / 1e3, p["h"] / 1e3, color=ORANGE, label="integrated")
left.set(xlabel="speed, km/s", ylabel="altitude, km", ylim=(0, 120))
left.legend()
right.plot(s["a"] / G0 * x * np.exp(1 - x), h / 1e3, color=GRAY, ls="--")
right.plot(p["a"] / G0, p["h"] / 1e3, color=BLUE, label="deceleration, g")
right.plot(p["q"] / p["q_max"] * 10, p["h"] / 1e3, color=RED, label="heating, peak set to 10")
right.set(xlabel="deceleration, g")
right.legend()
plt.tight_layout()
plt.show()
""")

md(r"""
## 3. Six capsules that have flown

The published values are from the *Planetary Mission Entry Vehicles Quick Reference Guide*, version 4.1, NASA/SP-20230010341. The guide gives the entry angle at different altitudes, from 127 to 243 km. We move each capsule to 125 km along an orbit without drag (energy and angular momentum stay constant) and then take off the speed of the turning atmosphere. For MER-B, Genesis, Stardust and Hayabusa the guide does not say whether the angle is inertial; we take it as inertial. It gives no altitude for Genesis; we assume 125 km.
""")
code(r'''
def at_125_km(planet, h, angle, V_in, V_rel):
    """Speed (km/s) and angle (degrees) relative to the air at 125 km, from the values at the altitude h (km)."""
    r, r1, mu = planet.R + h * 1e3, planet.R + 125e3, planet.g * planet.R**2
    vh, vz = 1e3 * V_in * np.cos(np.radians(angle)), 1e3 * V_in * np.sin(np.radians(angle))
    wind = vh - np.sqrt((1e3 * V_rel) ** 2 - vz**2)                      # speed of the turning atmosphere
    v1 = np.sqrt((1e3 * V_in) ** 2 + 2 * mu * (1 / r1 - 1 / r))          # energy
    h1 = vh * r / r1                                                     # angular momentum
    z1 = np.sqrt(v1**2 - h1**2)
    return np.hypot(h1 - wind, z1) / 1e3, np.degrees(np.arctan2(z1, h1 - wind))


#           name             planet  beta   R_n    h, km   angle  V_in   V_rel    g     W/cm^2
CAPSULES = [("Viking 1",        MARS, 60.4, 0.876, 242.8,  17.00, 4.61,  4.418,  6.86, 21.1),
            ("MER-B",           MARS, 89.0, 0.660, 126.8,  10.75, 5.78,  5.39,   4.78, 37.7),
            ("Mars Pathfinder", MARS, 61.5, 0.660, 130.86, 14.06, 7.26,  7.48,  16.0, 100.7),
            ("Genesis",         EARTH, 80.0, 0.430, 125.0,  8.00, 11.0,  10.8,  25.7, 670.0),
            ("Stardust",        EARTH, 60.0, 0.230, 134.4,  8.23, 12.8,  12.45, 32.9, 817.0),
            ("Hayabusa",        EARTH, 133.7, 0.202, 199.97, 12.79, 12.04, 11.65, 53.4, 1050.0)]

print(f"{'':16s}   deceleration, g               heating, W/cm^2")
print(f"{'':16s} straight integrated published  straight integrated published")
for name, planet, b, R_n, h, angle_in, V_in, V_rel, a_pub, q_pub in CAPSULES:
    V, angle = at_125_km(planet, h, angle_in, V_in, V_rel)
    c, n = straight_path(planet, b, V * 1e3, angle, R_n), fly(planet, b, V * 1e3, angle, R_n)
    print(f"{name:16s} {c['a'] / G0:8.1f} {n['a_max'] / G0:10.1f} {a_pub:9.1f}  {c['q'] / 1e4:8.0f} {n['q_max'] / 1e4:10.0f} {q_pub:9.0f}")
''')
md(r"""
The straight path is too hard for the shallow entries, because all these vehicles fly faster than a circular orbit and their paths flatten. The integrated values come closer. What remains has several sources: one exponential for the whole atmosphere, lift (Viking flew with $L/D\approx0.18$), and published heating values that are themselves computed.
""")

md(r"""
## 4. Peak heating against heat load

A steep entry is hot and short, a shallow one mild and long.
""")
code(r"""
angles = np.arange(8, 41, 2)
runs = [fly(EARTH, 80, 10.8e3, a, 0.43) for a in angles]
fig, ax = plt.subplots()
ax.plot(angles, [r["q_max"] / 1e4 for r in runs], "o-", color=RED)
ax.set(xlabel="entry angle below the horizon, degrees", ylabel=r"peak heating, W/cm$^2$")
ax.yaxis.label.set_color(RED)
twin = ax.twinx()
twin.plot(angles, [r["Q"] / 1e7 for r in runs], "s-", color=GRAY)
twin.set_ylabel(r"heat load, kJ/cm$^2$", color=GRAY)
twin.grid(False)
twin.spines["right"].set_visible(True)
plt.show()
""")

md(r"""
## 5. The entry corridor

At 11 km/s with $\beta=300$ kg/m²: which angles bring the capsule down with at most 12 g? We look for the two limits by root finding, for lift that points up ($L/D=0.3$), no lift, and lift that points down.
""")
code(r'''
def shallow_limit(LD):
    """Largest angle at which the vehicle leaves the atmosphere again."""
    lo, hi = 3.0, 12.0
    for _ in range(12):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if fly(EARTH, 300, 11e3, mid, LD=LD)["left"] else (lo, mid)
    return (lo + hi) / 2


def steep_limit(LD, limit=12.0):
    """Angle at which the largest deceleration reaches the limit, in g; None if it does so for every entry."""
    a = shallow_limit(LD) + 0.02
    excess = lambda angle: fly(EARTH, 300, 11e3, angle, LD=LD)["a_max"] / G0 - limit
    return brentq(excess, a, 14, xtol=1e-3) if excess(a) < 0 else None


for name, LD in [("lift up", 0.3), ("no lift", 0.0), ("lift down", -0.3)]:
    lo, hi = shallow_limit(LD), steep_limit(LD)
    print(f"{name:10s} leaves again up to {lo:.2f} degrees,", f"12 g at {hi:.2f} degrees" if hi else "more than 12 g at every steeper angle")
''')
md(r"""
Lift that always points up shifts the corridor to steeper angles without making it wider. A capsule that can roll uses lift down at the shallow limit and lift up at the steep limit.
""")

md(r"""
## 6. Exercises

1. **A better atmosphere.** Replace the exponential by a table of the standard atmosphere up to 86 km (with an exponential above) and repeat Genesis. Which of the peak values changes more?
2. **The bend formula.** Compare $\cos\gamma=\cos\gamma_E\exp[(h_E-h)(1/r-g/V_E^2)]$ with the integrated angle for the four entries faster than 7 km/s. Down to which altitude does it hold?
3. **Heavy loads for Mars.** At 5.8 km/s and 16° find the largest $\beta$ for which the speed at 10 km is below 450 m/s, first without lift and then with $L/D=0.24$ pointed up.
4. **Graduate.** Write a bank-angle law $\cos\sigma(V)$ that brings the 11 km/s capsule from 7.0° to the ground with less than 6 g, without leaving the atmosphere. Then give the density an error of 20% and try again.

Solutions are left out on purpose. Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
