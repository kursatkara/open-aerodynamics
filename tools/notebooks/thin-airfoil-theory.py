# Cells of notebooks/thin-airfoil-theory.ipynb. md() and code() come from tools/make-notebook.py.
md(r"""
# Thin airfoil theory in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/thin-airfoil-theory.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/thin-airfoil-theory.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes derive the coefficients $A_0, A_1, A_2, \dots$ of a camber line. Here we compute them for *any* camber line, check them with a completely different method, and compare the result with a wind-tunnel test.

1. Coefficients of a camber line, by symbols and by numbers
2. The load along the chord
3. A check: replace the vortex sheet by $N$ vortices and solve for them
4. A flap
5. Theory against measurement
6. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "sympy==@sympy@" "matplotlib==@matplotlib@"
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt
from scipy.integrate import quad
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY = "#c9450c", "#1f5fae", "#7d8894"      # theory, second method, reference
""")

md(r"""
## 1. Coefficients of a camber line

**Intuition first.** The camber line is a streamline, so its slope $dz/dx$ prescribes a normal velocity at every point of the chord. A Fourier series in $\theta$ splits this slope into shapes. Each shape produces a known piece of the load, and only the first three pieces reach the lift and the moment.

With the chord $c$, the angle of attack $\alpha$ in radians and $x=\tfrac c2(1-\cos\theta)$:

$$A_0=\alpha-\frac1\pi\int_0^\pi\frac{dz}{dx}\,d\theta,\qquad A_n=\frac2\pi\int_0^\pi\frac{dz}{dx}\cos n\theta\,d\theta$$

$$c_l=\pi(2A_0+A_1),\qquad c_{m,c/4}=\frac\pi4(A_2-A_1),\qquad \frac{x_{cp}}c=\frac14-\frac{c_{m,c/4}}{c_l}$$

### By symbols: a parabolic camber line

For $z/c=4\,\frac hc\,\frac xc\left(1-\frac xc\right)$ the slope is a single cosine, so SymPy finds the coefficients in closed form.
""")
code(r"""
theta, h, alpha = sp.symbols("theta h alpha", real=True)      # h = largest camber / chord
X = sp.Symbol("X")                                            # X = x/c
z = 4 * h * X * (1 - X)
slope_sym = sp.diff(z, X).subs(X, (1 - sp.cos(theta)) / 2)

A0 = alpha - sp.integrate(slope_sym, (theta, 0, sp.pi)) / sp.pi
A1, A2 = [sp.simplify(2 / sp.pi * sp.integrate(sp.expand(slope_sym * sp.cos(n * theta)), (theta, 0, sp.pi))) for n in (1, 2)]
cl_sym = sp.simplify(sp.pi * (2 * A0 + A1))
cm_sym = sp.simplify(sp.pi / 4 * (A2 - A1))

display(Math(rf"\frac{{dz}}{{dx}}={sp.latex(sp.simplify(slope_sym))},\quad A_0={sp.latex(sp.simplify(A0))},\quad A_1={sp.latex(A1)},\quad A_2={sp.latex(A2)}"))
display(Math(rf"c_l={sp.latex(cl_sym)},\qquad c_{{m,c/4}}={sp.latex(cm_sym)}"))
""")

