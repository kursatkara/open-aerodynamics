# Cells of notebooks/airfoil-shapes-and-forces.ipynb. md() and code() come from tools/make-notebook.py.
md(r"""
# Airfoil shapes and forces in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/airfoil-shapes-and-forces.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/airfoil-forces.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

A wind-tunnel model has a row of small holes, and each reports one pressure. This notebook goes the whole way from there to $c_l$, $c_d$ and $c_m$: it draws the airfoil, integrates the pressures, and measures the error that a small number of holes brings.

1. The coordinates of a NACA 4-digit airfoil
2. Forces and moments from pressures
3. How many pressure holes?
4. Center of pressure and aerodynamic center
5. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#b8232f", "#7d8894"
""")

md(r"""
## 1. The coordinates of a NACA 4-digit airfoil

**Intuition first.** An airfoil is a camber line with a thickness laid around it. The camber line decides the lift at zero angle of attack. The thickness gives room for the structure and changes the behavior near stall.

With $X=x/c$, the largest camber $m$ at $X=p$ and the thickness $t$:

$$\frac{z_c}c=\begin{cases}\dfrac m{p^2}\left(2pX-X^2\right)&X<p\\[2mm]\dfrac m{(1-p)^2}\left(1-2p+2pX-X^2\right)&X\ge p\end{cases}$$

$$\frac{z_t}c=5t\left(0.2969\sqrt X-0.1260X-0.3516X^2+0.2843X^3-0.1036X^4\right)$$

The thickness is laid off **normal to the camber line**, whose angle is $\varphi=\arctan(dz_c/dx)$. The last coefficient is $-0.1036$ here, which closes the trailing edge. The original value is $-0.1015$.
""")
code(r'''
def naca4(m, p, t, n=100):
    """Outline of a NACA 4-digit airfoil with n panels, from the trailing edge along the lower side to the nose and back."""
    s = 2 * np.pi * np.arange(n + 1) / n
    X = (1 + np.cos(s)) / 2                                  # points close together at both edges
    zt = 5 * t * (0.2969 * np.sqrt(X) - 0.1260 * X - 0.3516 * X**2 + 0.2843 * X**3 - 0.1036 * X**4)
    zc = np.where(X < p, m / p**2 * (2 * p * X - X**2), m / (1 - p)**2 * (1 - 2 * p + 2 * p * X - X**2))
    phi = np.arctan(np.where(X < p, 2 * m / p**2 * (p - X), 2 * m / (1 - p)**2 * (p - X)))
    side = np.where(np.arange(n + 1) <= n / 2, -1, 1)
    return X - side * zt * np.sin(phi), zc + side * zt * np.cos(phi)


fig, ax = plt.subplots(figsize=(9, 5))
for k, (name, m, t) in enumerate([("0012", 0, 0.12), ("2412", 0.02, 0.12), ("4412", 0.04, 0.12), ("4421", 0.04, 0.21)]):
    x, z = naca4(m, 0.4, t)
    ax.plot(x, z - 0.3 * k, color="black")
    ax.text(1.03, -0.3 * k, "NACA " + name, va="center")
ax.set(aspect="equal", xlim=(-0.05, 1.3), xlabel="x/c", yticks=[])
plt.show()

x, z = naca4(0.02, 0.4, 0.12, 400)
area = abs(np.sum(x[:-1] * z[1:] - x[1:] * z[:-1])) / 2
print(f"NACA 2412: area of the cross-section {area:.4f} c^2")
''')

md(r"""
## 2. Forces and moments from pressures

The pressure pushes on each piece of the surface along the inward normal. Go once around the outline, from the trailing edge along the lower side to the nose and back along the upper side:

$$c_n=-\oint C_p\,dX,\qquad c_a=\oint C_p\,dZ,\qquad c_{m,c/4}=\oint C_p\left[\left(X-\tfrac14\right)dX+Z\,dZ\right]$$

$$c_l=c_n\cos\alpha-c_a\sin\alpha,\qquad c_d=c_n\sin\alpha+c_a\cos\alpha$$

**Two checks before any use.** A uniform pressure must give no force and no moment. A pressure that grows linearly with $x$ must give a force equal to the area of the cross-section, like the buoyancy of a body in water.
""")
code(r'''
def forces(x, z, cp, alpha=0.0):
    """c_l, c_d and c_m,c/4 from the pressure coefficient at the middle of each panel of a closed outline."""
    dx, dz = np.diff(x), np.diff(z)
    xm, zm = (x[:-1] + x[1:]) / 2, (z[:-1] + z[1:]) / 2
    cn, ca = -np.sum(cp * dx), np.sum(cp * dz)
    cm = np.sum(cp * ((xm - 0.25) * dx + zm * dz))
    return cn * np.cos(alpha) - ca * np.sin(alpha), cn * np.sin(alpha) + ca * np.cos(alpha), cm


xm = (x[:-1] + x[1:]) / 2
uniform, linear = forces(x, z, np.ones_like(xm)), forces(x, z, xm)
print("uniform pressure: largest coefficient", f"{np.abs(uniform).max():.0e}")
print(f"linear pressure : force along x {linear[1]:.5f}, area {area:.5f}")
assert np.allclose(uniform, 0, atol=1e-12) and np.isclose(abs(linear[1]), area)
''')
md(r"""
The sign of the second result is worth a thought. A pressure that grows downstream pushes the body upstream, so $c_a$ is negative.
""")

