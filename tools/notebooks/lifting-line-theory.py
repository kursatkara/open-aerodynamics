# Cells of notebooks/lifting-line-theory.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Lifting-line theory in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/lifting-line-theory.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/finite-wing.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

The notes give the equation of L. Prandtl and its solution as a sine series. Here we solve it for any planform, replace the straight lift curve by section data with a stall, and compute the best load for a wing with a limited bending moment.

1. The series solution
2. Taper and twist
3. Section data with stall
4. The best load
5. Exercises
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
## 1. The series solution

**Intuition first.** The lift of each section depends on its angle to the local flow, and the local flow depends on the lift of all sections. This is a linear system. With $y=-\tfrac b2\cos\theta$ and $\Gamma=2bV_\infty\sum A_n\sin n\theta$ it reads

$$\sum_{n} A_n\sin n\theta\left(\frac{4b}{a_0c(\theta)}+\frac{n}{\sin\theta}\right)=\alpha(\theta)-\alpha_{L=0}(\theta).$$

Then $C_L=\pi A\!R\,A_1$ and $C_{D,i}=\pi A\!R\sum nA_n^2$. We write the equation at $N$ points and solve for $N$ coefficients.
""")

code(r'''
def lifting_line(AR, chord=lambda s: 1 + 0 * s, alpha=lambda s: 1 + 0 * s, a0=2 * np.pi, N=60):
    """chord and alpha (radians, from zero lift) as functions of s = 2|y|/b. Lengths in spans. Returns CL, CDi, A, theta, c."""
    th = (np.arange(N) + 0.5) * np.pi / N
    s = np.abs(np.cos(th))
    c = chord(s)
    area = (c * np.sin(th)).sum() * np.pi / N / 2       # integral over the span b = 1
    c = c / area / AR                                    # now the area is 1/AR
    n = np.arange(1, N + 1)
    S = np.sin(np.outer(th, n))
    A = np.linalg.solve(S * (4 / (a0 * c))[:, None] + S * n / np.sin(th)[:, None], alpha(s))
    return np.pi * AR * A[0], np.pi * AR * (n * A**2).sum(), A, th, c


# test: an elliptic wing has the exact slope a0/(1 + a0/(pi AR)) and e = 1
CL, CD, A, *_ = lifting_line(8, chord=lambda s: np.sqrt(1 - s**2))
print(f"elliptic wing, AR 8: slope {CL:.5f}, exact {2*np.pi/(1 + 2/8):.5f}, e = {CL**2/(np.pi*8*CD):.6f}")
assert abs(CL - 2 * np.pi / 1.25) < 1e-3
''')

md(r"""
## 2. Taper and twist

The induced drag is $C_{D,i}=\dfrac{C_L^2}{\pi A\!R}(1+\delta)$. We plot $\delta$ against the taper for three aspect ratios.
""")

code(r'''
tapers = np.linspace(0.02, 1, 50)
for AR, c in ((6, BLUE), (10, ORANGE), (20, GREEN)):
    d = []
    for t in tapers:
        CL, CD, *_ = lifting_line(AR, chord=lambda s: 1 - (1 - t) * s)
        d.append(np.pi * AR * CD / CL**2 - 1)
    plt.plot(tapers, d, color=c, lw=2.5, label=f"AR = {AR}, best taper {tapers[np.argmin(d)]:.2f}")
plt.xlabel("taper"); plt.ylabel(r"$\delta$"); plt.legend(); plt.show()
''')

md(r"""
The minimum is small and flat. Taper is chosen for the weight and for the stall, not for the last percent of induced drag.

With twist the shape of the load changes with the angle of attack. The system is linear, so two solutions are enough for all angles: one for $\alpha=1$ and one for the twist.
""")

code(r'''
AR, t, washout = 10, 0.4, np.radians(-3)
planform = lambda s: 1 - (1 - t) * s
basic = lifting_line(AR, planform)
twist = lifting_line(AR, planform, alpha=lambda s: washout * s)
n = np.arange(1, 61)
for CL in (0.2, 0.5, 1.0):
    al = (CL - twist[0]) / basic[0]
    A = al * basic[2] + twist[2]
    CD = np.pi * AR * (n * A**2).sum()
    print(f"CL = {CL:.1f}: root angle {np.degrees(al):5.2f} deg, e = {CL**2/(np.pi*AR*CD):.3f}")
''')

md(r"""
At low lift the twist costs much, at high lift little.

## 3. Section data with stall