md(r"""
### By numbers: any camber line

`thin_airfoil` takes the slope $dz/dx$ as a function of $x/c$. Integrating in $\theta$ rather than in $x$ matters: equal steps of $\theta$ crowd the points at the edges of the airfoil, where the integrands change fastest. A slope that jumps, as at the hinge of a flap, is passed to `quad` as a break point.
""")
code(r'''
def thin_airfoil(slope, alpha, breaks=(), n_terms=40):
    """Coefficients of thin airfoil theory.

    slope   dz/dx as a function of x/c
    alpha   angle of attack in radians
    breaks  positions x/c where the slope or its derivative jumps
    """
    cuts = [0.0, *[np.arccos(1 - 2 * b) for b in sorted(breaks)], np.pi]

    def integral(g):
        return sum(quad(lambda t: slope((1 - np.cos(t)) / 2) * g(t), a, b, limit=200)[0] for a, b in zip(cuts[:-1], cuts[1:]))

    A = np.array([alpha - integral(lambda t: 1.0) / np.pi] + [2 / np.pi * integral(lambda t, n=n: np.cos(n * t)) for n in range(1, n_terms + 1)])
    cl, cm = np.pi * (2 * A[0] + A[1]), np.pi / 4 * (A[2] - A[1])
    return {"A": A, "cl": cl, "cm": cm, "alpha_L0": alpha - cl / (2 * np.pi), "xcp": 0.25 - cm / cl if abs(cl) > 1e-12 else np.nan}


def naca4_camber(m, p):
    """Camber line and slope of a NACA 4-digit airfoil: largest camber m at the position p."""
    def z(x):
        x = np.asarray(x, dtype=float)
        return np.where(x < p, m / p**2 * (2 * p * x - x**2), m / (1 - p)**2 * (1 - 2 * p + 2 * p * x - x**2))

    def slope(x):
        x = np.asarray(x, dtype=float)
        return np.where(x < p, 2 * m / p**2 * (p - x), 2 * m / (1 - p)**2 * (p - x))
    return z, slope


z2412, s2412 = naca4_camber(0.02, 0.4)
r = thin_airfoil(s2412, np.deg2rad(4), breaks=[0.4])
print("NACA 2412 at 4 degrees")
print("  A0, A1, A2   =", np.round(r["A"][:3], 4))
print(f"  zero lift at = {np.rad2deg(r['alpha_L0']):.2f} degrees")
print(f"  c_l          = {r['cl']:.3f}\n  c_m,c/4      = {r['cm']:.3f}\n  x_cp/c       = {r['xcp']:.3f}")
''')
md(r"""These are the numbers of example 2 in the notes.""")

md(r"""
## 2. The load along the chord

$$\gamma(\theta)=2V_\infty\left(A_0\,\frac{1+\cos\theta}{\sin\theta}+\sum_{n=1}^\infty A_n\sin n\theta\right),\qquad\Delta C_p=\frac{2\gamma}{V_\infty}$$

The first term carries the angle of attack and is infinite at the leading edge, so the plot cuts it at 6 and marks the place with an arrow. The area below the curve is finite all the same, because $1/\sqrt x$ can be integrated down to $x=0$. The series carries the camber and is zero at both edges.
""")
code(r'''
def gamma(A, theta):
    """Strength of the vortex sheet divided by the freestream speed."""
    n = np.arange(1, len(A))
    return 2 * (A[0] * (1 + np.cos(theta)) / np.sin(theta) + np.sin(np.outer(theta, n)) @ A[1:])


t = np.linspace(0.02, np.pi - 1e-3, 400)
xc = (1 - np.cos(t)) / 2
only_first = r["A"] * (np.arange(len(r["A"])) == 0)
fig, ax = plt.subplots()
ax.plot(xc, 2 * gamma(r["A"], t), color=ORANGE, lw=2.5, label="total")
ax.plot(xc, 2 * gamma(only_first, t), "--", color=GRAY, label="from $A_0$ (contains $\\alpha$)")
ax.plot(xc, 2 * gamma(r["A"] - only_first, t), color=BLUE, label="from $A_1, A_2, \\dots$ (camber)")
ax.set(xlabel="x/c", ylabel=r"$\Delta C_p$", ylim=(0, 6), title="NACA 2412 at 4 degrees")
ax.annotate("goes on to infinity", xy=(0.004, 6), xytext=(0.06, 5.4), arrowprops={"arrowstyle": "->"})
ax.legend()
plt.show()
''')

