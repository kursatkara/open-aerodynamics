# Cells of notebooks/real-airfoils.ipynb. md() and code() come from tools/make-notebook.py.
md(r"""
# Boundary layers and drag of an airfoil in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/real-airfoils.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/boundary-layer.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

A panel method gives the speed along an airfoil and no drag. Here we send a boundary layer along the surface with that speed: laminar first, then turbulent. What it has lost at the trailing edge is the drag. We compare the result with a wind-tunnel test.

1. A laminar layer: the method of Thwaites
2. A turbulent layer: the method of Head
3. The outer flow of an airfoil
4. The drag, and the test of Ladson
5. What laminar flow is worth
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
from scipy.integrate import cumulative_trapezoid, solve_ivp
from scipy.optimize import brentq

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#b8232f", "#7d8894"
""")

md(r"""
## 1. A laminar layer: the method of Thwaites

**Intuition first.** Integrate the momentum equation across the layer. What remains is a balance for the momentum thickness $\theta$: it grows by friction, and it grows when the outer flow slows down.

$$\frac{d\theta}{ds}+(H+2)\frac\theta{u_e}\frac{du_e}{ds}=\frac{c_f}2$$

Here $c_f=\tau_w/(\frac12\rho u_e^2)$. B. Thwaites (1949) found that for laminar layers of all kinds this reduces to one integral:

$$\theta^2=\frac{0.45\,\nu}{u_e^6}\int_0^su_e^5\,ds,\qquad\lambda=\frac{\theta^2}\nu\frac{du_e}{ds}$$

The shape factor and the friction are functions of $\lambda$ alone, and the layer separates at $\lambda\approx-0.09$. We use the fits of Cebeci and Bradshaw.

Lengths are divided by the chord and speeds by $V_\infty$, so $\nu=1/Re$.
""")
code(r'''
def thwaites(s, u, Re):
    """theta, H and c_f (with the local speed) of a laminar layer. s starts at a stagnation point or a sharp edge."""
    du = np.gradient(u, s)
    I = cumulative_trapezoid(u**5, s, initial=0)
    with np.errstate(divide="ignore", invalid="ignore"):
        theta = np.sqrt(0.45 / Re * I / u**6)
    if u[0] < 1e-6:                                          # stagnation point: the limit of the formula
        theta[0] = np.sqrt(0.075 / (Re * du[0]))
    lam = np.clip(theta**2 * Re * du, -0.0999, 0.25)
    H = np.where(lam >= 0, 2.61 - 3.75 * lam + 5.24 * lam**2, 2.088 + 0.0731 / (0.14 + lam))
    l = np.where(lam >= 0, 0.22 + 1.57 * lam - 1.8 * lam**2, 0.22 + 1.402 * lam + 0.018 * lam / (0.107 + lam))
    cf = 2 * l / np.maximum(u * theta * Re, 1e-9)
    return theta, H, cf, lam


# test 1: flat plate. Blasius: theta = 0.664 sqrt(nu x / U)
s = np.linspace(0, 1, 2001)
theta, H, cf, lam = thwaites(s, np.ones_like(s), 1e6)
print(f"flat plate: theta sqrt(Re)/c = {theta[-1] * 1e3:.3f} (Blasius 0.664), H = {H[-1]:.2f} (2.59)")

# test 2: u = 1 - x. The exact solution of the boundary-layer equations separates at x = 0.120.
theta, H, cf, lam = thwaites(s, 1 - s + 1e-9, 1e6)
x_sep = s[np.argmax(lam < -0.09)]
print(f"u = 1 - x : separation at x = {x_sep:.3f} (exact 0.120)")
assert abs(x_sep - 0.120) < 0.005
''')

