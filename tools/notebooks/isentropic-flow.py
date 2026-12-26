md(r"""
# Sound, energy and isentropic flow in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/isentropic-flow.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/mach-waves-sonic-boom.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The isentropic relations as functions
2. Airspeed from a Pitot tube, and the error of Bernoulli's equation
3. A sound pulse in the Euler equations: does it really travel at $\sqrt{\gamma RT}$?
4. Air whose molecules vibrate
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
from scipy.integrate import quad
from scipy.optimize import brentq
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY = "#c9450c", "#1f5fae", "#7d8894"
GAMMA, R = 1.4, 287.0                    # air; R in J/(kg K)
CP = GAMMA * R / (GAMMA - 1)
""")

md(r"""
## 1. The isentropic relations

**Intuition first.** Bring air to rest without heat transfer. Its kinetic energy $V^2/2$ turns into enthalpy $c_pT$, so the temperature rises. If this happens without losses, the pressure rises with it.

$$\frac{T_0}{T}=1+\frac{\gamma-1}{2}M^2,\qquad \frac{p_0}{p}=\left(\frac{T_0}{T}\right)^{\gamma/(\gamma-1)},\qquad \frac{\rho_0}{\rho}=\left(\frac{T_0}{T}\right)^{1/(\gamma-1)}$$
""")
code(r'''
def T0_T(M, g=GAMMA):
    """Total temperature over static temperature."""
    return 1 + (g - 1) / 2 * np.asarray(M, dtype=float) ** 2


def p0_p(M, g=GAMMA):
    """Total pressure over static pressure."""
    return T0_T(M, g) ** (g / (g - 1))


def mach_from_p0_p(ratio, g=GAMMA):
    """Mach number from total over static pressure, subsonic Pitot tube."""
    return np.sqrt(2 / (g - 1) * (np.asarray(ratio, dtype=float) ** ((g - 1) / g) - 1))


# example 4 of the notes: M = 2.5 at 216.7 K and 12 kPa
M, T, p = 2.5, 216.7, 12.0
print(f"T0 = {T * T0_T(M):.0f} K,  p0 = {p * p0_p(M):.0f} kPa,  V = {M * np.sqrt(GAMMA * R * T):.0f} m/s")
''')
code(r"""
M = np.linspace(0, 5, 300)
fig, ax = plt.subplots()
ax.plot(M, 1 / T0_T(M), color="#b3261e", label=r"$T/T_0$")
ax.plot(M, T0_T(M) / p0_p(M), color=GRAY, label=r"$\rho/\rho_0$")
ax.plot(M, 1 / p0_p(M), color=BLUE, label=r"$p/p_0$")
ax.axvline(1, color="k", lw=0.8, ls=":")
ax.set(xlabel="Mach number", ylabel="static / total", ylim=(0, 1.02))
ax.legend()
plt.show()
""")

md(r"""
## 2. Airspeed

A Pitot tube and a static port give $p_0-p$ and $p$. We compare the isentropic result with Bernoulli's equation, $V=\sqrt{2(p_0-p)/\rho}$.
""")
code(r"""
p, dp, T = 41.1e3, 14.4e3, 242.7                       # example 5 of the notes
M5 = mach_from_p0_p(1 + dp / p)
V5 = M5 * np.sqrt(GAMMA * R * T)
bernoulli = np.sqrt(2 * dp / (p / (R * T)))
display(Math(rf"M={M5:.3f},\quad V={V5:.1f}\ \text{{m/s}},\quad V_\text{{Bernoulli}}={bernoulli:.1f}\ \text{{m/s}}"))

M = np.linspace(0.02, 1, 200)
ratio = (p0_p(M) - 1) / (GAMMA / 2 * M**2)             # (p0 - p)/q
fig, ax = plt.subplots()
ax.plot(M, 100 * (np.sqrt(ratio) - 1), color=ORANGE)
ax.plot(M5, 100 * (bernoulli / V5 - 1), "o", color="k")
ax.set(xlabel="Mach number", ylabel="error of the speed, percent")
plt.show()
""")

