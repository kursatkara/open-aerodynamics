# Cells of notebooks/separation-and-drag-reduction.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Separation and drag reduction in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/separation-and-drag-reduction.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/boundary-layer.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

Where does a layer leave the wall, how much pressure can it recover, and what do friction lines look like?

1. Integral methods for laminar and turbulent layers
2. How much pressure can be recovered?
3. The layer on a swept wing
4. Friction lines and their special points
5. An identity for turbulent friction
6. Exercises
#setup
from scipy.integrate import solve_ivp
from scipy.optimize import brentq
#endsetup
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
from scipy.optimize import brentq

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. Integral methods

**Intuition first.** An integral method does not compute the profile. It follows only its momentum thickness $\theta$ and its shape $H$, as an accountant follows sums and not single coins. For the laminar part we use Thwaites, for the turbulent part the method of M. R. Head: turbulent layers take in outer flow at a rate that depends on their shape.

$$\frac{d\theta}{dx}=\frac{c_f}2-(H+2)\frac\theta{u_e}\frac{du_e}{dx},\qquad\frac{d}{dx}(u_e\theta H_1)=0.0306\,u_e(H_1-3)^{-0.6169}$$

Here $H_1=(\delta-\delta^*)/\theta$ is tied to $H$ by an empirical curve, and $c_f$ comes from the law of H. Ludwieg and W. Tillmann. Separation is expected at $H\approx2.4$.
""")

code(r'''
def H1_of(H):
    return 3.3 + 0.8234 * (H - 1.1) ** -1.287 if H <= 1.6 else 3.3 + 1.5501 * (H - 0.6778) ** -3.064


grid = np.linspace(1.12, 3.0, 2000)
table = np.array([H1_of(h) for h in grid])
H_of = lambda h1: np.interp(-h1, -table, grid)


def turbulent(ue, x0, theta0, Re, H0=1.4, x1=1.0, H_sep=2.4):
    """Head's method from x0. Lengths over L, speeds over U. Returns x, theta, H; ends at separation."""
    due = lambda x: (ue(x + 1e-6) - ue(x - 1e-6)) / 2e-6

    def rhs(x, q):
        th, E = q
        u, h1 = ue(x), max(q[1] / (ue(x) * th), 3.31)
        H = H_of(h1)
        cf = 0.246 * 10 ** (-0.678 * H) * (u * th * Re) ** -0.268
        return [cf / 2 - (H + 2) * th / u * due(x), 0.0306 * u * (h1 - 3) ** -0.6169]
    stop = lambda x, q: H_of(q[1] / (ue(x) * q[0])) - H_sep
    stop.terminal = True
    s = solve_ivp(rhs, (x0, x1), [theta0, ue(x0) * theta0 * H1_of(H0)], events=stop, rtol=1e-7, atol=1e-10, max_step=0.01)
    return s.t, s.y[0], np.array([H_of(e / (ue(x) * t)) for x, t, e in zip(s.t, *s.y)])


def laminar(ue, x1, Re, n=2000):
    x = np.linspace(0, x1, n)
    u = ue(x)
    I = np.r_[0, np.cumsum(0.5 * np.diff(x) * (u[1:] ** 5 + u[:-1] ** 5))]
    t2 = 0.45 * I / u**6 / Re
    lam = t2 * Re * np.gradient(u, x, edge_order=2)
    i = np.argmax(lam < -0.09) if (lam < -0.09).any() else None
    return x, np.sqrt(t2), (x[i] if i is not None else None)


slow = lambda x: 1 - x
print(f"laminar:            x/L = {laminar(slow, 0.3, 1e6)[2]:.3f} for every Reynolds number")
for Re in (1e6, 1e7, 1e8):
    x, th, H = turbulent(slow, 1e-4, 0.664 * np.sqrt(1e-4 / Re), Re)
    print(f"turbulent, {Re:.0e}: x/L = {x[-1]:.3f}, recovered Cp = {1-slow(x[-1])**2:.2f}")
''')

md(r"""
## 2. How much pressure can be recovered?

The layer first runs over a flat part of length 1 with constant speed. Then the speed falls linearly with the slope $-k$. How much pressure is recovered before separation? And how long is the recovery?
""")

code(r'''
Re = 5e6
fig, ax = plt.subplots(1, 2, figsize=(10, 4))
for k, c in ((0.2, GREEN), (0.5, BLUE), (1.0, GRAY), (3.0, ORANGE)):
    ue = lambda x: 1 - k * np.maximum(x - 1, 0)
    x, th, H = turbulent(ue, 0.02, 0.664 * np.sqrt(0.02 / Re), Re, x1=1 + 0.95 / k)
    ax[0].plot(x, H, color=c, lw=2.5, label=f"k = {k:g}")
    ax[1].plot(x - 1, 1 - ue(x) ** 2, color=c, lw=2.5)
    ax[1].plot(x[-1] - 1, 1 - ue(x[-1]) ** 2, "o", color=c)
    print(f"k = {k:3.1f}: separation {x[-1]-1:5.2f} behind the corner, recovered Cp = {1-ue(x[-1])**2:.2f}")
