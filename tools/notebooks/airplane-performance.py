# Cells of notebooks/airplane-performance.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Range, climb and glide in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/airplane-performance.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/climb-cruise-glide.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes use closed formulas and small angles. Here we compute the glide and the climb without these shortcuts, fly a whole mission on fuel and on batteries, and find the best speed between thermals.

1. Glide, without the small angle
2. Climb and ceiling
3. A whole flight on fuel and on batteries
4. The speed to fly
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
from scipy.integrate import solve_ivp
from scipy.optimize import brentq, minimize_scalar

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
g = 9.80665
""")

md(r"""
## 1. Glide, without the small angle

The airplane of the notes: weight 10.5 kN, $S=16.2$ m², $b=11$ m, $C_D=0.027+KC_L^2$ with $e_0=0.78$.

In a steady glide with the angle $\gamma$ below the horizon, $L=W\cos\gamma$ and $D=W\sin\gamma$. For a given speed the angle follows from both. The notes set $\cos\gamma=1$. How large is the error?
""")

code(r'''
W, S, b, CD0, e0, CLmax = 10500.0, 16.2, 11.0, 0.027, 0.78, 1.5
K = S / (np.pi * e0 * b**2)


def drag(V, L, rho=1.225):
    q = 0.5 * rho * V**2
    return q * S * CD0 + K * L**2 / (q * S)


def glide_angle(V, rho=1.225):
    return brentq(lambda a: drag(V, W * np.cos(a), rho) - W * np.sin(a), 0, np.pi / 2)


V = np.linspace(27, 80, 200)
exact = np.array([v * np.sin(glide_angle(v)) for v in V])
small = V * drag(V, W) / W
best = minimize_scalar(glide_angle, bounds=(27, 80), method="bounded")
print(f"flattest glide: {best.x:.1f} m/s, ratio {1/np.tan(best.fun):.2f}; formula {np.sqrt(1/(4*K*CD0)):.2f}")
print(f"largest error of the sink speed up to 60 m/s: {np.abs(small/exact - 1)[V < 60].max()*100:.2f}%")
plt.plot(V, -exact, color=ORANGE, lw=3, label="exact")
plt.plot(V, -small, color=BLUE, ls="--", label="small angle")
plt.plot([0, 70], [0, -70 * np.tan(best.fun)], color=GREEN, lw=1.5, label="tangent")
plt.xlabel("flight speed, m/s"); plt.ylabel("vertical speed, m/s"); plt.legend(); plt.show()
''')

md(r"""
The best glide ratio is the same in both, because $\tan\gamma=D/L$ is exact. The sink speed differs by less than 1%.

## 2. Climb and ceiling

The engine has 120 kW at sea level and loses power with the density ratio $\sigma$ as $1.132\,\sigma-0.132$. The propeller is a disk with the induced velocity $v_i$, so that $P_\text{disk}=2\rho A_d\,v_i(V+v_i)^2$ and $\eta_i=V/(V+v_i)$, times 0.85.
""")

code(r'''
def air(h):
    """Density of the standard atmosphere below 11 km."""
    return 1.225 * (1 - 0.0065 * h / 288.15) ** (g / (287.05287 * 0.0065) - 1)


def propeller(V, h, P0=120e3, d=1.9):
    rho = air(h)
    P = 0.85 * P0 * max(0.0, 1.132 * rho / 1.225 - 0.132)
    A = np.pi * d**2 / 4
    if P == 0:
        return 0.0
    vi = brentq(lambda v: 2 * rho * A * v * (V + v) ** 2 - P, 0, 100)
    return P * V / (V + vi)


def climb(V, h):
    return (propeller(V, h) - V * drag(V, W, air(h))) / W


def fastest(h):
    Vs = np.sqrt(2 * W / (air(h) * S * CLmax))
    r = minimize_scalar(lambda v: -climb(v, h), bounds=(Vs, 100), method="bounded")
    return r.x, -r.fun


ceiling = brentq(lambda h: fastest(h)[1], 0, 10000)
service = brentq(lambda h: fastest(h)[1] - 0.5, 0, 10000)
path = solve_ivp(lambda t, h: [fastest(h[0])[1]], (0, 3600), [0.0], max_step=60, dense_output=True)
t3 = brentq(lambda t: path.sol(t)[0] - 3000, 0, 3600)
print(f"sea level: {fastest(0)[1]:.2f} m/s at {fastest(0)[0]:.1f} m/s")
print(f"ceiling {ceiling:.0f} m, service ceiling {service:.0f} m, 3000 m after {t3/60:.1f} min")
assert abs(ceiling - 6742) < 30

h = np.linspace(0, ceiling, 40)
fig, ax = plt.subplots(1, 2, figsize=(10, 4))
ax[0].plot([fastest(z)[1] for z in h], h / 1000, color=ORANGE, lw=3)
ax[0].set(xlabel="fastest climb, m/s", ylabel="altitude, km")
ax[1].plot(path.t / 60, path.y[0] / 1000, color=BLUE, lw=3)
ax[1].axhline(ceiling / 1000, color=GRAY, ls="--")
ax[1].set(xlabel="time, min", ylabel="altitude, km")
plt.tight_layout(); plt.show()
''')

md(r"""
The airplane comes closer and closer to its ceiling but never reaches it.

## 3. A whole flight on fuel and on batteries

The range formula assumes one lift coefficient for the whole flight. We march instead: climb to 2500 m, cruise at a constant true airspeed, and glide down. For a fair comparison the electric airplane has the same mass at takeoff, and its battery has the mass of the fuel tank and the fuel of the other one.

