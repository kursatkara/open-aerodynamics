md(r"""
# Delaying separation, in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/separation-control.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/suction-boundary-layer.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. A solver for the laminar layer with suction
2. How far does suction move separation?
3. The best place for a given amount
4. Vortex generators: two vortices above a wall
5. Graduate: similar layers with suction
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_bvp
from scipy.linalg import solve_banded
from scipy.optimize import brentq, minimize_scalar

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
""")
md(r"""
## 1. The solver

**Intuition first.** The layer equations have no upstream influence. If we know the profile at one station, we can compute the next one, and so on until the wall shear stress is zero.

With $x$ over $L$, $u$ over $V$, $y$ over $L/\sqrt{Re}$ and $v$ over $V/\sqrt{Re}$ the equations contain no parameter:

$$u\frac{\partial u}{\partial x}+v\frac{\partial u}{\partial y}=U\frac{dU}{dx}+\frac{\partial^2u}{\partial y^2},\qquad\frac{\partial u}{\partial x}+\frac{\partial v}{\partial y}=0,\qquad u(0)=0,\quad v(0)=v_w(x)$$

We use the coordinate $\eta=y/\sqrt x$, in which the layer keeps nearly the same thickness, and write $u=\partial F/\partial\eta$ with the stream function $\sqrt x\,F$. Each step in $x$ is a tridiagonal system. The coefficients depend on the solution, so we repeat it a few times.
""")
code(r'''
def march(U, vw=lambda x: 0.0 * x, dx=2e-3, x1=1.0, N=160, top=9.0):
    """Returns x, wall shear, displacement thickness, and the place of separation (or None)."""
    eta = np.linspace(0, top, N + 1); h = eta[1]
    s = np.linspace(0, x1, 4001); W = np.concatenate([[0], np.cumsum((vw(s[1:]) + vw(s[:-1])) / 2 * np.diff(s))])
    wall = lambda x: -np.interp(x, s, W) / np.sqrt(x)                           # F at the wall from the suction so far
    integ = lambda u: np.concatenate([[0], np.cumsum((u[1:] + u[:-1]) / 2 * h)])
    x = 1e-3; b = solve_bvp(lambda e, f: np.array([f[1], f[2], -f[0] * f[2] / 2]), lambda a, c: np.array([a[0], a[1], c[1] - 1]),
                            eta, np.array([eta - 1 + np.exp(-eta), 1 - np.exp(-eta), np.exp(-eta)]), tol=1e-8)
    u = b.sol(eta)[1] * U(x); F = integ(u) + wall(x)
    rows = []
    while x < x1 - 1e-12:
        X = min(x + min(dx, 0.05 * x + 1e-5), x1); d = X - x; Ue = U(X); dU = (U(X + 1e-6) - U(X - 1e-6)) / 2e-6
        v = u.copy()
        for it in range(60):
            G = integ(v) + wall(X)
            A = G / 2 + X * (G - F) / d; m = X * np.maximum(v, 0) / d            # x u u_x - (F/2 + x F_x) u_eta = x U U' + u_eta_eta
            ab = np.zeros((3, N + 1)); r = X * Ue * dU + m * u
            ab[1] = 2 / h**2 + m; ab[0, 1:] = (-1 / h**2 - A / (2 * h))[:-1]; ab[2, :-1] = (-1 / h**2 + A / (2 * h))[1:]
            ab[1, 0] = ab[1, -1] = 1; ab[0, 1] = ab[2, -2] = 0; r[0], r[-1] = 0, Ue
            new = solve_banded((1, 1), ab, r); err = np.abs(new - v).max(); v = 0.5 * (new + v) if it > 10 else new
            if err < 1e-8: break
        tau = (4 * v[1] - v[2]) / (2 * h * np.sqrt(X))
        if err > 1e-3 or tau <= 0:                                              # tau^2 falls linearly near separation
            (xa, ta), (xb, tb) = rows[-6][:2], rows[-1][:2]; sep = xb + tb**2 * (xb - xa) / (ta**2 - tb**2) if ta > tb else xb
            return np.array(rows).T, min(sep, X)
        u, F, x = v, integ(v) + wall(X), X
        rows.append((x, tau, np.trapezoid(1 - u / Ue, eta) * np.sqrt(x)))
    return np.array(rows).T, None


(r, sep) = march(lambda x: 1 + 0 * x); print("plate: tau sqrt(x) =", round(r[1][-1], 4), "(exact 0.3321), delta* =", round(r[2][-1], 3), "(exact 1.721)")
assert sep is None and abs(r[1][-1] - 0.3321) < 2e-3
(r, sep) = march(lambda x: 1 - x, dx=5e-4); print("U = 1 - x: separation at", round(sep, 4), "(literature 0.120), Thwaites:", round(1 - 2.2**(-1 / 6), 4)); assert abs(sep - 0.12) < 0.003
''')
md(r"""
## 2. How far does suction move separation?

The same outer flow $U=1-x$, with constant suction $|v_w|=q\,V/\sqrt{Re}$.
""")
code(r'''
qs = [0, 0.5, 1, 1.5, 2]; place = []
for q in qs:
    r, s = march(lambda x: 1 - x, lambda x: -q + 0 * x, x1=0.95); place.append(s); plt.plot(r[0], r[1], label=f"q = {q}")
plt.ylim(0, 3); plt.xlabel("x / L"); plt.ylabel(r"wall shear"); plt.legend(); plt.show()
print("separation:", [round(float(s), 3) for s in place])
''')
md(r"""
## 3. The best place for a given amount

The outer speed is constant up to $0.3$ and then falls with the slope 0.5. The amount $\int|v_w|dx=0.2$ is fixed. A slot begins at $a$ and has the width $w$.
""")
code(r'''
def outer(x, g=0.5):
    d = np.asarray(x) - 0.3
    return 1 - g * np.where(d < -0.05, 0, np.where(d > 0.05, d, (d + 0.05)**2 / 0.2))


def slot(a, w, amount=0.2):
    return lambda x: -amount / w / 2 * (np.tanh((x - a) / 0.008) - np.tanh((x - a - w) / 0.008))


a = np.arange(0.05, 0.45, 0.025)
for w, col in ((0.1, BLUE), (0.2, ORANGE), (0.3, GRAY)):
    plt.plot(a, [march(outer, slot(s, w), dx=4e-3, N=100)[1] for s in a], "o-", ms=4, color=col, label=f"width {w}")
plt.axhline(march(outer, dx=4e-3, N=100)[1], color=RED, ls="--", label="no suction"); plt.xlabel("beginning of the slot, x / L"); plt.ylabel("separation, x / L"); plt.legend(); plt.show()
''')
md(r"""
The curves fall suddenly when the slot begins behind the old separation point. A designer who does not know this point exactly has to begin earlier and pay with some of the gain.

## 4. Vortex generators

Two vortices of opposite sign at the height $h$ and their images. We follow the fluid in the plane across the stream and compare how fast it comes down with the estimate of the notes, $w=\frac{2\Gamma}\pi\left(\frac1s-\frac s{s^2+16h^2}\right)$.
""")
code(r'''
def plane(y, z, G=1.0, s=2.5, core=0.1):
    v, w = 0.0, 0.0
    for yc, zc, g in ((-s / 2, 1, -G), (s / 2, 1, G), (-s / 2, -1, G), (s / 2, -1, -G)):
        r2 = (y - yc)**2 + (z - zc)**2 + core**2
        v = v - g * (z - zc) / (2 * np.pi * r2); w = w + g * (y - yc) / (2 * np.pi * r2)
    return v, w


y, z = np.meshgrid(np.linspace(-3.5, 3.5, 200), np.linspace(0, 3, 100)); v, w = plane(y, z)
plt.figure(figsize=(9, 4)); plt.contourf(y, z, w, 21, cmap="RdBu_r", vmin=-0.4, vmax=0.4); plt.colorbar(label="w h / Γ"); plt.streamplot(y, z, v, w, color="k", linewidth=0.7, density=1.1)
plt.xlabel("y / h"); plt.ylabel("z / h"); plt.show()
est = 2 / np.pi * (1 / 2.5 - 2.5 / (2.5**2 + 16)); print(f"downward speed in the middle: {-plane(0, 1)[1]:.4f}, estimate {est:.4f} (Γ/h)")
assert abs(-plane(0, 1, core=0)[1] - est) < 1e-12

# mixing of a turbulent profile u = z^(1/7): speed averaged over the pair after some distance
Y, Z = np.meshgrid(np.linspace(-2.5, 2.5, 81), np.linspace(0.01, 3, 120)); Yb, Zb = Y.copy(), Z.copy(); G, dt = 0.56, 0.05    # Γ/(V h) = 0.56
u0 = lambda z: np.clip(z / 2, 0, 1)**(1 / 7); mean = {0: u0(Z).mean(axis=1)}
for k in range(1, 401):                                                                                                 # backward in time: where did the fluid come from?
    v1, w1 = plane(Yb, Zb, G); v2, w2 = plane(Yb - dt / 2 * v1, Zb - dt / 2 * w1, G); Yb, Zb = Yb - dt * v2, np.maximum(Zb - dt * w2, 1e-4)
    if k in (200, 400): mean[k] = u0(Zb).mean(axis=1)
for (k, m), c in zip(mean.items(), (GRAY, BLUE, ORANGE)): plt.plot(m, Z[:, 0], color=c, label=f"{k * dt:.0f} h downstream")
plt.xlabel("mean speed / V"); plt.ylabel("z / h"); plt.legend(); plt.show()
''')
md(r"""
After about ten heights the fluid near the wall is faster, on average over the pair. This simple picture moves the fluid like a dye. It has no friction, and the vortices neither move nor decay.

## 5. Graduate: similar layers with suction

$$f'''+ff''+\beta(1-f'^2)=0,\qquad f(0)=s,\quad f'(0)=0,\quad f'(\infty)=1$$

We ask for zero wall shear, $f''(0)=0$, and let the solver find $\beta$ as an unknown parameter.
""")
code(r'''
def last(s, guess):
    e = np.linspace(0, 12, 400); y0 = np.array([s + e - np.tanh(e), np.tanh(e)**2, 2 * np.tanh(e) / np.cosh(e)**2])
    r = solve_bvp(lambda x, f, p: np.array([f[1], f[2], -f[0] * f[2] - p[0] * (1 - f[1]**2)]), lambda a, b, p: np.array([a[0] - s, a[1], a[2], b[1] - 1]), e, y0, p=[guess], tol=1e-6, max_nodes=20000)
    assert r.success; return r.p[0]


s = np.arange(0, 2.01, 0.25); beta, g = [], -0.2
for q in s: g = last(q, g); beta.append(g)
beta = np.array(beta); plt.plot(s, beta, "o-", color=ORANGE); plt.xlabel("suction s"); plt.ylabel(r"$\beta$ at zero wall shear"); plt.show()
print(dict(zip(s.tolist(), beta.round(4).tolist()))); assert abs(beta[0] + 0.1988) < 1e-3
need = brentq(lambda q: np.interp(q, s, beta) + 0.5, 0, 2); print("suction for m = -0.2:", round(need, 2))
''')
md(r"""
## 6. Exercises

1. In section 2 replace suction by blowing. For which $q$ does the layer separate at $x=0.1$?
2. Find the slot of section 3 (beginning and width) that moves separation the farthest, with `scipy.optimize`. How sensitive is the result to an error of 0.02 in the place?
3. In section 4 turn one vortex around so that both have the same sign. Do they still bring fast fluid down?
4. *Graduate.* Add the power of the pump. For the flow of section 3, plot separation over $C_Q$ and find where one more unit of suction brings the most.
5. *Graduate.* Show that for large $s$ the profile of section 5 tends to $1-e^{-s\eta}$, and find the first correction with $\beta$.
""")
