# Cells of notebooks/circulation-and-kutta-condition.ipynb. md() and code() come from tools/make-notebook.py.
md(r"""
# Circulation and the Kutta condition in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/circulation-and-kutta-condition.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/joukowski-airfoil.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The equations of inviscid flow leave the circulation of an airfoil open. The Kutta condition fixes it. Here we see what goes wrong at the trailing edge without it, confirm the Kutta–Joukowski theorem by integration, and follow the vortices that an airfoil leaves behind when it starts to move.

1. All flows around a Joukowski airfoil
2. The trailing edge selects one of them
3. Lift from the pressure and from the circulation
4. A sudden start, vortex by vortex
5. Exercises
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
ORANGE, BLUE, GRAY = "#c9450c", "#1f5fae", "#7d8894"
""")

md(r"""
## 1. All flows around a Joukowski airfoil

**Intuition first.** The flow around a circular cylinder is known for every circulation. A conformal map turns the circle into an airfoil and carries the streamlines along. So we have *all* potential flows around the airfoil, one for each $\Gamma$.

A circle with the radius $a$ around $\zeta_0=-e+ih$ passes through $\zeta=1$. The map $z=\zeta+1/\zeta$ makes an airfoil of it. Its trailing edge is at $\zeta=1$, where $dz/d\zeta=0$. With $\Gamma$ positive clockwise, the complex potential and velocity are

$$F=V_\infty\left[(\zeta-\zeta_0)e^{-i\alpha}+\frac{a^2e^{i\alpha}}{\zeta-\zeta_0}\right]+\frac{i\Gamma}{2\pi}\ln\frac{\zeta-\zeta_0}a,\qquad u-iw=\frac{dF/d\zeta}{dz/d\zeta}$$
""")
code(r'''
class Joukowski:
    """Flow with V = 1 around the airfoil that z = zeta + 1/zeta makes of a circle through zeta = 1."""

    def __init__(self, e, h, alpha):
        self.z0, self.alpha = complex(-e, h), alpha
        self.a = np.hypot(1 + e, h)
        self.beta = np.arcsin(h / self.a)
        x = self.point(np.linspace(0, 2 * np.pi, 20001)).real
        self.chord = x.max() - x.min()
        self.kutta = 4 * np.pi * self.a * np.sin(alpha + self.beta)          # circulation of the Kutta condition

    def circle(self, s):
        return self.z0 + self.a * np.exp(1j * s)

    def point(self, s):
        zeta = self.circle(s)
        return zeta + 1 / zeta

    def psi(self, zeta, G):
        q = zeta - self.z0
        return (q * np.exp(-1j * self.alpha) + self.a**2 * np.exp(1j * self.alpha) / q).imag + G / (2 * np.pi) * np.log(np.abs(q) / self.a)

    def dF(self, zeta, G):
        q = zeta - self.z0
        return np.exp(-1j * self.alpha) - self.a**2 * np.exp(1j * self.alpha) / q**2 + 1j * G / (2 * np.pi * q)

    def speed(self, zeta, G):
        return np.abs(self.dF(zeta, G) / (1 - 1 / zeta**2))


J = Joukowski(0.10, 0.08, np.deg2rad(8))
print(f"chord {J.chord:.4f}, radius {J.a:.4f}, beta {np.rad2deg(J.beta):.2f} degrees")

r, s = np.meshgrid(J.a * np.linspace(1, 3.6, 160), np.linspace(-J.beta, 2 * np.pi - J.beta, 721))
zeta = J.z0 + r * np.exp(1j * s)
place = zeta + 1 / zeta
body = J.point(np.linspace(0, 2 * np.pi, 400))
fig, axes = plt.subplots(1, 3, figsize=(15, 4))
for ax, k in zip(axes, [0, 1, 1.8]):
    psi = J.psi(zeta, k * J.kutta)
    ax.contour(place.real, place.imag, psi, levels=np.arange(-3.06, 3, 0.18), colors=GRAY, linewidths=0.8, linestyles="solid")
    ax.contour(place.real, place.imag, psi, levels=[0], colors=ORANGE, linewidths=1.8)
    ax.fill(body.real, body.imag, color="0.2")
    ax.set(aspect="equal", xlim=(-3.2, 3.2), ylim=(-1.6, 1.8), title=rf"$\Gamma$ = {k} times the Kutta value")
    ax.grid(False)
plt.show()
''')