md(r"""
## 2. A turbulent layer: the method of Head

A turbulent layer grows because it takes in air from the outer flow. M. R. Head (1958) made this rate a function of the shape of the profile. With $H_1=(\delta-\delta^*)/\theta$:

$$\frac{d(u_e\theta H_1)}{ds}=u_e\,0.0306\,(H_1-3)^{-0.6169},\qquad c_f=0.246\times10^{-0.678H}\,Re_\theta^{-0.268}$$

The second relation is the friction law of Ludwieg and Tillmann. Together with the momentum integral there are two ordinary differential equations for $\theta$ and $u_e\theta H_1$. Separation is taken at $H=2.4$.
""")
code(r'''
def H1_of(H):
    return 3.3 + (0.8234 * (H - 1.1)**-1.287 if H <= 1.6 else 1.5501 * (H - 0.6778)**-3.064)


def H_of(H1):
    if H1 <= 3.32:
        return 3.0
    return 1.1 + (0.8234 / (H1 - 3.3))**(1 / 1.287) if H1 >= H1_of(1.6) else 0.6778 + (1.5501 / (H1 - 3.3))**(1 / 3.064)


def friction(H, R):
    return 0.246 * 10**(-0.678 * H) * max(R, 20.0)**-0.268


def head(s, u, Re, theta0, H0=1.4):
    """theta, H and c_f of a turbulent layer that starts at s[0] with theta0; the place of separation or None."""
    du = np.gradient(u, s)

    def rate(x, y):
        ue, d = np.interp(x, s, u), np.interp(x, s, du)
        H1 = y[1] / (ue * y[0])
        H = H_of(H1)
        return [friction(H, ue * y[0] * Re) / 2 - (H + 2) * y[0] / ue * d, ue * 0.0306 * max(0.02, H1 - 3)**-0.6169]

    def limit(x, y):
        return H_of(y[1] / (np.interp(x, s, u) * y[0])) - 2.4
    limit.terminal = True
    sol = solve_ivp(rate, (s[0], s[-1]), [theta0, H1_of(H0) * u[0] * theta0], t_eval=s, events=limit, rtol=1e-7, atol=1e-10, max_step=0.01)
    n = len(sol.t)
    H = np.array([H_of(b / (q * a)) for a, b, q in zip(*sol.y, u[:n])])
    cf = np.array([friction(h, q * a * Re) for h, a, q in zip(H, sol.y[0], u[:n])])
    return sol.y[0], H, cf, (sol.t_events[0][0] if len(sol.t_events[0]) else None)


# test: a plate that is turbulent from the start, C_f = 2 theta / L, against a formula of Schlichting
# (the friction law is a few percent low on a flat plate)
for Re in (1e6, 1e7):
    s = np.linspace(1e-4, 1, 1000)
    theta, H, cf, sep = head(s, np.ones_like(s), Re, 0.037 * 1e-4 * (Re * 1e-4)**-0.2)
    print(f"Re = {Re:.0e}: C_f = {2 * theta[-1]:.5f}, formula {0.455 / np.log10(Re)**2.58:.5f}, H = {H[-1]:.2f}")
    assert abs(2 * theta[-1] * np.log10(Re)**2.58 / 0.455 - 1) < 0.10
''')

md(r"""
## 3. The outer flow of an airfoil

The vortex panel method of the previous notebook, in short form. On the surface the strength of the sheet *is* the speed, so $u_e=|\gamma|$ at the nodes. The stagnation point is where $\gamma$ changes its sign. The node on the trailing edge itself is left out, because there the Kutta condition stands in place of a surface condition.
""")
code(r'''
def naca4(m, p, t, n=160):
    s = 2 * np.pi * np.arange(n + 1) / n
    X = (1 + np.cos(s)) / 2
    zt = 5 * t * (0.2969 * np.sqrt(X) - 0.1260 * X - 0.3516 * X**2 + 0.2843 * X**3 - 0.1036 * X**4)
    zc = np.where(X < p, m / p**2 * (2 * p * X - X**2), m / (1 - p)**2 * (1 - 2 * p + 2 * p * X - X**2))
    phi = np.arctan(np.where(X < p, 2 * m / p**2 * (p - X), 2 * m / (1 - p)**2 * (p - X)))
    side = np.where(np.arange(n + 1) <= n / 2, -1, 1)
    return X - side * zt * np.sin(phi), zc + side * zt * np.cos(phi)


class Panels:
    """Strengths at the nodes for freestreams along x and z, solved once."""

    def __init__(self, X, Z):
        dx, dz = np.diff(X), np.diff(Z)
        s = np.hypot(dx, dz)
        c, n = dx / s, dz / s
        rx, rz = ((X[1:] + X[:-1]) / 2)[:, None] - X[:-1], ((Z[1:] + Z[:-1]) / 2)[:, None] - Z[:-1]
        x, y = rx * c + rz * n, rz * c - rx * n
        np.fill_diagonal(y, 0)
        beta = np.arctan2(y * s, x**2 + y**2 - x * s)
        np.fill_diagonal(beta, np.pi)
        L = 0.5 * np.log((x**2 + y**2) / ((x - s)**2 + y**2))
        u2, v2 = (x * beta - y * L) / s, -(x * L - s + y * beta) / s
        u1, v1 = beta - u2, -L - v2
        nodes = lambda a, b: (np.pad(a, ((0, 0), (0, 1))) + np.pad(b, ((0, 0), (1, 0)))) / (2 * np.pi)
        U, W = nodes(u1 * c - v1 * n, u2 * c - v2 * n), nodes(u1 * n + v1 * c, u2 * n + v2 * c)
        A = np.vstack([W * c[:, None] - U * n[:, None], np.eye(len(X))[0] + np.eye(len(X))[-1]])
        self.G = np.linalg.solve(A, np.stack([np.append(n, 0), np.append(-c, 0)], axis=1))
        self.X, self.Z, self.s = X, Z, s

    def sides(self, degrees):
        """(s, x/c, u_e) from the stagnation point along the upper and the lower side; c_l."""
        a = np.deg2rad(degrees)
        g = self.G @ [np.cos(a), np.sin(a)]
        q = len(g) // 4
        k = q + np.argmax(g[q:-q] > 0)                                        # near the nose: first node with flow toward the upper trailing edge
        arc = np.concatenate([[0], np.cumsum(self.s)])
        f = -g[k - 1] / (g[k] - g[k - 1])
        s0, x0 = arc[k - 1] + f * (arc[k] - arc[k - 1]), self.X[k - 1] + f * (self.X[k] - self.X[k - 1])
        up = np.concatenate([[0], arc[k:-1] - s0]), np.concatenate([[x0], self.X[k:-1]]), np.concatenate([[0], g[k:-1]])
        low = np.concatenate([[0], s0 - arc[1:k][::-1]]), np.concatenate([[x0], self.X[1:k][::-1]]), np.concatenate([[0], -g[1:k][::-1]])
        up, low = [tuple(q[np.insert(side[0][1:] > 1e-6, 0, True)] for q in side) for side in (up, low)]      # no node on the stagnation point itself
        return up, low, np.sum((g[1:] + g[:-1]) * self.s)


N0012 = Panels(*naca4(0.0, 0.4, 0.12))
up, low, cl = N0012.sides(4)
fig, ax = plt.subplots()
ax.plot(up[1], up[2], color=BLUE, label="upper side")
ax.plot(low[1], low[2], color=RED, label="lower side")
ax.set(xlabel="x/c", ylabel=r"$u_e/V_\infty$", title=f"NACA 0012 at 4 degrees, $c_l$ = {cl:.3f}")
ax.legend()
plt.show()
''')