md(r"""
## 3. A sound pulse in the Euler equations

The notes derive $a=\sqrt{\gamma RT}$ for an infinitely weak wave. Here nothing about sound is put in. We solve conservation of mass, momentum and energy in one dimension,

$$\frac{\partial}{\partial t}\begin{pmatrix}\rho\\\rho u\\\rho E\end{pmatrix}+\frac{\partial}{\partial x}\begin{pmatrix}\rho u\\\rho u^2+p\\(\rho E+p)u\end{pmatrix}=0,$$

with a finite-volume method (HLL fluxes, linear reconstruction, two-stage Runge–Kutta), start with a small bump of pressure, and measure how fast it travels. Then we make the bump large.
""")
code(r'''
def primitive(U):
    rho, u = U[0], U[1] / U[0]
    return rho, u, (GAMMA - 1) * (U[2] - 0.5 * rho * u**2)


def conserved(rho, u, p):
    return np.array([rho, rho * u, p / (GAMMA - 1) + 0.5 * rho * u**2])


def flux(rho, u, p):
    return np.array([rho * u, rho * u**2 + p, (GAMMA * p / (GAMMA - 1) + 0.5 * rho * u**2) * u])


def rate(U, dx):
    """-dF/dx in every cell, with minmod slopes and HLL fluxes. The ends are open."""
    W = np.pad(np.array(primitive(U)), ((0, 0), (2, 2)), mode="edge")
    a, b = W[:, 1:-1] - W[:, :-2], W[:, 2:] - W[:, 1:-1]
    slope = np.where(a * b > 0, np.where(abs(a) < abs(b), a, b), 0.0)
    left, right = (W[:, 1:-1] + slope / 2)[:, :-1], (W[:, 1:-1] - slope / 2)[:, 1:]
    aL, aR = np.sqrt(GAMMA * left[2] / left[0]), np.sqrt(GAMMA * right[2] / right[0])
    sL, sR = np.minimum(left[1] - aL, right[1] - aR), np.maximum(left[1] + aL, right[1] + aR)
    FL, FR, UL, UR = flux(*left), flux(*right), conserved(*left), conserved(*right)
    F = np.where(sL >= 0, FL, np.where(sR <= 0, FR, (sR * FL - sL * FR + sL * sR * (UR - UL)) / (sR - sL)))
    return -(F[:, 1:] - F[:, :-1]) / dx


def run(strength, t_end, n=1200, T=288.0, p=101325.0, length=100.0):
    """A bump of pressure, height = strength * p, moving to the right."""
    x = (np.arange(n) + 0.5) * length / n
    dx, a = length / n, np.sqrt(GAMMA * R * T)
    bump = p * (1 + strength * np.exp(-((x - 20) / 3) ** 2))
    rho = p / (R * T) * (bump / p) ** (1 / GAMMA)                         # isentropic
    u = 2 / (GAMMA - 1) * a * ((bump / p) ** ((GAMMA - 1) / (2 * GAMMA)) - 1)   # only the wave to the right
    U, t = conserved(rho, u, bump), 0.0
    while t < t_end - 1e-12:
        r, v, q = primitive(U)
        dt = min(0.45 * dx / np.max(abs(v) + np.sqrt(GAMMA * q / r)), t_end - t)
        U1 = U + dt * rate(U, dx)
        U = 0.5 * (U + U1 + dt * rate(U1, dx))
        t += dt
    return x, bump / p - 1, primitive(U)[2] / p - 1


a = np.sqrt(GAMMA * R * 288.0)
t_end = 0.15
x, start, weak = run(0.001, t_end)
speed = (np.sum(x * weak) / np.sum(weak) - 20) / t_end                   # path of the center of the pulse
print(f"measured {speed:.2f} m/s,  sqrt(gamma R T) = {a:.2f} m/s")
''')
code(r"""
x, start2, strong = run(1.0, t_end)
fig, axes = plt.subplots(2, 1, figsize=(7.5, 5.2), sharex=True)
for ax, s0, s1, name in [(axes[0], start, weak, "0.1% bump: sound"), (axes[1], start2, strong, "100% bump: it steepens into a shock")]:
    ax.plot(x, s0, color=GRAY, ls="--", label="t = 0")
    ax.plot(x, s1, color=ORANGE, label=f"t = {t_end} s")
    ax.axvline(20 + a * t_end, color=BLUE, lw=1, ls=":", label="20 m + a t")
    ax.set(ylabel=r"$p/p_\infty-1$", title=name)
axes[0].legend(fontsize=10)
axes[1].set_xlabel("x, m")
plt.tight_layout()
plt.show()
""")
md(r"""
The weak pulse keeps its shape and travels at $\sqrt{\gamma RT}$. In the strong one the crest is hotter and the air there already moves forward, so the crest runs faster than the foot. The front becomes steeper until it is a **shock wave**, the subject of the next section.
""")

