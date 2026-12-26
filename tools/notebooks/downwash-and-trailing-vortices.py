# Cells of notebooks/downwash-and-trailing-vortices.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Trailing vortices in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/downwash-and-trailing-vortices.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/finite-wing.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes use horseshoe vortices with formulas for special points. Here we compute the velocity of any vortex line, the drag from the wake plane, and the motion of a wake that rolls up.

1. The law of Biot and Savart for a straight piece, and a horseshoe
2. Lift and induced drag from the wake plane
3. A vortex sheet that rolls up
4. Exercises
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
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. A straight vortex and a horseshoe

**Intuition first.** Every piece of a vortex line gives velocity around itself. A straight piece from $\mathbf a$ to $\mathbf b$ gives at the point $\mathbf p$

$$\mathbf V=\frac{\Gamma}{4\pi}\,\frac{\mathbf r_1\times\mathbf r_2}{|\mathbf r_1\times\mathbf r_2|^2}\;\mathbf r_0\cdot\left(\frac{\mathbf r_1}{r_1}-\frac{\mathbf r_2}{r_2}\right),\qquad \mathbf r_1=\mathbf p-\mathbf a,\quad \mathbf r_2=\mathbf p-\mathbf b,\quad \mathbf r_0=\mathbf b-\mathbf a .$$

First we compare this formula with the integral it comes from.
""")

code(r'''
def segment(a, b, p, gamma=1.0):
    a, b, p = (np.asarray(v, float) for v in (a, b, p))
    r1, r2 = p - a, p - b
    c = np.cross(r1, r2)
    c2 = c @ c
    if c2 < 1e-20:                       # the point lies on the line
        return np.zeros(3)
    return gamma / (4 * np.pi) * c / c2 * ((b - a) @ (r1 / np.linalg.norm(r1) - r2 / np.linalg.norm(r2)))


def by_integration(a, b, p, n=20000):
    a, b, p = (np.asarray(v, float) for v in (a, b, p))
    s = (np.arange(n) + 0.5)[:, None] / n
    r = p - (a + (b - a) * s)
    return (np.cross((b - a) / n, r) / np.linalg.norm(r, axis=1)[:, None] ** 3).sum(0) / (4 * np.pi)


a, b, p = (0, -1, 0), (0.3, 1, 0.1), (0.5, 0.2, 0.4)
print("formula ", segment(a, b, p))
print("integral", by_integration(a, b, p))
assert np.allclose(segment(a, b, p), by_integration(a, b, p), atol=1e-8)
''')

md(r"""
A horseshoe has three straight pieces. We take $x$ downstream, $y$ to the right seen from behind, and $z$ up. A wing with lift has a bound vortex along $y$, and the trailing vortices leave along $x$. The downwash at the middle of the bound vortex has the simple value $w_i=\Gamma/(\pi b)$, half of the value far behind.
""")

code(r'''
FAR = 1e5


def horseshoe(p, b=1.0, gamma=1.0):
    left, right = (0, -b / 2, 0), (0, b / 2, 0)
    return (segment((FAR, -b / 2, 0), left, p, gamma) + segment(left, right, p, gamma)
            + segment(right, (FAR, b / 2, 0), p, gamma))


w_line, w_far = horseshoe((0, 0, 0))[2], horseshoe((1e3, 0, 0))[2]
print(f"at the wing {w_line:.5f} (theory {-1/np.pi:.5f}), far behind {w_far:.5f} (theory {-2/np.pi:.5f})")
assert np.isclose(w_line, -1 / np.pi, atol=1e-5) and np.isclose(w_far, -2 / np.pi, atol=1e-5)

x = np.linspace(-2, 5, 281)
x = x[np.abs(x) > 0.02]
plt.plot(x, [horseshoe((xi, 0, 0))[2] for xi in x], color=ORANGE, lw=2.5)
plt.axhline(-2 / np.pi, color=GRAY, ls="--")
plt.ylim(-3, 1.5); plt.xlabel("distance behind the bound vortex, x/b"); plt.ylabel(r"vertical velocity, $wb/\Gamma$")
plt.title("On the middle line of one horseshoe"); plt.show()
''')

md(r"""
Ahead of the wing the air moves **up**, behind it **down**. Near the bound vortex the bound vortex dominates; one span behind the wing only the trailing vortices matter.

## 2. The wake plane

Far behind the wing the flow is two-dimensional in the plane $(y,z)$. Lift and drag follow from the circulation $\Gamma(y)$ alone:

$$L=\rho V_\infty\int\Gamma\,dy,\qquad D_i=\frac{\rho}{2}\int\Gamma\,w_\infty\,dy .$$

