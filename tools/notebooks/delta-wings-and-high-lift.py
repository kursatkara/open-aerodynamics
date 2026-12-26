# Cells of notebooks/delta-wings-and-high-lift.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Vortex lift and slotted airfoils in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/delta-wings-and-high-lift.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/finite-wing.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes use the constants of the suction analogy and the explanations of A. M. O. Smith. Here we compute both: the constants from a vortex lattice, a vortex above a plate, and two airfoils in a row.

1. The constants of vortex lift
2. Why a vortex above a plate gives lift
3. A wing with a flap behind a gap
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
## 1. The constants of vortex lift

**Intuition first.** The attached flow over a thin wing has a suction force at the leading edge. A sharp edge cannot hold it. The analogy of E. C. Polhamus says that the vortex gives the same force back, turned to the upper side. Everything needed is in the lift slope $K_p$ and the induced drag $K_i=C_{D,i}/C_L^2$ of the attached flow:

$$K_v=\frac{K_p-K_p^2K_i}{\cos\Lambda},\qquad C_L=K_p\sin\alpha\cos^2\alpha+K_v\cos\alpha\sin^2\alpha .$$
""")

code(r'''
def piece(ax, ay, bx, by, px, py):
    x1, y1, x2, y2 = px - ax, py - ay, px - bx, py - by
    cross = x1 * y2 - y1 * x2
    r1, r2 = np.hypot(x1, y1), np.hypot(x2, y2)
    safe = np.where(np.abs(cross) < 1e-13, np.inf, cross)
    return ((bx - ax) * (x1 / r1 - x2 / r2) + (by - ay) * (y1 / r1 - y2 / r2)) / (4 * np.pi * safe)


def delta_wing(AR, nx=8, ny=40):
    """Kp, Ki and Kv of a flat delta wing with the span 1."""
    d = 1 / (ny + 0.5)
    Y = (np.arange(ny + 1) - ny / 2) * d
    X = lambda y, q: 4 / AR * np.abs(y) + q * 2 / AR * (1 - 2 * np.abs(y))
    j, i = [v.ravel() for v in np.meshgrid(np.arange(ny), np.arange(nx), indexing="ij")]
    ya, yb, ym = Y[j], Y[j + 1], (Y[j] + Y[j + 1]) / 2
    xa, xb = X(ya, (i + 0.25) / nx), X(yb, (i + 0.25) / nx)
    P, Q = X(ym, (i + 0.75) / nx)[:, None], ym[:, None]
    M = piece(1e4, ya, xa, ya, P, Q) + piece(xa, ya, xb, yb, P, Q) + piece(xb, yb, 1e4, yb, P, Q)
    load = np.linalg.solve(M, -np.ones(nx * ny)).reshape(ny, nx).sum(1)
    y = (Y[1:] + Y[:-1]) / 2
    shed = np.diff(np.concatenate(([0], load, [0])))
    Kp = 2 * AR * load.sum() * d
    Ki = AR * (load * (shed / (2 * np.pi * (y[:, None] - Y))).sum(1)).sum() * d / Kp**2
    return Kp, Ki, (Kp - Kp**2 * Ki) / np.cos(np.arctan(4 / AR))


print("  AR   sweep     Kp      Kv")
for AR in (0.5, 1.0, 1.5, 2.0):
    Kp, Ki, Kv = delta_wing(AR)
    print(f"{AR:4.1f}  {np.degrees(np.arctan(4/AR)):5.1f}  {Kp:6.3f}  {Kv:6.3f}")
    assert 3.0 < Kv < 3.35

al = np.radians(np.linspace(0, 35, 71))
for AR, c in ((0.5, BLUE), (1.0, ORANGE), (2.0, GREEN)):
    Kp, Ki, Kv = delta_wing(AR)
    plt.plot(np.degrees(al), Kp * np.sin(al) * np.cos(al) ** 2 + Kv * np.cos(al) * np.sin(al) ** 2, color=c, lw=2.5, label=f"AR = {AR}")
    plt.plot(np.degrees(al), Kp * np.sin(al) * np.cos(al) ** 2, color=c, ls="--", lw=1.3)
plt.xlabel("angle of attack, degrees"); plt.ylabel("$C_L$, dashed without vortices"); plt.legend(); plt.show()
''')

md(r"""
The model has no vortex breakdown. For $A\!R=2$ the upper half of its curve is not reached in a real flow.