$\eta$ is the efficiency from the store to the propeller shaft: 0.30 for the piston engine and 0.90 for motor and electronics. The propeller comes on top. Both get the same shaft power, which falls with height; a real electric motor would keep it.
""")

code(r'''
def cruise_range(kind, store, V=50.0, h=2500.0, reserve=0.2, e_b=200 * 3600):
    """Range in km of an airplane with 1070 kg at takeoff. store = mass of fuel or battery in kg."""
    m = W / g
    energy = store * (43e6 if kind == "fuel" else e_b)
    eta = 0.30 if kind == "fuel" else 0.90
    left, x, z, dt = energy, 0.0, 0.0, 10.0
    while z < h:                                            # climb with full power at 40 m/s
        shaft = 120e3 * (1.132 * air(z) / 1.225 - 0.132)
        w = (propeller(40, z) - 40 * drag(40, m * g, air(z))) / (m * g)
        used = shaft / eta * dt
        left -= used; z += w * dt; x += 40 * dt
        if kind == "fuel":
            m -= used / 43e6
        if left < reserve * energy:
            return np.nan                                   # not enough energy to climb
    rho = air(h)
    while left > reserve * energy:                          # cruise, propeller efficiency 0.80
        used = drag(V, m * g, rho) * V / (0.80 * eta) * dt
        left -= used; x += V * dt
        if kind == "fuel":
            m -= used / 43e6
    return (x + 13 * h) / 1000                              # glide down at the best ratio


stores = np.arange(40, 401, 20)
fuel = [cruise_range("fuel", s) for s in stores]
batt = [cruise_range("battery", s) for s in stores]
batt2 = [cruise_range("battery", s, e_b=400 * 3600) for s in stores]
plt.semilogy(stores, fuel, color=ORANGE, lw=3, label="fuel")
plt.semilogy(stores, batt2, color=BLUE, lw=2, ls="--", label="battery, 400 Wh/kg")
plt.semilogy(stores, batt, color=BLUE, lw=3, label="battery, 200 Wh/kg")
plt.xlabel("mass of fuel or battery, kg"); plt.ylabel("range, km"); plt.legend(); plt.show()
for s in (100, 200, 300):
    i = list(stores).index(s)
    print(f"{s} kg: fuel {fuel[i]:.0f} km, battery " + (f"{batt[i]:.0f} km" if np.isfinite(batt[i]) else "too small for the climb and the reserve"))
''')

md(r"""
With a small battery the airplane cannot even climb to 2500 m and keep its reserve: the curve has no value there. This is not in the range formula, which knows only cruise.

## 4. The speed to fly

A sailplane climbs in thermals with $w_c$ and glides between them. The average speed is $V_\text{avg}=V\,w_c/(w_c+w_s(V))$. P. B. MacCready's rule gives the best $V$. We compare it with a simulation in which the strength of the thermals changes at random, and the pilot sets one value of $w_c$ for the whole flight.
""")

code(r'''
Wg, Sg, bg, C0, eg = 4500.0, 10.8, 18.0, 0.010, 0.90
Kg = Sg / (np.pi * eg * bg**2)


def sink(V):
    q = 0.5 * 1.225 * V**2
    return V * (q * Sg * C0 + Kg * Wg**2 / (q * Sg)) / Wg


def speed_to_fly(wc):
    r = minimize_scalar(lambda V: -V * wc / (wc + sink(V)), bounds=(22, 70), method="bounded")
    return r.x, -r.fun


Vf, Va = speed_to_fly(2.0)
print(f"thermals of 2 m/s: fly {Vf:.1f} m/s, average {Va:.1f} m/s")

rng = np.random.default_rng(3)
legs = 4000                                                  # flights of one glide and one thermal each
climbs = rng.gamma(4, 0.5, legs)                             # strength of the thermals, mean 2 m/s
climbs = np.maximum(climbs, 0.3)
spacing = 6000.0                                             # m between thermals
settings = np.linspace(0.2, 5, 49)
avg, lost = [], []
for s in settings:
    V = speed_to_fly(s)[0]
    down = spacing / V * sink(V)
    time = spacing / V + down / climbs
    avg.append(legs * spacing / time.sum()); lost.append(down)
i = int(np.argmax(avg))
print(f"best setting {settings[i]:.1f} m/s, mean climb {climbs.mean():.2f} m/s, harmonic mean {1/np.mean(1/climbs):.2f} m/s")
fig, ax = plt.subplots(1, 2, figsize=(10, 4))
ax[0].plot(settings, avg, color=ORANGE, lw=3); ax[0].axvline(1 / np.mean(1 / climbs), color=GRAY, ls="--")
ax[0].set(xlabel="setting of the pilot, m/s", ylabel="average speed, m/s")
ax[1].plot(settings, lost, color=BLUE, lw=3)
ax[1].set(xlabel="setting of the pilot, m/s", ylabel="height lost per glide, m")
plt.tight_layout(); plt.show()
''')

md(r"""
The best setting is the **harmonic** mean of the climbs, which is smaller than their mean: weak thermals take the most time. The curve is flat, so a lower setting costs little speed. It saves height, and with it the risk of a landing in a field.

## 5. Exercises

1. Add a headwind of 15 m/s to section 1. Which speed gives the longest glide over the ground? Compare with the figure in the notes.
2. Give the engine a turbocharger that keeps its full power up to 5 km. How high is the ceiling now?
3. In section 3 find the cruise speed that gives the longest range on batteries, and the one that gives the longest range on fuel. Why are they different from the speed of the best glide?
4. In section 4 let the pilot skip each thermal that is weaker than a limit. The glide is then longer. Which limit is best?
""")
