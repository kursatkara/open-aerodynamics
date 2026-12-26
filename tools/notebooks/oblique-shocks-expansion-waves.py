md(r"""
# Oblique shocks and expansion waves in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/oblique-shocks-expansion-waves.html) · [corners](https://kursatkara.github.io/open-aerodynamics/playgrounds/oblique-shocks-expansion-fans.html) · [reflections](https://kursatkara.github.io/open-aerodynamics/playgrounds/shock-reflection-interaction.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The angle of a shock, and the largest deflection
2. The Prandtl–Meyer function, integrated and in closed form
3. The best inlet with two ramps
4. Shock polars and shocks that cross
5. Regular or Mach reflection (graduate)
6. How small is small? (graduate)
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
from scipy.integrate import quad
from scipy.optimize import brentq, minimize, minimize_scalar
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#b3261e", "#2e6f57", "#7d8894"
G, DEG = 1.4, np.pi / 180
""")

md(r"""
## 1. The angle of a shock

**Intuition first.** Only the velocity normal to the shock changes. So an oblique shock is a normal shock at the Mach number $M_1\sin\beta$, and geometry gives the deflection:

$$\tan\theta=2\cot\beta\,\frac{M_1^2\sin^2\beta-1}{M_1^2(\gamma+\cos2\beta)+2}$$

For a given $\theta$ the root is found on both sides of the largest deflection.
""")
code(r'''
def deflection(beta, M):
    return np.arctan(2 / np.tan(beta) * (M**2 * np.sin(beta) ** 2 - 1) / (M**2 * (G + np.cos(2 * beta)) + 2))


def largest(M):
    """Shock angle and deflection where the deflection is largest."""
    s = (0.6 * M**2 - 1 + np.sqrt(2.4 * (0.15 * M**4 + 0.2 * M**2 + 1))) / (1.4 * M**2)      # gamma = 1.4
    b = np.arcsin(np.sqrt(s))
    return b, deflection(b, M)


def shock(M, theta, strong=False):
    """State behind an oblique shock; None if it is detached."""
    b_max, t_max = largest(M)
    if theta >= t_max:
        return None
    lo, hi = (b_max, np.pi / 2) if strong else (np.arcsin(1 / M), b_max)
    b = brentq(lambda b: deflection(b, M) - theta, lo, hi, xtol=1e-14)
    n = M * np.sin(b)
    p, r = 1 + 7 / 6 * (n**2 - 1), 2.4 * n**2 / (2 + 0.4 * n**2)
    n2 = np.sqrt((1 + 0.2 * n**2) / (1.4 * n**2 - 0.2))
    return {"beta": b, "p": p, "T": p / r, "M": n2 / np.sin(b - theta), "p0": r**3.5 * p**-2.5}


def normal_shock_p0(M):
    p, r = 1 + 7 / 6 * (M**2 - 1), 2.4 * M**2 / (2 + 0.4 * M**2)
    return r**3.5 * p**-2.5


for strong in (False, True):
    s = shock(2.6, 14 * DEG, strong)
    print(f"{'strong' if strong else 'weak  '}: beta = {s['beta'] / DEG:.2f} deg, M2 = {s['M']:.3f}, p2/p1 = {s['p']:.3f}, p02/p01 = {s['p0']:.4f}")

fig, ax = plt.subplots()
for M in (1.5, 2, 2.6, 3, 5):
    b = np.linspace(np.arcsin(1 / M), np.pi / 2, 300)
    ax.plot(deflection(b, M) / DEG, b / DEG, color=ORANGE if M == 2.6 else GRAY, lw=2.4 if M == 2.6 else 1.2)
    ax.text(largest(M)[1] / DEG + 0.4, largest(M)[0] / DEG, f"{M}")
ax.set(xlabel=r"$\theta$, degrees", ylabel=r"$\beta$, degrees")
plt.show()
''')