## 2. A vortex above a plate

Look at the wing from behind. In this plane it is a flat plate from $-1$ to $1$, and the air comes from below. The map $\zeta=\sqrt{Z^2-1}$, with $Z=y+iz$, turns the plate into a slit along the vertical axis, which does not disturb a vertical stream. So the flow from below is $W=-iw\,\zeta$. Two opposite vortices at $Z_v$ and $-\overline{Z_v}$ need images in the $\zeta$ plane: the axis $\operatorname{Re}\zeta=0$ must be a streamline, and the pair is symmetric to it, so each vortex is already the image of the other.

The circulation follows from a Kutta condition: the velocity at the edge must be finite. This gives

$$\Gamma=\pi w\,\frac{|\zeta_v|^2}{\operatorname{Re}\zeta_v}.$$
""")

code(r'''
def edge_flow(Zv, w=1.0, kutta=True):
    """Velocity function y + iz -> (v, w) for a plate in a vertical stream with two vortices above it."""
    zeta = lambda Z: np.sqrt(Z - 1) * np.sqrt(Z + 1)          # cut on the plate, ~Z far away
    zv = zeta(Zv)
    G = np.pi * w * abs(zv) ** 2 / zv.real if kutta else 0.0  # counterclockwise on the right
    def dW(Z):
        s = zeta(Z)
        dWds = -1j * w - 1j * G / (2 * np.pi) * (1 / (s - zv) - 1 / (s + np.conj(zv)))
        return dWds * Z / s
    return dW, G


Zv = 0.72 + 0.28j
flow, G = edge_flow(Zv)
bare, _ = edge_flow(Zv, kutta=False)
print(f"circulation of each vortex: {G:.3f} w s")

# tests: no flow through the plate, finite velocity at the edge, stream far away
y = np.linspace(-0.98, 0.98, 99) + 1e-12
assert np.abs(flow(y + 1e-9j).imag).max() < 1e-5
print("speed near the edge with and without vortices:", abs(flow(1 + 1e-6 + 0j)).round(3), abs(bare(1 + 1e-6 + 0j)).round(1))
assert abs(flow(1 + 1e-6 + 0j)) < 10 and abs(flow(1e6 + 1e6j) + 1j) < 1e-4

yy, zz = np.meshgrid(np.linspace(-1.8, 1.8, 241), np.linspace(-1.0, 1.4, 161))
q = flow(yy + 1j * zz + 1e-9j)
fig, ax = plt.subplots(1, 2, figsize=(11, 4))
ax[0].streamplot(yy, zz, q.real, -q.imag, color=GRAY, density=1.6, linewidth=0.8, arrowsize=0.8)
ax[0].plot([-1, 1], [0, 0], color="k", lw=4); ax[0].plot([Zv.real, -Zv.real], [Zv.imag] * 2, "o", color=ORANGE); ax[0].set_aspect("equal"); ax[0].set(xlabel="y/s", ylabel="z/s")
for f, name, c in ((flow, "with vortices", ORANGE), (bare, "attached flow", BLUE)):
    ax[1].plot(y, np.abs(f(y + 1e-9j)) ** 2 - np.abs(f(y - 1e-9j)) ** 2, color=c, lw=2.5, label=name)
ax[1].set(xlabel="y/s", ylabel="difference of $v^2/w^2$ across the plate"); ax[1].legend(); plt.tight_layout(); plt.show()
''')

md(r"""
Below each vortex the air moves outward fast, and the pressure on the upper side is low. For attached flow the speeds above and below are equal in this plane, and the lift comes only from the growth of the plate along the stream. This second part is not in the plot. The position of the vortex was chosen here. In the theory of C. E. Brown and W. H. Michael (1954) it follows from the condition that no force acts on the vortex and its feeding sheet.