ax[0].axhline(2.4, color="k", ls=":")
ax[0].set(xlabel="$x$", ylabel="shape factor $H$")
ax[0].legend()
ax[1].set(xlabel="distance behind the corner", ylabel="$C_p$", xlim=(0, 2.5))
plt.tight_layout()
plt.show()
''')

md(r"""
A slow fall of the speed recovers more pressure in total, but needs a much longer way. A steep fall still recovers $C_p\approx0.5$ over a very short distance, because the layer behind the corner is thin and its profile is full. This is why Stratford's fastest recovery is steep first and flat later.

## 3. The layer on a swept wing

For $u_e=Cx^m$ normal to the leading edge and constant $w_e$ along the span, the flow across the edge is solved alone (independence principle). Then $w=w_e\,g(\eta)$ follows from the linear equation $g''+\frac{m+1}2f\,g'=0$. Its solution is an integral of the known $f$:

$$g'(\eta)=g'(0)\,\exp\left(-\frac{m+1}2\int_0^\eta f\,d\eta\right)$$
""")

code(r'''
def swept(m, guess):
    rhs = lambda e, q: [q[1], q[2], -0.5 * (m + 1) * q[0] * q[2] - m * (1 - q[1] ** 2), q[0]]
    e = np.linspace(0, 8, 2001)
    run = lambda s: solve_ivp(rhs, (0, 8), [0, 0, s, 0], t_eval=e, rtol=1e-9, atol=1e-11)
    fw = brentq(lambda s: run(s).y[1, -1] - 1, *guess)
    q = run(fw).y
    gp = np.exp(-0.5 * (m + 1) * q[3])
    g = np.r_[0, np.cumsum(0.5 * np.diff(e) * (gp[1:] + gp[:-1]))]
    return e, q[1], g / g[-1], fw, 1 / g[-1]


fig, ax = plt.subplots(1, 2, figsize=(10, 4))
for m, guess, c in ((0.2, (0.5, 0.7), BLUE), (0.0, (0.3, 0.36), GRAY), (-0.05, (0.19, 0.24), ORANGE)):
    e, u, w, fw, gw = swept(m, guess)
    turn = np.degrees(np.arctan2(gw, fw)) - 45
    print(f"m = {m:5.2f}: f''(0) = {fw:.4f}, g'(0) = {gw:.4f}, at the wall the flow is turned by {turn:+.1f} deg")
    ax[0].plot((w - u) / np.sqrt(2), e, color=c, lw=2.5, label=f"m = {m:g}")
    ax[1].plot((w + u) / 2, (w - u) / 2, color=c, lw=2.5)
ax[0].set(ylim=(0, 7), xlabel="velocity normal to the outer streamline", ylabel=r"$\eta$")
ax[0].legend()
ax[1].set(xlabel="along the outer streamline", ylabel="across it")
plt.tight_layout()
plt.show()
''')

md(r"""
Here $u_e=w_e$, so the outer flow has 45° to the leading edge. The velocities are divided by $u_e$ on the left and by the outer speed on the right. The right plot (F. M. Clauser and A. Mager used such plots) shows the turning of the velocity from the edge of the layer, at the right end, to the wall, at the origin.

## 4. Friction lines

Near a point where $\boldsymbol\tau_w=0$ the friction is linear in the distance: $\boldsymbol\tau_w=\mathbf A\mathbf x$. The eigenvalues of $\mathbf A$ decide: two of the same sign give a node, two of different sign a saddle, a complex pair a focus. This is the same mathematics as for the phase plane of an oscillator.
""")

code(r'''
cases = {"node": [[1, 0], [0, 0.5]], "saddle": [[1, 0], [0, -1]], "focus": [[-0.3, 1], [-1, -0.3]]}
g = np.linspace(-1, 1, 30)
X, Y = np.meshgrid(g, g)
fig, ax = plt.subplots(1, 3, figsize=(11, 3.6))
for p, (name, A) in zip(ax, cases.items()):
    A = np.array(A, float)
    p.streamplot(g, g, A[0, 0] * X + A[0, 1] * Y, A[1, 0] * X + A[1, 1] * Y, color=BLUE, density=0.9, linewidth=1.2)
    p.plot(0, 0, "o", color=ORANGE, ms=8)
    ev = ", ".join(f"{z.real:g}" + (f"{z.imag:+g}i" if z.imag else "") for z in np.linalg.eigvals(A))
    p.set(title=f"{name}: {ev}", aspect="equal", xticks=[], yticks=[])
    p.grid(False)