md(r"""
## 3. A check with a different method

A result should be confirmed by something that does not share its algebra. Replace the sheet by $N$ point vortices $\Gamma_j$ and ask for zero normal velocity at $N$ control points. This is a linear system:

$$\sum_{j=1}^N\frac{\Gamma_j}{2\pi(x_i-x_j)}=V_\infty\left(\alpha-\left.\frac{dz}{dx}\right|_{x_i}\right),\qquad i=1,\dots,N$$

Divide the chord into $N$ equal panels. Put the vortex at **1/4** and the control point at **3/4** of each panel. Problem 8 shows for a single panel that this choice gives the exact lift of the flat plate. No Kutta condition appears in the equations: the last control point lies behind the last vortex, and this selects the solution with $\gamma\to0$ at the trailing edge. The place of the points inside the panels matters too; exercise 2 shows why.
""")
code(r'''
def discrete_vortices(slope, alpha, N):
    """Lift, moment and circulations (divided by V c) from N vortices on the chord."""
    edge = np.arange(N) / N
    xv, xc = edge + 0.25 / N, edge + 0.75 / N
    M = 1 / (2 * np.pi * (xc[:, None] - xv[None, :]))
    G = np.linalg.solve(M, alpha - slope(xc))
    return 2 * G.sum(), -2 * (G * (xv - 0.25)).sum(), xv, G


print("   N    c_l       error      c_m,c/4    error")
Ns = np.array([1, 2, 5, 10, 20, 50, 100, 200, 400])
errors = []
for N in Ns:
    cl, cm, *_ = discrete_vortices(s2412, np.deg2rad(4), N)
    errors.append((abs(cl - r["cl"]), abs(cm - r["cm"])))
    print(f"{N:4d}  {cl:8.5f}  {errors[-1][0]:.1e}  {cm:9.5f}  {errors[-1][1]:.1e}")
errors = np.array(errors)

fig, ax = plt.subplots()
ax.loglog(Ns, errors[:, 0], "o-", color=ORANGE, label="$c_l$")
ax.loglog(Ns, errors[:, 1], "s-", color=BLUE, label="$c_{m,c/4}$")
ax.loglog(Ns, 0.06 / Ns**2, "--", color=GRAY, label="slope $-2$")
ax.set(xlabel="number of vortices N", ylabel="difference from the theory", title="The two methods agree")
ax.legend()
plt.show()
''')
code(r'''
# The same check for the load: a vortex of circulation G_j stands for a piece of the sheet of length 1/N.
N = 40
cl, cm, xv, G = discrete_vortices(s2412, np.deg2rad(4), N)
fig, ax = plt.subplots()
ax.plot(xc, 2 * gamma(r["A"], t), color=ORANGE, lw=2.5, label="thin airfoil theory")
ax.plot(xv, 2 * G * N, "o", ms=5, mfc="white", color=BLUE, label=f"{N} vortices")
ax.set(xlabel="x/c", ylabel=r"$\Delta C_p$", ylim=(0, 6))
ax.annotate("goes on to infinity", xy=(0.004, 6), xytext=(0.06, 5.4), arrowprops={"arrowstyle": "->"})
ax.legend()
plt.show()

# These cells check themselves. A wrong change to the code above stops here.
assert abs(cl - r["cl"]) < 2e-3 and abs(cm - r["cm"]) < 2e-3
flat = lambda x: np.zeros_like(x)
assert all(abs(discrete_vortices(flat, 0.1, N)[0] - 2 * np.pi * 0.1) < 1e-10 for N in (1, 7, 50))   # exact for the flat plate, for every N
print("checks passed")
''')