md(r"""
## 4. The drag, and the test of Ladson

Along each side: Thwaites, then transition, then Head. Transition is at the trip, or where the criterion of Michel is met,

$$Re_\theta>1.174\left(1+\frac{22400}{Re_x}\right)Re_x^{0.46},$$

or right behind laminar separation, if the layer turns turbulent and reattaches. We stop at $x/c=0.975$, just ahead of the inviscid stagnation point at the trailing edge, and apply the formula of Squire and Young:

$$c_d=\sum_{\text{sides}}2\,\frac{\theta_{te}}c\left(\frac{u_{e,te}}{V_\infty}\right)^{(H_{te}+5)/2}$$
""")
code(r'''
def layer(side, Re, trip=1.0):
    """The layer along one side: x, theta, H, c_f with the freestream speed, transition, separation, drag."""
    s, x, u = side
    keep = (x < 0.975) | (s < 0.5)
    s, x, u = s[keep], x[keep], u[keep]
    theta, H, cf, lam = thwaites(s, u, Re)
    Rx, Rt = u * s * Re, u * theta * Re
    with np.errstate(divide="ignore", invalid="ignore"):
        michel = (Rx > 1e4) & (Rt > 1.174 * (1 + 22400 / Rx) * Rx**0.46)
    change = michel | (lam < -0.09) | ((x >= trip) & (s > 0.03))
    k = np.argmax(change) if change.any() else len(s) - 1
    separated = None
    if k < len(s) - 1:
        t2, H2, cf2, separated = head(s[k:], u[k:], Re, theta[k])
        n = k + len(t2)
        theta, H, cf = np.append(theta[:k], t2), np.append(H[:k], H2), np.append(cf[:k], cf2)
        separated = None if separated is None else np.interp(separated, s, x)
        s, x, u = s[:n], x[:n], u[:n]
    return {"x": x, "theta": theta, "H": H, "cf": cf * u**2, "transition": x[k], "separation": separated,
            "cd": 2 * theta[-1] * u[-1]**((H[-1] + 5) / 2), "cdf": np.trapezoid(cf * u**2, x)}


def drag(foil, degrees, Re, trip=1.0):
    a, b, cl = foil.sides(degrees)
    a, b = layer(a, Re, trip), layer(b, Re, trip)
    ok = a["separation"] is None and b["separation"] is None
    return {"cl": cl, "cd": a["cd"] + b["cd"] if ok else np.nan, "cdf": a["cdf"] + b["cdf"], "up": a, "low": b}


r = drag(N0012, 0, 6e6, trip=0.05)
print(f"NACA 0012, alpha = 0, Re = 6 million, tripped: c_d = {r['cd']:.5f}, of which friction {r['cdf']:.5f}; measured 0.0081")
assert abs(r["cd"] - 0.0081) < 0.0006

# C. L. Ladson, NASA TM 4074 (1988): Re = 6 million, transition fixed with grit. alpha, c_l, c_d
# Only the angles from 0 to 14 degrees, before the stall. The site keeps all 18 points of the test, from -4 to 19 degrees, in src/shared/ladson.js.
ladson = np.array([[-0.01, -0.0120, 0.00811], [0.01, -0.0122, 0.00804], [2.15, 0.2236, 0.00823], [4.11, 0.4397, 0.00879], [6.01, 0.6487, 0.00842], [8.08, 0.8701, 0.00995],
                   [10.10, 1.0775, 0.01175], [11.23, 1.1849, 0.01248], [12.13, 1.2720, 0.01282], [13.26, 1.3699, 0.01408], [14.30, 1.4571, 0.01628]])
deg = np.arange(0, 11)
runs = [drag(N0012, d, 6e6, 0.05) for d in deg]
fig, (ax, ax2) = plt.subplots(1, 2, figsize=(12, 4))
ax.plot(deg, [q["cd"] for q in runs], color=ORANGE, lw=2.5, label="calculation")
ax.plot(deg, [q["cdf"] for q in runs], "--", color=GRAY, label="friction part")
ax.plot(ladson[:, 0], ladson[:, 2], "o", mfc="white", color="black", label="Ladson (1988)")
ax.set(xlabel=r"$\alpha$ (degrees)", ylabel="$c_d$", ylim=(0, 0.018))
ax.legend()
for name, c in [("up", BLUE), ("low", RED)]:
    q = runs[6][name]
    ax2.plot(q["x"][3:], q["cf"][3:], color=c, label={"up": "upper side", "low": "lower side"}[name])
ax2.set(xlabel="x/c", ylabel=r"$\tau_w/q_\infty$", ylim=(0, 0.012), title="Skin friction at 6 degrees")
ax2.legend()
plt.show()
''')
md(r"""
The pressure part of the drag, the gap between the two lines, was never computed from pressures. It follows from the momentum that is missing at the trailing edge.
""")

