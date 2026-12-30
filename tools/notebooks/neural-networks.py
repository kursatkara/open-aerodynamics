md(r"""
# Neural networks in PyTorch

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/neural-networks.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/two-neurons.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. A lift curve with a stall
2. Backpropagation by hand, checked with autograd
3. Training: the random start matters
4. Why we scale the inputs
5. Training points and test points
6. Graduate: long waves first
7. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. A CPU is enough.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "torch==@torch@" "matplotlib==@matplotlib@"
import numpy as np
import torch
from torch import nn
import matplotlib.pyplot as plt
from IPython.display import Math, display

torch.set_default_dtype(torch.float64)
plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
''')
md(r"""
## 1. A lift curve with a stall

NACA 0012 at $Re=6\cdot10^6$, measured by C. L. Ladson (NASA TM 4074, 1988). The test has two points at almost zero angle, and we use one of them. Before the stall the curve is almost a line. Near 18° it breaks.

**Intuition first.** A polynomial has terms that act everywhere, so it cannot break in one place only. A sum of bends can:

$$c_l(\alpha)\approx b_0+\sum_{i=1}^{h}v_i\tanh\left(k_i(\alpha-c_i)\right)$$
""")
code(r'''
alpha = np.array([-4.01, -2.12, -0.01, 2.15, 4.11, 6.01, 8.08, 10.10, 11.23, 12.13, 13.26, 14.30, 15.27, 16.16, 17.24, 18.18, 19.25])
cl = np.array([-0.4466, -0.2425, -0.0120, 0.2236, 0.4397, 0.6487, 0.8701, 1.0775, 1.1849, 1.2720, 1.3699, 1.4571, 1.5280, 1.5838, 1.6347, 1.1886, 1.1888])


def scale(a):
    """Angles in degrees to numbers between about -1 and 1."""
    return (np.asarray(a) - 7.5) / 12


X, Y = torch.tensor(scale(alpha))[:, None], torch.tensor(cl)[:, None]
for degree in (1, 3, 6):
    c = np.polyfit(scale(alpha), cl, degree)
    print(f"polynomial with {degree + 1} coefficients: rms error {np.sqrt(np.mean((np.polyval(c, scale(alpha)) - cl)**2)):.4f}")
''')
md(r"""
## 2. Backpropagation by hand, checked with autograd

The example of the notes: $\hat y=v\tanh(wx+b)$ with $v=2$, $w=0.5$, $b=0$, $x=1$, and the target $1.5$. The chain rule from the output back gives

$$\frac{\partial J}{\partial v}=2(\hat y-y)\,a,\qquad\frac{\partial J}{\partial w}=2(\hat y-y)\,v\,(1-a^2)\,x,\qquad a=\tanh(wx+b)$$

PyTorch records every operation of the pass forward and does the same.
""")
code(r'''
v, w, b = (torch.tensor(q, requires_grad=True) for q in (2.0, 0.5, 0.0))
a = torch.tanh(w * 1 + b)
J = (v * a - 1.5)**2
J.backward()

A = np.tanh(0.5); E = 2 * (2 * A - 1.5)
print(f"by hand:  dJ/dv = {E * A:.4f}, dJ/dw = {E * 2 * (1 - A**2):.4f}")
print(f"autograd: dJ/dv = {v.grad:.4f}, dJ/dw = {w.grad:.4f}")
assert abs(E * A - v.grad) < 1e-12 and abs(E * 2 * (1 - A**2) - w.grad) < 1e-12
''')
md(r"""
## 3. Training: the random start matters

We train the network with two hidden units (7 weights) from nine random starts. L-BFGS estimates the curvature of the loss and suits small problems. The random numbers differ from those of the notes, so the count of good runs may differ too.
""")
code(r'''
def network(h, seed, wide=2.0):
    """One hidden layer; the first weights are drawn wide enough for sharp bends."""
    torch.manual_seed(seed)
    net = nn.Sequential(nn.Linear(1, h), nn.Tanh(), nn.Linear(h, 1))
    with torch.no_grad():
        net[0].weight.normal_(0, wide); net[0].bias.normal_(0, wide)
        net[2].weight.normal_(0, h**-0.5); net[2].bias.zero_()
    return net


def train(net, X, Y, steps=3000, decay=1e-7):
    opt = torch.optim.LBFGS(net.parameters(), max_iter=steps, history_size=50, line_search_fn="strong_wolfe",
                            tolerance_grad=1e-10, tolerance_change=1e-14)

    def closure():
        opt.zero_grad()
        loss = ((net(X) - Y)**2).mean() + decay * sum((p**2).sum() for p in net.parameters())
        loss.backward()
        return loss

    opt.step(closure)
    return rms(net, X, Y)


def rms(net, X, Y):
    with torch.no_grad():
        return float(((net(X) - Y)**2).mean().sqrt())


nets = [network(2, seed) for seed in range(9)]
errors = np.array([train(net, X, Y) for net in nets])
print("errors:", np.round(np.sort(errors), 4))
best, worst = nets[errors.argmin()], nets[errors.argmax()]

fine = np.linspace(-4.5, 19.6, 400)
curve = lambda net: net(torch.tensor(scale(fine))[:, None]).detach().numpy().ravel()
fig, ax = plt.subplots(1, 2, figsize=(11, 3.8))
ax[0].plot(fine, curve(worst), "--", color=BLUE, label=f"poor minimum, {errors.max():.3f}")
ax[0].plot(fine, curve(best), color=ORANGE, lw=2.5, label=f"good minimum, {errors.min():.4f}")
ax[0].plot(alpha, cl, "ko", ms=5); ax[0].legend(); ax[0].set(xlabel="angle of attack, degrees", ylabel="$c_l$")
W, B = best[0].weight.detach().numpy().ravel(), best[0].bias.detach().numpy(); V = best[2].weight.detach().numpy().ravel()
for i in range(2):
    ax[1].plot(fine, V[i] * np.tanh(W[i] * scale(fine) + B[i]), label=f"neuron at {7.5 - 12 * B[i] / W[i]:.1f}°")
ax[1].legend(); ax[1].set(xlabel="angle of attack, degrees", title="the two neurons"); plt.tight_layout(); plt.show()
assert errors.min() < 0.01
''')
md(r"""
One neuron is the straight part, the other one is the stall. Its angle lies between two measured points, and nothing in the data fixes it better than that.

## 4. Why we scale the inputs

For a straight line $c_l=w\alpha+b$ the loss is a parabola with the second derivatives given by the eigenvalues of

$$\mathbf H=2\begin{pmatrix}\overline{\alpha^2}&\overline\alpha\\\overline\alpha&1\end{pmatrix}$$

Gradient descent converges for $\eta<2/\lambda_\text{max}$, and with $\eta=1/\lambda_\text{max}$ the slowest direction improves by the factor $1-\lambda_\text{min}/\lambda_\text{max}$ per step.
""")
code(r'''
def descend(x, y, steps):
    """Gradient descent for a line from w = b = 1; returns the distance from the best line after each step."""
    A = np.c_[x, np.ones(len(x))]
    H = 2 * A.T @ A / len(x); lam = np.linalg.eigvalsh(H)
    exact = np.linalg.lstsq(A, y, rcond=None)[0]; p = np.ones(2); out = []
    for _ in range(steps):
        out.append(np.linalg.norm(A @ (p - exact)) / np.sqrt(len(x)))
        p = p - 2 * A.T @ (A @ p - y) / len(x) / lam[-1]
    return np.array(out), lam


a, y = alpha[:15], cl[:15]                                           # the points before the stall
for name, x, c in (("degrees", a, BLUE), ("scaled to mean 0, variance 1", (a - a.mean()) / a.std(), ORANGE)):
    d, lam = descend(x, y, 1500)
    print(f"{name}: second derivatives {lam[0]:.3f} and {lam[1]:.1f}, largest step {2 / lam[1]:.4f}")
    plt.semilogy(np.maximum(d, 1e-8), color=c, label=name)
print(f"steps to 1% in the slowest direction, degrees: {np.log(0.01) / np.log(1 - 0.78506 / 226.6295):.0f}")
plt.xlabel("step"); plt.ylabel("distance from the best line"); plt.legend(); plt.show()
''')
md(r"""
## 5. Training points and test points

A network with four hidden units sees every second point. The others are for the test.
""")
code(r'''
i, j = np.arange(0, 17, 2), np.arange(1, 17, 2)
for seed in range(4):
    net = network(4, seed); e = train(net, X[i], Y[i])
    miss = (net(X[j]) - Y[j]).detach().numpy().ravel()
    print(f"start {seed}: training {e:.4f}, test {np.sqrt((miss**2).mean()):.3f}, test without the point at 18°: {np.sqrt((miss[:-1]**2).mean()):.3f}")
    plt.plot(fine, curve(net), color=ORANGE, lw=1.2, alpha=0.8)
line = np.interp(alpha[j], alpha[i], cl[i]) - cl[j]
print(f"straight lines: test {np.sqrt((line**2).mean()):.3f}, without 18°: {np.sqrt((line[:-1]**2).mean()):.3f}")
plt.plot(alpha[i], cl[i], "ko", label="training"); plt.plot(alpha[j], cl[j], "o", mfc="none", color=RED, label="test")
plt.ylim(-0.8, 2); plt.xlabel("angle of attack, degrees"); plt.ylabel("$c_l$"); plt.legend(); plt.show()
''')
md(r"""
The runs agree where there are data on both sides, and disagree in the gap. The **spread between several trainings** is a cheap warning. It is not a guarantee: all of them can be wrong together.

## 6. Graduate: long waves first

The function $\sin\pi x+0.5\sin4\pi x+0.3\sin8\pi x$ on 64 points, 40 hidden units, Adam with the step size 0.01. We watch how much of each wave is still missing.
""")
code(r'''
x = -1 + (2 * np.arange(64) + 1) / 64
waves = {1: 1.0, 4: 0.5, 8: 0.3}
target = sum(s * np.sin(k * np.pi * x) for k, s in waves.items())
net = network(40, 0, wide=3.0); opt = torch.optim.Adam(net.parameters(), lr=0.01)
Xw, Yw = torch.tensor(x)[:, None], torch.tensor(target)[:, None]
steps, missing = np.unique(np.logspace(0, 4, 60).astype(int)), []
for n in range(1, steps[-1] + 1):
    opt.zero_grad(); ((net(Xw) - Yw)**2).mean().backward(); opt.step()
    if n in steps:
        r = net(Xw).detach().numpy().ravel() - target
        missing.append([abs(2 * np.mean(r * np.sin(k * np.pi * x))) / s for k, s in waves.items()])
for (k, _), m, c in zip(waves.items(), np.array(missing).T, (ORANGE, GRAY, BLUE)):
    plt.semilogx(steps, m, color=c, label=f"{k} wave{'s' if k > 1 else ''}")
plt.xlabel("training step"); plt.ylabel("part still missing"); plt.legend(); plt.show()
''')
md(r"""
## 7. Exercises

1. Train the network with 1, 3 and 6 hidden units from nine starts each. How does the share of good runs change?
2. Begin with a neuron at 17.5° (`net[0].weight`, `net[0].bias`). Is every run good now?
3. Add noise with the standard deviation 0.02 to the lift. From how many hidden units on does the network learn the noise?
4. Replace $\tanh$ by `nn.ReLU()`. How many straight pieces do you count for $h=4$?
5. *Graduate.* In part 6, give the network the inputs $\sin2^j\pi x$ and $\cos2^j\pi x$, $j=0\dots3$, in place of $x$. What happens to the slow wave?
6. *Graduate.* Write the backpropagation for two hidden layers in NumPy, and compare it with autograd.
""")
