md(r"""
# Flow fields from a few sensors in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/flow-from-sensors.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/few-sensors.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Modes, sensors and least squares
2. Where to put the sensors: QR with pivoting
3. Three pressure taps on an airfoil
4. A hole in a measured field
5. Graduate: a Kalman filter with one sensor
6. Graduate: a small neural network with PyTorch
7. Exercises
""")
md(r"""
## 0. Setup and data

The commented line installs the versions this notebook was tested with. The data are our own two-dimensional computation of the flow behind a cylinder at $Re=100$, kept as the mean and six harmonics.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@" "torch==@torch@"
import os, urllib.request
import numpy as np
import matplotlib.pyplot as plt
from scipy.linalg import qr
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
## 1. Modes, sensors and least squares

**Intuition first.** The field has thousands of values, but only a few unknowns: the coefficients of the modes. A sensor gives one equation for them.

$$\boldsymbol y=\mathbf C\boldsymbol x+\boldsymbol e\approx\mathbf M\boldsymbol a+\boldsymbol e,\qquad\mathbf M=\mathbf C\boldsymbol\Phi_r,\qquad\hat{\boldsymbol a}=\mathbf M^+\boldsymbol y$$

Here a sensor measures $v'$ at one point of the grid.
""")
code(r'''
t = np.linspace(0, 1 / St, 48, endpoint=False)                  # one period
X = fluctuation(t).reshape(48, -1).T                            # columns = snapshots
U, s, _ = np.linalg.svd(X, full_matrices=False)
Phi, var = U[:, :12], s[:12]**2 / 48                            # modes, variances of their coefficients
rms = np.sqrt(np.sum(X**2) / 48)
index = lambda P: np.array([2 * (j * 81 + i) + 1 for i, j in P])   # v' at column i, row j


def error(P, r, sigma, K=None):
    """Root mean square error of the field over a period, relative to the rms fluctuation. Exact, no random numbers."""
    M = Phi[index(P)]
    if K is None:
        K = np.linalg.pinv(M[:, :r])
    A = K @ M - np.eye(r, 12)                                   # what the sensors make of the 12 coefficients, minus the truth
    return np.sqrt(np.sum(A**2 * var) + var[r:].sum() + sigma**2 * np.sum(K**2)) / rms


rng = np.random.default_rng(0)
P = [(24, 20), (32, 12), (40, 20), (48, 12)]
for r in (2, 4):
    trials = []
    for _ in range(300):                                        # the same by random trials
        x_true = fluctuation(rng.uniform(0, 1 / St)).ravel()
        a = np.linalg.pinv(Phi[index(P), :r]) @ (x_true[index(P)] + 0.05 * rng.standard_normal(4))
        trials.append(np.sum((Phi[:, :r] @ a - x_true)**2))
    print(f"{r} modes: error {100*error(P, r, 0.05):.0f}% from the formula, {100*np.sqrt(np.mean(trials))/rms:.0f}% from trials")
''')
md(r"""
## 2. Where to put the sensors

Four modes with these places are much worse than two. QR with column pivoting of $\boldsymbol\Phi_r^{\mathsf T}$ finds better ones: it takes the point with the longest row, removes its direction from all others, and repeats.
""")
code(r"""
rows, cols = np.meshgrid(np.arange(33), np.arange(81), indexing="ij")
free = np.hypot(x[None, :], y[:, None]) > 0.55 if x.ndim == 1 else np.hypot(x, y) > 0.55
places = np.column_stack([cols[free], rows[free]])              # all points outside the cylinder


def choose(p):
    piv = qr(Phi[index(places), :p].T, pivoting=True, mode="economic")[2][:p]
    return [tuple(q) for q in places[piv].tolist()]


best = choose(4)
rand = np.array([error(places[rng.choice(len(places), 4, replace=False)], 4, 0.05) for _ in range(1000)])
print(f"chosen {best}: {100*error(best, 4, 0.05):.0f}%   random: median {100*np.median(rand):.0f}%, best of 1000 {100*rand.min():.0f}%")
assert error(best, 4, 0.05) < np.quantile(rand, 0.01)

true = fluctuation(3.0)[0]
P8 = choose(8)
a = np.linalg.pinv(Phi[index(P8), :6]) @ (true.ravel()[index(P8)] + 0.02 * rng.standard_normal(8))
fig, axes = plt.subplots(1, 2, figsize=(12, 2.8))
show(axes[0], true[..., 1], "flow and eight sensors", 0.6)
xs, ys = (x, y) if x.ndim == 1 else (x[0], y[:, 0])
axes[0].plot(xs[[i for i, _ in P8]], ys[[j for _, j in P8]], "ko", ms=5)
show(axes[1], (Phi[:, :6] @ a).reshape(33, 81, 2)[..., 1], "rebuilt from eight numbers", 0.6)
plt.show()
""")
md(r"""
## 3. Three pressure taps on an airfoil

In potential flow the surface velocity is $V=a\cos\alpha+b\sin\alpha$ at every point, so $C_p=1-V^2$ contains only $1$, $\cos2\alpha$ and $\sin2\alpha$: three patterns. We use a Joukowski airfoil, whose exact pressure needs a few lines.
""")
code(r'''
def joukowski(alpha, n=200, center=-0.08 + 0.06j):
    """x/c and the pressure coefficient on a Joukowski airfoil at the angle alpha (radians)."""
    R = abs(1 - center); beta = np.arcsin(center.imag / R)
    th = np.linspace(0, 2 * np.pi, n, endpoint=False) + np.pi / n - beta
    z = center + R * np.exp(1j * th)
    V = np.abs(2 * np.sin(th - alpha) + 2 * np.sin(alpha + beta)) / np.abs(1 - 1 / z**2)      # Kutta condition at the trailing edge
    zeta = (z + 1 / z).real
    return (zeta - zeta.min()) / np.ptp(zeta), 1 - V**2


angles = np.radians(np.arange(-4, 13))
xc = joukowski(0)[0]
Cp = np.column_stack([joukowski(a)[1] for a in angles])
U3, s3, _ = np.linalg.svd(Cp, full_matrices=False)
print("singular values:", np.array2string(s3[:5], precision=3))
assert s3[3] < 1e-10 * s3[0]

taps = qr(U3[:, :3].T, pivoting=True, mode="economic")[2][:3]
upper = np.arange(len(xc)) < 100
near = [np.argmin(np.where(upper, abs(xc - q), 9)) for q in (0.3, 0.4, 0.5)]
truth = joukowski(np.radians(6))[1]
fig, axes = plt.subplots(1, 2, figsize=(12, 4), sharey=True)
for ax, I, name in zip(axes, (taps, near), ("chosen by QR", "three neighbors")):
    K = np.linalg.pinv(U3[I, :3])
    ax.plot(xc, truth, color=GRAY, lw=5); ax.plot(xc, U3[:, :3] @ K @ (truth[I] + 0.02 * rng.standard_normal(3)), color=ORANGE); ax.plot(xc[I], truth[I], "ko")
    ax.set(ylim=(1.5, -3.5), xlabel="x/c", title=f"{name}: noise times {np.linalg.norm(U3[:, :3] @ K) / np.sqrt(len(xc)):.1f}")
axes[0].set_ylabel("$C_p$"); plt.show()
''')
md(r"""
## 4. A hole in a measured field

Particle images often have regions without data: reflections, or a shadow of the model. The points that remain are the sensors, and there are thousands of them. This is gappy POD in its first use.
""")
code(r"""
field = true + 0.1 * rng.standard_normal(true.shape)            # noise of 10% of U
mask = ~((cols > 28) & (cols < 60) & (rows > 6))                # False in the hole
known = np.repeat(mask.ravel(), 2)
a = np.linalg.lstsq(Phi[known, :6], field.ravel()[known], rcond=None)[0]
filled = (Phi[:, :6] @ a).reshape(true.shape)
hole = ~mask
print(f"{100*hole.mean():.0f}% of the points are missing. Error in the hole: {100*np.linalg.norm((filled-true)[hole])/np.linalg.norm(true[hole]):.1f}%")
fig, axes = plt.subplots(1, 3, figsize=(15, 2.6))
show(axes[0], np.where(mask, field[..., 1], np.nan), "measured", 0.6); show(axes[1], filled[..., 1], "filled with six modes", 0.6); show(axes[2], true[..., 1], "flow", 0.6)
plt.show()
""")
md(r"""
## 5. Graduate: a Kalman filter with one sensor

The coefficients follow $\boldsymbol a_{k+1}=\mathbf A\boldsymbol a_k$. We find $\mathbf A$ by least squares from snapshots, as in DMD, and let the filter predict and correct:

$$\boldsymbol a^-=\mathbf A\boldsymbol a,\quad\mathbf P^-=\mathbf A\mathbf P\mathbf A^{\mathsf T}+\mathbf Q,\quad\mathbf K=\mathbf P^-\mathbf M^{\mathsf T}(\mathbf M\mathbf P^-\mathbf M^{\mathsf T}+\sigma^2\mathbf I)^{-1},\quad\boldsymbol a=\boldsymbol a^-+\mathbf K(\boldsymbol y-\mathbf M\boldsymbol a^-)$$
""")
code(r"""
dt, sigma = 0.25, 0.1
tk = np.arange(0, 30 + dt / 2, dt)
coef = Phi.T @ fluctuation(tk).reshape(len(tk), -1).T           # the true coefficients
A = coef[:, 1:] @ np.linalg.pinv(coef[:, :-1])
M = Phi[index([(32, 20)])]
reading = (M @ coef)[0] + sigma * rng.standard_normal(len(tk))

a, Pk, Q = np.zeros(12), np.diag(var), 0.01**2 * np.diag(var)
est, expect, innov = [], [], []
for k, z in enumerate(reading):
    if k:
        a, Pk = A @ a, A @ Pk @ A.T + Q
    S = (M @ Pk @ M.T)[0, 0] + sigma**2
    K = Pk @ M[0] / S
    innov.append((z - M[0] @ a) / np.sqrt(S))
    a, Pk = a + K * (z - M[0] @ a), (np.eye(12) - np.outer(K, M[0])) @ Pk
    est.append(a); expect.append(np.sqrt(np.trace(Pk)) / rms)
err = np.linalg.norm(np.array(est).T - coef, axis=0) / rms
one = np.outer(var * M[0] / (M[0]**2 @ var + sigma**2), reading)     # the best estimate from one reading alone
plt.plot(tk, np.linalg.norm(one - coef, axis=0) / rms, color=BLUE, lw=1.2, label="one reading at a time"); plt.plot(tk, err, color=ORANGE, lw=2.5, label="Kalman filter"); plt.plot(tk, expect, "--", color=GRAY, label="expected by the filter")
plt.xlabel("$tU/D$"); plt.ylabel("error of the field"); plt.legend(); plt.show()
innov = np.array(innov)
print(f"error after 10 D/U: {100*np.sqrt(np.mean(err[40:]**2)):.0f}%,  innovations: rms {innov.std():.2f} (1 expected), correlation of neighbors {np.corrcoef(innov[1:], innov[:-1])[0, 1]:+.2f} (0 expected)")
assert err[40:].max() < 0.3
""")
md(r"""
## 6. Graduate: a small neural network with PyTorch

Two sensors on the center line. There $v'$ of the even harmonics is zero, so **no linear estimate** can find them: their correlation with the readings vanishes. But the harmonics are tied to each other. If the phase of the first is known, all others follow. This relation is nonlinear, and a network can learn it.
""")
code(r"""
import torch
from torch import nn
torch.manual_seed(0); torch.set_default_dtype(torch.float64)
idx = index([(32, 16), (41, 16)])
scale = np.sqrt(var)


def batch(n):
    x = fluctuation(rng.uniform(0, 1 / St, n)).reshape(n, -1)
    return torch.tensor(x[:, idx] + 0.02 * rng.standard_normal((n, 2))), torch.tensor(x @ Phi)


Ytr, atr = batch(3000)
Yte, ate = batch(1000)
net = nn.Sequential(nn.Linear(2, 32), nn.Tanh(), nn.Linear(32, 32), nn.Tanh(), nn.Linear(32, 12))
opt = torch.optim.Adam(net.parameters(), lr=5e-3)
sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, 2000)
w = torch.tensor(scale)
for step in range(2000):
    opt.zero_grad()
    loss = ((net(3 * Ytr) * w - atr)**2).sum(1).mean() / rms**2
    loss.backward(); opt.step(); sched.step()

W = np.linalg.lstsq(Ytr.numpy(), atr.numpy(), rcond=None)[0]    # the best linear map for the same data
with torch.no_grad():
    e_net = (net(3 * Yte) * w - ate).numpy()
e_lin = Yte.numpy() @ W - ate.numpy()
res = [np.sqrt(np.mean(np.sum(e**2, axis=1))) / rms for e in (e_lin, e_net)]
print(f"error of the field, new data: linear {100*res[0]:.0f}%, network {100*res[1]:.0f}%")
k = np.arange(12)
plt.bar(k - 0.2, np.sqrt(np.mean(e_lin**2, axis=0)) / scale, 0.4, color=BLUE, label="linear"); plt.bar(k + 0.2, np.sqrt(np.mean(e_net**2, axis=0)) / scale, 0.4, color=ORANGE, label="network")
plt.xlabel("mode"); plt.ylabel("error / size of the coefficient"); plt.xticks(k, k + 1); plt.legend(); plt.show()
assert res[1] < 0.6 * res[0]
""")
md(r"""
The network works because the flow has only one free number, its phase. It has learned this flow and nothing else. For another Reynolds number both estimates fail, and only the residual of the readings can tell.

## 7. Exercises

**1.** Take one of the four chosen sensors away. Which one is missed most? Then choose five places and repeat.

**2.** Weigh the modes with their variances, $\hat{\boldsymbol a}=\boldsymbol\Lambda\mathbf M^{\mathsf T}(\mathbf M\boldsymbol\Lambda\mathbf M^{\mathsf T}+\sigma^2\mathbf I)^{-1}\boldsymbol y$, for the places in section 1, and compare with least squares for $r=1$ to $12$.

**3.** Make the hole in section 4 larger. When does the error grow quickly? Plot it against the smallest singular value of the modes at the known points.

**4. Graduate.** Give the filter a wrong frequency: build $\mathbf A$ with a Strouhal number that is 3% too high. Find the $\mathbf Q$ that gives the smallest error, and look at the innovations.

**5. Graduate.** Train the network without noise and test it with noise. Then train it with noise. Why does noise in the training data help?

<details><summary><b>Expected numbers</b></summary>

Errors are in percent of the rms fluctuation.

1. Four sensors: @@one.a@@%. The one at $(@@one.ax@@)$ is missed most: @@one.aw@@% without it. With five sensors and still four modes: @@one.b@@%, and @@one.bw@@% without the one at $(@@one.bx@@)$. A fifth sensor hardly helps, and it is no insurance, because each of the five was chosen to see what the others do not.
2. Least squares is best with $r=@@two.r@@$, @@two.best@@%, and reaches @@two.worst@@% at its worst. With the weights the error falls to @@two.w@@% and stays there up to $r=12$. You no longer have to choose $r$.
3. We let the hole cover the full height, from the 30th column to the right.

| Hole, % of the points | Smallest singular value | Error in the hole, % |
|---|---|---|
| @@three.ah@@ | @@three.as@@ | @@three.ae@@ |
| @@three.bh@@ | @@three.bs@@ | @@three.be@@ |
| @@three.ch@@ | @@three.cs@@ | @@three.ce@@ |

The error stays small as long as the visible part tells the modes apart. The smallest singular value measures this, and you know it before you trust the filled field.

4. With $\mathbf Q=0.01^2\boldsymbol\Lambda$ as in section 5 the error is @@four.e0@@% (right frequency: @@four.right@@%). The innovations are too large, rms @@four.s0@@, and neighbors are correlated, @@four.c0@@. The best is about $@@four.q@@^2\boldsymbol\Lambda$: @@four.e@@%, rms @@four.s@@, correlation @@four.c@@. So the innovations find the right $\mathbf Q$ without knowing the truth.
5. Trained without noise: @@five.a@@% on clean readings, @@five.b@@% on readings with noise of $0.1U$. Trained with this noise: @@five.c@@% and @@five.d@@%. Noise in training teaches the network not to react to small differences between readings. It gains with noisy readings and loses with clean ones.

</details>
""")
code("# Your work")