md(r"""
## 2. The Prandtl–Meyer function

The turn of one weak wave is $d\theta=\sqrt{M^2-1}\,dV/V$ with $dV/V=dM/[M(1+\tfrac{\gamma-1}2M^2)]$. We integrate it numerically and compare it with the closed form.
""")
code(r'''
def nu(M):
    k = np.sqrt((G + 1) / (G - 1))
    x = np.sqrt(np.maximum(M**2 - 1, 0))
    return k * np.arctan(x / k) - np.arctan(x)


def fan(M, theta):
    M2 = brentq(lambda m: nu(m) - nu(M) - theta, 1, 1e4)
    T = (1 + 0.2 * M**2) / (1 + 0.2 * M2**2)
    return {"M": M2, "T": T, "p": T**3.5, "p0": 1.0}


for M in (1.5, 2.4, 5.0):
    numerical = quad(lambda m: np.sqrt(m**2 - 1) / m / (1 + 0.2 * m**2), 1, M)[0]
    print(f"nu({M}) = {numerical / DEG:.4f} deg by integration, {nu(M) / DEG:.4f} deg from the formula")
e = fan(1.8, 16 * DEG)
print(f"Example 3: M2 = {e['M']:.3f}, p2 = {60 * e['p']:.1f} kPa, T2 = {260 * e['T']:.0f} K")
''')

md(r"""
## 3. The best inlet with two ramps

Example 2 used ramps of 8° and 10°. Which angles leave the highest total pressure at $M_1=2.8$?
""")
code(r'''
def inlet(angles, M=2.8):
    p0 = 1.0
    for t in angles:
        s = shock(M, t * DEG) if t > 0 else None
        if s is None or s["M"] <= 1:
            return 0.0
        M, p0 = s["M"], p0 * s["p0"]
    return p0 * normal_shock_p0(M)


for n in range(5):
    if n == 0:
        best, x = inlet([]), []
    else:
        r = minimize(lambda a: -inlet(a), np.full(n, 24.0 / n), method="Nelder-Mead", options={"xatol": 1e-4, "fatol": 1e-9, "maxiter": 4000})
        best, x = -r.fun, r.x
    M, normal = 2.8, []
    for t in x:
        s = shock(M, t * DEG)
        normal.append(M * np.sin(s["beta"]))
        M = s["M"]
    print(f"{n} ramps: total pressure left {best:.3f}, angles {np.round(x, 1)}, normal Mach numbers {np.round(normal, 3)}, last shock at M = {M:.2f}")
print(f"Example 2 (8 and 10 degrees): {inlet([8, 10]):.3f}")
''')
md(r"""
At the optimum all oblique shocks have the same normal Mach number, so the same strength. This is a classical result of Oswatitsch. A real inlet turns the air less than this optimum, because the cowl has to turn it back and this costs drag.
""")

md(r"""
## 4. Shock polars and shocks that cross

Behind the crossing of two shocks the pressures and the flow directions above and below the slip line have to agree. One equation for the direction $\varphi$ remains.
""")
code(r'''
def polar(M, p=1.0, phi=0.0, n=200):
    """All pressures and directions that one shock can give, from the state (M, p, phi)."""
    m = np.arcsin(1 / M)
    b = np.linspace(m, np.pi - m, n)
    return (phi + deflection(b, M)) / DEG, p * (1 + 7 / 6 * ((M * np.sin(b)) ** 2 - 1))


def crossing(M, above, below):
    a, b = shock(M, above * DEG), shock(M, below * DEG)
    up = lambda x: a["p"] * shock(a["M"], (above + x) * DEG)["p"]
    down = lambda x: b["p"] * shock(b["M"], (below - x) * DEG)["p"]
    phi = brentq(lambda x: up(x) - down(x), max(-above, below - largest(b["M"])[1] / DEG) + 1e-6, min(below, largest(a["M"])[1] / DEG - above) - 1e-6)
    return a, b, phi, up(phi)


a, b, phi, p = crossing(3.0, 8, 14)
print(f"Example 5: phi = {phi:.2f} deg, p/p1 = {p:.3f}")
fig, ax = plt.subplots()
for state, c, l in [((3.0, 1, 0), "k", "free stream"), ((a["M"], a["p"], -8 * DEG), BLUE, "behind the upper shock"), ((b["M"], b["p"], 14 * DEG), GREEN, "behind the lower shock")]:
    ax.plot(*polar(*state), color=c, label=l)
ax.plot(phi, p, "o", color=ORANGE, ms=9)
ax.set(yscale="log", xlabel=r"direction of the flow $\varphi$, degrees", ylabel=r"$p/p_1$")
ax.legend(fontsize=10)
plt.show()
''')

