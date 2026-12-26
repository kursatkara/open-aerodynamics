md(r"""
# Rotors close together, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/rotors-close-together.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/two-rotors.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Coaxial rotors
2. The wake as a stack of vortex rings
3. Two rotors in hover and in cruise
4. Graduate: the plane far behind
5. The ground
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. Lengths are in units of the rotor radius $R$ and velocities in units of the induced velocity in hover, $v_h$.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.optimize import brentq, fsolve
from scipy.special import ellipe, ellipk
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#3d6b54", "#7d8894"
""")
md(r"""
## 1. Coaxial rotors

Two rotors with the same thrust on one axis. If they are close, they act as one disk with twice the thrust, and $\kappa_\text{int}=\sqrt2$. If the lower one is far enough below, the jet of the upper one covers only half of its area. Momentum and energy then give two equations for the added velocity $v_l$ and the final jet $w$ (in units of $v_h$ and $\rho A$, with $T=2$).
""")
code(r'''
def balance(q):
    vl, w = q
    return (1 + vl) * w - 2 - 2, 0.5 * (1 + vl) * w**2 - 2 - 2 * (1 + vl)


vl, w = fsolve(balance, (0.5, 2.5))
kappa = (1 + (1 + vl)) / 2
display(Math(rf"v_l={vl:.4f}\,v_h,\quad w={w:.4f}\,v_h,\quad \kappa_\text{{int}}={kappa:.4f},\quad \tfrac14(1+\sqrt{{17}})={(1 + np.sqrt(17)) / 4:.4f}"))
''')
md(r"""
## 2. The wake as a stack of vortex rings

**Intuition first.** A disk with uniform loading sheds its vorticity only at the edge. In hover the wake is a tube of rings, like smoke rings that follow each other closely. In forward flight the stream carries the rings backward and the tube lies down.

The velocity of one ring is known in closed form with the elliptic integrals $K$ and $E$. We add 170 rings. Each one moves with the stream $V$ and with the downward velocity in the wake, and shrinks as the flow speeds up.
""")
code(r'''
def ring(a, r, z):
    """Axial velocity at (r, z) of a vortex ring of radius a with unit circulation."""
    p = (a + r)**2 + z**2; q = (a - r)**2 + z**2 + 1e-12; m = 4 * a * r / p
    return (ellipk(m) + (a**2 - r**2 - z**2) / q * ellipe(m)) / (2 * np.pi * np.sqrt(p))


def wake(V, u, v, pts, L=14, n=170):
    """Downward velocity at the points (x behind, y beside, z above) from the wake of a rotor at the origin.
    v = its own induced velocity, u = the whole downward velocity at its disk."""
    s0 = L * (np.arange(n) / n)**2; ds = np.diff(np.append(s0, L)); s = s0 + ds / 2
    k = 1 + s / np.sqrt(1 + s**2); down = u - v + v * k; U = np.hypot(V, down); U0 = np.hypot(V, u)
    x = np.cumsum(V / U * ds) - V / U * ds / 2; z = -np.cumsum(down / U * ds) + down / U * ds / 2
    r = np.sqrt(U0 / U); g = 2 * ds * (2 / k)**(0.5 * (u / U0)**2)
    p = np.asarray(pts, float).reshape(-1, 3)
    return (g * ring(r, np.maximum(np.hypot(p[:, :1] - x, p[:, 1:2]), 1e-9), p[:, 2:] - z)).sum(axis=1)


gx, gz = np.meshgrid(np.linspace(-2, 4, 121), np.linspace(-3, 1.5, 91)); pts = np.c_[gx.ravel(), 0 * gx.ravel(), gz.ravel()]
fig, ax = plt.subplots(1, 2, figsize=(12, 4))
for a, V, v in ((ax[0], 0, 1.0), (ax[1], 3, 0.331)):
    f = wake(V, v, v, pts).reshape(gx.shape) / v
    c = a.contourf(gx, gz, np.clip(f, -1, 2.2), np.linspace(-1, 2.2, 17), cmap="RdBu_r"); a.plot([-1, 1], [0, 0], "k", lw=4)
    a.set(aspect="equal", title=f"$V_\\infty$ = {V} $v_h$", xlabel="$x/R$", ylabel="$z/R$"); a.grid(False)
fig.colorbar(c, ax=ax, label="downward velocity / $v_a$"); plt.show()
''')
md(r"""
Red is air that moves down, blue is air that rises beside the wake. In cruise the wake is a thin layer with the downward velocity $2v_a$.

## 3. Two rotors

Rotor $a$ feels its own induced velocity $v_a$ and the average $w_a$ from the other one. Glauert's formula with both, at the same thrust:

$$v_a\sqrt{V^2+(v_a+w_a)^2}=1,\qquad P_a\propto v_a+w_a$$
""")
code(r'''
m = 4; r = np.sqrt((np.arange(m) + 0.5) / m); t = 2 * np.pi * (np.arange(3 * m) + 0.5) / (3 * m)
DISK = np.array([(a * np.cos(b), a * np.sin(b), 0) for a in r for b in t])      # points with equal areas


def own(V, w):
    return brentq(lambda v: v * np.hypot(V, v + w) - 1, 1e-6, 3)


def pair(V, d, steps=8):
    """Rotor 2 at d = (behind, beside, above). Returns the total velocity through both disks and the power factor."""
    d = np.array(d, float); v0 = own(V, 0); a = b = v0; wa = wb = 0.0
    for i in range(steps):
        A = wake(V, max(b + wb, 0.02), b, DISK - d).mean(); B = wake(V, max(a + wa, 0.02), a, DISK + d).mean()
        wa, wb = (A, B) if i == 0 else ((wa + A) / 2, (wb + B) / 2)
        a, b = own(V, wa), own(V, wb)
    return a + wa, b + wb, (a + wa + b + wb) / (2 * v0)


print("hover")
for name, d in {"coaxial, close": (0, 0, -0.05), "coaxial, 3R below": (0, 0, -3), "overlap, d = R": (1, 0, -0.05), "beside, d = 2.2R": (2.2, 0, 0)}.items():
    print(f"  {name:20s} kappa = {pair(0, d)[2]:.2f}")
V = np.array([0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8])
for name, d, c in (("behind", (2.5, 0, 0), RED), ("behind, 0.5R higher", (2.5, 0, 0.5), ORANGE), ("beside", (0, 2.2, 0), BLUE)):
    plt.plot(V, [pair(q, d)[2] for q in V], "o-", color=c, label=name)
plt.axhline(1, color=GRAY, ls="--"); plt.xlabel(r"$V_\infty/v_h$"); plt.ylabel(r"$\kappa_\mathrm{int}$"); plt.legend(); plt.show()
''')
md(r"""
## 4. Graduate: the plane far behind

In fast flight the wake of a rotor with uniform loading becomes a flat sheet with elliptical loading, which moves down with $2v_a$. The flow around it is $1-\zeta/\sqrt{\zeta^2-1}$ with $\zeta=y+\mathrm iz$. The average over the load of the second rotor is the interference factor $\sigma_{12}$, and $\kappa_\text{int}=1+\sigma_{12}$.
""")
code(r'''
def sigma(y, z, n=2000):
    p = np.pi * (np.arange(n) + 0.5) / n; zeta = np.cos(p) + y + 1j * max(abs(z), 1e-9)
    root = np.sqrt(zeta - 1) * np.sqrt(zeta + 1)                    # the branch that behaves like zeta far away
    return 2 / np.pi * np.sum(np.sin(p)**2 * (1 - zeta / root).real) * np.pi / n


o = np.linspace(0, 4, 81)
plt.plot(o, [sigma(0, q) for q in o], color=ORANGE, lw=3, label="second wake above the first"); plt.plot(o, [sigma(q, 0) for q in o], color=BLUE, lw=3, label="beside")
plt.plot(o[50:], -1 / (2 * o[50:]**2), ":", color=GRAY, label=r"$-1/(2y^2)$"); plt.xlabel("offset / $R$"); plt.ylabel(r"$\sigma_{12}$"); plt.legend(); plt.show()
print("rings at V = 16 v_h, straight behind:", round(pair(16, (2.5, 0, 0))[2], 2), "  limit:", round(1 + sigma(0, 0), 2))
''')
md(r"""
The limit is approached slowly, because the wake sinks on its way to the rear rotor.

## 5. The ground

Cheeseman and Bennett: the mirror image of the rotor, a source at the distance $2h$, blows up through the disk. At the same power $T/T_\infty=1/[1-(R/4h)^2]$.
""")
code(r'''
h = np.linspace(0.4, 3, 200); ratio = lambda h: 1 / (1 - (1 / (4 * h))**2)
plt.plot(h, ratio(h), color=ORANGE, lw=3); plt.xlabel("$h/R$"); plt.ylabel(r"$T/T_\infty$ at the same power"); plt.show()
for q in (0.5, 1, 2):
    print(f"h = {q}R: thrust {100 * (ratio(q) - 1):+.1f}%, or at the same thrust power {100 * (ratio(q)**-1.5 - 1):+.1f}%")
''')
md(r"""
## 6. Exercises

1. Find the best height of a rear rotor $2.5R$ behind the front one for $V_\infty=4v_h$ if the height may lie between $-R$ and $R$. What does it save against the same height?
2. A drone has four rotors at the corners of a square with the side $2.4R$. Extend `pair` to four rotors and compare flight along a side with flight along a diagonal at $V_\infty=3v_h$.
3. Give the rear rotor less thrust than the front one, with the same sum. Which split needs the least total power?
4. In hover, plot $\kappa_\text{int}$ over the distance of the axes and compare it with $1+(\sqrt2-1)\,m$, where $m$ is the overlapping part of the disks.
5. *Graduate.* Show that $\sigma_{12}$ is the same if the two rotors change places. What does this mean for the sum of the power and for each part?
""")
