# Cells of notebooks/lifting-cylinder.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Forces on a cylinder in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/lifting-cylinder.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/lifting-cylinder.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes derive the lift of a cylinder and the theorem of Kutta and Joukowski. Here we compute the forces in three ways and compare them.

1. Lift and drag from the pressure on the surface
2. The same force from any closed contour in the flow
3. The added mass from the energy of the air, and a balloon that starts to rise
4. Exercises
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

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. Forces from the surface pressure

**Intuition first.** The force is the sum of pressure times area over the surface. The pressure is a smooth periodic function of the angle. For such functions the simple midpoint rule is extremely accurate: a few points are enough.
""")

code(r'''
def cylinder(V, R, G):
    """Velocity around a cylinder with the clockwise circulation G."""
    def vel(x, y):
        r2 = x**2 + y**2
        a = R**2 / r2**2
        return V * (1 - a * (x**2 - y**2)) + G * y / (2 * np.pi * r2), -2 * V * a * x * y - G * x / (2 * np.pi * r2)
    return vel


def surface_force(vel, V, R, rho=1.225, n=100):
    t = 2 * np.pi * (np.arange(n) + 0.5) / n
    u, v = vel(R * np.cos(t), R * np.sin(t))
    p = 0.5 * rho * (V**2 - u**2 - v**2)
    ds = 2 * np.pi * R / n
    return -(p * np.cos(t)).sum() * ds, -(p * np.sin(t)).sum() * ds


V, R, G, rho = 20.0, 0.25, 30.0, 1.225
for n in (3, 4, 5, 8, 100):
    D, L = surface_force(cylinder(V, R, G), V, R, rho, n)
    print(f"{n:4d} points: L' = {L:8.3f} N/m   D' = {D:8.3f} N/m")
print(f"theorem:     L' = {rho*V*G:8.3f} N/m")
assert abs(L - rho * V * G) < 1e-8 and abs(D) < 1e-8
''')

md(r"""
Five points give the exact answer. A real pressure distribution is less smooth, but the rule explains why surface forces from good pressure data are reliable.

## 2. The force from a contour in the flow

Now stand away from the cylinder and draw any closed contour. The momentum balance for steady flow is

$$\mathbf F=-\oint p\,\mathbf n\,ds-\oint\rho\,\mathbf V(\mathbf V\cdot\mathbf n)\,ds .$$

We use rectangles of different shapes and separate the two parts.
""")

code(r'''
def contour_force(vel, V, box, rho=1.225, n=4000):
    """Pressure part and momentum part of the lift from a rectangle (xa, xb, ya, yb)."""
    xa, xb, ya, yb = box
    s = (np.arange(n) + 0.5) / n
    one = np.ones(n)
    sides = [(xa + (xb - xa) * s, ya * one, (0, -1), xb - xa), (xa + (xb - xa) * s, yb * one, (0, 1), xb - xa),
             (xa * one, ya + (yb - ya) * s, (-1, 0), yb - ya), (xb * one, ya + (yb - ya) * s, (1, 0), yb - ya)]
    P = M = 0.0
    for x, y, (nx, ny), length in sides:
        u, v = vel(x, y)
        p, ds = 0.5 * rho * (V**2 - u**2 - v**2), length / n
        P -= (p * ny).sum() * ds
        M -= (rho * v * (u * nx + v * ny)).sum() * ds
    return P, M


vel = cylinder(V, R, G)
print("contour                    pressure   momentum     sum   (parts of rho V Gamma)")
for name, box in (("square, side 1 m", (-0.5, 0.5, -0.5, 0.5)), ("long and low", (-20, 20, -0.5, 0.5)), ("narrow and tall", (-0.5, 0.5, -20, 20)), ("off center", (-0.3, 4, -2, 0.7))):
    P, M = np.array(contour_force(vel, V, box, rho)) / (rho * V * G)
    print(f"{name:25s} {P:8.3f}   {M:8.3f}   {P+M:8.5f}")
    assert abs(P + M - 1) < 1e-4
''')

md(r"""
The parts depend on the contour, their sum does not. With floor and ceiling close to the body almost all of the lift is pressure on them. With a tall contour almost all is momentum: air that is turned downward. Both views are correct.