md(r"""
## 4. Air whose molecules vibrate

Above about 800 K, $c_p$ grows, because nitrogen and oxygen begin to vibrate. With harmonic oscillators of the characteristic temperatures $\Theta$,

$$\frac{h(T)}{R}=\frac72T+\sum_ix_i\frac{\Theta_i}{e^{\Theta_i/T}-1},\qquad h(T)+\tfrac12V^2=h(T_0),\qquad\ln\frac{p_0}{p}=\int_T^{T_0}\frac{c_p}{R}\frac{dT}{T}$$
""")
code(r'''
SPECIES = [(0.79, 3390.0), (0.21, 2270.0)]               # mole fraction and Theta of N2 and O2


def h_R(T):
    return 3.5 * T + sum(x * th / np.expm1(th / T) for x, th in SPECIES)


def cp_R(T):
    return 3.5 + sum(x * (th / T) ** 2 * np.exp(th / T) / np.expm1(th / T) ** 2 for x, th in SPECIES)


def total_state(M, T):
    """Total temperature and p0/p of vibrating air in equilibrium."""
    g = cp_R(T) / (cp_R(T) - 1)
    h0 = h_R(T) + g * M**2 * T / 2
    T0 = brentq(lambda t: h_R(t) - h0, T, 1.2 * T * T0_T(M))
    return T0, np.exp(quad(lambda t: cp_R(t) / t, T, T0)[0])


print("  M   T0 (gamma = 1.4)   T0 (vibration)   p0/p (1.4)   p0/p (vibration)")
for M in (1, 3, 5, 6, 7):
    T0, ratio = total_state(M, 220.0)
    print(f"{M:3d} {220 * T0_T(M):15.0f} K {T0:14.0f} K {p0_p(M):13.1f} {ratio:14.1f}")
''')
md(r"""
The gas gets less hot than with $\gamma=1.4$, but the total pressure is *higher*: $c_p$ is larger, and $\ln(p_0/p)=\int(c_p/R)\,dT/T$ grows with it.
""")

md(r"""
## 5. Exercises

1. **Mars.** Repeat section 1 for carbon dioxide ($\gamma=1.3$, $R=189$ J/(kg K)) at 210 K. At which speed is the density change 5%?
2. **When does the pulse steepen?** The speed of a point of the wave is $u+a$. For the 100% bump, estimate from the initial profile when the front becomes vertical, and check it with `run`.
3. **Order of the method.** Repeat the weak pulse with $n=300$, 600 and 1200 cells. How fast does the error of the peak shrink?
4. **Graduate.** Find the Mach number above which the error of $T_0$ with $\gamma=1.4$ exceeds 5%, for $T=220$ K and for $T=300$ K.

Solutions are left out on purpose. Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
