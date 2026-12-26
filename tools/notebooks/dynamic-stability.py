md(r"""
# Dynamic stability of capsules in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/dynamic-stability.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/capsule-swing.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The motion in time, with separate equations for the axis and the path
2. One capsule in three experiments, and three thresholds
3. Growth between two speeds
4. Damping that depends on the angle: limit cycles
5. Through the atmosphere: numerical solution and WKB envelope
6. A moment with a true delay
7. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from dataclasses import dataclass, replace
from scipy.integrate import solve_ivp
from scipy.optimize import brentq

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#b3261e", "#7d8894"
""")

md(r"""
## 1. The motion in time

**Intuition first.** The capsule is a mass on a spring. The spring is the static stability $C_{m\alpha}<0$. Three effects feed or damp the swing: the damping coefficient $C$, the lift that moves the capsule across the stream, and the drag that slows it down.

With the angle of the axis $\theta$, the angle of the path $\gamma$, and $\alpha=\theta-\gamma$:

$$I\ddot\theta=qSd\left[C_{m\alpha}\alpha+C\,\frac{\dot\alpha d}{2V}\right],\qquad \dot\gamma=\frac{qSC_{L\alpha}\alpha}{mV},\qquad \dot V=-\frac{qSC_D}{m}$$

Gravity is left out. The values below are those of the ballistic range model in M. Schoenenberger and E. M. Queen (2008).
""")
code(r'''
@dataclass
class Capsule:
    m: float = 0.584          # kg
    I: float = 1.55e-4        # kg m^2, about the axis of the swing
    d: float = 0.07           # m
    S: float = 0.00385        # m^2
    CD: float = 1.58
    CLa: float = -1.58        # 1/rad
    Cma: float = -0.09        # 1/rad
    C: object = 0.0           # damping coefficient for the rate alpha' d/(2V): a number or a function of alpha


MODEL = Capsule()


def fly(b, alpha0, V0, distance, rho=1.2, way="free", n=4000):
    """Integrate the motion over a distance in m. way = 'axle', 'heave' (constant speed) or 'free'.
    Returns distance, angle of attack in degrees, speed."""
    C = b.C if callable(b.C) else (lambda a: b.C)

    def rate(t, y):
        theta, omega, gamma, V, x = y
        a, qS = theta - gamma, 0.5 * rho * V**2 * b.S
        dgamma = 0.0 if way == "axle" else qS * b.CLa * a / (b.m * V)
        da = omega - dgamma
        return [omega, qS * b.d / b.I * (b.Cma * a + C(a) * da * b.d / (2 * V)), dgamma,
                -qS * b.CD / b.m if way == "free" else 0.0, V]

    stop = lambda t, y: y[4] - distance
    stop.terminal = True
    s = solve_ivp(rate, (0, 60 * distance / V0), [np.radians(alpha0), 0, 0, V0, 0], events=stop,
                  rtol=1e-8, atol=1e-10, dense_output=True)
    y = s.sol(np.linspace(0, s.t[-1], n))
    return y[4], np.degrees(y[0] - y[2]), y[3]


x, alpha, V = fly(MODEL, 8, 858, 150)
fig, ax = plt.subplots()
ax.plot(x, alpha, color=ORANGE, label="angle of attack")
ax.plot(x, 8 * 858 / V, "--", color=GRAY, label=r"$A_0V_0/V$")
ax.plot(x, -8 * 858 / V, "--", color=GRAY)
ax.set(xlabel="distance, m", ylabel=r"$\alpha$, degrees", title="Free flight with C = 0")
ax.legend()
plt.show()
''')
md(r"""
There is no aerodynamic driving at all, $C=0$, and still the swing grows. For $C_{L\alpha}=-C_D$ its amplitude is proportional to $1/V$.
""")

