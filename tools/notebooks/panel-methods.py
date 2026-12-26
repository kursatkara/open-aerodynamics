# Cells of notebooks/panel-methods.ipynb. md() and code() come from tools/make-notebook.py.
md(r"""
# A vortex panel method in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/panel-methods.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/panel-method.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

We write the panel method of the notes, from the velocity of a single panel to a lift curve, test it against an exact solution and a wind-tunnel test, and then differentiate through it to change an airfoil.

1. The velocity of one panel
2. The linear system
3. Tests: an exact solution, and convergence
4. Pressures against measurement
5. Gradients through the solver
6. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "matplotlib==@matplotlib@" "torch==@torch@"
import numpy as np
import matplotlib.pyplot as plt
import torch
from torch.nn.functional import pad

torch.set_default_dtype(torch.float64)
plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#b8232f", "#7d8894"
""")

md(r"""
## 1. The velocity of one panel

**Intuition first.** From a point $P$ a panel is seen under an angle $\beta$. The velocity along the panel is proportional to this angle, and the velocity normal to it to the logarithm of the ratio of the distances to its two ends.

Let $x$ be measured along the panel from its first node and $y$ normal to it, and let the strength vary linearly from $\gamma_1$ to $\gamma_2$ over the length $s$. With $L=\ln(r_1/r_2)$:

$$u=\frac1{2\pi}\left[\gamma_1\beta+(\gamma_2-\gamma_1)\,\frac{x\beta-yL}{s}\right],\qquad v=-\frac1{2\pi}\left[\gamma_1L+(\gamma_2-\gamma_1)\,\frac{xL-s+y\beta}{s}\right]$$

For $\gamma_1=\gamma_2$ these are the formulas of the notes. We test them against a sum over many small vortices before we use them.
""")
code(r'''
def one_panel(x, y, g1, g2, s=1.0):
    """Velocity (u, v) at (x, y) of a panel from (0, 0) to (s, 0), strength from g1 to g2, clockwise positive."""
    beta = np.arctan2(y, x - s) - np.arctan2(y, x)
    L = 0.5 * np.log((x**2 + y**2) / ((x - s)**2 + y**2))
    return (g1 * beta + (g2 - g1) * (x * beta - y * L) / s) / (2 * np.pi), -(g1 * L + (g2 - g1) * (x * L - s + y * beta) / s) / (2 * np.pi)


q = (np.arange(200_000) + 0.5) / 200_000                      # positions of small vortices on the panel
for x, y in [(0.3, 0.2), (1.5, -0.4), (20.0, 25.0)]:
    g, r2 = 1 + 0.5 * q, (x - q)**2 + y**2
    total = np.mean(g * y / r2) / (2 * np.pi), -np.mean(g * (x - q) / r2) / (2 * np.pi)
    print(f"({x:4.1f}, {y:4.1f})  formula {np.round(one_panel(x, y, 1, 1.5), 6)}   sum {np.round(total, 6)}")
    assert np.allclose(one_panel(x, y, 1, 1.5), total, atol=1e-6)
''')