## 3. Two airfoils in a row

Slots work by the circulation of the neighbors. We test this with two flat plates, each with $N$ vortices at 1/4 and control points at 3/4 of its panels.
""")

code(r'''
def plates(elements, alpha, n=60):
    """elements: list of (x, y of the leading edge, chord, angle down in degrees). Returns circulation and c_l of each on the total chord 1."""
    a = np.radians(alpha)
    xv, xc, nn, who, dG = [], [], [], [], []
    for k, (x0, y0, c, turn) in enumerate(elements):
        t = -np.radians(turn)
        e = np.exp(1j * t)
        s = np.arange(n) / n
        xv.append(x0 + 1j * y0 + c * (s + 0.25 / n) * e); xc.append(x0 + 1j * y0 + c * (s + 0.75 / n) * e)
        nn.append(np.full(n, 1j * e)); who.append(np.full(n, k))
    xv, xc, nn, who = map(np.concatenate, (xv, xc, nn, who))
    V = 1j / (2 * np.pi * (xc[:, None] - xv))                # u - iv of a clockwise unit vortex
    normal = lambda q: q.real * nn.real + (-q.imag) * nn.imag
    A = np.array([normal(V[:, j]) for j in range(len(xv))]).T
    G = np.linalg.solve(A, -normal(np.full(len(xc), np.exp(-1j * a))))
    return [2 * G[who == k].sum() for k in range(len(elements))], xv, G, who


one, *_ = plates([(0, 0, 1, 0)], 5)
print(f"one plate at 5 deg: c_l = {one[0]:.5f}, exact {2*np.pi*np.sin(np.radians(5)):.5f}")
assert abs(one[0] - 2 * np.pi * np.sin(np.radians(5))) < 1e-9

print("\nmain plate of 0.75, flap of 0.25 behind it, gap 0.015, angle of attack 5 deg")
print(" flap    main     flap    total   main alone")
alone = plates([(0, 0, 0.75, 0)], 5)[0][0]
for turn in (0, 15, 30):
    (m, f), *_ = plates([(0, 0, 0.75, 0), (0.755, -0.015, 0.25, turn)], 5)
    print(f"{turn:4d}   {m:6.3f}   {f:6.3f}   {m+f:6.3f}   {alone:6.3f}")
''')

md(r"""
The flap has only a quarter of the chord, but most of the added lift appears on the **main** plate. This is the circulation effect. The velocity at the trailing edge of the main plate is also higher, so its boundary layer leaves into faster air: the dumping effect.

The slat has the opposite influence on the nose behind it. We compare the load of the first panels of the main plate with and without a slat.
""")

code(r'''
main = (0, 0, 1, 0)
_, xv, G, who = plates([main], 12)
_, xv2, G2, who2 = plates([(-0.16, -0.055, 0.16, -15), main], 12)
x = xv[who == 0].real
plt.plot(x, 2 * G * 60, color=GRAY, lw=2.5, label="main plate alone")
plt.plot(x, 2 * G2[who2 == 1] * 60, color=ORANGE, lw=2.5, label="behind a slat")
plt.ylim(0, 12); plt.xlabel("x/c"); plt.ylabel(r"load $\Delta c_p$ at 12°"); plt.legend(); plt.show()
print(f"load of the first panel: {2*G[0]*60:.1f} alone, {2*G2[who2 == 1][0]*60:.1f} with slat")
''')

md(r"""
## 4. Exercises

**1.** Compute $C_L/C_D$ of the lift-dependent part for $A\!R=1$ from $5^\circ$ to $30^\circ$, with $C_D=C_L\tan\alpha$. Compare with a wing that keeps its suction.

**2.** Change the gap between main plate and flap from 0.005 to 0.1. How does the lift of the main plate change?

**3.** *Graduate.* Move the vortex in part 2. How do its circulation and the force on the plate change with its height?

**4.** *Graduate.* Replace the plates in part 3 by closed airfoils with a panel method, and compute the velocity peak at the nose of the main element with a slat at several angles.
""")