md(r"""
## 2. Three experiments

Per diameter flown, $s=x/d$, the speed drops out:

$$\alpha''-\left[k(C_D-C_{L\alpha})+\tfrac{\kappa}{2}C\right]\alpha'-\kappa C_{m\alpha}\alpha=0,\qquad k=\frac{\rho Sd}{2m},\quad\kappa=\frac{\rho Sd^3}{2I}$$

On an axle both $C_D$ and $C_{L\alpha}$ are missing. Free across the stream at a constant speed only $C_D$ is missing.
""")
code(r'''
def growth(b, C, rho=1.2, way="free"):
    """Growth rate of the amplitude per diameter, for small angles."""
    k, kappa = rho * b.S * b.d / (2 * b.m), rho * b.S * b.d**3 / (2 * b.I)
    feed = {"axle": 0.0, "heave": -b.CLa, "free": b.CD - b.CLa}[way]
    return 0.5 * (k * feed + 0.5 * kappa * C)


def measured_growth(b, C, way):
    """The same from the numerical motion: a straight line through the logarithm of the peaks."""
    x, a, _ = fly(replace(b, C=C), 1.0, 858, 120, way=way, n=20000)
    i = np.where((np.abs(a[1:-1]) > np.abs(a[:-2])) & (np.abs(a[1:-1]) >= np.abs(a[2:])))[0] + 1
    return np.polyfit(x[i] / b.d, np.log(np.abs(a[i])), 1)[0]


print("way     formula at C=-0.2   numerical   threshold of C")
for way in ("axle", "heave", "free"):
    limit = brentq(lambda C: growth(MODEL, C, way=way), -2, 1)
    print(f"{way:6s} {growth(MODEL, -0.2, way=way):14.3e} {measured_growth(MODEL, -0.2, way):15.3e} {limit:12.3f}")
print("published for this model: -0.171 (heave) and -0.342 (free flight)")
''')

md(r"""
## 3. Growth between two speeds

$$\frac{A_2}{A_1}=\left(\frac{V_1}{V_2}\right)^{K/2},\qquad K=1-\frac{C_{L\alpha}}{C_D}+\frac{md^2}{2I}\frac{C}{C_D}$$

The density does not appear. We test this with three very different densities.
""")
code(r'''
probe = Capsule(m=50, I=2.4, d=0.9, S=np.pi * 0.45**2, CD=1.5, CLa=-1.5, Cma=-0.1, C=0.2)
K = 1 - probe.CLa / probe.CD + probe.m * probe.d**2 / (2 * probe.I) * probe.C / probe.CD
print(f"K = {K:.3f}, growth while the speed halves: {2**(K / 2):.2f}")

fig, ax = plt.subplots()
for rho, c in ((0.01, BLUE), (0.03, ORANGE), (0.1, RED)):
    distance = np.log(4) * 2 * probe.m / (rho * probe.S * probe.CD)
    x, a, V = fly(probe, 1.0, 900, distance, rho=rho, n=40000)
    i = np.where((np.abs(a[1:-1]) > np.abs(a[:-2])) & (np.abs(a[1:-1]) >= np.abs(a[2:])))[0] + 1
    ax.plot(900 / V[i], np.abs(a[i]), "o", ms=5, color=c, label=rf"$\rho$ = {rho} kg/m³")
r = np.linspace(1, 4, 100)
ax.plot(r, r ** (K / 2), "k--", label=r"$(V_1/V)^{K/2}$")
ax.set(xlabel=r"$V_1/V$", ylabel="amplitude, degrees")
ax.legend()
plt.show()
''')