md(r"""
## 2. The linear system

No flow through panel $i$ means $\sum_jA_{ij}\gamma_j=-\mathbf V_\infty\cdot\mathbf n_i$. The last row is the Kutta condition $\gamma_1+\gamma_{N+1}=0$. The angle of attack appears on the right-hand side only, so we solve once for the freestreams at $0^\circ$ and $90^\circ$ and add.

The code uses PyTorch, which reads like NumPy. Part 5 needs its derivatives.
""")
code(r'''
def naca4(m, p, t, n=160):
    """Outline of a NACA 4-digit airfoil: from the trailing edge along the lower side to the nose and back."""
    s = 2 * np.pi * torch.arange(n + 1) / n
    X = (1 + torch.cos(s)) / 2
    root = torch.abs(torch.cos(s / 2))                                # the square root of X
    zt = 5 * t * (0.2969 * root - 0.1260 * X - 0.3516 * X**2 + 0.2843 * X**3 - 0.1036 * X**4)
    zc = torch.where(X < p, m / p**2 * (2 * p * X - X**2), m / (1 - p)**2 * (1 - 2 * p + 2 * p * X - X**2))
    phi = torch.atan(torch.where(X < p, 2 * m / p**2 * (p - X), 2 * m / (1 - p)**2 * (p - X)))
    side = torch.where(torch.arange(n + 1) <= n // 2, -1.0, 1.0)
    return X - side * zt * torch.sin(phi), zc + side * zt * torch.cos(phi)


def solve(X, Z):
    """Strengths at the nodes for unit freestreams along x and along z, and what is needed afterwards."""
    dx, dz = X[1:] - X[:-1], Z[1:] - Z[:-1]
    s = torch.sqrt(dx**2 + dz**2)
    c, n = dx / s, dz / s                                             # cosine and sine of the direction of each panel
    xm, zm = (X[1:] + X[:-1]) / 2, (Z[1:] + Z[:-1]) / 2               # control points
    # control point i in the coordinates of panel j
    rx, rz = xm[:, None] - X[:-1], zm[:, None] - Z[:-1]
    x, y = rx * c + rz * n, rz * c - rx * n
    own = torch.eye(len(s), dtype=torch.bool)
    y = torch.where(own, 0.0, y)
    beta = torch.where(own, np.pi, torch.atan2(torch.where(own, 1.0, y * s), x**2 + y**2 - x * s))      # pi: just outside of the panel itself
    L = 0.5 * torch.log((x**2 + y**2) / ((x - s)**2 + y**2))
    k = 1 / (2 * np.pi)
    u2, v2 = k * (x * beta - y * L) / s, -k * (x * L - s + y * beta) / s              # from the second node of the panel
    u1, v1 = k * beta - u2, -k * L - v2                                               # from the first node
    gather = lambda first, second: pad(first, (0, 1)) + pad(second, (1, 0))           # panels -> nodes
    U = gather(u1 * c - v1 * n, u2 * c - v2 * n)
    W = gather(u1 * n + v1 * c, u2 * n + v2 * c)
    kutta = torch.zeros(1, len(s) + 1)
    kutta[0, 0] = kutta[0, -1] = 1.0
    A = torch.cat([W * c[:, None] - U * n[:, None], kutta])
    b = torch.stack([pad(n, (0, 1)), pad(-c, (0, 1))], dim=1)
    return {"G": torch.linalg.solve(A, b), "A": A, "c": c, "n": n, "s": s, "x": xm, "z": zm}


def flow(S, degrees):
    """C_p at the control points, c_l from the circulation and from the pressures, c_d and c_m,c/4."""
    a = torch.deg2rad(torch.as_tensor(degrees, dtype=torch.float64))
    ca, sa, c, n, s = torch.cos(a), torch.sin(a), S["c"], S["n"], S["s"]
    g = S["G"][:, 0] * ca + S["G"][:, 1] * sa
    cp = 1 - ((g[1:] + g[:-1]) / 2)**2          # |gamma| = V, equation (9) of the notes
    cn, cx = -torch.sum(cp * s * c), torch.sum(cp * s * n)
    return {"cp": cp, "x": S["x"], "g": g, "cl": torch.sum((g[1:] + g[:-1]) * s), "clp": cn * ca - cx * sa, "cd": cn * sa + cx * ca,
            "cm": torch.sum(cp * s * ((S["x"] - 0.25) * c + S["z"] * n))}


S = solve(*naca4(0.02, 0.4, 0.12))
f = flow(S, 4)
print("NACA 2412 at 4 degrees, 160 panels")
for k, name in [("cl", "c_l from Gamma"), ("clp", "c_l from pressures"), ("cd", "c_d (should be 0)"), ("cm", "c_m,c/4")]:
    print(f"  {name:20s}{f[k].item():8.4f}")
''')
md(r"""
These are the numbers of example 2 in the notes. Now the pressures, and three lift curves. Each curve needs a single solution.
""")
code(r"""
fig, (ax, ax2) = plt.subplots(1, 2, figsize=(12, 4))
half = len(f["x"]) // 2
ax.plot(f["x"][:half], f["cp"][:half], color=RED, label="lower side")
ax.plot(f["x"][half:], f["cp"][half:], color=BLUE, label="upper side")
ax.invert_yaxis()
ax.set(xlabel="x/c", ylabel="$C_p$", title="NACA 2412 at 4 degrees")
ax.legend()
deg = np.linspace(-6, 12, 40)
for m, c, name in [(0.0, GRAY, "0012"), (0.02, ORANGE, "2412"), (0.04, BLUE, "4412")]:
    S = solve(*naca4(m, 0.4, 0.12))
    ax2.plot(deg, [flow(S, d)["cl"].item() for d in deg], color=c, label="NACA " + name)
ax2.set(xlabel=r"$\alpha$ (degrees)", ylabel="$c_l$")
ax2.legend()
plt.show()
""")

