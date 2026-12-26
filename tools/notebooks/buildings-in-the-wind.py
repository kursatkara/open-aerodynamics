# Cells of notebooks/buildings-in-the-wind.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Buildings in the wind with Python: loads, pressure on a cube, sway, comfort

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/buildings-in-the-wind.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/the-tower-that-sways.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The functions here give first estimates for learning. The design of a real building follows the standard of its country.

1. Force and moment from any wind profile
2. The pressure on a cube, from our large-eddy simulation
3. A tower that is pushed by its vortices
4. A damper on the roof
5. How often is it too windy at the corner?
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
from scipy.integrate import quad, solve_ivp

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GREEN, GRAY, RED = "#c9450c", "#1f5fae", "#3f6f5a", "#7d8894", "#b3261e"
RHO = 1.25
""")

md(r"""
## 1. Force and moment from any wind profile

$$F=\int_0^h\tfrac12\rho\,U^2\,b\,C_f\,dz,\qquad M=\int_0^h\tfrac12\rho\,U^2\,b\,C_f\,z\,dz$$

With the integral done by the computer, width, speed and coefficient may change with the height.
""")

code(r'''
def base(h, width, speed, cf=1.3):
    """Force (N) and moment (Nm) at the ground. width and speed are functions of z."""
    q = lambda z: 0.5 * RHO * speed(z) ** 2 * width(z) * cf
    return quad(q, 0, h)[0], quad(lambda z: q(z) * z, 0, h)[0]


wind = lambda z: 35 * (z / 100) ** 0.2
F, M = base(100, lambda z: 30.0, wind)
print(f"straight tower: F = {F / 1e6:.2f} MN, M = {M / 1e6:.0f} MNm")

# the same volume of a tower that is 40 m wide at the ground and gets narrower
top = 18.73
taper = lambda z: 40 + (top - 40) * z / 100
volume = quad(lambda z: taper(z) ** 2, 0, 100)[0]
F2, M2 = base(100, taper, wind)
print(f"tapered tower:  F = {F2 / 1e6:.2f} MN, M = {M2 / 1e6:.0f} MNm, volume {volume / 90000:.2f} of the straight one")
''')

md(r"""
The tapered tower has the same volume, but a smaller moment, because its wide part stands in the slow wind.

## 2. The pressure on a cube, from our large-eddy simulation

The numbers are mean pressure coefficients in the middle plane of the cube, one for each cell: up the front, along the roof, down the back.
""")

code(r'''
front = np.array([0.74, 0.68, 0.64, 0.67, 0.69, 0.74, 0.79, 0.84, 0.87, 0.86, 0.74, 0.24])
roof = np.array([-0.97, -0.61, -0.56, -0.56, -0.54, -0.51, -0.47, -0.43, -0.39, -0.36, -0.32, -0.29])
back = np.array([-0.28, -0.28, -0.28, -0.28, -0.28, -0.28, -0.28, -0.27, -0.27, -0.27, -0.27, -0.26])

s = (np.arange(3 * len(front)) + 0.5) / len(front)
fig, ax = plt.subplots()
ax.plot(s, np.concatenate([front, roof, back[::-1]]), "o-", color=ORANGE)
ax.axhline(0, color="k", lw=1)
for x in (1, 2):
    ax.axvline(x, color=GRAY, ls="--")
ax.set(xlabel="front | roof | back, distance / h", ylabel="$C_p$")
plt.show()
print(f"mean: front {front.mean():.2f}, roof {roof.mean():.2f}, back {back.mean():.2f}")
print(f"force coefficient of the middle plane: {front.mean() - back.mean():.2f}")
''')

md(r"""
## 3. A tower that is pushed by its vortices

One mode, one equation for each meter of height:

$$m\left(\ddot y+2\zeta\,\omega_1\dot y+\omega_1^2y\right)=\tfrac12\rho\,U^2\,b\,C_L\sin(2\pi f_st),\qquad f_s=St\,\frac Ub$$