plt.tight_layout()
plt.show()
''')

md(r"""
Now a pattern with several points. The field is invented: a uniform stream and a region where the flow at the wall runs backward. We find the points with Newton's method and classify each by the determinant of the Jacobian.
""")

code(r'''
def tau(x, y):
    """A model of friction on a wall: a stream along x and a disturbance around the origin."""
    G = np.exp(-(x**2 + y**2))
    return 1 - 3 * (1 - x) * G, 2.4 * x * y * G + 0.9 * y * G


def points(field, span=2.5, n=25):
    found = []
    for x0 in np.linspace(-span, span, n):
        for y0 in np.linspace(-span, span, n):
            p = np.array([x0, y0])
            for _ in range(40):
                h = 1e-6
                J = np.array([[(field(p[0] + h, p[1])[k] - field(p[0] - h, p[1])[k]) / (2 * h),
                               (field(p[0], p[1] + h)[k] - field(p[0], p[1] - h)[k]) / (2 * h)] for k in (0, 1)])
                if abs(np.linalg.det(J)) < 1e-12:
                    break
                step = np.linalg.solve(J, field(*p))
                p = p - step * min(1, 0.5 / (np.linalg.norm(step) + 1e-12))
            if np.linalg.norm(field(*p)) < 1e-9 and np.abs(p).max() < span and all(np.linalg.norm(p - q) > 1e-4 for q, _ in found):
                found.append((p, J))
    return found


g = np.linspace(-2.5, 2.5, 160)
X, Y = np.meshgrid(g, g)
fig, ax = plt.subplots(figsize=(6.5, 5.5))
ax.streamplot(g, g, *tau(X, Y), color=GRAY, density=1.8, linewidth=0.9, arrowsize=0.8)
total = 0
for p, J in points(tau):
    index = int(np.sign(np.linalg.det(J)))
    total += index
    kind = "saddle" if index < 0 else ("focus" if abs(np.linalg.eigvals(J)[0].imag) > 1e-9 else "node")
    ax.plot(*p, "o", ms=9, color=ORANGE if index < 0 else BLUE)
    print(f"{kind:6s} at ({p[0]:+.3f}, {p[1]:+.3f}),  index {index:+d}")
print("sum of the indices:", total)
ax.set(aspect="equal", xlabel="$x$", ylabel="$y$")
ax.grid(False)
plt.show()
''')

md(r"""
The flow runs into the node on the left (separation) and out of the node on the right (attachment). The saddles at the sides divide the lines that go around from those that turn back.

The sum is 0, because far away the field is a uniform stream: on a flat wall with a uniform stream every node needs a saddle. On a closed body the sum is 2. If a sketch or a computed field violates the rule, a point is missing.

## 5. An identity for turbulent friction

For a channel $C_f=\dfrac6{Re_b}+6\displaystyle\int_0^1(1-\eta)\frac{-\overline{u'v'}}{U_b^2}d\eta$. We test it with the profile of a mixing length model at $Re_\tau=180$ and at 5200.
""")

code(r'''
for Rt in (180, 1000, 5200):
    eta = np.linspace(0, 1, 40001) ** 2
    yp = eta * Rt
    l = 0.41 * yp * (1 - np.exp(-yp / 26))
    r = 1 - eta                                             # total stress over tau_w
    slope = 2 * r / (1 + np.sqrt(1 + 4 * l**2 * r))
    u = np.r_[0, np.cumsum(0.5 * np.diff(yp) * (slope[1:] + slope[:-1]))]
    Ub = np.trapezoid(u, eta)
    uv = r - slope
    part = 6 * np.trapezoid((1 - eta) * uv, eta) / Ub**2
    lam = 6 / (Ub * Rt)
    print(f"Re_tau = {Rt:5d}: C_f = {2/Ub**2:.5f} = {lam:.5f} (laminar) + {part:.5f} (eddies, {100*part/(lam+part):.0f}%)")
    near = eta * Rt < 80
    print(f"               share of the eddies from y+ < 80: {100*np.trapezoid(((1-eta)*uv)[near], eta[near])/np.trapezoid((1-eta)*uv, eta):.0f}%")
''')

md(r"""
At $Re_\tau=180$ the region near the wall gives a large part of the friction. At 5200 its direct share is small. A control that acts only near the wall therefore loses effect at high Reynolds number, unless it also weakens the eddies farther out.

## 6. Exercises

**1. Stratford.** Choose $u_e(x)$ behind the corner so that $H$ stays at 2.2 in the whole recovery. Solve for $du_e/dx$ in each step. How long is the way to $C_p=0.6$, compared with a straight line?

**2. Where to put a trip?** Combine `laminar` and `turbulent` for $u_e=1-0.3x$. For which position of the trip is $\theta$ at $x=1$ smallest?

**3. A wing tip.** Add a second disturbance to `tau`, with a rotation around $(1.2,0)$. Which new points appear? Check that the sum of the indices stays the same.
""")