md(r"""
## 5. Regular or Mach reflection (graduate)

- **Detachment:** the second shock can just turn the flow back, $\theta=\theta_{\max}(M_2)$.
- **Von Neumann:** the pressure behind the regular reflection equals the pressure behind a normal shock at $M_1$.
""")
code(r'''
def detachment(M):
    def left(t):
        s = shock(M, t)
        return largest(s["M"])[1] - t if s and s["M"] > 1 else -1.0
    return brentq(left, 1e-3, largest(M)[1] - 1e-6)


def von_neumann(M):
    def excess(t):
        a = shock(M, t)
        return a["p"] * shock(a["M"], t)["p"] - (1 + 7 / 6 * (M**2 - 1))
    d = detachment(M) - 1e-7
    return brentq(excess, 1e-3, d) if excess(d) > 0 else np.nan


Ms = np.linspace(1.5, 6, 46)
d, n = np.array([[detachment(M), von_neumann(M)] for M in Ms]).T / DEG
fig, ax = plt.subplots()
ax.plot(Ms, d, color=RED, label="detachment")
ax.plot(Ms, n, color=BLUE, ls="--", label="von Neumann")
ax.fill_between(Ms, n, d, color=GRAY, alpha=0.15, label="both are possible")
ax.set(xlabel="$M_1$", ylabel=r"wedge angle $\theta$, degrees")
ax.legend()
plt.show()
for M in (2.5, 3, 5):
    print(f"M1 = {M}: von Neumann {von_neumann(M) / DEG:.2f} deg, detachment {detachment(M) / DEG:.2f} deg")
''')

md(r"""
## 6. How small is small? (graduate)

We compare the pressure behind a shock with the pressure after a smooth isentropic compression by the same angle. If both have the same series up to $\theta^2$, their difference has to fall with $\theta^3$.
""")
code(r'''
theta = np.array([1, 2, 4, 8]) * DEG
for M in (1.5, 2.0, 3.0):
    diff = []
    for t in theta:
        M2 = brentq(lambda m: nu(m) - nu(M) + t, 1, M)
        diff.append(shock(M, t)["p"] - ((1 + 0.2 * M**2) / (1 + 0.2 * M2**2)) ** 3.5)
    order = np.log2(np.abs(np.array(diff[1:]) / np.array(diff[:-1])))
    print(f"M1 = {M}: differences {np.array(diff)}, order {np.round(order, 2)}")
''')

md(r"""
## 7. Exercises

1. **Diamond.** Use `shock` and `fan` for a flat plate at $\alpha=4^\circ$ and $M=2.2$: one shock and one fan at the leading edge. Find $c_l$ and $c_d$.
2. **Merging shocks.** Two ramps of 6° each at $M=2.5$. Where the shocks merge, one shock continues. Find its angle and the weak wave that has to run back from the point.
3. **More ramps.** Continue section 3 up to 8 ramps. To which value does the total pressure go?
4. **Graduate.** At $M_1=5$ and 24° plot the three polars: free stream, regular reflection, and the normal shock. Read off both possible patterns.

Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
