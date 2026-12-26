md(r"""
# Supersonic airfoils in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/supersonic-airfoils.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/supersonic-airfoils.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Shock-expansion theory for any sharp section
2. A diamond: comparison with linear theory
3. Curved sections and the center of pressure
4. The best shape, found by optimization
5. The area rule (graduate)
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
from scipy.optimize import brentq, minimize
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#b3261e", "#2e6f57", "#7d8894"
G = 1.4
""")

md(r"""
## 1. Shock-expansion theory for any sharp section

Describe each side by straight panels. At the nose the flow turns through a shock or a fan. After that each corner turns it again. Two functions do everything: one oblique shock, one Prandtl–Meyer turn.
""")
code(r'''
def nu(M):
    """Prandtl-Meyer function in radians."""
    s = np.sqrt(M * M - 1)
    return np.sqrt(6) * np.arctan(s / np.sqrt(6)) - np.arctan(s)


def turn(M, theta):
    """Mach number and pressure ratio after a turn by theta (radians, positive into the flow)."""
    if M <= 1:
        raise ValueError("the flow is subsonic")
    if abs(theta) < 1e-12:
        return M, 1.0
    if theta > 0:
        defl = lambda b: np.arctan(2 / np.tan(b) * (M**2 * np.sin(b) ** 2 - 1) / (M**2 * (G + np.cos(2 * b)) + 2))
        s2 = ((G + 1) * M**2 / 4 - 1 + np.sqrt((G + 1) * ((G + 1) * M**4 / 16 + (G - 1) * M**2 / 2 + 1))) / (G * M**2)
        bmax = np.arcsin(np.sqrt(s2))
        if theta > defl(bmax):
            raise ValueError("the shock is detached")
        b = brentq(lambda b: defl(b) - theta, np.arcsin(1 / M), bmax)
        n = (M * np.sin(b)) ** 2
        return np.sqrt((1 + 0.2 * n) / (1.4 * n - 0.2)) / np.sin(b - theta), 1 + 7 / 6 * (n - 1)
    M2 = brentq(lambda m: nu(m) - nu(M) + theta, M, 100)
    return M2, ((1 + 0.2 * M**2) / (1 + 0.2 * M2**2)) ** 3.5


def section(M, alpha, x, yu, yl):
    """Lift, wave drag, center of pressure and the pressures of a section with straight panels between the points x."""
    out, N, A, m = {}, 0.0, 0.0, 0.0
    for name, y, side in (("upper", yu, 1), ("lower", yl, -1)):
        slope = np.arctan(side * np.diff(y) / np.diff(x))          # positive away from the chord
        direction, Mi, p, cp = 0.0, M, 1.0, []
        for s in slope - side * alpha:
            Mi, r = turn(Mi, s - direction)
            p, direction = p * r, s
            cp.append((p - 1) / (0.5 * G * M**2))
        cp = np.array(cp)
        dx, dy, xm, ym = np.diff(x), np.diff(y), (x[1:] + x[:-1]) / 2, (y[1:] + y[:-1]) / 2
        N += -side * np.sum(cp * dx)
        A += side * np.sum(cp * dy)
        m += side * np.sum(cp * dx * xm) + side * np.sum(cp * dy * ym)
        out[name] = cp
    out.update(cl=N * np.cos(alpha) - A * np.sin(alpha), cd=N * np.sin(alpha) + A * np.cos(alpha), xcp=-m / N if abs(N) > 1e-12 else np.nan)
    return out
''')

