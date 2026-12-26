md(r"""
# How a rotor makes thrust, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/rotor-momentum-theory.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/rotor-power.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Hover and disk loading
2. The best battery
3. Climb, descent and the windmill
4. Level flight: the power curve of a drone
5. Graduate: the least power for a given thrust, and the lag of the inflow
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
from scipy.optimize import brentq, minimize, minimize_scalar
from scipy.integrate import solve_ivp
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#3d6b54", "#7d8894"
RHO, G0 = 1.225, 9.81
""")
md(r"""
## 1. Hover

**Intuition first.** Thrust is mass flow times the velocity given to the air. Power is mass flow times half the square of that velocity. A large disk moves much air slowly: the same thrust, less power.

$$v_h=\sqrt{\frac{T}{2\rho A}},\qquad P_\text{ideal}=T\,v_h$$
""")
code(r'''
def hover(T, A):
    """Induced velocity and ideal power."""
    v = np.sqrt(T / (2 * RHO * A))
    return v, T * v


craft = {"camera drone": (1.5, 4, 0.12), "air taxi": (2200, 6, 1.45), "helicopter": (5000, 1, 7.5)}
for name, (m, n, R) in craft.items():
    A = n * np.pi * R**2; v, P = hover(m * G0, A)
    print(f"{name:13s} T/A = {m * G0 / A:5.0f} N/m2   v_h = {v:5.1f} m/s   jet = {2 * v:5.1f} m/s   P = {P / 1000:8.3f} kW   {P / m:4.0f} W/kg")
''')
md(r"""
## 2. The best battery

The time in hover is $t\propto m_b/(m_0+m_b)^{3/2}$. We look for the largest value by a search and compare it with the result of the derivative, $m_b=2m_0$.
""")
code(r'''
def hover_time(mb, m0=1.0, A=4 * np.pi * 0.12**2, e=200 * 3600, eta=0.7, FM=0.6):
    P = hover((m0 + mb) * G0, A)[1] / FM
    return eta * e * mb / P / 60                # minutes


best = minimize_scalar(lambda m: -hover_time(m), bounds=(0.1, 8), method="bounded").x
mb = np.linspace(0.01, 5, 300)
plt.plot(mb, hover_time(mb), color=ORANGE, lw=3); plt.plot(best, hover_time(best), "o", color=ORANGE)
plt.xlabel("battery mass, kg (rest of the drone: 1 kg)"); plt.ylabel("time in hover, min"); plt.ylim(0); plt.show()
print(f"best battery: {best:.3f} kg;  0.5 kg: {hover_time(0.5):.0f} min, 1 kg: {hover_time(1):.0f} min, 2 kg: {hover_time(2):.0f} min")
assert abs(best - 2) < 1e-3
''')
md(r"""
## 3. Vertical flight

In a climb and in a fast descent the momentum law $T=2\rho A\,|V_c+v_i|\,v_i$ holds. Between $V_c=-2v_h$ and 0 there is no slipstream, and we use the polynomial that J. G. Leishman fitted to measurements.
""")
code(r'''
def vertical(x):
    """v_i / v_h for the climb speed x = V_c / v_h."""
    if x >= 0:
        return -x / 2 + np.sqrt(x**2 / 4 + 1)
    if x <= -2:
        return -x / 2 - np.sqrt(x**2 / 4 - 1)
    return 1 - 1.125 * x - 1.372 * x**2 - 1.718 * x**3 - 0.655 * x**4


x = np.linspace(-4, 4, 801); vi = np.array([vertical(q) for q in x])
fig, ax = plt.subplots(1, 2, figsize=(12, 4))
for a, y, lab in ((ax[0], vi, "$v_i/v_h$"), (ax[1], x + vi, r"$P/P_h=(V_c+v_i)/v_h$")):
    a.axvspan(-1.5, -0.7, color=RED, alpha=0.08); a.plot(x[x >= 0], y[x >= 0], color=BLUE, lw=3); a.plot(x[x <= -2], y[x <= -2], color=GREEN, lw=3); m = (x > -2) & (x < 0); a.plot(x[m], y[m], "--", color=RED); a.set(xlabel="$V_c/v_h$", ylabel=lab)
ax[0].text(-1.45, 0.15, "vortex\nring", color=RED); plt.show()
for q in (0.5, 2, -3):
    assert abs(abs(q + vertical(q)) * vertical(q) - 1) < 1e-12
''')
md(r"""
Where the right-hand curve is flat, a faster descent saves no power: the rotor sits in its own wake.

## 4. Level flight

Glauert's formula has to be solved for $v_i$. The disk is tilted by $\alpha$ so that the thrust balances weight and drag.
""")
code(r'''
def level(V, m=1.5, n=4, R=0.12, f=0.015, vtip=75.0, sigma=0.1, cd=0.025, kappa=1.2):
    """Induced, profile and parasite power of a multirotor in level flight."""
    A = n * np.pi * R**2; W = m * G0; D = 0.5 * RHO * V**2 * f
    T = np.hypot(W, D); al = np.arctan2(D, W); vh = np.sqrt(T / (2 * RHO * A))
    v = brentq(lambda u: u - vh**2 / np.hypot(V * np.cos(al), V * np.sin(al) + u), 1e-9, vh * 1.001)
    mu = V * np.cos(al) / vtip
    return np.array([kappa * T * v, RHO * A * vtip**3 * sigma * cd / 8 * (1 + 4.65 * mu**2), D * V])


V = np.linspace(0, 25, 501); parts = np.array([level(q) for q in V]); P = parts.sum(axis=1)
i, j = P.argmin(), 1 + (P[1:] / V[1:]).argmin()
for k, (lab, c) in enumerate((("induced", BLUE), ("profile", GRAY), ("parasite", RED))):
    plt.plot(V, parts[:, k], color=c, label=lab)
plt.plot(V, P, color=ORANGE, lw=3, label="sum"); plt.plot(V, P[j] / V[j] * V, "--", color=GREEN); plt.plot(V[i], P[i], "o", color=ORANGE); plt.plot(V[j], P[j], "o", color=GREEN)
plt.xlabel("$V$, m/s"); plt.ylabel("power, W"); plt.ylim(0, 200); plt.legend(); plt.show()
display(Math(rf"\text{{hover }}{P[0]:.0f}\text{{ W,\quad longest flight at }}{V[i]:.1f}\text{{ m/s with }}{P[i]:.0f}\text{{ W,\quad longest range at }}{V[j]:.1f}\text{{ m/s}}"))
''')
md(r"""
## 5. Graduate: the least power for a given thrust

Each ring of the disk obeys $dT=4\pi\rho v^2r\,dr$ and $dP=v\,dT$. We let an optimizer choose the velocity in 40 rings, starting from a random guess. It should find the uniform inflow.
""")
code(r'''
N = 40; x = (np.arange(N) + 0.5) / N; ring = 2 * x / N                        # area of a ring over the area of the disk
thrust = lambda v: np.sum(v**2 * ring); power = lambda v: np.sum(v**3 * ring)       # units of 2 rho A
res = minimize(power, np.random.default_rng(0).uniform(0.5, 1.5, N), jac=lambda v: 3 * v**2 * ring, constraints={"type": "eq", "fun": lambda v: thrust(v) - 1, "jac": lambda v: 2 * v * ring}, options={"maxiter": 500, "ftol": 1e-12})
print("power over the ideal:", round(res.fun, 5), "  spread of the inflow:", np.ptp(res.x[5:]).round(3))
for name, v in {"uniform": np.ones(N), "proportional to r": x, "strongest at the hub": 1.3 - x}.items():
    print(f"kappa, {name:21s} {power(v) / thrust(v)**1.5:.3f}")
assert res.fun < 1.001
''')
md(r"""
**The inflow lags.** With the apparent mass $m_a=\frac83\rho R^3$ of Carpenter and Fridovich, $m_a\dot v_i+2\rho Av_i^2=T$. We raise the thrust by 40% and compare the time constant with $\tau=\frac{2}{3\pi}R/v_h$.
""")
code(r'''
def step(R, vh, jump, t_end):
    A = np.pi * R**2; T = 2 * RHO * A * vh**2
    s = solve_ivp(lambda t, v: (jump * T - 2 * RHO * A * v**2) / (8 / 3 * RHO * R**3), (0, t_end), [vh], max_step=t_end / 500, rtol=1e-9)
    return s.t, s.y[0]


R, vh = 7.5, hover(5000 * G0, np.pi * 7.5**2)[0]; tau = 2 / (3 * np.pi) * R / vh
t, v = step(R, vh, 1.4, 5 * tau)
plt.plot(t, v / vh, color=ORANGE, lw=3); plt.axhline(np.sqrt(1.4), color=GRAY, ls="--"); plt.axvline(tau, color=BLUE, ls=":"); plt.xlabel("time, s"); plt.ylabel("$v_i/v_h$"); plt.title(rf"helicopter, $\tau$ = {tau:.2f} s"); plt.show()
t, v = step(R, vh, 1.0001, 5 * tau)                                           # a very small step: a pure exponential
rise = (v / vh - 1) / (np.sqrt(1.0001) - 1); print("time to reach 63.2%, over tau:", (np.interp(1 - np.exp(-1), rise, t) / tau).round(3))
''')
md(r"""
## 6. Exercises

1. Add 0.4 kg of motors and frame for every kilogram of total mass. Where is the best battery now?
2. Plot the time in hover over the rotor radius for a drone of 1.5 kg if the rotors themselves weigh $15R^2$ kg in total, with $R$ in meters.
3. An air taxi has $m=2200$ kg, six rotors with $R=1.45$ m and $f=1.2$ m². With a tip speed of 160 m/s, $\sigma=0.1$ and $\overline{c_d}=0.012$, find the speed for the longest range and the power there.
4. Fly the drone against a headwind of 6 m/s. At which airspeed does it now cover the longest distance over the ground?
5. *Graduate.* Show from the momentum equation that the time constant after a large step differs from $\tau$, and find the factor for a step from zero thrust.
""")