md(r"""
## 2. The trailing edge selects one of them

At the trailing edge $dz/d\zeta=0$. The speed there is infinite, unless $dF/d\zeta$ vanishes too, and that happens for a single circulation. We find it as we would without knowing the formula: change $\Gamma$ until the flow on the circle has a stagnation point at $\zeta=1$.
""")
code(r"""
print("Gamma/Kutta    speed at 1°, 0.1° and 0.01° from the trailing edge, measured on the circle")
for k in [0, 0.5, 0.9, 1.0, 1.1]:
    print(f"{k:8.1f}     " + "  ".join(f"{J.speed(J.circle(-J.beta + np.deg2rad(d)), k * J.kutta):9.2f}" for d in (1, 0.1, 0.01)))


def along_circle(G):
    # speed on the circle at zeta = 1, counterclockwise: dF/dzeta times the direction of the circle
    return (J.dF(1 + 0j, G) * 1j * (1 - J.z0) / J.a).real


root = brentq(along_circle, 0, 10)
print(f"\ncirculation from the root {root:.6f}, from the formula {J.kutta:.6f}")
assert np.isclose(root, J.kutta)
""")

md(r"""
## 3. Lift from the pressure and from the circulation

The Kutta–Joukowski theorem says $L'=\rho_\infty V_\infty\Gamma$. We integrate the pressure around the airfoil and compare.
""")
code(r'''
def from_pressure(J, k, n=20000):
    """c_l and c_d from the pressures, for k times the circulation of the Kutta condition."""
    z = J.point(-J.beta + 2 * np.pi * np.arange(n + 1) / n)                    # counterclockwise
    middle = J.circle(-J.beta + 2 * np.pi * (np.arange(n) + 0.5) / n)
    cp = 1 - J.speed(middle, k * J.kutta)**2
    f = 1j * np.sum(cp * np.diff(z)) / J.chord * np.exp(-1j * J.alpha)         # -p n ds, turned so that the stream is level
    return f.imag, f.real


print("Gamma/Kutta    c_l from pressures    2 Gamma/(V c)    c_d")
for k in [0.5, 1.0]:
    cl, cd = from_pressure(J, k)
    print(f"{k:8.1f}  {cl:16.4f}  {2 * k * J.kutta / J.chord:18.4f}  {cd:11.4f}")
assert np.isclose(cl, 2 * J.kutta / J.chord, atol=2e-3) and abs(cd) < 2e-3
''')
md(r"""
With the Kutta condition both numbers agree and the drag is zero.

With half of the circulation the pressures miss the theorem: the lift is slightly off, and a thrust of 0.017 appears, which steady potential flow does not allow. Near the cusp the speed grows like $r^{-1/2}$, so $C_p$ falls like $-1/r$. The two sides of the edge pull equally and cancel, but the pull on the edge itself, a **suction force** of finite size in the direction of the edge, is in no sum over points beside it. It is the same effect as the leading-edge suction of a flat plate. In a real flow neither the speed nor the force can exist, and the flow separates at the edge.
""")