md(r"""
## 4. A flap

A plain flap with the chord fraction $E$, turned down by $\delta$, is a camber line with the slope $-\delta$ behind the hinge. Theory gives, with $\cos\theta_h=1-2(1-E)$,

$$\tau=1-\frac{\theta_h-\sin\theta_h}\pi,\qquad\Delta c_l=2\pi\tau\delta$$

We do not need this formula to use the solver. The general function handles the flap, and the formula then serves as a check.
""")
code(r'''
def flap_slope(E, delta):
    return lambda x: np.where(np.asarray(x) > 1 - E, -delta, 0.0)


E = np.linspace(0.02, 0.5, 25)
delta = np.deg2rad(10)
tau_num = np.array([thin_airfoil(flap_slope(e, delta), 0.0, breaks=[1 - e], n_terms=2)["cl"] for e in E]) / (2 * np.pi * delta)
th = np.arccos(1 - 2 * (1 - E))
tau = 1 - (th - np.sin(th)) / np.pi
assert np.allclose(tau_num, tau, atol=1e-6)

fig, ax = plt.subplots()
ax.plot(100 * E, tau, color=ORANGE, lw=2.5, label="formula")
ax.plot(100 * E[::3], tau_num[::3], "o", color=BLUE, mfc="white", label="general solver")
ax.plot(100 * E, E, "--", color=GRAY, label=r"$\tau=E$: share of the chord")
ax.set(xlabel="flap chord (% of c)", ylabel=r"effectiveness $\tau$", ylim=(0, 1))
ax.legend()
plt.show()
print(f"A 20% flap turned by 10 degrees adds {2*np.pi*np.interp(0.2, E, tau)*delta:.3f} to c_l")
''')

md(r"""
## 5. Theory against measurement

NACA 0012 at a Reynolds number of 6 million and Mach 0.15, transition fixed with grit. Source: C. L. Ladson, NASA TM 4074 (1988), as given by NASA's [Turbulence Modeling Resource](https://tmbwg.github.io/turbmodels/naca0012_val.html).
""")
code(r'''
# angle of attack in degrees, c_l, c_d
ladson = np.array([[-4.01, -0.4466, 0.00843], [-2.12, -0.2425, 0.00789], [-0.01, -0.0120, 0.00811], [0.01, -0.0122, 0.00804], [2.15, 0.2236, 0.00823],
                   [4.11, 0.4397, 0.00879], [6.01, 0.6487, 0.00842], [8.08, 0.8701, 0.00995], [10.10, 1.0775, 0.01175],
                   [11.23, 1.1849, 0.01248], [12.13, 1.2720, 0.01282], [13.26, 1.3699, 0.01408], [14.30, 1.4571, 0.01628],
                   [15.27, 1.5280, 0.01790], [16.16, 1.5838, 0.02093], [17.24, 1.6347, 0.02519], [18.18, 1.1886, 0.25194], [19.25, 1.1888, 0.28015]])
a_deg, cl_exp, cd_exp = ladson.T
linear = np.abs(a_deg - 2) < 6.5                       # -4.01 to 8.08 degrees, as in the notes
slope, intercept = np.polyfit(a_deg[linear], cl_exp[linear], 1)
print(f"lift slope per degree: measured {slope:.4f} from {linear.sum()} points, theory {2*np.pi*np.pi/180:.4f}")
print(f"the measured line gives c_l = {intercept:.3f} at zero angle, although the airfoil is symmetric")

fig, (ax, ax2) = plt.subplots(1, 2, figsize=(11, 4))
line = np.linspace(-5, 20, 2)
ax.plot(line, 2 * np.pi * np.deg2rad(line), color=ORANGE, lw=2.5, label=r"$2\pi\alpha$")
ax.plot(a_deg, cl_exp, "o", color="black", mfc="white", label="measured")
ax.set(xlabel=r"$\alpha$ (degrees)", ylabel="$c_l$")
ax.legend()
ax2.plot(a_deg, 100 * cd_exp, "o-", color="black", mfc="white")
ax2.axhline(0, color=ORANGE, lw=2.5)
ax2.set(xlabel=r"$\alpha$ (degrees)", ylabel="100 $c_d$", ylim=(-0.2, 4), title="Theory: no drag, no stall")
plt.show()
''')