md(r"""
## 3. Tests

**An exact solution.** A Joukowski airfoil ends in a cusp, where two rows of the matrix become nearly equal. The **Kármán–Trefftz** map avoids this. It gives the trailing edge a finite angle $\tau$:

$$z=k\,\frac{(\zeta+1)^k+(\zeta-1)^k}{(\zeta+1)^k-(\zeta-1)^k},\qquad k=2-\frac\tau\pi$$

For $k=2$ it is the map of Joukowski. Far away $z\approx\zeta$, so the lift of the circle carries over: $c_l=8\pi\frac ac\sin(\alpha+\beta)$ is exact, where the circle of radius $a$ around $-e+ih$ passes through $\zeta=1$ and $\sin\beta=h/a$. This tests the whole code at once.

**Convergence.** Halve the panels and watch the error fall.
""")
code(r'''
def karman_trefftz(e, h, tau, n):
    """Outline with n panels, and the exact c_l as a function of alpha in degrees."""
    a = np.hypot(1 + e, h)
    beta = np.arcsin(h / a)

    def z(s):
        q, k = complex(-e, h) + a * np.exp(1j * s), 2 - np.deg2rad(tau) / np.pi
        ratio = ((q - 1) / (q + 1))**k                                # the cut of this power lies inside the airfoil
        return k * (1 + ratio) / (1 - ratio)
    fine = z(np.linspace(0, 2 * np.pi, 20001)).real
    c = fine.max() - fine.min()
    w = z(-beta - 2 * np.pi * np.arange(n + 1) / n)
    return torch.tensor((w.real - fine.min()) / c), torch.tensor(w.imag / c), lambda d: 8 * np.pi * a / c * np.sin(np.deg2rad(d) + beta)


N = np.array([20, 40, 80, 160, 320])
err = {"cl": [], "clp": []}
print("   N   c_l (Gamma)   c_l (pressures)       c_d")
for n in N:
    X, Z, exact = karman_trefftz(0.08, 0.05, 12, n)
    r = flow(solve(X, Z), 6)
    for k in err:
        err[k].append(abs(r[k].item() - exact(6)))
    print(f"{n:4d}  {r['cl'].item():12.5f}  {r['clp'].item():16.5f}  {r['cd'].item():8.5f}")
print(f"exact {exact(6):12.5f}")
for k, name in [("cl", "from Gamma"), ("clp", "from pressures")]:
    print(f"observed order, {name}:", np.round(np.log2(np.array(err[k][:-1]) / err[k][1:]), 2))

fig, ax = plt.subplots()
ax.loglog(N, err["cl"], "o-", color=ORANGE, label=r"$c_l$ from $\Gamma$")
ax.loglog(N, err["clp"], "s--", color=BLUE, label="$c_l$ from the pressures")
ax.set(xlabel="number of panels", ylabel="error", title="Kármán–Trefftz airfoil at 6 degrees")
ax.legend()
plt.show()
assert err["cl"][-1] < 2e-3 * exact(6)
''')

