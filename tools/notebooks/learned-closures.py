md(r"""
# Learned turbulence closures in PyTorch

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/learned-closures.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/train-the-closure.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The channel, and a reference closure
2. A small error in the stress, or in the viscosity
3. Two networks with different inputs
4. Field inversion: a correction from velocities
5. A closure that turns with the axes
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. A CPU is enough.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "torch==@torch@" "matplotlib==@matplotlib@"
import numpy as np
import torch
from torch import nn
from scipy.optimize import least_squares
import matplotlib.pyplot as plt

torch.set_default_dtype(torch.float64); torch.set_num_threads(1)
plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
''')
md(r"""
## 1. The channel, and a reference closure

In wall units, with the wall distance $y^+$ and the half height $Re_\tau$:

$$\left(1+\nu_t^+\right)\frac{dU^+}{dy^+}=1-\frac{y^+}{Re_\tau}$$

The reference is the eddy viscosity of Cess (1958), with the constants of Reynolds and Tiederman (1967).
""")
code(r'''
def cess(y, Re):
    e = 1 - y / Re
    return 0.5 * np.sqrt(1 + (0.426 * Re / 3 * (1 - e**2) * (1 + 2 * e**2) * (1 - np.exp(-y / 25.4)))**2) - 0.5


def grid(Re, n=800):
    return Re * np.linspace(0, 1, n + 1)**3


def integrate(y, slope):
    """Midpoint rule: slope is a function of y."""
    return np.r_[0, np.cumsum(np.diff(y) * slope((y[1:] + y[:-1]) / 2))]


def flow(Re, viscosity):
    y = grid(Re); return y, integrate(y, lambda s: (1 - s / Re) / (1 + np.maximum(0, viscosity(s, Re))))


def error(y, U, V):
    return np.sqrt(np.trapezoid((U - V)**2, y) / y[-1]) / (np.trapezoid(V, y) / y[-1])


for Re in (180, 1000, 5200):
    y, U = flow(Re, cess); plt.semilogx(y[1:], U[1:], label=f"$Re_\\tau={Re}$, center {U[-1]:.1f}")
plt.xlim(1); plt.xlabel("$y^+$"); plt.ylabel("$U^+$"); plt.legend(); plt.show()
''')
md(r"""
## 2. A small error in the stress, or in the viscosity

The same relative error of 0.4% goes into the Reynolds stress, or into the eddy viscosity. By hand: the first gives about $0.004\,Re_\tau/2$ at the center.
""")
code(r'''
table = []
for Re in (180, 550, 1000, 2000, 5200, 10000):
    y, U = flow(Re, cess)
    stress = lambda s: cess(s, Re) * (1 - s / Re) / (1 + cess(s, Re))
    A = integrate(y, lambda s: 1 - s / Re - 0.996 * stress(s)); _, B = flow(Re, lambda s, R: 0.996 * cess(s, R))
    table.append((Re, 100 * error(y, A, U), 100 * error(y, B, U))); print(f"Re = {Re:5d}: stress {table[-1][1]:5.1f}%, viscosity {table[-1][2]:.2f}%, center off by {A[-1] - U[-1]:.2f} (estimate {0.002 * Re:.2f})")
t = np.array(table).T; plt.loglog(t[0], t[1], "o-", color=RED, label="error in the stress"); plt.loglog(t[0], t[2], "o-", color=BLUE, label="error in the viscosity")
plt.xlabel(r"$Re_\tau$"); plt.ylabel("error in velocity, %"); plt.legend(); plt.show()
''')
md(r"""
## 3. Two networks with different inputs

Both have five hidden units and see the same data. The first maps $(y/h,\ \ln Re_\tau)$ to $\ln(1+\nu_t^+)$. The second maps $(\ln y^+,\ y/h)$ to the rest of a known law. We also draw the old mixing length with van Driest's damping, which needs no training. A learned model has to beat it.

$$\hat\nu_t^+=\kappa y^+\left(1-\tfrac yh\right)N\left(\ln y^+,\tfrac yh\right)$$
""")
code(r'''
KAPPA = 0.41
raw = dict(x=lambda y, Re: np.c_[2 * y / Re - 1, (np.log(Re) - 6) / 0.6 + 0 * y], out=lambda n, y, Re: np.log(1 + n), back=lambda z, y, Re: np.exp(np.minimum(z, 12)) - 1)
scaled = dict(x=lambda y, Re: np.c_[(np.log(np.maximum(y, 0.5)) - 3) / 2, 2 * y / Re - 1], out=lambda n, y, Re: n / (KAPPA * y * (1 - y / Re)), back=lambda z, y, Re: z * KAPPA * y * (1 - y / Re))


def learn(kind, numbers, seed=0, h=5, steps=3000):
    X, Y = [], []
    for Re in numbers:
        y = np.geomspace(0.6, 0.97 * Re, 30); X.append(kind["x"](y, Re)); Y.append(kind["out"](cess(y, Re), y, Re))
    X, Y = torch.tensor(np.vstack(X)), torch.tensor(np.hstack(Y))[:, None]; torch.manual_seed(seed)
    net = nn.Sequential(nn.Linear(2, h), nn.Tanh(), nn.Linear(h, 1))
    opt = torch.optim.LBFGS(net.parameters(), max_iter=steps, history_size=50, line_search_fn="strong_wolfe", tolerance_change=1e-14)

    def closure():
        opt.zero_grad(); loss = ((net(X) - Y)**2).mean() + 1e-7 * sum((p**2).sum() for p in net.parameters()); loss.backward(); return loss

    opt.step(closure)
    return lambda y, Re: np.where(y < 0.5, 0, kind["back"](net(torch.tensor(kind["x"](y, Re))).detach().numpy().ravel(), y, Re))


tests = (180, 300, 550, 1000, 2000, 5200, 10000); E = {}
mixing = lambda y, Re: (np.sqrt(1 + 4 * (np.minimum(KAPPA * y, 0.09 * Re) * (1 - np.exp(-y / 26)))**2 * np.maximum(1 - y / Re, 0)) - 1) / 2      # no training
plain = [100 * error(*flow(Re, mixing), flow(Re, cess)[1]) for Re in tests]; plt.loglog(tests, plain, "--", color=GRAY, label="mixing length, no training"); print(f"mixing length: error at 5200 {plain[5]:.1f}%")
for name, kind, c in (("y/h and Re", raw, RED), ("wall units, scaled", scaled, BLUE)):
    E[name] = []
    for seed in range(4):
        nut = learn(kind, (180, 395, 590), seed); e = [100 * error(*flow(Re, nut), flow(Re, cess)[1]) for Re in tests]
        E[name].append(e); plt.loglog(tests, e, "o-", color=c, alpha=0.6, label=name if seed == 0 else None)
    print(f"{name:20s} error at 5200, four starts: " + ", ".join(f"{e[5]:.1f}%" for e in E[name]))
plt.axvspan(180, 590, color=GRAY, alpha=0.15); plt.xlabel(r"$Re_\tau$ (gray: training)"); plt.ylabel("error in velocity, %"); plt.legend(); plt.show()
assert np.median([e[5] for e in E["y/h and Re"]]) > 5 * np.median([e[5] for e in E["wall units, scaled"]])
''')
md(r"""
The random starts and the optimizer differ from those of the notes, so the numbers do too. The difference between the two kinds of inputs remains.

## 4. Field inversion: a correction from velocities

Twelve velocities of a direct simulation at $Re_\tau=180$ (our own, on a moderate grid), and a mixing-length model whose eddy viscosity is multiplied by an unknown factor $\beta(y)$.
""")
code(r'''
yd = np.array([4.261, 8.202, 13.31, 19.89, 28.26, 38.79, 51.82, 67.63, 86.35, 107.9, 131.9, 157.8])
Ud = np.array([4.141, 7.36, 10.18, 12.2, 13.55, 14.5, 15.25, 15.95, 16.61, 17.2, 17.69, 18.02])


def mixing(y, Re):
    l = np.minimum(KAPPA * y, 0.09 * Re) * (1 - np.exp(-y / 26))
    return 0.5 * (np.sqrt(1 + 4 * l**2 * (1 - y / Re)) - 1)


centers = np.linspace(np.log(5), np.log(180), 8); width = centers[1] - centers[0]
beta = lambda c, y: 1 + np.exp(-((np.log(np.maximum(y, 1))[:, None] - centers) / width)**2) @ c
velocity = lambda c: flow(180, lambda y, Re: mixing(y, Re) * beta(c, y))


def invert(lam):
    residual = lambda c: np.r_[np.interp(yd, *velocity(c)) - Ud, np.sqrt(lam) * c]
    return least_squares(residual, np.zeros(8)).x


y = np.linspace(5, 178, 200); fig, ax = plt.subplots(1, 2, figsize=(11, 3.8))
ax[0].plot(*velocity(np.zeros(8)), "--", color=GRAY, label="mixing length"); ax[0].plot(yd, Ud, "ko", ms=5, label="simulation")
for lam, c in ((1e-2, ORANGE), (1e-6, BLUE)):
    p = invert(lam); ax[1].plot(y, beta(p, y), color=c, label=f"$\\lambda$ = {lam:g}")
    if lam == 1e-2: ax[0].plot(*velocity(p), color=ORANGE, label="corrected")
ax[0].legend(); ax[0].set(xlabel="$y^+$", ylabel="$U^+$"); ax[1].legend(); ax[1].set(xlabel="$y^+$", ylabel=r"$\beta$"); plt.tight_layout(); plt.show()
p = invert(1e-2)
for Re in (550, 1000, 2000):
    ref = flow(Re, cess)[1]
    print(f"Re = {Re}: simple model {100 * error(*flow(Re, mixing), ref):.1f}%, with beta(y/h) from 180: {100 * error(*flow(Re, lambda s, R: mixing(s, R) * beta(p, 180 * s / R)), ref):.1f}%")
''')
md(r"""
Near the center both values of $\lambda$ fit the velocities and give different $\beta$: the data cannot decide there. And the correction found at 180 makes the model worse at higher Reynolds numbers.

## 5. A closure that turns with the axes

$$\mathbf b=g_1\mathbf S+g_2(\mathbf S\boldsymbol\Omega-\boldsymbol\Omega\mathbf S)$$

If $g_1$ and $g_2$ depend only on invariants, any network for them gives an exact symmetry. A network from components to components does not have it.
""")
code(r'''
torch.manual_seed(0)
coefficients = nn.Sequential(nn.Linear(2, 8), nn.Tanh(), nn.Linear(8, 2)); plain = nn.Sequential(nn.Linear(18, 8), nn.Tanh(), nn.Linear(8, 9))


def tensor_basis(S, W):
    invariants = torch.stack([torch.trace(S @ S), torch.trace(W @ W)]); g = coefficients(invariants)
    return g[0] * S + g[1] * (S @ W - W @ S)


components = lambda S, W: plain(torch.cat([S.ravel(), W.ravel()])).reshape(3, 3)
G = torch.randn(3, 3); G = G - torch.trace(G) / 3 * torch.eye(3); S, W = (G + G.T) / 2, (G - G.T) / 2
Q = torch.linalg.qr(torch.randn(3, 3))[0]
for name, b in (("tensor basis", tensor_basis), ("components", components)):
    d = b(Q @ S @ Q.T, Q @ W @ Q.T) - Q @ b(S, W) @ Q.T; print(f"{name}: change after turning the axes {d.abs().max().item():.1e}")
''')
md(r"""
## 6. Exercises

1. Train both networks at $Re_\tau=180$ only. Why does the second one fail now too?
2. Add noise of 1% to the training viscosities. Which network suffers more, inside and outside the data?
3. Let the second network learn $N$ as $1+\text{something}$ with a penalty on the something. Does the worst random start improve?
4. In part 4, use only the velocities with $y^+<50$. What does the inversion say about the outer part?
5. *Graduate.* Find $\beta$ at $Re_\tau=550$ and 1000 from velocities of the reference, and learn $\beta$ as a function of $\ln y^+$ and $y/h$ from all three. Test at 5200.
6. *Graduate.* Train the network **through** the flow solution: write `integrate` in PyTorch, and minimize the error in velocity instead of the error in viscosity.
""")