md(r"""
## 6. Exercises

**1. Your own camber line.** Choose a $k>0$. Write the slope of $z/c=k\,\frac xc\left(1-\frac xc\right)\left(b-\frac xc\right)$ and find with `thin_airfoil` the $b$ at which $c_{m,c/4}=0$. Problem 6 of the notes gives the exact value. *Hint:* `scipy.optimize.brentq`.

**2. Another place for the points.** Move the control points in `discrete_vortices` from 3/4 to the middle of each panel. What happens to the lift of the flat plate for $N=1,\ 10,\ 100$? The strength $\gamma$ still goes to zero at the trailing edge, so the Kutta condition is not the reason. What does the sum over the vortices approximate when a control point is not halfway between two of them? *Hint:* near a control point at the distance $s$ behind a vortex, take equal vortices at the spacing $h$ and use $\sum_{k=-\infty}^{\infty}\frac{1}{s+kh}=\frac{\pi}{h}\cot\frac{\pi s}{h}$.

**3. Where the lift comes from.** For the flat plate, compute the share of the lift ahead of $x/c=0.25$ from the 40 vortices, and compare it with problem 3. Give the difference in percentage points. How does it change with 400 vortices?

**4. Graduate: suction from numbers.** Near the leading edge $\gamma\approx2V_\infty A_0\sqrt{c/x}$. Estimate $A_0$ from the vortex number $k$ of $N$, and with it the suction coefficient $c_s=2\pi A_0^2$. Change both $k$ and $N$. What does a larger $N$ repair, and why does the very first vortex mislead at every $N$?

**5. Graduate: an inverse problem.** Choose a load $\Delta C_p(x)=0.4$ that is constant along the chord. Which camber line produces it, and at which $\alpha$? What happens to its slope at both ends? Compare with the mean lines of the NACA 6-series.

<details><summary><b>Expected numbers</b></summary>

1. $b=@@one.b@@$ for every $k$, because $k$ multiplies the moment and does not move its zero. Check the moment at the root, and at $b=0.5$ with $k=0.1$, where it is $@@one.z@@$. With $k=0.1$ the zero-lift angle at the root is $@@one.a@@^\circ$.
2. The lift is @@two.r@@ of $2\pi\alpha$ for all three $N$. With the control point at 3/4 it is halfway between two vortices, $s=h/2$, and the cotangent of the hint is zero. In the middle of the panel $s=h/4$, and the cotangent is 1. This adds $\gamma/2$ to the downwash at every control point, whatever $N$ is, so more panels do not repair it. A wrong rule can converge, and to a wrong value.
3. @@three.a@@% from 40 vortices, and @@three.x@@% from the theory: @@three.d@@ percentage points too little. With 400 vortices the share is @@three.b@@%, @@three.e@@ points too little. Ten times as many vortices give about a tenth of the error.
4. The first vortex gives @@four.a@@ of the true $A_0$ with $N=40$ and @@four.b@@ with $N=400$, so refining does not help it. Its circulation stands for a whole panel, in which $\gamma$ falls steeply, and one point cannot stand for this average. The fifth vortex gives @@four.c@@ with $N=400$ and @@four.d@@ with $N=4000$. Go away from the edge by some panels, and refine at the same time. The error of $c_s$ is about twice that of $A_0$.
5. The camber line is $z/c=-\frac{0.4}{4\pi}\left[\frac xc\ln\frac xc+\left(1-\frac xc\right)\ln\left(1-\frac xc\right)\right]$ at $\alpha=0$, with @@five.h@@% camber, $c_l=@@five.l@@$ and $c_{m,c/4}=@@five.m@@$. This is the NACA mean line $a=1$. Its slope is infinite at both ends. It is only @@five.s@@ at 1% of the chord, so the assumption of small slopes fails in very small regions.

</details>
""")
code(r"""
# Your work
""")