md(r"""
## 4. Limit cycles

With $C(\alpha)=C_0[1-(\alpha/\alpha_0)^2]$ small swings are driven and large ones damped. Averaging over one swing gives the final amplitude

$$A=2\alpha_0\sqrt{1-C_{crit}/C_0}$$
""")
code(r'''
C0, a0 = 0.6, np.radians(8)
curved = replace(MODEL, C=lambda a: C0 * (1 - (a / a0) ** 2))


def per_diameter(b, alpha0, s_end, rho=1.2, way="free"):
    """The equation per diameter. It can run for any distance, since the speed is not in it."""
    k, kappa = rho * b.S * b.d / (2 * b.m), rho * b.S * b.d**3 / (2 * b.I)
    feed = {"axle": 0.0, "heave": -b.CLa, "free": b.CD - b.CLa}[way]
    s = solve_ivp(lambda s, y: [y[1], (k * feed + 0.5 * kappa * b.C(y[0])) * y[1] + kappa * b.Cma * y[0]],
                  (0, s_end), [np.radians(alpha0), 0], rtol=1e-8, atol=1e-10, max_step=20)
    return s.t, np.degrees(s.y[0]), np.degrees(s.y[1]) / np.sqrt(-kappa * b.Cma)


fig, (left, right) = plt.subplots(1, 2, figsize=(10, 4), width_ratios=[1.6, 1])
for start, c in ((40, BLUE), (2, ORANGE)):
    s, a, w = per_diameter(curved, start, 8000)
    left.plot(s, a, color=c, lw=1.2, label=f"start at {start}°")
    right.plot(a, w, color=c, lw=0.9)
crit = -2 * MODEL.I / (MODEL.m * MODEL.d**2) * (MODEL.CD - MODEL.CLa)
A = np.degrees(2 * a0 * np.sqrt(1 - crit / C0))
left.axhline(A, color="k", ls="--"); left.axhline(-A, color="k", ls="--")
t = np.linspace(0, 2 * np.pi, 200)
right.plot(A * np.cos(t), A * np.sin(t), "k--")
left.set(xlabel="distance, diameters", ylabel=r"$\alpha$, degrees"); left.legend(fontsize=10)
right.set(xlabel=r"$\alpha$, degrees", ylabel=r"$\alpha'/w$, degrees", aspect="equal")
plt.tight_layout(); plt.show()

late = np.abs(a[s > 7000]).max()
s, a, _ = per_diameter(curved, 2, 12000, way="axle")
print(f"free flight: averaging {A:.1f} degrees, numerical {late:.1f}")
print(f"on an axle:  averaging {np.degrees(2 * a0):.1f} degrees, numerical {np.abs(a[s > 11000]).max():.1f}")
''')

md(r"""
## 5. Graduate: through the atmosphere

On a steep straight path the density is $\rho=\rho_1e^{s\,d\sin\gamma_E/H}$. The WKB method gives

$$\frac{A}{A_1}=\left(\frac{\rho_1}{\rho}\right)^{1/4}\exp\left[\frac{K(\rho-\rho_1)}{4\rho_s}\right],\qquad \rho_s=\frac{m\sin\gamma_E}{C_DSH}$$

The swing is smallest at $\rho=\rho_s/K$.
""")
code(r'''
H, RHO0 = 7200.0, 1.225
b, sin_g = replace(probe, C=0.0), np.sin(np.radians(20))
h1, h2 = 90e3, 38e3
rho = lambda h: RHO0 * np.exp(-h / H)
k1, kappa1 = b.S * b.d / (2 * b.m), b.S * b.d**3 / (2 * b.I)


def rate(s, y):
    r = rho(h1 - s * b.d * sin_g)
    return [y[1], r * ((k1 * (b.CD - b.CLa) + 0.5 * kappa1 * b.C) * y[1] + kappa1 * b.Cma * y[0])]


s_end = (h1 - h2) / (b.d * sin_g)
sol = solve_ivp(rate, (0, s_end), [1, 0], rtol=1e-8, atol=1e-10, dense_output=True)
s = np.linspace(0, s_end, 20000)
h = h1 - s * b.d * sin_g
K = 1 - b.CLa / b.CD + b.m * b.d**2 / (2 * b.I) * b.C / b.CD
rho_s = b.m * sin_g / (b.CD * b.S * H)
env = (rho(h1) / rho(h)) ** 0.25 * np.exp(K * (rho(h) - rho(h1)) / (4 * rho_s))

fig, ax = plt.subplots()
ax.plot(h / 1e3, sol.sol(s)[0], color=ORANGE, lw=0.8)
ax.plot(h / 1e3, env, "k--"); ax.plot(h / 1e3, -env, "k--")
ax.axvline(H * np.log(RHO0 / rho_s) / 1e3, color=GRAY, ls=":", label="largest deceleration")
ax.set(xlabel="altitude, km", ylabel="angle, relative to 90 km")
ax.invert_xaxis(); ax.legend()
plt.show()
print(f"smallest swing: formula {H * np.log(RHO0 * K / rho_s) / 1e3:.1f} km")
''')