**A test for simulations.** Compute the force on the wall and the force from a contour. If they differ, the solution does not conserve momentum between the two, or the average is not converged. Below we add noise of 1% to the velocity to see how sensitive the contour is.
""")

code(r'''
rng = np.random.default_rng(0)
noisy = lambda x, y: tuple(c + 0.01 * V * rng.standard_normal(x.shape) for c in vel(x, y))
F = np.array([sum(contour_force(noisy, V, (-1, 1, -1, 1), rho, n=200)) for _ in range(300)]) / (rho * V * G)
print(f"mean {F.mean():.4f}, standard deviation {F.std():.4f}")
''')

md(r"""
## 3. Added mass

A cylinder moves with the speed $U$ through air at rest. The velocity of the air is that of a doublet. Its kinetic energy per unit span is $\tfrac12 m_aU^2$. We integrate it and compare with $m_a=\rho\pi R^2$; for the sphere $m_a=\tfrac23\rho\pi R^3$.
""")

code(r'''
r = np.geomspace(1, 1e4, 20001)                              # R = 1, U = 1, rho = 1
trapezoid = lambda f, x: ((f[1:] + f[:-1]) / 2 * np.diff(x)).sum()
cyl = trapezoid(r**-4 * 2 * np.pi * r, r)                    # speed 1/r^2 in every direction
t = (np.arange(2000) + 0.5) * np.pi / 2000
angle = ((np.cos(t) ** 2 + np.sin(t) ** 2 / 4) * 2 * np.pi * np.sin(t)).sum() * np.pi / 2000
sph = angle * trapezoid(r**-6 * r**2, r)
print(f"cylinder {cyl:.5f} (pi = {np.pi:.5f}), sphere {sph:.5f} (2 pi/3 = {2*np.pi/3:.5f})")
assert abs(cyl - np.pi) < 1e-3 and abs(sph - 2 * np.pi / 3) < 1e-3
''')

md(r"""
A small balloon rises from rest: $(m+m_a)\,\dfrac{dw}{dt}=(\rho\mathcal V-m)\,g-\tfrac12\rho w^2S\,c_D$. The added mass changes the start, not the final speed.
""")

code(r'''
g, rho_air, d, m, cD = 9.807, 1.20, 0.30, 0.0060, 0.5
vol, S = np.pi * d**3 / 6, np.pi * d**2 / 4
fig, ax = plt.subplots()
for ma, name, c in ((0.5 * rho_air * vol, "with added mass", ORANGE), (0.0, "without", GRAY)):
    f = lambda t, w: ((rho_air * vol - m) * g - 0.5 * rho_air * w * abs(w) * S * cD) / (m + ma)
    sol = solve_ivp(f, (0, 1.2), [0.0], rtol=1e-8, dense_output=True)
    tt = np.linspace(0, 1.2, 200)
    ax.plot(tt, sol.sol(tt)[0], color=c, lw=2.5, label=f"{name}, first acceleration {f(0, 0.0):.1f} m/s²")
ax.set(xlabel="time, s", ylabel="speed, m/s"); ax.legend(); plt.show()
''')

md(r"""
## 4. Exercises

**1.** Find the circulation at which the lowest pressure coefficient is $-15$. Where are the stagnation points then?

**2.** Repeat part 2 for a source of 5 m²/s inside the contour, added to the flow. The drag is no longer zero. Compare it with $-\rho V_\infty\Lambda$ and explain the sign.

**3.** *Graduate.* Move the contour so that it cuts the cylinder. What does the sum give now, and why?

**4.** *Graduate.* In part 3 treat the added mass force as known from the last time step: $m\,(w^{n+1}-w^n)/\Delta t=F-m_a\,(w^n-w^{n-1})/\Delta t$. For which $m_a/m$ does this explicit coupling become unstable? This limits partitioned methods for fluid and structure.
""")
