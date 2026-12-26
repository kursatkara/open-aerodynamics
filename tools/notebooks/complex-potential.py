# Cells of notebooks/complex-potential.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Complex potential and conformal mapping in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/complex-potential.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/lifting-cylinder.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

Python has complex numbers, so the formulas of the notes become single lines of code.

1. The flow around an ellipse and a plate by mapping
2. Forces and moments from contour integrals
3. Leading-edge suction, and how a round nose keeps it
4. A vortex between walls
5. An exact test for a panel method
6. Exercises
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
## 1. A circle becomes an ellipse

**Intuition first.** We never solve an equation for the ellipse. We take the known flow around the circle, move every point with $z=\zeta+c^2/\zeta$, and keep the values of $\phi$ and $\psi$. Lines of constant $\psi$ are again streamlines.

$\Gamma$ is positive clockwise. It is chosen so that $\zeta=a$ is a stagnation point; for the plate this is the Kutta condition.
""")

code(r'''
class Ellipse:
    """Ellipse with the thickness ratio tc at the angle of attack alpha; circle of radius 1, stream speed 1."""

    def __init__(self, tc, alpha, lift=True):
        self.q, self.al = (1 - tc) / (1 + tc), alpha
        self.G = 4 * np.pi * np.sin(alpha) if lift else 0.0
        self.chord = 2 * (1 + self.q)

    def F(self, s):
        return s * np.exp(-1j * self.al) + np.exp(1j * self.al) / s + 1j * self.G / (2 * np.pi) * np.log(s)

    def dF(self, s):
        return np.exp(-1j * self.al) - np.exp(1j * self.al) / s**2 + 1j * self.G / (2 * np.pi * s)

    def z(self, s):
        return s + self.q / s

    def W(self, s):
        return self.dF(s) / (1 - self.q / s**2)


r, t = np.meshgrid(np.linspace(1, 5, 200), np.linspace(0, 2 * np.pi, 361))
s = r * np.exp(1j * t)
fig, axes = plt.subplots(1, 3, figsize=(13, 4))
for ax, tc in zip(axes, (1.0, 0.3, 0.0)):
    E = Ellipse(tc, np.radians(10))
    z = E.z(s) * np.exp(-1j * E.al)                       # turned, so that the stream is horizontal
    ax.contour(z.real, z.imag, E.F(s).imag, levels=np.arange(-3, 3.2, 0.25), colors=GREEN, linewidths=1)
    b = z[:, 0]
    ax.fill(b.real, b.imag, color="0.85", ec="k", lw=1.5)
    ax.set(aspect="equal", xlim=(-3.2, 3.2), ylim=(-2.4, 2.4), title=f"t/c = {tc}"); ax.grid(False)
plt.show()
''')

md(r"""
## 2. Forces from contour integrals

Blasius' theorem needs one integral of $W^2$ around any contour. On a circle in the $\zeta$ plane the midpoint rule is again extremely accurate. We test three statements of the notes:

$$L'=\rho V_\infty\Gamma,\qquad D'=0,\qquad M_0=-\tfrac12\pi\rho V_\infty^2(A_1^2-B_1^2)\sin2\alpha .$$
""")

code(r'''
def blasius(E, radius=1.5, n=400):
    """Force components along and normal to the stream, and the moment about the center (rho = 1)."""
    s = radius * np.exp(2j * np.pi * (np.arange(n) + 0.5) / n)
    dz = (1 - E.q / s**2) * 1j * s * 2 * np.pi / n
    XY = np.conj(0.5j * (E.W(s) ** 2 * dz).sum()) * np.exp(-1j * E.al)
    return XY.real, XY.imag, -0.5 * (E.z(s) * E.W(s) ** 2 * dz).sum().real


for tc in (1.0, 0.5, 0.12, 0.0):
    E = Ellipse(tc, np.radians(6))
    D, L, M = blasius(E)
    print(f"t/c = {tc:4.2f}: L' = {L:.6f} (rho V Gamma = {E.G:.6f})  D' = {D:+.1e}  M0 = {M:+.6f} ({-2*np.pi*E.q*np.sin(2*E.al):+.6f})  cl = {2*L/E.chord:.4f}")
    assert abs(L - E.G) < 1e-10 and abs(M + 2 * np.pi * E.q * np.sin(2 * E.al)) < 1e-10
''')

md(r"""
## 3. Leading-edge suction