md(r"""
## 4. Pressures against measurement

NACA 0012, upper surface, Reynolds number 2.88 million. Source: N. Gregory and C. L. O'Reilly, R&M 3726 (1970), as given by NASA's [Turbulence Modeling Resource](https://tmbwg.github.io/turbmodels/naca0012_val.html).
""")
code(r"""
measured = {
    0: [(0, 1), (0.00235, 0.848), (0.00496, 0.456), (0.0142, -0.044), (0.0209, -0.175), (0.0474, -0.373), (0.0779, -0.396), (0.0976, -0.419), (0.128, -0.419), (0.15, -0.411), (0.178, -0.403), (0.29, -0.367), (0.322, -0.347), (0.388, -0.308), (0.449, -0.268), (0.514, -0.229), (0.58, -0.19), (0.639, -0.159), (0.704, -0.115), (0.768, -0.065), (0.835, -0.026), (0.896, 0.035), (0.96, 0.098), (1, 0.174)],
    10: [(0, -3.664), (0.00218, -5.044), (0.00873, -5.241), (0.0131, -4.671), (0.0175, -4.321), (0.048, -2.743), (0.0742, -2.261), (0.0983, -1.954), (0.124, -1.735), (0.146, -1.559), (0.177, -1.361), (0.288, -1.008), (0.321, -0.942), (0.384, -0.787), (0.448, -0.654), (0.515, -0.543), (0.576, -0.433), (0.638, -0.344), (0.701, -0.255), (0.766, -0.166), (0.832, -0.099), (0.893, -0.01), (0.959, 0.079), (1, 0.124)],
    15: [(0, -8.651), (0.00243, -10.179), (0.0045, -9.72), (0.00871, -9.043), (0.013, -8.672), (0.0168, -6.161), (0.0467, -3.998), (0.077, -3.167), (0.0965, -2.686), (0.146, -2.05), (0.175, -1.831), (0.287, -1.236), (0.318, -1.126), (0.381, -0.927), (0.444, -0.727), (0.509, -0.593), (0.576, -0.46), (0.635, -0.348), (0.698, -0.236), (0.761, -0.168), (0.829, -0.099), (0.894, -0.053), (0.955, -0.05), (1, -0.004)]}
S = solve(*naca4(0.0, 0.4, 0.12, 240))
fig, axes = plt.subplots(1, 3, figsize=(14, 4))
for ax, (a, data) in zip(axes, measured.items()):
    r = flow(S, a)
    ax.plot(r["x"][120:], r["cp"][120:], color=BLUE, label="panel method")
    ax.plot(*np.array(data).T, "o", ms=5, mfc="white", color="black", label="measured")
    ax.invert_yaxis()
    ax.set(xlabel="x/c", title=rf"$\alpha$ = {a}°")
axes[0].set_ylabel("$C_p$")
axes[0].legend()
plt.show()
""")

