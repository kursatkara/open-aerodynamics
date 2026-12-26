md(r"""
# Capsule shapes and static stability in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/capsule-shapes-and-stability.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/capsule-shapes.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Newton's pressure, summed over any body of revolution
2. The closed formulas, and a sum rule that holds for every shape
3. Viking: Newton against the wind tunnel
4. Trim angle and lift-to-drag ratio from the center of gravity
5. Can the capsule fly backward?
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
from scipy.optimize import brentq

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#b3261e", "#7d8894"
CP_MAX = 1.84                            # perfect gas with gamma = 1.4 at a high Mach number
""")

md(r"""
## 1. Newton's pressure on a body of revolution

**Intuition first.** Each stream hits the wall, loses its velocity normal to it, and slides along. So only the local angle counts:

$$C_p=C_{p,\max}\,(\hat{\mathbf V}\cdot\hat{\mathbf n})^2\ \text{ where the wall sees the stream},\qquad C_p=0\ \text{ elsewhere}$$

The body is an outline: points $(x,r)$ from the nose to the back, in base diameters. We split it into rings and each ring into patches. $x$ runs along the axis toward the back, $z$ up. A positive angle of attack lifts the nose.
""")
code(r'''
def sphere_cone(theta, b, n=60):
    """Outline of a heat shield: half angle theta in degrees, b = nose radius over base radius."""
    t, R_n = np.radians(theta), b / 2
    phi = np.linspace(0, np.pi / 2 - t, n)
    x, r = R_n * (1 - np.cos(phi)), R_n * np.sin(phi)
    if r[-1] < 0.5 - 1e-9:
        r_c = np.linspace(r[-1], 0.5, n)[1:]
        x, r = np.append(x, x[-1] + (r_c - r[-1]) / np.tan(t)), np.append(r, r_c)
    return np.column_stack([x, r])


def with_back(outline, angle=40.0, r_end=0.2, n=60):
    """Add a conical back cover with a flat end. The angle is measured from the axis, in degrees."""
    x0 = outline[-1, 0]
    r = np.linspace(0.5, r_end, n)[1:]
    cone = np.column_stack([x0 + (0.5 - r) / np.tan(np.radians(angle)), r])
    return np.vstack([outline, cone, [cone[-1, 0], 0.0]])


def newton(outline, alpha, cp_max=CP_MAX, m=180):
    """C_A, C_N and the moment coefficient about the nose. alpha in degrees, may be an array."""
    p, q = outline[:-1], outline[1:]
    dx, dr = (q - p).T
    length = np.hypot(dx, dr)
    x, r = ((p + q) / 2).T
    nx, nr = -dr / length, dx / length                          # normal, out of the body
    phi = (np.arange(m) + 0.5) * 2 * np.pi / m
    a = np.radians(np.atleast_1d(alpha))[:, None, None]
    vn = np.cos(a) * nx[None, :, None] + np.sin(a) * nr[None, :, None] * np.cos(phi)
    dA = (r * length)[None, :, None] * 2 * np.pi / m / (np.pi / 4)
    f = cp_max * np.where(vn < 0, vn, 0) ** 2 * dA
    CA = -(f * nx[None, :, None]).sum((1, 2))
    CN = -(f * nr[None, :, None] * np.cos(phi)).sum((1, 2))
    Cm = (f * np.cos(phi) * (nr * x - nx * r)[None, :, None]).sum((1, 2))
    return np.squeeze(CA), np.squeeze(CN), np.squeeze(Cm)


def moment(outline, alpha, x_cg, z_cg=0.0, cp_max=CP_MAX):
    """Moment coefficient about the center of gravity, nose up positive."""
    CA, CN, Cm = newton(outline, alpha, cp_max)
    return Cm + CN * x_cg - CA * z_cg


viking = sphere_cone(70, 0.5)
print("C_A at alpha = 0:", round(float(newton(viking, 0)[0]), 3))
''')

md(r"""
## 2. The closed formulas

With $\langle\cdot\rangle$ for an average over the base area,

$$C_A=C_{p,\max}\langle\sin^2\delta\rangle,\qquad C_{N\alpha}=C_{p,\max}\langle\cos^2\delta\rangle,\qquad C_A+C_{N\alpha}=C_{p,\max}$$

We check the formulas for sphere-cones and the sum rule for shapes that have no formula.
""")
code(r"""
def slope_CN(outline, h=0.05):
    return float(newton(outline, h)[1] / np.radians(h))


print("theta    b    C_A sum  formula   C_Na sum  formula   C_A + C_Na")
for theta, b in [(45, 0.5), (60, 0.5), (70, 0.5), (70, 0.1)]:
    t, body = np.radians(theta), sphere_cone(theta, b, 400)
    CA, CN = float(newton(body, 0)[0]), slope_CN(body)
    fA = CP_MAX * (np.sin(t) ** 2 + b**2 / 2 * np.cos(t) ** 4)
    fN = CP_MAX * np.cos(t) ** 2 * (1 - b**2 / 2 * np.cos(t) ** 2)
    print(f"{theta:4d} {b:6.1f} {CA:9.4f} {fA:8.4f} {CN:10.4f} {fN:8.4f} {CA + CN:11.4f}")

s = np.linspace(0, 1, 600)
ogive = np.column_stack([0.8 * s, 0.5 * np.sin(np.pi / 2 * s)])           # any smooth outline will do
print("sine-shaped nose:", round(float(newton(ogive, 0)[0]) + slope_CN(ogive), 4))
""")