md(r"""
## 5. What laminar flow is worth

Now without a trip. Transition moves with the angle of attack and with the Reynolds number.
""")
code(r"""
N2412 = Panels(*naca4(0.02, 0.4, 0.12))
deg = np.arange(-4, 7, 0.5)
fig, (ax, ax2) = plt.subplots(1, 2, figsize=(12, 4))
for Re, c in [(1e6, BLUE), (3e6, ORANGE), (9e6, GRAY)]:
    free, trip = [drag(N2412, d, Re) for d in deg], [drag(N2412, d, Re, 0.05) for d in deg]
    ax.plot([q["cl"] for q in free], [q["cd"] for q in free], color=c, label=f"Re = {Re / 1e6:.0f} million")
    ax.plot([q["cl"] for q in trip], [q["cd"] for q in trip], "--", color=c)
    ax2.plot([q["cl"] for q in free], [q["up"]["transition"] for q in free], color=c)
ax.set(xlabel="$c_l$", ylabel="$c_d$", ylim=(0, 0.014), title="NACA 2412, dashed: tripped at 5%")
ax.legend()
ax2.set(xlabel="$c_l$", ylabel="transition on the upper side, x/c", ylim=(0, 1))
plt.show()

print("  Re      c_d free   c_d tripped   transition, upper side   (alpha = 1 degree)")
for Re in [5e5, 1e6, 3e6, 9e6]:
    a, b = drag(N2412, 1, Re), drag(N2412, 1, Re, 0.05)
    print(f"{Re:.0e}   {a['cd']:.5f}    {b['cd']:.5f}       {a['up']['transition']:.2f}")
""")
md(r"""
The calculation runs in one direction, from the outer flow to the layer. Near stall this is not enough: the layer changes the outer flow. The next section solves both together.
""")

md(r"""
## 6. Exercises

**1. Where the momentum is lost.** Plot $\theta$ along the upper side at 0° and 8°. Which part of the chord contributes most of the final value? Compare the growth behind the suction peak with $\theta\propto u_e^{-(H+2)}$.

**2. A dirty wing.** Move the trip on the NACA 2412 at $Re=6\times10^6$ from $x/c=0.05$ to 0.6 at $\alpha=1^\circ$. How much drag does each 10% of laminar run save?

**3. The wall slope.** Solve the Falkner–Skan equation $f'''+\frac{m+1}2ff''+m(1-f'^2)=0$ with `solve_ivp` and `brentq` for $m=0,\,-0.05,\,-0.09$. Compare $H$ with the fit in `thwaites` at the same $\lambda$.

**4. Graduate: another closure.** Replace Head's method by the kinetic-energy equation with the relations of Drela and Giles (AIAA Journal 25(10), 1987). Compare $H$ at the trailing edge at 8°.

**5. Graduate: where does the wake end?** The formula of Squire and Young assumes a relation between $H$ and $u_e$ in the wake. Continue the momentum integral with $c_f=0$ along the wake centerline, with $H$ falling to 1, and compare $\theta_\infty$ with the formula.
""")
code(r"""
# Your work
""")