md(r"""
## 5. Gradients through the solver

`torch.linalg.solve` can be differentiated. For $\mathbf A\boldsymbol\gamma=\mathbf b$ the backward pass solves one system with $\mathbf A^T$, which is the **adjoint method** of the notes. One backward pass gives the derivatives of the lift with respect to *every* parameter of the shape.
""")
code(r"""
def lift(shape):
    return flow(solve(*naca4(*shape)), 4)["cl"]


shape = torch.tensor([0.02, 0.41, 0.12], requires_grad=True)          # m, p, t
lift(shape).backward()
fd = []
for k in range(3):
    d = torch.zeros(3)
    d[k] = 1e-6
    fd.append(((lift(shape + d) - lift(shape - d)) / 2e-6).item())
print("dc_l / d(m, p, t), one backward pass  :", np.round(shape.grad.numpy(), 4))
print("dc_l / d(m, p, t), central differences:", np.round(fd, 4))
assert np.allclose(shape.grad.numpy(), fd, rtol=1e-4)
""")
md(r"""
**A small design problem.** The NACA 2412 reaches $c_l=0.6$ at $\alpha=2.8^\circ$. Which airfoil of this family, and at which angle, carries the same lift with the smallest suction peak? A low peak delays separation and raises the critical Mach number. The thickness is kept at 12%; the camber, its position and the angle of attack may change.

**Guess first:** more camber or more angle of attack?

The largest value of $-C_p$ is not a smooth function of the shape, so we replace it by a soft maximum. The condition on the lift enters as a penalty.
""")
code(r"""
free = torch.tensor([0.02, 0.4, 0.28], requires_grad=True)             # m, p, alpha / 10 degrees
optimizer = torch.optim.Adam([free], lr=0.005)
history = []
for step in range(300):
    m, p, a = free[0].clamp(0.0, 0.08), free[1].clamp(0.2, 0.7), 10 * free[2]
    r = flow(solve(*naca4(m, p, 0.12, 120)), a)
    peak = torch.logsumexp(-20 * r["cp"], 0) / 20
    loss = peak + 200 * (r["cl"] - 0.6)**2
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()
    history.append((loss.item(), r["cl"].item(), -r["cp"].min().item()))
print(f"start: c_l = {history[0][1]:.3f}, lowest C_p = {-history[0][2]:.3f}")
print(f"end  : c_l = {history[-1][1]:.3f}, lowest C_p = {-history[-1][2]:.3f}, m = {m.item():.4f}, p = {p.item():.3f}, alpha = {a.item():.2f} degrees")

fig, (ax, ax2) = plt.subplots(1, 2, figsize=(12, 4))
with torch.no_grad():
    for (mm, pp, aa), c, name in [((0.02, 0.4, 2.8), GRAY, "NACA 2412"), ((m, p, a), ORANGE, "result")]:
        X, Z = naca4(mm, pp, 0.12, 120)
        r = flow(solve(X, Z), aa)
        ax.plot(r["x"], r["cp"], color=c, label=f"{name}, $c_l$ = {r['cl'].item():.2f}")
        ax2.plot(X, Z, color=c)
ax.invert_yaxis()
ax.set(xlabel="x/c", ylabel="$C_p$")
ax.legend()
ax2.set(aspect="equal", xlabel="x/c")
plt.show()
assert abs(history[-1][1] - 0.6) < 0.02
""")
md(r"""
The suction is now flat and part of the load has moved to the rear. The price is a steep rise of the pressure over the last third of the chord, and a larger nose-down moment.

Do not trust such a result too soon. The optimizer knows nothing about the boundary layer, and it uses every weakness of the model. The next two sections add what is missing.
""")

md(r"""
## 6. Exercises

**1. Uniform panels.** Place the nodes at equal steps of $x$ instead of the cosine rule. How do the errors in part 3 change, and where along the chord do they arise?

**2. The Kutta condition.** Replace the last row by $\sum_j\frac12(\gamma_j+\gamma_{j+1})s_j=\Gamma$ with a $\Gamma$ of your choice. Plot $C_p$ near the trailing edge for 0.9, 1.0 and 1.1 times the right value.

**3. Thin airfoils.** Print `torch.linalg.cond(S["A"])` for $t=0.12,\ 0.04,\ 0.01$ and $0.002$. Which rows become nearly equal?

**4. Graduate: ground effect.** Add the image of the airfoil below a flat ground at the distance $h$. Compare the lift for $h/c$ from 0.3 to 3 with the estimate of problem 7 in the notes.

**5. Graduate: an inverse design.** Take the pressure distribution of a NACA 4412 at 2° as the target. Describe the outline of an unknown airfoil by 8 to 12 shape functions added to a NACA 0012, and recover it by gradient descent. When is the answer not unique?
""")
code(r"""
# Your work
""")
