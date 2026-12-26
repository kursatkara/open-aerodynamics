md(r"""
# Neural operators in PyTorch

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/neural-operators.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/leave-the-training-set.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The solver that makes the data
2. A Fourier layer that is exact for diffusion
3. A Fourier neural operator for Burgers' equation
4. Outside of the training data
5. A symmetry in place of data
6. Fixed shapes: the limit of a DeepONet
7. Attention in ten lines
8. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. The training takes about one minute on a CPU.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "torch==@torch@" "matplotlib==@matplotlib@"
import time
import numpy as np
import torch
from torch import nn
import matplotlib.pyplot as plt

torch.set_num_threads(2)
plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
NU, T, M = 0.005, 0.25, 256
''')
md(r"""
## 1. The solver that makes the data

$$\frac{\partial u}{\partial t}+u\frac{\partial u}{\partial x}=\nu\frac{\partial^2u}{\partial x^2},\qquad 0\le x<1\text{ periodic}$$

Derivatives by Fourier series, time steps by a fourth-order Runge–Kutta method in which diffusion is exact.
""")
code(r'''
def initial(n, rng, waves=4, size=0.5):
    """Random sums of sines and cosines. The root mean square of each function is size."""
    a = rng.normal(size=(n, waves, 2)); a *= size / np.sqrt((a**2).sum((1, 2), keepdims=True) / 2)
    phase = 2 * np.pi * np.outer(np.arange(1, waves + 1), np.arange(M) / M)
    return a[:, :, 0] @ np.cos(phase) + a[:, :, 1] @ np.sin(phase)


def solve(u, nu=NU, t=T, dt=0.001):
    N = u.shape[1]; k = 2j * np.pi * np.fft.rfftfreq(N, 1 / N)
    E, H, keep = np.exp(nu * k**2 * dt), np.exp(nu * k**2 * dt / 2), np.abs(k) < 2 * np.pi * N / 3
    f = lambda v: -0.5 * dt * k * keep * np.fft.rfft(np.fft.irfft(v, N)**2)
    v = np.fft.rfft(u)
    for _ in range(round(t / dt)):
        a = f(v); b = f(H * (v + a / 2)); c = f(H * v + b / 2); d = f(E * v + H * c)
        v = E * v + (E * a + 2 * H * (b + c) + d) / 6
    return np.fft.irfft(v, N)


error = lambda p, y: np.mean(np.linalg.norm(p - y, axis=1) / np.linalg.norm(y, axis=1))
A = initial(1200, np.random.default_rng(1)); B = solve(A); x = np.arange(M) / M
for i, c in zip((0, 1, 2), (ORANGE, BLUE, GRAY)): plt.plot(x, A[i], "--", color=c, lw=1); plt.plot(x, B[i], color=c, lw=2)
plt.xlabel("$x$"); plt.ylabel("$u$: dashed at $t=0$, solid at $t=T$"); plt.show()
''')
md(r"""
## 2. A Fourier layer that is exact for diffusion

Without the nonlinear term every wave shrinks by the factor $e^{-\nu(2\pi k)^2T}$. A layer that multiplies each wave by a number is the exact operator.
""")
code(r'''
k = np.arange(M // 2 + 1); factor = np.exp(-NU * (2 * np.pi * k)**2 * T)
layer = np.fft.irfft(factor * np.fft.rfft(A[:1]), M)
heat, dt = A[0].copy(), 1e-4 / 4                                       # small explicit steps for comparison
for _ in range(round(T / dt)): heat += dt * NU * M**2 * (np.roll(heat, 1) - 2 * heat + np.roll(heat, -1))
print("factors for k = 1, 4, 10:", np.round(factor[[1, 4, 10]], 3), "| difference to finite differences:", f"{np.abs(layer[0] - heat).max():.1e}")
''')
md(r"""
## 3. A Fourier neural operator for Burgers' equation

$$\mathbf v_\text{next}(x)=\sigma\Big(\mathbf W\mathbf v(x)+\mathbf b+\sum_{|k|<K}\mathbf R_k\hat{\mathbf v}_k\,e^{2\pi ikx}\Big)$$

No weight belongs to a grid point.
""")
code(r'''
class FourierOperator(nn.Module):
    def __init__(self, width=12, modes=10, layers=3):
        super().__init__(); self.modes, self.width = modes, width
        self.lift, self.mix, self.out = nn.Linear(1, width), nn.Linear(width, width), nn.Linear(width, 1)
        self.R = nn.ParameterList([nn.Parameter(torch.randn(modes, width, width, 2) / width) for _ in range(layers)])
        self.W = nn.ModuleList([nn.Linear(width, width) for _ in range(layers)])

    def forward(self, u):
        v, N = self.lift(u[..., None]), u.shape[1]
        for R, W in zip(self.R, self.W):
            waves = torch.fft.rfft(v, dim=1)[:, :self.modes]
            out = torch.zeros(len(u), N // 2 + 1, self.width, dtype=waves.dtype)
            out[:, :self.modes] = torch.einsum("bkc,kcd->bkd", waves, torch.view_as_complex(R))
            v = nn.functional.gelu(torch.fft.irfft(out, n=N, dim=1) + W(v))
        return self.out(nn.functional.gelu(self.mix(v)))[..., 0]


def train(A, B, steps=3000, seed=0):
    X, Y = (torch.tensor(q[:, ::4], dtype=torch.float32) for q in (A, B)); torch.manual_seed(seed); net = FourierOperator()
    opt = torch.optim.Adam(net.parameters()); plan = torch.optim.lr_scheduler.OneCycleLR(opt, 1e-2, total_steps=steps)
    for i in range(steps):
        b = torch.randint(len(X), (50,)); s = int(torch.randint(64, (1,)))        # a shift in x gives another valid example
        px, py = torch.roll(X[b], s, 1), torch.roll(Y[b], s, 1)
        loss = (torch.linalg.norm(net(px) - py, dim=1) / torch.linalg.norm(py, dim=1)).mean()
        opt.zero_grad(); loss.backward(); opt.step(); plan.step()
    return lambda u: net(torch.tensor(u, dtype=torch.float32)).detach().numpy(), sum(p.numel() for p in net.parameters())


t = time.time(); G, size = train(A[:1000], B[:1000])
print(f"{size} weights, {time.time() - t:.0f} s")
for s in (8, 4, 2, 1): print(f"grid with {M // s:3d} points: error {100 * error(G(A[1000:, ::s]), B[1000:, ::s]):.2f}%")
assert error(G(A[1000:, ::4]), B[1000:, ::4]) < 0.02
''')
md(r"""
## 4. Outside of the training data

One property of the input changes at a time.
""")
code(r'''
def test(G, waves=4, size=0.5, mean=0.0, nu=NU):
    u = initial(200, np.random.default_rng(7), waves, size) + mean
    return 100 * error(G(u[:, ::4]), solve(u, nu)[:, ::4])


cases = {"like the training": {}, "size 0.25": dict(size=0.25), "size 0.75": dict(size=0.75), "6 waves": dict(waves=6), "ν = 0.01": dict(nu=0.01), "mean 0.25": dict(mean=0.25)}
E = {n: test(G, **c) for n, c in cases.items()}
plt.bar(E.keys(), E.values(), color=[BLUE] + 5 * [ORANGE]); plt.ylabel("error, %"); plt.xticks(rotation=20)
for i, e in enumerate(E.values()): plt.text(i, e + 1, f"{e:.1f}", ha="center")
plt.show()

u, v = A[1000:], A[1000:, ::4]
for i in range(1, 6): u, v = solve(u), G(v); print(f"applied {i} times: error {100 * error(v, u[:, ::4]):.1f}%")
''')
md(r"""
## 5. A symmetry in place of data

In a frame that moves with the mean velocity $c$, nothing has changed:

$$\mathcal G(u_0+c)(x)=c+\mathcal G(u_0)(x-cT)$$
""")
code(r'''
def shift(u, d):
    N = u.shape[1]; return np.fft.irfft(np.fft.rfft(u) * np.exp(-2j * np.pi * np.arange(N // 2 + 1) * d), N)


def symmetric(u):
    c = u.mean(1, keepdims=True); return c + shift(G(u - c), c * T)


for c in (0.1, 0.25, 0.5): print(f"mean {c}: operator alone {test(G, mean=c):5.1f}%, mean taken out {test(symmetric, mean=c):.2f}%")
''')
md(r"""
## 6. Fixed shapes: the limit of a DeepONet

A DeepONet gives $\sum_kb_k(u_0)\,\tau_k(x)$. The shapes $\tau_k$ are the same for all inputs, so no training can beat the best shapes. Those are the POD modes of the outputs.
""")
code(r'''
modes = np.linalg.svd(B[:1000, ::4], full_matrices=False)[2]; Y = B[1000:, ::4]
p = np.arange(1, 50); limit = [error(Y @ modes[:n].T @ modes[:n], Y) for n in p]
plt.semilogy(p, limit, color=ORANGE, lw=2.5, label="best fixed shapes"); plt.axhline(error(G(A[1000:, ::4]), Y), color=BLUE, ls="--", label="Fourier operator")
plt.xlabel("number of shapes"); plt.ylabel("relative error"); plt.legend(); plt.show()
print("10, 20, 40 shapes:", np.round([limit[9], limit[19], limit[39]], 3))
''')
md(r"""
## 7. Attention in ten lines

$$\mathbf y_i=\sum_ja_{ij}\mathbf v_j,\qquad a_{ij}=\frac{e^{s_{ij}}}{\sum_le^{s_{il}}},\qquad s_{ij}=\frac{\mathbf q_i\cdot\mathbf k_j}{\sqrt d}$$

We check it against PyTorch, and against the hand example of the practice problems.
""")
code(r'''
def attention(q, k, v):
    s = q @ k.T / q.shape[1]**0.5
    a = torch.exp(s) / torch.exp(s).sum(1, keepdim=True)
    return a @ v


torch.manual_seed(0); q, k, v = torch.randn(6, 4), torch.randn(9, 4), torch.randn(9, 2)
assert torch.allclose(attention(q, k, v), nn.functional.scaled_dot_product_attention(q, k, v), atol=1e-6)
s = torch.tensor([[0, np.log(2), 0], [0, 0, np.log(6)]]); print("by hand 3 and 4.25:", (torch.softmax(s, 1) @ torch.tensor([1.0, 3.0, 5.0]).double()).numpy())
''')
md(r"""
## 8. Exercises

1. Train with sizes between 0.2 and 1. How do the errors for the sizes 0.25, 0.75 and 1 change? And the error for six waves?
2. Reduce the number of modes from 10 to 5. Which inputs suffer first?
3. Use the mirror symmetry $u(x)\to-u(-x)$ to double the training data. Does the error fall?
4. Train with inputs **and** outputs of the first step, so that the operator can be applied twice. How far does this carry?
5. *Graduate.* Make the viscosity an input: add a second channel with the constant value $\log\nu$, and train with $\nu$ between $0.003$ and $0.03$.
6. *Graduate.* Build a DeepONet with 20 shapes, train it, and compare its error with the limit of part 6.
""")