We solve it in time and compare with the formula for the steady swing.
""")

code(r'''
def tower(h=230.0, b=24.0, zeta=0.01, density=200.0, St=0.12, CL=0.3):
    return dict(b=b, m=density * b**2, w1=2 * np.pi * 46 / h, zeta=zeta, St=St, CL=CL)


def swing(p, U):
    """Amplitude of the steady swing."""
    w = 2 * np.pi * p["St"] * U / p["b"]
    F = 0.5 * RHO * U**2 * p["b"] * p["CL"]
    return F / p["m"] / np.hypot(p["w1"] ** 2 - w**2, 2 * p["zeta"] * p["w1"] * w)


p = tower()
Uc = p["w1"] / (2 * np.pi) * p["b"] / p["St"]
print(f"critical speed {Uc:.1f} m/s, sway there {swing(p, Uc):.2f} m")


def motion(p, U, T=600):
    w = 2 * np.pi * p["St"] * U / p["b"]
    F = 0.5 * RHO * U**2 * p["b"] * p["CL"] / p["m"]
    rhs = lambda t, s: [s[1], F * np.sin(w * t) - 2 * p["zeta"] * p["w1"] * s[1] - p["w1"] ** 2 * s[0]]
    return solve_ivp(rhs, (0, T), [0, 0], max_step=0.25, rtol=1e-7)


fig, ax = plt.subplots()
for U, color in ((Uc, ORANGE), (1.1 * Uc, BLUE)):
    r = motion(p, U)
    ax.plot(r.t, r.y[0], color=color, lw=1, label=f"{U:.0f} m/s")
    print(f"{U:.0f} m/s: largest sway in the last 100 s {abs(r.y[0][r.t > 500]).max():.2f} m, formula {swing(p, U):.2f} m")
ax.set(xlabel="time, s", ylabel="sway, m")
ax.legend()
plt.show()
''')

md(r"""
At the critical speed the swing needs minutes to grow. A short gust at this speed does little harm. A steady wind does.

## 4. A damper on the roof
""")

code(r'''
U = np.linspace(5, 80, 600)
fig, ax = plt.subplots()
for zeta, color in ((0.005, RED), (0.01, ORANGE), (0.02, GREEN), (0.04, BLUE)):
    q = tower(zeta=zeta)
    ax.semilogy(U, swing(q, U), color=color, label=f"{100 * zeta:g}%")
    a = (2 * np.pi * q["St"] * Uc / q["b"]) ** 2 * swing(q, Uc)
    print(f"damping {100 * zeta:3.1f}%: sway {swing(q, Uc):.2f} m, acceleration {a:.2f} m/s^2")
ax.set(xlabel="wind at the roof, m/s", ylabel="sway, m")
ax.legend(title="damping")
plt.show()
''')

md(r"""
## 5. How often is it too windy at the corner?

The hourly mean at the place without the tower follows a Weibull distribution with the shape $k=2$. The tower multiplies it by a ratio $R$ that depends on the wind direction. Here are eight directions, with made-up shares and ratios.
""")

code(r'''
share = np.array([0.08, 0.06, 0.07, 0.15, 0.24, 0.20, 0.12, 0.08])      # N, NE, E, SE, S, SW, W, NW
mean = np.array([2.6, 2.2, 2.3, 3.0, 3.6, 3.4, 3.0, 2.8])               # m/s without the tower
ratio = np.array([0.9, 0.6, 0.5, 0.8, 1.5, 1.4, 1.0, 1.1])              # corner, from a tunnel or a simulation


def above(u, m):
    return np.exp(-np.pi / 4 * (u / m) ** 2)


before, after = np.sum(share * above(5, mean)), np.sum(share * above(5, ratio * mean))
print(f"above 5 m/s: {100 * before:.1f}% of the hours before, {100 * after:.1f}% after")
part = share * above(5, ratio * mean) / after
for name, x in zip("N NE E SE S SW W NW".split(), part):
    print(f"{name:3s} {100 * x:4.0f}% of these hours")
''')

md(r"""
Two directions make nearly all of the windy hours. A screen has to stand on the right side.

## 6. Exercises

**1. Twice the height.** In section 1 keep the wind at 100 m and change $h$. Plot $M$ over $h$ on logarithmic axes. Is the slope $2+2\alpha$?

**2. A wind that changes.** In section 3 let $U$ wander slowly by 10% around the critical speed. How much smaller is the sway?

**3. Each part its own frequency.** Give the tower a width that changes with the height, add the forces of 20 slices with their own frequencies, and find the taper that halves the sway.

**4. Your own cube.** Section 2 gives one force coefficient for the middle plane. The front wall near the side edges has less pressure. Is the force coefficient of the whole cube higher or lower?
""")