md(r"""
## 2. A diamond: comparison with linear theory

$$C_p=\frac{2\theta}{\sqrt{M_\infty^2-1}},\qquad c_l=\frac{4\alpha}{\sqrt{M_\infty^2-1}},\qquad c_d=\frac{4\alpha^2+4(t/c)^2}{\sqrt{M_\infty^2-1}}$$
""")
code(r'''
M, eps, alpha = 2.4, np.radians(4), np.radians(3)
xd = np.array([0, 0.5, 1.0])
yd = np.array([0, 0.5 * np.tan(eps), 0])
r = section(M, alpha, xd, yd, -yd)
B = np.sqrt(M**2 - 1)
print("Cp upper", r["upper"].round(4), " lower", r["lower"].round(4))
print(f"cl = {r['cl']:.4f} (linear {4 * alpha / B:.4f}), cd = {r['cd']:.4f} (linear {4 * (alpha**2 + np.tan(eps)**2) / B:.4f}), xcp = {r['xcp']:.3f}")

fig, ax = plt.subplots()
deg = np.linspace(0, 12, 49)
for Mi, c in [(1.6, BLUE), (2.4, ORANGE), (4.0, GREEN)]:
    pts = []
    for d in deg:
        try:
            q = section(Mi, np.radians(d), xd, yd, -yd)
            pts.append((q["cd"], q["cl"]))
        except ValueError:
            break
    pts = np.array(pts)
    ax.plot(*pts.T, color=c, label=f"Mach {Mi}")
    a, b = np.radians(deg[:len(pts)]), np.sqrt(Mi**2 - 1)
    ax.plot(4 * (a**2 + np.tan(eps) ** 2) / b, 4 * a / b, "--", color=c, lw=1.2)
ax.set(xlabel="$c_d$", ylabel="$c_l$", title="Diamond, half-angle 4°. Dashed: linear theory", xlim=(0, None), ylim=(0, None))
ax.legend()
plt.show()
''')

md(r"""
## 3. Curved sections and the center of pressure

Many short panels make a curved section. For a symmetric section of area $A$ second-order theory has

$$\frac{x_{cp}}c=\frac12-\frac{C_2}{C_1}\frac A{c^2},\qquad C_1=\frac2{\sqrt{M^2-1}},\quad C_2=\frac{(M^2-2)^2+\gamma M^4}{2(M^2-1)^2}$$

The area of a biconvex section is $\frac23tc$, that of a diamond $\frac12tc$.
""")
code(r'''
def C12(M):
    return 2 / np.sqrt(M**2 - 1), ((M**2 - 2) ** 2 + G * M**4) / (2 * (M**2 - 1) ** 2)


x = np.linspace(0, 1, 101)
C1, C2 = C12(2.0)
print(" t/c   biconvex: K     xcp    second order | diamond: K     xcp    second order")
for t in (0.02, 0.04, 0.08, 0.12):
    row = []
    for y, X, area in ((2 * t * x * (1 - x), x, 2 / 3 * t), (np.array([0, t / 2, 0]), xd, t / 2)):
        zero, small = section(2.0, 0.0, X, y, -y), section(2.0, np.radians(0.5), X, y, -y)
        row += [zero["cd"] * np.sqrt(3) / t**2, small["xcp"], 0.5 - C2 / C1 * area]
    print(f"{t:4.2f}" + "{:14.3f}{:9.4f}{:11.4f}   |{:12.3f}{:9.4f}{:11.4f}".format(*row))
print("linear theory: K = 5.333 and 4, xcp = 0.5")
''')
md(r"""
The drag factor $K$ of linear theory holds well: both sections are symmetric fore and aft, so the second-order term of the drag vanishes. The center of pressure does move, and second-order theory follows it.
""")

md(r"""
## 4. The best shape, found by optimization

We ask an optimizer for the half thickness $y_t$ with the smallest $\int y_t'^2\,dx$, first with a given largest thickness, then with a given area. It knows nothing of diamonds or arcs.
""")
code(r'''
n = 40
s = np.linspace(0, 1, n + 1)
cost = lambda y: n * np.sum(np.diff(np.r_[0, y, 0]) ** 2)
grad = lambda y: 2 * n * (2 * y - np.r_[0, y[:-1]] - np.r_[y[1:], 0])
start = 0.5 * np.sin(np.pi * s[1:-1])
t = 1.0                                                              # thickness scale: results are for t/c = 1
best_t = minimize(cost, start, jac=grad, method="SLSQP", constraints={"type": "eq", "fun": lambda y: y[n // 2 - 1] - t / 2}, options={"maxiter": 500, "ftol": 1e-12})
best_A = minimize(cost, start, jac=grad, method="SLSQP", constraints={"type": "eq", "fun": lambda y: 2 * np.sum(y) / n - 0.5}, options={"maxiter": 500, "ftol": 1e-12})
print(f"given thickness 1:  K = {4 * best_t.fun:.3f}   (diamond: 4)")
print(f"given area 0.5:     4 x mean square slope = {4 * best_A.fun:.3f}   (arcs of the same area: {16 / 3 * 0.75**2:.3f}, diamond of this area: 4)")
fig, ax = plt.subplots(figsize=(7.5, 3))
ax.plot(s, np.r_[0, best_t.x, 0], color=ORANGE, label="given thickness")
ax.plot(s, np.r_[0, best_A.x, 0], color=BLUE, label="given area")
ax.plot(s, 1.5 * s * (1 - s), "k:", label="parabola")
ax.set(xlabel="x/c", ylabel="$y_t$")
ax.legend(fontsize=10)
plt.show()
''')