md(r"""
## 6. Graduate: a moment with a true delay

The back of the capsule sees the angle that the capsule had $\tau$ earlier. For a small delay this is a damping coefficient $C=-2(V\tau/d)\,C_{m\alpha,a}$. We solve the equation *with* the delay and measure the growth.
""")
code(r'''
def with_delay(delay, Cma_back=-0.01, Cma_front=-0.08, s_end=8000, h=0.05, rho=1.2, b=MODEL):
    """Swing on an axle, in diameters. The moment of the back depends on alpha(s - delay). Returns the growth per diameter."""
    kappa = rho * b.S * b.d**3 / (2 * b.I)
    lag, n = int(round(delay / h)), int(s_end / h)
    a = np.empty(n + 1); a[0] = 1.0
    w = 0.0
    f = lambda i: kappa * (Cma_front * a[i] + Cma_back * a[max(i - lag, 0)])
    for i in range(n):                                   # leapfrog: exact in energy without a delay
        w += 0.5 * h * f(i)
        a[i + 1] = a[i] + h * w
        w += 0.5 * h * f(i + 1)
    p = np.where((np.abs(a[1:-1]) > np.abs(a[:-2])) & (np.abs(a[1:-1]) >= np.abs(a[2:])))[0] + 1
    return np.polyfit(p[1:] * h, np.log(np.abs(a[p[1:]])), 1)[0], kappa


delays = np.array([0, 2, 4, 8, 16, 32])
C_true = [4 * g / kappa for g, kappa in map(with_delay, delays)]
fig, ax = plt.subplots()
ax.plot(delays, C_true, "o", color=ORANGE, label="equation with a delay")
ax.plot(delays, 2 * delays * 0.01, "--", color=GRAY, label=r"$-2(V\tau/d)C_{m\alpha,a}$")
ax.set(xlabel=r"delay $V\tau/d$, diameters", ylabel="damping coefficient C")
ax.legend()
plt.show()
print("C at a delay of 4 diameters:", round(C_true[2], 3))
''')
md(r"""
The simple formula is good while the delay is a small part of one swing, which here takes 293 diameters.
""")

md(r"""
## 7. Exercises

1. **A slender body.** Give the model $C_{L\alpha}=+2$ and $C_D=0.5$. Find its threshold of $C$ in the three experiments. Why is dynamic stability rarely a problem for it?
2. **Mass against inertia.** Keep $C=0.1$ and vary $md^2/(2I)$ from 4 to 14. Plot the growth while the speed falls from Mach 3 to Mach 1.
3. **Another curve.** Replace the parabola by $C=C_0$ for $|\alpha|<\alpha_0$ and $C=-C_0$ outside. Find the limit cycle on an axle numerically and by averaging.
4. **Graduate: Mach number.** Let $C$ be zero above Mach 3.5, $0.3$ between Mach 3.5 and Mach 1, and follow a probe through the atmosphere with gravity. At which altitude does it exceed 10°, if it swings by 1° at Mach 3.5?
5. **Graduate: two delays.** Replace the single delay by an exponentially fading memory, $C_{m,a}=C_{m\alpha,a}\int_0^\infty\alpha(t-r)\,e^{-r/\tau}dr/\tau$. Show that for slow swings the result is the same $C$.

Solutions are left out on purpose. Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