Near the stall the lift of a section is no longer proportional to the angle. The equation is then solved by iteration: guess $\Gamma(y)$, compute the downwash, read $c_l$ from the section data, and move a small step to the new $\Gamma$. We use a smooth model curve for the section with its maximum at about 1.4.
""")

code(r'''
def section(al):
    """Model lift curve: slope 2 pi, rounded at the stall. al in radians."""
    return 1.4 * np.tanh(2 * np.pi * al / 1.4) - 2.0 * np.maximum(np.abs(al) - np.radians(17), 0) * np.sign(al)


def wing_stall(AR, t, al, N=40, relax=0.03, tol=1e-9):
    th = np.arange(1, N) * np.pi / N
    s = np.abs(np.cos(th))
    c = 2 / (AR * (1 + t)) * (1 - (1 - t) * s)
    n = np.arange(1, N)
    S = np.sin(np.outer(th, n))
    inv = np.linalg.inv(S)
    g = 0.1 * np.sin(th)                               # Gamma/(b V)
    for k in range(20000):
        A = inv @ g / 2
        ai = (S * n * A).sum(1) / np.sin(th)
        cl = section(al - ai)
        new = 0.5 * c * cl
        if np.abs(new - g).max() < tol:
            break
        g += relax * (new - g)
    A = inv @ g / 2
    return np.pi * AR * A[0], np.cos(th), cl


angles = np.arange(0, 21, 2.0)
fig, ax = plt.subplots(1, 2, figsize=(10, 4))
ax[0].plot(angles, section(np.radians(angles)), color=GRAY, ls="--", label="section")
for t, c in ((1.0, ORANGE), (0.4, BLUE), (0.15, GREEN)):
    ax[0].plot(angles, [wing_stall(8, t, np.radians(a))[0] for a in angles], color=c, lw=2.2, label=f"wing, taper {t}")
    CL, y, cl = wing_stall(8, t, np.radians(16))
    ax[1].plot(y, cl, color=c, lw=2.2, label=f"taper {t}, largest at 2y/b = {abs(y[np.argmax(cl)]):.2f}")
ax[0].set(xlabel="angle of attack, degrees", ylabel="lift coefficient"); ax[0].legend()
ax[1].set(xlabel="2y/b", ylabel=r"section $c_l$ at 16°"); ax[1].legend(fontsize=9); plt.tight_layout(); plt.show()
''')

md(r"""
The rectangular wing reaches the stall in the middle first, the strongly tapered wing near the tips. After the stall the result is not unique, and the model of independent sections fails: the iteration then depends on the start values.

## 4. The best load

Give the lift and the bending moment at the root, and let the span $b=\beta b_0$ change. The drag is a sum of squares and both conditions are linear, so Lagrange multipliers give a small linear system. We compare with the formula of R. T. Jones, $\dfrac{D_i}{D_{i,0}}=\dfrac1{\beta^2}\left[1+8\left(1-\dfrac1\beta\right)^2\right]$.
""")

code(r'''
def best_load(beta, N=200):
    n = np.arange(1, 2 * N, 2)                          # symmetric loads
    # m_n = integral of sin(n t) |cos t| sin t over 0..pi, from a fine midpoint rule
    t = (np.arange(20000) + 0.5) * np.pi / 20000
    m = np.array([(np.sin(k * t) * np.abs(np.cos(t)) * np.sin(t)).sum() * np.pi / 20000 for k in n])
    # minimize sum n A^2 with A1 = 1/beta^2 and sum A m = m1/beta^3
    target = m[0] / beta**3 - m[0] / beta**2
    lam = target / (m[1:] ** 2 / n[1:]).sum()
    A = np.concatenate(([1 / beta**2], lam * m[1:] / n[1:]))
    return beta**2 * (n * A**2).sum(), n, A


for beta in (1.0, 1.1, 1.2, 4 / 3):
    D = best_load(beta)[0]
    J = (1 + 8 * (1 - 1 / beta) ** 2) / beta**2
    print(f"span x {beta:.3f}: drag {D:.4f}, formula {J:.4f}")
    assert abs(D - J) < 2e-3

t = np.linspace(0, np.pi, 400)
for beta, c in ((1.0, GRAY), (1.15, BLUE), (4 / 3, ORANGE)):
    D, n, A = best_load(beta)
    plt.plot(-beta / 2 * np.cos(t), beta * np.sin(np.outer(t, n)) @ A, color=c, lw=2.5, label=f"span × {beta:.2f}, drag × {D:.3f}")
plt.xlabel(r"$y/b_0$"); plt.ylabel("load, same lift and same root moment"); plt.legend(fontsize=9); plt.show()
''')

md(r"""
## 5. Exercises

**1.** Find the washout that gives the largest $e$ at $C_L=0.5$ for a rectangular wing with $A\!R=10$.

**2.** Add an elliptic planform to part 3. Where does it stall first?

**3.** *Graduate.* In part 4 replace the root moment by the second moment of the load, and compare with the formula of Prandtl in the notes.

**4.** *Graduate.* Replace `section` by measured data of an airfoil. Which relaxation factor is needed for $A\!R=20$? Explain why it is smaller than for $A\!R=6$.
""")
