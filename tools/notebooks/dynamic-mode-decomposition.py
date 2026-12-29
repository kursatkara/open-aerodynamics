md(r"""
# Dynamic mode decomposition in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/dynamic-mode-decomposition.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/dynamic-modes.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. DMD in ten lines, and the example by hand
2. The wake of a cylinder: eigenvalues and forecast
3. Too few snapshots, too few sensors
4. Graduate: noise, and three remedies
5. Graduate: fit the exponentials with PyTorch
6. Exercises
""")
md(r"""
## 0. Setup and data

The commented line installs the versions this notebook was tested with. The data are our own two-dimensional computation of the flow behind a cylinder at $Re=100$, kept as the mean and six harmonics.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "matplotlib==@matplotlib@" "torch==@torch@"
import os, urllib.request
import numpy as np
import matplotlib.pyplot as plt
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"

FILE = "cylinder-wake.npz"
for place in ("data/", "notebooks/data/", ""):
    if os.path.exists(place + FILE):
        path = place + FILE
        break
else:
    path, _ = urllib.request.urlretrieve("https://raw.githubusercontent.com/kursatkara/open-aerodynamics/master/notebooks/data/" + FILE, FILE)
wake = np.load(path)
x, y, St = wake["x"], wake["y"], float(wake["St"])
mean, H = wake["mean"].astype(float), wake["harmonics"].astype(float)      # (33, 81, 2) and (12, 33, 81, 2): cos 1, sin 1, cos 2, ...


def fluctuation(t):
    '''(u', v') / U at the times t (in D/U), shape (len(t), 33, 81, 2).'''
    ph = 2 * np.pi * St * np.outer(np.atleast_1d(t), np.arange(1, 7))
    w = np.stack([np.cos(ph), np.sin(ph)], axis=2).reshape(len(ph), 12)
    return np.tensordot(w, H, axes=1)


def show(ax, field, title, lim=None):
    lim = lim or np.abs(field).max()
    ax.contourf(x, y, field, levels=np.linspace(-lim, lim, 12), cmap="RdBu_r", extend="both")
    ax.add_patch(plt.Circle((0, 0), 0.5, fc="white", ec="black")); ax.set_aspect("equal"); ax.grid(False); ax.set_title(title, fontsize=11)
""")
md(r"""
## 1. DMD in ten lines

**Intuition first.** We look for one matrix that takes each snapshot to the next, $\boldsymbol x_{k+1}\approx\mathbf A\boldsymbol x_k$. In the first $r$ singular vectors of $\mathbf X_1$ this is a small matrix:

$$\tilde{\mathbf A}=\mathbf U_r^{\mathsf T}\mathbf X_2\mathbf V_r\boldsymbol\Sigma_r^{-1},\qquad\tilde{\mathbf A}\boldsymbol w_j=\lambda_j\boldsymbol w_j,\qquad\omega_j=\frac{\ln\lambda_j}{\Delta t}$$
""")
code(r'''
def dmd(X1, X2, r, dt):
    """Eigenvalues, exponents omega and modes of the best linear rule from the columns of X1 to those of X2."""
    U, s, Vt = np.linalg.svd(X1, full_matrices=False)
    U, s, Vt = U[:, :r], s[:r], Vt[:r]
    A = U.T @ X2 @ Vt.T / s
    lam, W = np.linalg.eig(A)
    return lam, np.log(lam.astype(complex)) / dt, U @ W


def forecast(omega, phi, X, dt, t):
    """Amplitudes fitted to all snapshots X, then the sum of the modes at the times t."""
    k = np.arange(X.shape[1])
    M = np.vstack([phi * np.exp(omega * dt * i) for i in k])
    b = np.linalg.lstsq(M, X.T.ravel().astype(complex), rcond=None)[0]
    return np.real(phi @ (b[:, None] * np.exp(np.outer(omega, t)))), b


X = np.array([[1, 1, 0], [0, 1, 2]], float)                     # example 1
lam, omega, _ = dmd(X[:, :-1], X[:, 1:], 2, 0.1)
print("eigenvalues", lam)
display(Math(rf"g={omega[0].real:.2f}\ \mathrm{{s^{{-1}}}},\qquad f={abs(omega[0].imag)/2/np.pi:.2f}\ \mathrm{{Hz}}"))
assert np.allclose(np.sort_complex(lam), [1 - 1j, 1 + 1j])
''')
md(r"""
## 2. The wake of a cylinder

25 snapshots, $\Delta t=0.5\,D/U$, two shedding periods. All eigenvalues lie on the unit circle, at multiples of the shedding frequency.
""")
code(r"""
dt, m, r = 0.5, 24, 6
X = fluctuation(dt * np.arange(m + 1)).reshape(m + 1, -1).T
lam, omega, phi = dmd(X[:, :-1], X[:, 1:], r, dt)
for l, w in sorted(zip(lam, omega), key=lambda q: q[1].imag):
    if w.imag > 0: print(f"St = {w.imag/2/np.pi:.4f}   growth rate = {w.real:+.4f} U/D   |lambda| = {abs(l):.4f}")
assert np.allclose(np.sort(np.abs(omega.imag) / 2 / np.pi)[::2], St * np.array([1, 2, 3]), atol=5e-4)

t = np.arange(0, 60, 0.25)
Y, b = forecast(omega, phi, X, dt, t)
true = fluctuation(t).reshape(len(t), -1).T
point = np.ravel_multi_index((16, 32, 1), (33, 81, 2))          # v at x = 3 D on the center line
print(f"error at t = 60: {100*np.linalg.norm(Y[:, -1] - true[:, -1])/np.linalg.norm(true[:, -1]):.1f}%")

fig, (ax, ax2) = plt.subplots(1, 2, figsize=(13, 3.8), width_ratios=[2.6, 1])
ax.plot(t, true[point], color=GRAY, lw=5, label="flow"); ax.plot(t, Y[point], color=ORANGE, label="DMD"); ax.plot(dt * np.arange(m + 1), X[point], "o", color=BLUE, ms=4, label="snapshots")
ax.axvline(m * dt, color=BLUE, ls="--"); ax.set(xlabel="$tU/D$", ylabel="$v'/U$"); ax.legend(loc="upper right")
c = np.exp(1j * np.linspace(0, 2 * np.pi, 200)); ax2.plot(c.real, c.imag, color=GRAY); ax2.plot(lam.real, lam.imag, "o", color=ORANGE); ax2.set_aspect("equal"); ax2.set(xlabel=r"Re $\lambda$", ylabel=r"Im $\lambda$"); plt.show()

fig, axes = plt.subplots(1, 2, figsize=(12, 2.8))
j = np.argmin(np.abs(omega.imag - 2 * np.pi * St))
for ax, part, name in zip(axes, (phi[:, j].real, phi[:, j].imag), ("real part", "imaginary part")): show(ax, part.reshape(33, 81, 2)[..., 1], f"mode with St = {St:.4f}, {name}")
plt.show()
""")
md(r"""
## 3. Too few snapshots, too few sensors

A frequency is found only if there are more than two snapshots in its period. And one sensor needs **delay coordinates**: the vector $(x_k,x_{k-1},\dots)$ in place of the single number $x_k$.
""")
code(r"""
for step in (0.5, 2.5, 4.0, 5.0):
    Xs = fluctuation(step * np.arange(13)).reshape(13, -1).T
    w = dmd(Xs[:, :-1], Xs[:, 1:], 2, step)[1]
    print(f"time step {step}: DMD finds St = {np.abs(w.imag).max()/2/np.pi:.4f},  expected {abs(St - round(St*step)/step):.4f}")

signal = fluctuation(0.5 * np.arange(60))[:, 16, 32, 1]         # one sensor
one = dmd(signal[None, :-1], signal[None, 1:], 1, 0.5)[1]
print("one number for each snapshot:", one)
H4 = np.array([signal[i:i + 56] for i in range(4)])            # four successive values in each column
four = dmd(H4[:, :-1], H4[:, 1:], 4, 0.5)[1]
print("four delay coordinates: St =", np.round(np.abs(four.imag) / 2 / np.pi, 4), " growth", np.round(four.real, 4))
""")
md(r"""
## 4. Graduate: noise, and three remedies

Noise in $\mathbf X_1$ makes the eigenvalues too small, $\hat\lambda\approx\lambda/(1+\sigma^2/s^2)$. We test this with a point that moves around a circle, $\lambda=e^{\pm0.3i}$.
""")
code(r'''
def total_dmd(X1, X2, r, dt):
    """Total least squares: project onto the first r right singular vectors of the stacked matrix."""
    V = np.linalg.svd(np.vstack([X1, X2]), full_matrices=False)[2][:r]
    return dmd(X1 @ V.T @ V, X2 @ V.T @ V, r, dt)


def forward_backward(X1, X2, r, dt):
    """Forward and backward in time: the bias cancels. Returns eigenvalues in the space of the first r singular vectors."""
    U = np.linalg.svd(X1, full_matrices=False)[0][:, :r]
    a, b = U.T @ X1, U.T @ X2
    Af, Ab = b @ np.linalg.pinv(a), a @ np.linalg.pinv(b)
    lam2 = np.linalg.eigvals(Af @ np.linalg.inv(Ab)).astype(complex)
    f = np.linalg.eigvals(Af).astype(complex)
    lam = np.array([min((s * np.sqrt(z) for z in lam2 for s in (1, -1)), key=lambda q: abs(q / abs(q) - w / abs(w))) for w in f])
    return lam, np.log(lam) / dt, U


rng = np.random.default_rng(0)
k = np.arange(401)
circle = np.array([np.cos(0.3 * k), np.sin(0.3 * k)])
levels = np.linspace(0, 0.5, 11)
out = []
for s in levels:
    trial = []
    for _ in range(20):
        Z = circle + s * rng.standard_normal(circle.shape)
        trial.append([np.abs(f(Z[:, :-1], Z[:, 1:], 2, 1)[0]).mean() for f in (dmd, total_dmd, forward_backward)])
    out.append(np.mean(trial, axis=0))
out = np.array(out)
q = levels**2 / 0.5
plt.plot(q, 1 / (1 + q), color=GRAY, lw=5, label=r"$1/(1+\sigma^2/s^2)$")
for i, (c, name) in enumerate([(BLUE, "DMD"), (ORANGE, "total least squares"), (RED, "forward and backward")]): plt.plot(q, out[:, i], "o-", color=c, ms=4, label=name)
plt.xlabel(r"noise / signal, $\sigma^2/s^2$"); plt.ylabel(r"$|\lambda|$"); plt.legend(); plt.show()
assert np.allclose(out[:, 0], 1 / (1 + q), atol=0.01) and np.allclose(out[:, 1:], 1, atol=0.01)
''')
md(r"""
## 5. Graduate: fit the exponentials with PyTorch

DMD compares neighbors only. **Optimized DMD** compares the whole series with a sum of exponentials and adjusts the exponents:

$$\min_{g,\,f}\ \min_{\boldsymbol c,\boldsymbol d}\ \sum_k\left\lVert\boldsymbol x_k-e^{gt_k}\left(\boldsymbol c\cos2\pi ft_k+\boldsymbol d\sin2\pi ft_k\right)\right\rVert^2$$

For fixed $g$ and $f$ the coefficients $\boldsymbol c$, $\boldsymbol d$ follow from linear least squares. So only two numbers are left for the optimizer (variable projection), and PyTorch differentiates through the linear solve. The data are eight noisy probes in the wake.
""")
code(r"""
import torch
torch.set_default_dtype(torch.float64)
rows, cols = np.meshgrid([12, 20], [24, 40, 56, 72], indexing="ij")
t = 0.5 * np.arange(41)
clean = fluctuation(t)[:, rows, cols].reshape(41, -1)           # 16 numbers for each snapshot
noise = 0.5 * np.sqrt(np.mean(np.sum(H**2, axis=0) / 2))        # half of the rms fluctuation


def fit_exponentials(X, t, steps=30):
    X, t = torch.tensor(X), torch.tensor(t)
    p = torch.tensor([0.0, 0.16], requires_grad=True)           # growth rate and frequency, first guess
    opt = torch.optim.LBFGS([p], lr=1, max_iter=steps, line_search_fn="strong_wolfe")

    def loss():
        opt.zero_grad()
        g, f = p[0], p[1]
        B = torch.stack([torch.exp(g * t) * torch.cos(2 * np.pi * f * t), torch.exp(g * t) * torch.sin(2 * np.pi * f * t)], dim=1)
        c = torch.linalg.solve(B.T @ B, B.T @ X)
        L = ((X - B @ c)**2).mean()
        L.backward()
        return L
    opt.step(loss)
    return p.detach().numpy()


def pick(w):
    w = w[np.argmax(w.imag)]
    return w.real, w.imag / 2 / np.pi


res = []
for trial in range(100):
    Z = (clean + noise * rng.standard_normal(clean.shape)).T
    res.append([pick(dmd(Z[:, :-1], Z[:, 1:], 2, 0.5)[1]), pick(total_dmd(Z[:, :-1], Z[:, 1:], 2, 0.5)[1]), fit_exponentials(Z.T, t)])
res = np.array(res)
for i, (c, name) in enumerate([(BLUE, "DMD"), (ORANGE, "total least squares"), (RED, "fitted exponentials")]):
    plt.plot(res[:, i, 0], res[:, i, 1], "o", ms=4, color=c, alpha=0.6, label=name)
    print(f"{name:20s} growth rate {res[:, i, 0].mean():+.4f} +- {res[:, i, 0].std():.4f},  St {res[:, i, 1].mean():.4f} +- {res[:, i, 1].std():.4f}")
plt.plot(0, St, "+", color="black", ms=18, mew=2, label="exact"); plt.xlabel("growth rate, U/D"); plt.ylabel("St"); plt.legend(); plt.show()
assert abs(res[:, 2, 0].mean()) < 0.005 and res[:, 2, 0].std() < res[:, 1, 0].std()
""")
md(r"""
The fitted exponentials scatter least, because they use the whole series and not only neighbors.

## 6. Exercises

**1.** Take snapshots of the wake with $\Delta t=0.5$ and rank 5. What happens to the third pair, and why?

**2.** Add the mean flow to the snapshots. Which eigenvalue appears? Then take 7 snapshots of a **decaying** signal in ten or more dimensions, subtract their mean, and use the full rank 6. Where are the eigenvalues, and what happened to the decay?

**3.** Use pairs of snapshots at random times, $\boldsymbol x(t_k)$ and $\boldsymbol x(t_k+0.5)$. Does DMD still find the frequencies?

**4. Graduate.** Integrate $\dot x_1=-0.5x_1$, $\dot x_2=-2(x_2-x_1^2)$ from many initial values. Apply DMD to $(x_1,x_2)$ and to $(x_1,x_2,x_1^2)$. Which eigenvalues do you find?

**5. Graduate.** Extend section 5 to three frequencies that are free, with the whole field reduced to six POD coefficients as data.

<details><summary><b>Expected numbers</b></summary>

1. The first two pairs stay, $St=@@one.St@@$. The third pair needs two dimensions and gets one. What is left is a single real eigenvalue, $\lambda=@@one.l@@$, which means a decay within one step. It belongs to no motion of the flow. Choose the rank so that no pair is cut.
2. The mean adds the eigenvalue $\lambda=1$ (use rank 7). In our decaying signal the largest $|\lambda|$ was @@two.raw@@. The seven snapshots without their mean give the six numbers with $\lambda^7=1$, $\lambda\ne1$: all have $|\lambda|=1$, whatever the data were. The decay is gone, and the frequencies are those of a Fourier series.
3. Yes: $St=@@three.St@@$ from 24 pairs at random times. DMD needs pairs with the same step, not a series.
4. With $(x_1,x_2)$: $@@four.a@@$. The second value depends on where you started. With $(x_1,x_2,x_1^2)$: $@@four.b@@$, exactly $-0.5$, $2\cdot(-0.5)$ and $-2$. The third variable makes the law linear.
5. $St=@@five.St@@$ on average over ten trials with the noise of section 5 (exact: $@@true@@$). No growth rate is farther from zero, the exact value, than $@@five.g@@\,U/D$.

</details>
""")
code("# Your work")