md(r"""
## 5. The area rule (graduate)

With $x=\frac l2(1-\cos\vartheta)$ and $S'(x)=l\sum a_n\sin n\vartheta$, von Kármán's integral becomes

$$\frac D{q_\infty}=\frac{\pi l^2}4\sum_n n\,a_n^2$$

The same mathematics gives the induced drag of a wing. The volume depends only on $a_2$, so the best body has $a_2$ alone: the Sears–Haack body.
""")
code(r'''
def wave_drag(dS, l, terms=300, points=4000):
    """D/q of a slender body with the slope dS(x) of its area distribution."""
    th = np.pi * (np.arange(points) + 0.5) / points
    f = dS(l * (1 - np.cos(th)) / 2) / l
    k = np.arange(1, terms + 1)
    a = 2 / points * np.sin(np.outer(k, th)) @ f
    return np.pi * l**2 / 4 * np.sum(k * a**2)


l, V, Vw, x0, x1 = 40.0, 120.0, 20.0, 0.40, 0.75
def haack(x, V):
    s = np.clip(x / l, 0, 1)
    return V / l * 128 / (3 * np.pi) * (s * (1 - s)) ** 1.5
def dhaack(x, V):
    s = np.clip(x / l, 0, 1)
    return V / l**2 * 64 / np.pi * np.sqrt(s * (1 - s)) * (1 - 2 * s)
def wing(x):
    s = np.clip((x / l - x0) / (x1 - x0), 0, 1)
    return Vw / l * 30 * (s * (1 - s)) ** 2 / (x1 - x0)
def dwing(x):
    s = np.clip((x / l - x0) / (x1 - x0), 0, 1)
    return Vw / l**2 * 60 * s * (1 - s) * (1 - 2 * s) / (x1 - x0) ** 2

print(f"body alone:        D/q = {wave_drag(lambda x: dhaack(x, V), l):.4f} m^2   (128 V^2/(pi l^4) = {128 * V**2 / np.pi / l**4:.4f})")
print(f"body and wing:     D/q = {wave_drag(lambda x: dhaack(x, V) + dwing(x), l):.4f} m^2")
print(f"with the waist:    D/q = {wave_drag(lambda x: dhaack(x, V + Vw), l):.4f} m^2")

X = np.linspace(0, l, 400)
fig, ax = plt.subplots()
ax.plot(X, haack(X, V) + wing(X), color=RED, label="body and wing")
ax.plot(X, haack(X, V + Vw), color=ORANGE, label="with the waist, total")
ax.plot(X, haack(X, V + Vw) - wing(X), color=ORANGE, ls="--", label="with the waist, fuselage")
ax.set(xlabel="x, m", ylabel="S, m²")
ax.legend(fontsize=10)
plt.show()
''')

md(r"""
## 6. Exercises

1. **Best angle.** Add 0.005 for friction to the drag of a biconvex section with $t/c=0.04$ at Mach 1.8. Find the best $c_l/c_d$ with shock-expansion theory and compare it with 7.9 from linear theory.
2. **A flap.** Give the lower and upper side of a thin plate a corner at $x/c=0.75$, turned down by 5°. How much lift does it add? Where does the added lift act?
3. **The thickest point.** Move the shoulder of a diamond from 30% to 70% of the chord at Mach 3 and $t/c=0.1$. Where is the drag smallest? Explain it with the sign of $C_2$.
4. **Graduate.** Where along the body of section 5 does the wing cost the least, if the fuselage may not be changed? Try different positions and lengths of the wing.

Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