md(r"""
## 3. How many pressure holes?

To judge an integration we need a pressure distribution whose lift is known exactly. A **Joukowski airfoil** has one. A circle of radius $a$ around $-e+ih$ is mapped by $\zeta+1/\zeta$ into an airfoil with

$$c_l=8\pi\,\frac ac\,\sin(\alpha+\beta),\qquad\sin\beta=\frac ha,\qquad c_d=0$$

The section on circulation derives this.
""")
code(r'''
def joukowski(e, h, alpha, s):
    """Points x/c, z/c and C_p at the angles s on the circle, and the exact c_l."""
    a = np.hypot(1 + e, h)
    beta = np.arcsin(h / a)
    circle = lambda q: complex(-e, h) + a * np.exp(1j * q)
    fine = (circle(np.linspace(0, 2 * np.pi, 20001)))
    fine = (fine + 1 / fine).real
    chord, lead = fine.max() - fine.min(), fine.min()
    zeta = circle(s)
    speed = np.abs(2 * np.sin(s - alpha) + 2 * np.sin(alpha + beta)) / np.abs(1 - 1 / zeta**2)
    w = zeta + 1 / zeta
    return (w.real - lead) / chord, w.imag / chord, 1 - speed**2, 8 * np.pi * a / chord * np.sin(alpha + beta)


e, h, alpha = 0.10, 0.08, np.deg2rad(5)
beta = np.arcsin(h / np.hypot(1 + e, h))


def from_holes(n):
    """C_p at n holes, integrated with straight panels between them."""
    s = -beta - 2 * np.pi * (np.arange(n) + 0.5) / n              # from the trailing edge along the lower side
    _, _, cp, exact = joukowski(e, h, alpha, s)
    ends = -beta - 2 * np.pi * np.arange(1, n) / n
    xe, ze, _, _ = joukowski(e, h, alpha, ends)
    tip = joukowski(e, h, alpha, np.array([-beta + 1e-6]))
    xe, ze = np.concatenate([tip[0], xe, tip[0]]), np.concatenate([tip[1], ze, tip[1]])
    return forces(xe, ze, cp, alpha), exact


N = np.array([10, 20, 40, 80, 160, 320])
err_l, err_d = [], []
print("holes      c_l      error      c_d")
for n in N:
    (cl, cd, cm), exact = from_holes(n)
    err_l.append(abs(cl - exact))
    err_d.append(abs(cd))
    print(f"{n:5d}  {cl:8.4f}  {err_l[-1]:8.1e}  {cd:8.5f}")
print(f"exact  {exact:8.4f}")

s = np.linspace(-beta - 2 * np.pi + 1e-3, -beta - 1e-3, 1000)
X, Z, cp, _ = joukowski(e, h, alpha, s)
fig, (ax, ax2) = plt.subplots(1, 2, figsize=(11, 4))
ax.plot(X, cp, color=BLUE)
ax.invert_yaxis()
ax.set(xlabel="x/c", ylabel="$C_p$", title=f"Joukowski airfoil at 5 degrees, exact $c_l$ = {exact:.3f}")
ax2.loglog(N, err_l, "o-", color=ORANGE, label="error of $c_l$")
ax2.loglog(N, err_d, "s--", color=BLUE, label="$c_d$, should be 0")
ax2.set(xlabel="number of holes")
ax2.legend()
plt.show()
assert err_l[-1] < 2e-3 * exact and err_d[-1] < 1e-3
''')
md(r"""
Twenty well-placed holes give the lift within 1%. The drag is harder. It is a small difference of large contributions, and with 10 holes its error is several times the whole drag of a real airfoil, which is about 0.006 to 0.01.

With 40 holes the error of the integration is gone here, because the holes follow equal steps on the circle and each value is exact. A model in a wind tunnel has neither advantage (exercise 3 adds reading errors). Besides, the holes do not feel friction at all. This is why the drag is measured with a balance or in the wake.
""")