We replace $\Gamma(y)$ by steps. Each step sheds a vortex. The velocity is taken between the vortices. With a cosine spacing the result converges fast.
""")

code(r'''
def wake(load, n=200, b=1.0):
    """Lift/(rho V) and drag/rho of a load Gamma(y), with n strips."""
    th = np.linspace(0, np.pi, n + 1)
    y = -b / 2 * np.cos(th)                          # edges of the strips
    m = -b / 2 * np.cos((th[1:] + th[:-1]) / 2)      # control points
    dy = np.diff(y)
    g = load(m)
    shed = np.diff(np.concatenate(([0], g, [0])))    # change of Gamma at every edge
    down = (shed / (2 * np.pi * (m[:, None] - y))).sum(1)      # downwash, positive down
    return (g * dy).sum(), 0.5 * (g * down * dy).sum(), m, down


shapes = {"ellipse": lambda y: np.sqrt(1 - 4 * y**2), "parabola": lambda y: 1 - 4 * y**2, "triangle": lambda y: 1 - 2 * np.abs(y)}
fig, ax = plt.subplots(1, 2, figsize=(10, 3.8))
for (name, load), c in zip(shapes.items(), (ORANGE, BLUE, GREEN)):
    L, D, y, down = wake(load)
    e = 2 * L**2 / (np.pi * D)
    print(f"{name:9s} span efficiency {e:.4f}")
    ax[0].plot(y, load(y) / L, color=c, lw=2.5, label=name)
    ax[1].plot(y, down / L, color=c, lw=2.5, label=f"{name}, e = {e:.3f}")
    if name == "ellipse":
        assert abs(e - 1) < 2e-3
ax[0].set(xlabel="y/b", ylabel="load, same lift"); ax[1].set(xlabel="y/b", ylabel="downwash far behind", ylim=(-1, 6)); ax[1].legend(); plt.tight_layout(); plt.show()
''')

md(r"""
Only the ellipse has a constant downwash and $e=1$. This is the result of M. M. Munk. The method works for any wake, also for one that is not flat.

## 3. The wake rolls up

The sheet of trailing vortices moves with the velocity it gives itself. At its edges this velocity is infinite, so the edges roll up. We follow $N$ vortices in the wake plane. A small distance $\delta$ in the formula of the vortex removes the singular velocity (R. Krasny, 1987):

$$\frac{dy_j}{dt}=-\sum_k\frac{\Gamma_k\,(z_j-z_k)}{2\pi(r_{jk}^2+\delta^2)},\qquad \frac{dz_j}{dt}=\sum_k\frac{\Gamma_k\,(y_j-y_k)}{2\pi(r_{jk}^2+\delta^2)} .$$

Three quantities do not change in the exact motion: the sum of $\Gamma_k$, the sum of $\Gamma_ky_k$, which is the lift, and the energy.
""")

code(r'''
def roll_up(n=200, delta=0.05, t_end=2.0, dt=0.01):
    th = (np.arange(n) + 0.5) * np.pi / n
    y, z = -0.5 * np.cos(th), np.zeros(n)
    G = np.cos(th) * np.pi / n                       # d Gamma of the ellipse, counterclockwise positive
    G = -G                                           # left clockwise, right counterclockwise: downwash between them
    def vel(q):
        dy, dz = q[0][:, None] - q[0], q[1][:, None] - q[1]
        k = G / (2 * np.pi * (dy**2 + dz**2 + delta**2))
        return np.array([-(k * dz).sum(1), (k * dy).sum(1)])
    q, out = np.array([y, z]), []
    steps = int(round(t_end / dt))
    for i in range(steps + 1):
        if i % (steps // 4) == 0:
            out.append((i * dt, q.copy()))
        k1 = vel(q); k2 = vel(q + dt / 2 * k1); k3 = vel(q + dt / 2 * k2); k4 = vel(q + dt * k3)
        q = q + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return G, out


G, out = roll_up()
fig, ax = plt.subplots(len(out), 1, figsize=(7.5, 10), sharex=True)
for a, (t, q) in zip(ax, out):
    a.plot(q[0], q[1], color=GRAY, lw=1); a.scatter(q[0], q[1], c=np.where(G > 0, "#b3261e", BLUE), s=8)
    a.set_aspect("equal"); a.set_title(f"$t\\,\\Gamma_0/b^2$ = {t:.2f}", fontsize=11)
plt.tight_layout(); plt.show()
impulse = [(G * q[0]).sum() for _, q in out]
print("lift from the wake at each time:", np.round(impulse, 6))
assert np.ptp(impulse) < 1e-9
''')

md(r"""
The sheet sinks and its edges roll up into two vortices, but the lift does not change. The distance between the final vortices follows from the same rule. The whole circulation of one side is $\Gamma_0$, so their centers are at $\pm\pi b/8$:
""")

code(r'''
_, q = out[-1]
right = G > 0
print(f"distance of the centers {2 * (G[right] * q[0][right]).sum() / G[right].sum():.4f} b, theory {np.pi/4:.4f} b")
''')

md(r"""
## 4. Exercises

**1.** Plot the vertical velocity along a line across the flow, one span behind a horseshoe. Where does a following airplane find upwash?

**2.** Add a mirror image below the ground to the function `horseshoe`. How much smaller is the downwash at the wing at a height of $0.2\,b$?

**3.** *Graduate.* Change `wake` for two loads side by side with a gap. Compute the total drag of the two wings as a function of the gap, and compare it with the drag of two single wings. This is formation flight.

**4.** *Graduate.* Repeat the roll-up with $\delta=0.1$ and $0.025$, and with more vortices. Which features of the result do not depend on $\delta$?
""")