On an ellipse the pressure is finite everywhere, and its integral has no drag. On the plate the pressure gives a force normal to the plate, and the suction at the edge must be added. What happens in between? We compute the part of the chordwise force that comes from the first 5% of the chord.
""")

code(r'''
def nose_force(tc, alpha, part=0.05, n=400000):
    E = Ellipse(tc, alpha)
    t = 2 * np.pi * (np.arange(n) + 0.5) / n
    s = np.exp(1j * t)
    cp = 1 - np.abs(E.W(s)) ** 2
    dz = (1 - E.q / s**2) * 1j * s * 2 * np.pi / n
    nose = (E.z(s).real / E.chord + 0.5) < part
    return -(0.5 * cp * dz.imag)[nose].sum() / (E.G * np.sin(alpha))   # chordwise force / (L' sin(alpha)); forward is negative


al = np.radians(6)
for tc in (0.12, 0.06, 0.02, 0.005):
    print(f"t/c = {tc:5.3f}: highest speed on the nose {np.abs(Ellipse(tc, al).W(np.exp(1j*np.linspace(2.5, 3.8, 20001)))).max():6.2f} V,  force of the first 5% of the chord {nose_force(tc, al):+.3f} L' sin(alpha)")
''')

md(r"""
The thinner the nose, the higher the speed on it. The force stays finite and does not vanish: the infinitely low pressure on an edge without area is the limit of a very low pressure on a small nose.

## 4. A vortex between two walls

The mapping of a strip gives $W=i\Gamma/[2h\sinh(\pi z/h)]$. The same flow is an infinite column of image vortices with alternating signs. We compare the two, and then add the pressure differences on the walls.
""")

code(r'''
h, G, V, rho = 1.0, 1.0, 10.0, 1.225
W_strip = lambda z: 1j * G / (2 * h * np.sinh(np.pi * z / h))
def W_images(z, n=20000):
    m = np.arange(-n, n + 1)
    return (1j * (-1.0) ** m * G / (2 * np.pi * (z - 1j * m * h))).sum()

for z in (0.3 + 0.1j, 0.8 - 0.3j, 0.2 + 0.5j):
    print(f"z = {z}: mapping {W_strip(z):.6f}, images {W_images(z):.6f}")

x = np.linspace(-3, 3, 6001)
dp = rho * V * (W_strip(x + 0.5j * h).real - W_strip(x - 0.5j * h).real)       # lower wall minus upper wall
for L in (0.5, 1.0, 1.5, 3.0):
    inside = np.abs(x) <= L
    share = dp[inside].sum() * (x[1] - x[0]) / (rho * V * G)
    print(f"holes to {L:3.1f} h: {100*share:5.1f}% of the lift, formula {200/np.pi*np.arctan(np.sinh(np.pi*L/h)):5.1f}%")
''')

md(r"""
## 5. An exact test for a panel method

A numerical method should be tested where the answer is known. Here is a method with point vortices on a flat plate: a vortex at the quarter point of each panel, and the condition of no flow through the plate at the three-quarter point. The mapping gives the exact lift $2\pi\sin\alpha$ and the exact jump of the pressure.
""")

code(r'''
def lumped_vortices(n, alpha):
    dx = 1 / n
    xv, xc = (np.arange(n) + 0.25) * dx, (np.arange(n) + 0.75) * dx
    A = 1 / (2 * np.pi * (xc[:, None] - xv[None, :]))      # downwash of a clockwise vortex
    return xv, np.linalg.solve(A, np.full(n, np.sin(alpha))) / dx


al = np.radians(6)
for n in (1, 4, 16, 64):
    xv, gam = lumped_vortices(n, al)
    exact = 2 * np.sin(al) * np.sqrt((1 - xv) / xv)
    print(f"n = {n:3d}: cl = {2*gam.sum()/n:.6f} (exact {2*np.pi*np.sin(al):.6f}),  strength of the vortices at mid-chord: error {100*(gam[n//2]/exact[n//2]-1):+.2f}%, at the nose {100*(gam[0]/exact[0]-1):+.1f}%")
''')

md(r"""
The lift is exact for every number of vortices, even for one. The strength at the nose is wrong by the same amount on every grid, because of the singularity there. A test that looks only at the lift would miss this.

## 6. Exercises

**1.** Shift the center of the circle to $\zeta_0=-0.08+0.05i$ and let it pass through $\zeta=c$. Draw the airfoil and find its lift at $0^\circ$.

**2.** Take `blasius` with a radius of 1.0001, 1.5 and 50. What changes for the plate, and why?

**3.** Derive the mapping for a row of equal vortices with the distance $s$. Show that the speed far above and below is $\pm\Gamma/(2s)$, as for a vortex sheet.

**4.** Put $n=1$ in part 5 and explain from the mapping why quarter point and three-quarter point give the exact lift.
""")