md(r"""
## 4. Center of pressure and aerodynamic center

NACA 0012 at a Reynolds number of 6 million and Mach 0.15, transition fixed with grit. Source: C. L. Ladson, NASA TM 4074 (1988), as given by NASA's [Turbulence Modeling Resource](https://tmbwg.github.io/turbmodels/naca0012_val.html).

The right plot moves the moment of a NACA 2412 (thin airfoil theory: zero lift at $-2.08^\circ$, $c_{m,c/4}=-0.053$) to other points with $c_{m,x}=c_{m,c/4}+\left(\frac xc-\frac14\right)c_l$.
""")
code(r"""
# angle of attack in degrees, c_l, c_d
ladson = np.array([[-4.01, -0.4466, 0.00843], [-2.12, -0.2425, 0.00789], [-0.01, -0.0120, 0.00811], [0.01, -0.0122, 0.00804], [2.15, 0.2236, 0.00823],
                   [4.11, 0.4397, 0.00879], [6.01, 0.6487, 0.00842], [8.08, 0.8701, 0.00995], [10.10, 1.0775, 0.01175],
                   [11.23, 1.1849, 0.01248], [12.13, 1.2720, 0.01282], [13.26, 1.3699, 0.01408], [14.30, 1.4571, 0.01628],
                   [15.27, 1.5280, 0.01790], [16.16, 1.5838, 0.02093], [17.24, 1.6347, 0.02519], [18.18, 1.1886, 0.25194], [19.25, 1.1888, 0.28015]])
a, cl, cd = ladson.T
k = (cl / cd).argmax()
print(f"best L/D = {cl[k] / cd[k]:.0f} at {a[k]:.1f} degrees, c_l = {cl[k]:.2f}")

fig, (ax, ax2) = plt.subplots(1, 2, figsize=(11, 4))
ax.plot(100 * cd[:-2], cl[:-2], "o-", color="black", mfc="white")
ax.plot([0, 120 * cd[k]], [0, 1.2 * cl[k]], "--", color=ORANGE, label="steepest line from the origin")
ax.set(xlabel="100 $c_d$", ylabel="$c_l$", xlim=(0, 3), title="Drag polar, NACA 0012")
ax.legend(loc="lower right", fontsize=9)

cl24 = 2 * np.pi * (np.deg2rad(np.linspace(-1, 12, 200)) + np.deg2rad(2.077))
cm4 = -0.0531
for xr, c in [(0.0, BLUE), (0.25, ORANGE), (0.5, RED)]:
    ax2.plot(cl24, cm4 + (xr - 0.25) * cl24, color=c, label=f"$c_m$ about x/c = {xr}")
ax2.plot(cl24, 0.25 - cm4 / cl24, "--", color=GRAY, label="center of pressure $x_{cp}/c$")
ax2.set(xlabel="$c_l$", ylim=(-0.5, 0.9), title="NACA 2412")
ax2.legend(fontsize=9)
plt.show()
""")
md(r"""
About the quarter chord the moment does not change with the lift. This point is the **aerodynamic center**. The center of pressure runs away to infinity as $c_l\to0$, so it is a poor reference point.
""")

md(r"""
## 5. Exercises

**1. A thick trailing edge.** Replace $-0.1036$ by the original $-0.1015$. How thick is the trailing edge now? What does the check with the uniform pressure say, and why?

**2. A hole that fails.** Remove one hole near the suction peak of the Joukowski airfoil and replace its value by the mean of its two neighbors. How much does $c_l$ change? Repeat with a hole near midchord.

**3. Noise.** Add normally distributed errors with a standard deviation of 0.02 to each $C_p$. Repeat 2000 times and find the standard deviations of $c_l$ and $c_d$. Derive the same numbers from the sums in part 2.

**4. Graduate: a wake survey.** Behind an airfoil the velocity is $u/V_\infty=1-0.12\,e^{-(y/b)^2}$ with $b=0.02c$. Compute $c_d=2\int\frac u{V_\infty}\left(1-\frac u{V_\infty}\right)\frac{dy}c$ numerically and compare it with the exact integral. How many probes are needed for an error of 1%?

**5. Graduate: lift from the far field.** Integrate the momentum flux and the pressure of a uniform flow with a point vortex around a rectangle. Show numerically that the sum gives $\rho_\infty V_\infty\Gamma$ for every size, and find the share of the pressure for a tall and for a wide rectangle.
""")
code(r"""
# Your work
""")