md(r"""
## 3. Viking: Newton against the wind tunnel

Measured values: K. T. Edquist, NASA Langley, 2006 (NTRS 20060047743), at the measured trim angle for a center of gravity at $x/d=0.2209$ and $|z|/d=0.0133$.
""")
code(r"""
x_cg, z_cg = 0.2209, 0.0133
tests = {"Mach 6": (11.05, 1.555, 0.0261, -0.1779, -0.00198), "Mach 10.35": (11.21, 1.564, 0.0259, -0.1810, -0.00210)}
print(f"{'':20s}   C_A     C_N     L/D    C_ma per degree")
for name, (a, *measured) in tests.items():
    CA, CN, _ = newton(viking, a)
    ca, sa = np.cos(np.radians(a)), np.sin(np.radians(a))
    LD = (CN * ca - CA * sa) / (CA * ca + CN * sa)
    C_ma = (moment(viking, a + 0.1, x_cg, -z_cg) - moment(viking, a - 0.1, x_cg, -z_cg)) / 0.2
    print(f"{name:12s} test  ", "  ".join(f"{v:7.4f}" for v in measured[:3]), f" {measured[3]:.5f}")
    print(f"{'':12s} Newton", f"{CA:7.4f}  {CN:7.4f}  {LD:7.4f}  {C_ma:.5f}")
""")
md(r"""
The axial force and $L/D$ at a given angle are good. The normal force and the stability are about 50% too large: the layer behind the shock is subsonic, so the pressure is not a local matter.
""")

md(r"""
## 4. Trim

In trim the resultant force passes through the center of gravity. We find the angle for a range of offsets.
""")
code(r'''
def trim_angle(outline, x_cg, z_cg):
    return brentq(lambda a: float(moment(outline, a, x_cg, z_cg)), -40, 40)


offsets = np.linspace(0, 0.03, 13)
angles = np.array([trim_angle(viking, x_cg, z) for z in offsets])
CA, CN, _ = newton(viking, angles)
a = np.radians(angles)
LD = (CN * np.cos(a) - CA * np.sin(a)) / (CA * np.cos(a) + CN * np.sin(a))

fig, (left, right) = plt.subplots(1, 2, figsize=(9, 3.8))
left.plot(offsets, angles, color=ORANGE, label="Newton")
left.plot(0.0133, -11.1, "o", color="k", label="Viking, wind tunnel")
left.set(xlabel=r"$z_{cg}/d$", ylabel="trim angle, degrees")
left.legend()
right.plot(-angles, LD, color=BLUE, label="Newton")
right.plot(11.1, 0.18, "o", color="k", label="Viking, wind tunnel")
right.set(xlabel="nose-down angle, degrees", ylabel="L/D")
right.legend()
plt.tight_layout()
plt.show()
''')
md(r"""
On the left Newton misses the test, on the right it does not: the *angle* is wrong, but the lift at a given angle is right.
""")

md(r"""
## 5. Can it fly backward?

A position is stable where the moment falls through zero. For a back that is part of a sphere around the center of gravity all normals pass through this point, and the moment of the back is zero.
""")
code(r'''
def probe(theta=45, b=0.5, n=200):
    """A sphere-cone with a hemisphere behind it, and the center of that hemisphere."""
    front = sphere_cone(theta, b)
    x_c = front[-1, 0]
    q = np.linspace(np.pi / 2, 0, n)[1:]
    return np.vstack([front, np.column_stack([x_c + 0.5 * np.cos(q), 0.5 * np.sin(q)])]), x_c


alpha = np.linspace(0, 180, 181)
capsule = with_back(viking)
round_back, x_c = probe()
C1, C2 = moment(capsule, alpha, 0.25), moment(round_back, alpha, x_c)

fig, ax = plt.subplots()
ax.plot(alpha, C1, color=ORANGE, label="70° capsule, conical back")
ax.plot(alpha, C2, color=BLUE, label="45° probe, hemisphere around the center of gravity")
ax.axhline(0, color="k", lw=0.8)
ax.set(xlabel="angle of attack, degrees", ylabel="$C_m$ about the center of gravity", xticks=range(0, 181, 30))
ax.legend(fontsize=10)
plt.show()

first = alpha[np.argmax((C1 > 1e-6) & (alpha > 5))]
print(f"the capsule turns over beyond about {first:.0f} degrees; largest positive moment of the probe: {C2.max():.1e}")
''')

md(r"""
## 6. Exercises

1. **Apollo.** Build the outline of a spherical heat shield with the radius $1.2d$. Show that its center of pressure is the center of the sphere at every angle at which the whole shield sees the stream.
2. **How far back may the center of gravity be?** For the capsule of section 5, plot the range of angles from which it returns to nose forward against $x_{cg}/d$.
3. **The shoulder.** Real capsules have a rounded shoulder. Add one with a radius of $0.02d$ and find the changes of $C_A$ and $C_{N\alpha}$.
4. **Graduate.** Replace Newton's constant pressure on the cone by $C_p=C_{p,\max}\sin^2\delta\,[1-k(r/R)^n]$. Which $k$ and $n$ reproduce the measured $C_A$ of Viking? Do they also give the right $C_N$? Discuss why a correction that depends only on $r$ cannot be complete.

Solutions are left out on purpose. Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
