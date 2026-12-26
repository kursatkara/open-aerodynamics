md(r"""
# Physics-informed networks in PyTorch

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/physics-informed-networks.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/place-the-points.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. One coefficient by hand
2. A network, its exact derivatives, and the loss
3. A tiny loss and a wrong solution
4. Against finite differences
5. Damping from noisy angles
6. Graduate: the weight of the boundary conditions
7. Exercises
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
from torch import nn
from scipy.linalg import solve_banded
from scipy.optimize import least_squares
import matplotlib.pyplot as plt

torch.set_default_dtype(torch.float64)
torch.set_num_threads(1)
plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"


def exact(x, eps):
    """Solution of u' = eps u'', u(0) = 0, u(1) = 1."""
    return (np.exp((x - 1) / eps) - np.exp(-1 / eps)) / (1 - np.exp(-1 / eps))
''')
md(r"""
## 1. One coefficient by hand

**Intuition first.** We guess a form of the solution that satisfies both boundary values, $\hat u=x+a\,x(1-x)$, and choose $a$ so that the equation holds at one point:

$$r(0.5)=1+2\varepsilon a=0\quad\Rightarrow\quad a=-\frac{1}{2\varepsilon}$$

A physics-informed network does the same with more coefficients and more points.
""")
code(r'''
for eps in (1.0, 0.5, 0.05):
    a = -1 / (2 * eps)
    print(f"eps = {eps}: a = {a:6.2f}, trial u(0.5) = {0.5 + a / 4:7.3f}, exact {exact(0.5, eps):.3f}")
''')
md(r"""
## 2. A network, its exact derivatives, and the loss

`torch.autograd.grad` differentiates the output for the input. With `create_graph=True` the result can be differentiated again, first for $\hat u''$, then for the weights.

$$J=\frac1N\sum_k\left(\hat u'(x_k)-\varepsilon\,\hat u''(x_k)\right)^2+\lambda\left(\hat u(0)^2+(\hat u(1)-1)^2\right)$$
""")
code(r'''
def network(h=8, seed=0, wide=2.0):
    torch.manual_seed(seed)
    net = nn.Sequential(nn.Linear(1, h), nn.Tanh(), nn.Linear(h, 1))
    with torch.no_grad():
        net[0].weight.normal_(wide, wide / 2); net[0].bias.copy_(-net[0].weight.ravel() * (2 * torch.rand(h) - 1))
        net[2].weight.normal_(0, 1 / h); net[2].bias.zero_()
    return net


def derivatives(net, x):
    """u, u', u'' at the points x. The network sees s = 2x - 1, and the chain rule is automatic."""
    x = x.clone().requires_grad_(True)
    u = net(2 * x - 1)
    du = torch.autograd.grad(u.sum(), x, create_graph=True)[0]
    d2u = torch.autograd.grad(du.sum(), x, create_graph=True)[0]
    return u, du, d2u


def solve(eps, n=30, lam=100.0, seed=0, steps=3000, points=None):
    net = network(seed=seed)
    x = torch.linspace(0, 1, n + 1)[:, None] if points is None else torch.tensor(points)[:, None]
    ends, values = torch.tensor([[-1.0], [1.0]]), torch.tensor([[0.0], [1.0]])
    opt = torch.optim.LBFGS(net.parameters(), max_iter=steps, history_size=50, line_search_fn="strong_wolfe",
                            tolerance_grad=1e-12, tolerance_change=1e-15)

    def closure():
        opt.zero_grad()
        _, du, d2u = derivatives(net, x)
        J = ((du - eps * d2u)**2).mean() + lam * ((net(ends) - values)**2).sum()
        J.backward()
        return J

    opt.step(closure)
    return net, closure().item(), x.numpy().ravel()


fine = np.linspace(0, 1, 1001)
value = lambda net, x=fine: net(torch.tensor(2 * x - 1)[:, None]).detach().numpy().ravel()
error = lambda net, eps: np.sqrt(np.mean((value(net) - exact(fine, eps))**2))

net, J, pts = solve(0.1)
print(f"loss {J:.1e}, error {error(net, 0.1):.1e}")
plt.plot(fine, exact(fine, 0.1), "k", lw=2, label="exact"); plt.plot(fine, value(net), "--", color=ORANGE, lw=2.5, label="network")
plt.plot(pts, 0 * pts - 0.05, ".", color=BLUE, label="points for the equation"); plt.xlabel("$x$"); plt.legend(); plt.show()
assert error(net, 0.1) < 1e-2
''')
md(r"""
## 3. A tiny loss and a wrong solution

For $\varepsilon=0.01$ the layer is about $0.05$ thick. We compare 31 with 61 points, from five random starts, and look at the residual **between** the points. The optimizer (L-BFGS) differs from that of the notes, so the numbers differ too.
""")
code(r'''
eps = 0.01
runs = {n: [solve(eps, n=n, seed=s, steps=6000) for s in range(5)] for n in (30, 60)}
for n, R in runs.items():
    print(f"{n} intervals: loss " + ", ".join(f"{q[1]:.0e}" for q in R) + " | error " + ", ".join(f"{error(q[0], eps):.3f}" for q in R))

wrong = min(runs[30], key=lambda q: q[1]); right = min(runs[60], key=lambda q: error(q[0], eps))
x = torch.linspace(0, 1, 3001)[:, None]
fig, ax = plt.subplots(1, 2, figsize=(11, 3.8))
ax[0].plot(fine, exact(fine, eps), "k", label="exact"); ax[0].plot(fine, value(wrong[0]), color=RED, label="31 points"); ax[0].plot(fine, value(right[0]), "--", color=ORANGE, lw=2.5, label="61 points"); ax[0].legend()
_, du, d2u = derivatives(wrong[0], x); r = np.abs((du - eps * d2u).detach().numpy().ravel())
ax[1].semilogy(x.numpy().ravel(), np.maximum(r, 1e-8), color=GRAY); _, du, d2u = derivatives(wrong[0], torch.tensor(wrong[2])[:, None])
ax[1].semilogy(wrong[2], np.maximum(np.abs((du - eps * d2u).detach().numpy().ravel()), 1e-8), "o", color=BLUE, ms=4)
ax[1].set(title="residual with 31 points", xlabel="$x$"); plt.tight_layout(); plt.show()
print(f"largest residual anywhere: {r.max():.0f}")
assert error(wrong[0], eps) > 0.5
''')
md(r"""
The blue points are small, and the residual between two of them is huge. A check at new points finds the fault, without the exact solution. With 61 points most runs are right, but not all: two of our five still end with a large error. Always look at more than one run.

## 4. Against finite differences

Central differences turn the equation into a system with three entries per row.
""")
code(r'''
def differences(eps, N):
    h = 1 / N; lo, di, up = -0.5 / h - eps / h**2, 2 * eps / h**2, 0.5 / h - eps / h**2
    A = np.zeros((3, N - 1)); A[0, 1:], A[1], A[2, :-1] = up, di, lo
    b = np.zeros(N - 1); b[-1] = -up
    return np.r_[0, solve_banded((1, 1), A, b), 1]


t = time.perf_counter(); net, J, _ = solve(0.05); tn = time.perf_counter() - t; en = error(net, 0.05)
print(f"network: error {en:.1e}, {tn:.2f} s")
for N in (30, 100, 300, 1000):
    t = time.perf_counter(); u = differences(0.05, N); td = time.perf_counter() - t
    print(f"differences, {N:4d} intervals: error {np.sqrt(np.mean((u - exact(np.linspace(0, 1, N + 1), 0.05))**2)):.1e}, {1000 * td:.2f} ms")
''')
md(r"""
## 5. Damping from noisy angles

$$\ddot\theta+g\,\dot\theta+k\,\theta=0,\qquad g=2\zeta\omega,\quad k=\omega^2$$

The unknown $g$ and $k$ are trained together with the weights. For comparison we fit the known solution directly.
""")
code(r'''
zeta, omega = 0.04, 1.2
solution = lambda t, A, B, z, w: np.exp(-z * w * t) * (A * np.cos(w * np.sqrt(1 - z**2) * t) + B * np.sin(w * np.sqrt(1 - z**2) * t))


def identify(seed):
    rng = np.random.default_rng(seed); t = np.linspace(0, 20, 40); y = solution(t, 10, 0, zeta, omega) + 0.5 * rng.normal(size=40)
    net = network(12, seed, 4.0); q = nn.Parameter(torch.tensor([0.0, 1.0]))
    T, Y, C = torch.tensor(t / 20)[:, None], torch.tensor(y / 10)[:, None], torch.linspace(0, 1, 61)[:, None]
    opt = torch.optim.LBFGS([*net.parameters(), q], max_iter=6000, history_size=50, line_search_fn="strong_wolfe", tolerance_change=1e-14)

    def closure():
        opt.zero_grad(); u, du, d2u = derivatives(net, C)
        J = 100 * ((net(2 * T - 1) - Y)**2).mean() + 81 * ((d2u / 400 + q[0] * du / 20 + q[1] * u)**2).mean()
        J.backward(); return J

    opt.step(closure); g, k = q.detach().numpy()
    direct = least_squares(lambda p: solution(t, *p) - y, [10, 0, 0.03, 1.18]).x
    return t, y, net, g / 2 / np.sqrt(k), np.sqrt(k), direct


R = [identify(s) for s in range(5)]
print("network: zeta =", np.round([r[3] for r in R], 4)); print("direct:  zeta =", np.round([r[5][2] for r in R], 4))
t, y, net, *_ = R[0]; f = np.linspace(0, 20, 400)
plt.plot(t, y, "ko", ms=4, label="measured"); plt.plot(f, 10 * value(net, f / 20), color=ORANGE, lw=2, label="network"); plt.xlabel("time, s"); plt.ylabel("angle, degrees"); plt.legend(); plt.show()
''')
md(r"""
## 6. Graduate: the weight of the boundary conditions

We vary $\lambda$ and stop after the same number of steps.
""")
code(r'''
weights = 10.0**np.arange(-4, 7, 1)
E = [np.median([error(solve(0.05, lam=w, seed=s, steps=400)[0], 0.05) for s in range(3)]) for w in weights]
plt.loglog(weights, E, "o-", color=ORANGE); plt.xlabel(r"weight $\lambda$"); plt.ylabel("error after 400 steps"); plt.show()
''')
md(r"""
## 7. Exercises

1. Put 30 additional points into the last tenth of the length (`points=`), for $\varepsilon=0.01$. Is the solution right now? Why not?
2. After the training, find the point with the largest residual, add it to the points, and train again. How many rounds does the solution need?
3. Build the boundary values into the network: $\hat u=x+x(1-x)\,N(x)$. Remove $\lambda$ from the loss, and compare.
4. Replace L-BFGS by Adam with the step size 0.001. How many steps does the same error need?
5. *Graduate.* Add a cubic damping $c\,\dot\theta^3$ to the motion. Create data by integration, and find $c$ with a network and with a least-squares fit of the integrated motion. Compare errors and times.
6. *Graduate.* Solve the Blasius equation $2f'''+ff''=0$ with a network. Compare $f''(0)$ with $0.33206$.
""")