md(r"""
## 4. A sudden start, vortex by vortex

A flat plate at a small angle of attack starts at $t=0$ with the speed $V$. The total circulation of plate and wake stays zero (Kelvin's theorem). So every change of the circulation of the plate leaves a vortex behind.

We use $N$ vortices on the plate, at 1/4 of each panel, control points at 3/4, and one new wake vortex in each time step. The wake moves away with the speed $V$. The unknowns in each step are the $N$ circulations $\Gamma_j$ and the new wake vortex:

$$\sum_{j}\frac{\Gamma_j}{2\pi(x_i-x_j)}+\sum_k\frac{\Gamma^w_k}{2\pi(x_i-x^w_k)}=V\alpha,\qquad\sum_j\Gamma_j+\sum_k\Gamma_k^w=0$$

The lift is the rate of change of the vortex impulse. Wagner (1925) found the exact answer. A good approximation by R. T. Jones, with the distance $s=2Vt/c$ in half chords, is $\phi(s)=1-0.165\,e^{-0.0455s}-0.335\,e^{-0.3s}$.
""")
code(r'''
def sudden_start(N=40, steps=400, ds=0.05):
    """Lift and circulation of the plate divided by their final values. Lengths in half chords, V = 1 and V alpha = 1."""
    dx = 2 / N
    xv, xc = dx * (np.arange(N) + 0.25), dx * (np.arange(N) + 0.75)
    first = 2 + 0.25 * ds                                            # the wake continues the pattern of the plate: vortex at 1/4 of each piece
    M = np.ones((N + 1, N + 1))
    M[:N, :N] = 1 / (2 * np.pi * (xc[:, None] - xv))
    M[:N, N] = 1 / (2 * np.pi * (xc - first))
    inverse = np.linalg.inv(M)
    wx, wg = np.empty(0), np.empty(0)
    bound, impulse = [], []
    for _ in range(steps):
        wx = wx + ds
        b = np.ones(N + 1)
        b[:N] -= (1 / (2 * np.pi * (xc[:, None] - wx))) @ wg
        b[N] = -wg.sum()
        g = inverse @ b
        wx, wg = np.append(wx, first), np.append(wg, g[N])
        bound.append(g[:N].sum())
        impulse.append(g[:N] @ xv + wg @ wx)
    s = ds * (np.arange(steps) + 1)
    lift = -np.gradient(np.array(impulse), s)
    return s, lift / (2 * np.pi), np.array(bound) / (2 * np.pi), wx, wg


s, lift, bound, wx, wg = sudden_start()
wagner = 1 - 0.165 * np.exp(-0.0455 * s) - 0.335 * np.exp(-0.3 * s)
fig, (ax, ax2) = plt.subplots(1, 2, figsize=(12, 4))
ax.plot(s, wagner, color=GRAY, lw=6, alpha=0.5, label="Wagner, formula of Jones")
ax.plot(s[2:-1], lift[2:-1], color=ORANGE, label="lift, vortices")
ax.plot(s, bound, "--", color=BLUE, label="circulation of the plate, vortices")
ax.set(xlabel="distance travelled in half chords", ylabel="share of the final value", ylim=(0, 1.05))
ax.legend()
ax2.plot(wx, -wg / 0.05, color=BLUE)
ax2.axvspan(0, 2, color="0.8")
ax2.text(1, 0.3, "plate", ha="center")
ax2.set(xlabel="distance from the leading edge in half chords", ylabel="strength of the wake sheet", title="20 half chords after the start")
plt.show()

check = (s > 1) & (s < 19)
print("largest difference from Wagner for 1 < s < 19:", np.abs(lift - wagner)[check].max().round(4))
print("total circulation of plate and wake:", round(bound[-1] * 2 * np.pi + wg.sum(), 12))
assert np.abs(lift - wagner)[check].max() < 0.02
''')
md(r"""
Half of the lift is there at once, but the circulation starts from zero. The lift grows slowly, because the starting vortices are near and turn the flow at the plate downward. After ten chords it is still several percent short.
""")

md(r"""
## 5. Exercises

**1. Thickness and lift.** Set $h=0$ and find the thickness of the Joukowski airfoil as a function of $e$. Compare the lift slope with $2\pi$. Which way does thickness act?

**2. The edge.** In part 2, find how the speed depends on the distance $r$ from the trailing edge *in the plane of the airfoil* when $\Gamma$ is wrong. Fit the exponent and compare it with $-1/2$.

**3. Start and stop.** Change `sudden_start` so that the plate returns to $\alpha=0$ after 10 half chords. Plot the wake. What is its total circulation, and which two vortices do you see?

**4. Graduate: a gust.** Let the ones on the right-hand side appear only where a sharp-edged gust has arrived ($x<s$). The lift follows Küssner's function. Compare it with the approximation $\psi(s)\approx1-0.5\,e^{-0.13s}-0.5\,e^{-s}$.

**5. Graduate: an oscillating plate.** Let the plate move up and down as $\cos ks$ and wait until the start is forgotten. Compare the amplitude and the phase of the circulatory lift with Theodorsen's function $C(k)$, computed with `scipy.special.hankel2`. Do not forget the added mass.
""")
code(r"""
# Your work
""")
