md(r"""
# Differentiable solvers in PyTorch

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/differentiable-solvers.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/design-by-gradient.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. A camber line from its loading: adjoint by hand and by autograd
2. What does the gradient cost?
3. Backward through time: Burgers' equation
4. Find the initial flow from the final one
5. The Lorenz system: a correct and useless derivative
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. A CPU is enough.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "torch==@torch@" "matplotlib==@matplotlib@"
import time
import numpy as np
import torch
from scipy.optimize import minimize
import matplotlib.pyplot as plt

torch.set_default_dtype(torch.float64); torch.set_num_threads(1)
plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
''')
md(r"""
## 1. A camber line from its loading

$N$ vortices at a quarter and control points at three quarters of $N$ equal pieces:

$$\sum_j\frac{\gamma_j}{2\pi(x_i-x_j)}=\alpha-z'(x_i),\qquad z=\sum_k\frac{p_k}{k}\sin k\pi x,\qquad J=\frac1{2N}\sum_j\left(2N\gamma_j-\Delta c_p^{\text{goal}}\right)^2$$

By hand: solve $\mathbf A^{\mathsf T}\boldsymbol\lambda=\partial J/\partial\boldsymbol\gamma$, then $dJ/d\boldsymbol p=\mathbf B^{\mathsf T}\boldsymbol\lambda$ with $\boldsymbol b=\mathbf B\boldsymbol p$.
""")
code(r'''
N, n, goal = 40, 12, 0.5
xv, xc = (torch.arange(N) + 0.25) / N, (torch.arange(N) + 0.75) / N
A = 1 / (2 * torch.pi * (xc[:, None] - xv[None, :])); k = torch.arange(1, n + 1)
B = torch.cat([torch.ones(N, 1), -torch.pi * torch.cos(k * torch.pi * xc[:, None])], 1)


def J(p):
    return ((2 * N * torch.linalg.solve(A, B @ p) - goal)**2).sum() / (2 * N)


p = torch.randn(n + 1, requires_grad=True); torch.manual_seed(0)
auto, = torch.autograd.grad(J(p), p)                                         # automatic differentiation
g = torch.linalg.solve(A, B @ p.detach()); lam = torch.linalg.solve(A.T, 2 * (2 * N * g - goal))
print("largest difference between autograd and the adjoint by hand:", (auto - B.T @ lam).abs().max().item())

f = lambda q: J(torch.tensor(q)).item()
def df(q):
    t = torch.tensor(q, requires_grad=True); return torch.autograd.grad(J(t), t)[0].numpy()
s = minimize(f, np.zeros(n + 1), jac=df, method="BFGS", options=dict(gtol=1e-10)); q = torch.tensor(s.x)

x = torch.linspace(1e-6, 1 - 1e-6, 200); z = (q[1:] / k * torch.sin(k * torch.pi * x[:, None])).sum(1)
exact = -goal / (4 * torch.pi) * ((1 - x) * torch.log(1 - x) + x * torch.log(x))
fig, ax = plt.subplots(1, 2, figsize=(11, 3.6)); ax[0].plot(x, exact, "k", lw=4, label="exact"); ax[0].plot(x, z, color=ORANGE, label="descent"); ax[0].set(xlabel="x/c", ylabel="z/c"); ax[0].legend()
ax[1].axhline(goal, color="k", lw=4); ax[1].plot(xv, 2 * N * torch.linalg.solve(A, B @ q), color=ORANGE); ax[1].set(xlabel="x/c", ylabel=r"$\Delta c_p$", ylim=(-0.2, 1.2)); plt.tight_layout(); plt.show()
print(f"J = {s.fun:.2e}, angle of attack {np.degrees(s.x[0]):.2f} degrees")
''')
md(r"""
## 2. What does the gradient cost?

We time one gradient with the adjoint and with differences for a growing number of parameters.
""")
code(r'''
def problem(n, N=200):
    xv, xc = (torch.arange(N) + 0.25) / N, (torch.arange(N) + 0.75) / N
    A = 1 / (2 * torch.pi * (xc[:, None] - xv[None, :])); k = torch.arange(1, n + 1)
    B = torch.cat([torch.ones(N, 1), -torch.pi * torch.cos(k * torch.pi * xc[:, None])], 1)
    return lambda p: ((2 * N * torch.linalg.solve(A, B @ p) - goal)**2).sum() / (2 * N)


ns, ta, td = [5, 10, 20, 40, 80, 160], [], []
for m in ns:
    F = problem(m); p = torch.zeros(m + 1, requires_grad=True); F(p)
    t = time.perf_counter(); [torch.autograd.grad(F(p), p) for _ in range(5)]; ta.append((time.perf_counter() - t) / 5)
    t = time.perf_counter(); J0 = F(p.detach()); [(F(p.detach() + 1e-6 * e) - J0) / 1e-6 for e in torch.eye(m + 1)]; td.append(time.perf_counter() - t)
plt.loglog(ns, td, "o-", color=RED, label="differences"); plt.loglog(ns, ta, "o-", color=BLUE, label="adjoint"); plt.xlabel("number of parameters"); plt.ylabel("time for one gradient, s"); plt.legend(); plt.show()
''')
md(r"""
## 3. Backward through time

Burgers' equation, $u_t+(u^2/2)_x=\nu u_{xx}$, on a periodic length. $J=\frac12\int u^2dx$ at the end. We compare autograd with differences and with the complex step, in one direction $\boldsymbol w$.
""")
code(r'''
M, steps, nu, T = 64, 300, 0.02, 0.3
dx, dt = 1 / M, T / steps; xs = torch.arange(M) * dx


def march(u):
    for _ in range(steps):
        r, l = torch.roll(u, -1), torch.roll(u, 1); u = u - dt / (4 * dx) * (r**2 - l**2) + nu * dt / dx**2 * (r - 2 * u + l)
    return u


energy = lambda u: (march(u)**2).sum() * dx / 2
u0 = torch.sin(2 * torch.pi * xs); w = torch.cos(2 * torch.pi * xs) + torch.sin(2 * torch.pi * xs)
u = u0.clone().requires_grad_(); g, = torch.autograd.grad(energy(u), u); slope = (g @ w).item()
hs = 10.0**np.arange(-15, 0); e1 = [abs((energy(u0 + h * w) - energy(u0)).item() / h / slope - 1) for h in hs]
e2 = [abs((energy(u0 + h * w) - energy(u0 - h * w)).item() / 2 / h / slope - 1) for h in hs]
ec = [abs(energy(torch.complex(u0, h * w)).imag.item() / h / slope - 1) for h in hs]
for e, c, l in ((e1, RED, "one-sided"), (e2, BLUE, "central"), (ec, ORANGE, "complex step")):
    plt.loglog(hs, np.maximum(e, 1e-16), "o-", color=c, label=l)
plt.xlabel("step h"); plt.ylabel("error of the derivative"); plt.legend(); plt.show()
assert min(ec) < 1e-13
''')
md(r"""
## 4. Find the initial flow from the final one

The final state of some unknown start is given at all points. We look for the start: 64 unknowns, one backward sweep per gradient.
""")
code(r'''
truth = 0.6 * torch.sin(2 * torch.pi * xs) + 0.4 * torch.cos(6 * torch.pi * xs); end = march(truth)
history = []


def misfit(v):
    t = torch.tensor(v, requires_grad=True); L = ((march(t) - end)**2).sum() * dx / 2
    gr, = torch.autograd.grad(L, t); history.append(L.item()); return L.item(), gr.numpy()


s = minimize(misfit, np.zeros(M), jac=True, method="L-BFGS-B", options=dict(maxiter=60, ftol=1e-16, gtol=1e-12))
plt.plot(xs, end, color=GRAY, label="end (given)"); plt.plot(xs, truth, "k", lw=4, label="true start"); plt.plot(xs, s.x, color=ORANGE, label="found start"); plt.legend(); plt.xlabel("x"); plt.show()
print(f"{len(history)} gradients, misfit {history[0]:.1e} -> {s.fun:.1e}, largest error of the start {np.abs(s.x - truth.numpy()).max():.2f}")
''')
md(r"""
The misfit at the end becomes tiny. The start is found less well: viscosity has erased its short waves, and the end says little about them.

## 5. The Lorenz system: a correct and useless derivative
""")
code(r'''
def average(r, T, s, h=0.01):
    f = lambda s: torch.stack([10 * (s[1] - s[0]), s[0] * (r - s[2]) - s[1], s[0] * s[1] - 8 / 3 * s[2]]); I = 0
    for _ in range(round(T / h)):
        a = f(s); b = f(s + h / 2 * a); c = f(s + h / 2 * b); d = f(s + h * c); s = s + h / 6 * (a + 2 * b + 2 * c + d); I = I + s[2] * h
    return I / T


Ts, size = (1, 2, 5, 10, 15, 20, 25), []
starts = [torch.tensor([1.0, 2.0, 20.0]), torch.tensor([-3.0, -2.0, 25.0]), torch.tensor([5.0, 8.0, 18.0])]
for T_ in Ts:
    G = []
    for s0 in starts:
        r = torch.tensor(28.0, requires_grad=True); G.append(abs(torch.autograd.grad(average(r, T_, s0), r)[0].item()))
    size.append(np.median(G))


def long_mean(r, T=1000, h=0.01, m=32):
    """Average of z over the time T after a start of 10 time units, for m paths at once, in NumPy."""
    s = np.random.default_rng(0).normal([0, 0, 25], 5, (m, 3)).T; I = 0; n = round(T / h)
    f = lambda s: np.array([10 * (s[1] - s[0]), s[0] * (r - s[2]) - s[1], s[0] * s[1] - 8 / 3 * s[2]])
    for i in range(n + 1000):
        a = f(s); b = f(s + h / 2 * a); c = f(s + h / 2 * b); d = f(s + h * c); s = s + h / 6 * (a + 2 * b + 2 * c + d)
        if i >= 1000: I += s[2].mean()
    return I / n


R = np.array([26, 28, 30, 32]); m = np.array([long_mean(r) for r in R]); true = np.polyfit(R, m, 1)[0]
fig, ax = plt.subplots(1, 2, figsize=(11, 3.6)); ax[0].plot(R, m, "ko-"); ax[0].set(xlabel="r", ylabel="average of z")
ax[1].semilogy(Ts, size, "o-", color=RED, label="derivative along the path"); ax[1].axhline(true, color="k", label=f"slope of the long average, {true:.2f}"); ax[1].set(xlabel="T"); ax[1].legend(); plt.tight_layout(); plt.show()
''')
md(r"""
## 6. Exercises

1. In part 1, remove the factor $1/k$ from the shape functions. How many gradients does the descent need now?
2. Add a second goal to part 1: the largest camber must stay below 2%. How does the loading change?
3. In part 4, give only every fourth point of the end state. Add a term $\lambda\|\partial u_0/\partial x\|^2$. Which $\lambda$ is best?
4. Write the backward sweep of part 3 by hand, and compare with autograd. Then store only every tenth state and compute the others again.
5. *Graduate.* In part 5, cut the gradient after a window of 1 time unit and average over many windows. How large is the bias?
6. *Graduate.* Replace the viscosity in part 3 by a small network $\nu(\partial u/\partial x)$, and train it through the solver on data from another viscosity law.
""")
