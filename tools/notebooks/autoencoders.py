md(r"""
# Autoencoders in PyTorch

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/autoencoders.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/two-numbers.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The data: a wake that begins to shed vortices
2. A linear autoencoder is POD
3. Two codes against ten modes
4. One code: good in training, bad in the test
5. Graduate: no help outside the data
6. Graduate: a law for the codes
7. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. The networks are small, and a CPU is enough.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "torch==@torch@" "matplotlib==@matplotlib@"
import json, os, urllib.request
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
## 1. The data: a wake that begins to shed vortices

A cylinder at $Re=100$, computed with a lattice Boltzmann method. We take 220 snapshots, $tU/D=50$ to $159.5$. Each is described by its first $r=12$ POD coefficients

$$a_{kj}=\boldsymbol\phi_j\cdot(\boldsymbol q_k-\overline{\boldsymbol q}),\qquad k=1\dots220,\quad j=1\dots12$$

where $\boldsymbol q_k$ holds both velocity components on the whole grid. Mean and modes come from the even snapshots only. `rest` is what the 12 modes miss in each snapshot, as a squared norm, so that all errors below refer to the **full** flow field.
""")
code(r'''
FILE = "code.js"                                                    # the file that the playground uses
path = "src/shared/" + FILE if os.path.exists("src/shared/" + FILE) else FILE
if not os.path.exists(path):
    path, _ = urllib.request.urlretrieve("https://raw.githubusercontent.com/kursatkara/open-aerodynamics/master/src/shared/" + FILE, FILE)
text = open(path, encoding="utf8").read()
data = json.JSONDecoder().raw_decode(text, text.index("const CODE = ") + len("const CODE = "))[0]

A, rest = np.array(data["A"]), np.array(data["rest"])               # rows: snapshots, columns: POD coefficients
t = data["t0"] + data["dt"] * np.arange(len(A))
train, test = np.arange(0, len(A), 2), np.arange(1, len(A), 2)      # even snapshots for training, odd ones for the test


def error(A_hat, rows):
    """Error of the flow field, divided by the size of its fluctuation."""
    lost = ((A - A_hat)[rows]**2).sum() + rest[rows].sum()
    return np.sqrt(lost / ((A[rows]**2).sum() + rest[rows].sum()))


def pod(k):
    """Keep the first k coefficients."""
    return A * (np.arange(A.shape[1]) < k)


for k in (1, 2, 3, 6, 10, 12):
    print(f"POD, {k:2d} modes: training {error(pod(k), train):.3f}   test {error(pod(k), test):.3f}")

fig, ax = plt.subplots(1, 2, figsize=(11, 3.8), gridspec_kw={"width_ratios": [2, 1]})
for j, c in ((0, ORANGE), (1, BLUE), (2, GRAY)):
    ax[0].plot(t, A[:, j], color=c, label=f"$a_{j + 1}$")
ax[0].set_xlabel("tU/D"); ax[0].legend(); ax[1].plot(A[:, 0], A[:, 1], color=ORANGE, lw=1); ax[1].set(xlabel="$a_1$", ylabel="$a_2$", aspect="equal")
plt.tight_layout(); plt.show()
''')
md(r"""
## 2. A linear autoencoder is POD

**Intuition first.** If both maps are matrices, squeezing 12 numbers through 2 means projecting on a plane. The best plane is the one of the first two POD modes. So gradient descent must end where the SVD already is:

$$\boldsymbol z=\mathbf E\boldsymbol x,\quad\hat{\boldsymbol x}=\mathbf D\boldsymbol z\qquad\Rightarrow\qquad\mathbf D\mathbf E=\mathbf U_c\mathbf U_c^{\mathsf T}$$

In the coordinates of the POD modes, this product is a diagonal matrix with $c$ ones followed by zeros.

We train with L-BFGS, a method that estimates the curvature of the loss. It suits small networks and small data sets.
""")
code(r'''
scale = A[train, 0].std()
X = torch.tensor(A / scale)


def fit(net, rows, steps=1500, decay=1e-6):
    """Minimize the mean squared error of the output on the given snapshots."""
    opt = torch.optim.LBFGS(net.parameters(), max_iter=steps, history_size=50, line_search_fn="strong_wolfe",
                            tolerance_grad=1e-9, tolerance_change=1e-12)

    def closure():
        opt.zero_grad()
        loss = ((net(X[rows]) - X[rows])**2).sum(1).mean() + decay * sum((p**2).sum() for p in net.parameters())
        loss.backward()
        return loss

    opt.step(closure)
    with torch.no_grad():
        return net(X).numpy() * scale


torch.manual_seed(0)
linear = nn.Sequential(nn.Linear(12, 2, bias=False), nn.Linear(2, 12, bias=False))
out = fit(linear, train)
DE = (linear[1].weight @ linear[0].weight).detach().numpy()
print("Upper left corner of DE:\n", np.round(DE[:4, :4], 3) + 0.0)
print(f"test error: linear autoencoder {error(out, test):.4f}, two POD modes {error(pod(2), test):.4f}")
assert abs(error(out, test) - error(pod(2), test)) < 1e-3
''')
md(r"""
## 3. Two codes against ten modes

Now a hidden layer of $h=16$ units with $\tanh$ on each side of the code:

$$\boldsymbol z=\mathbf W_2\tanh(\mathbf W_1\boldsymbol x+\boldsymbol b_1)+\boldsymbol b_2,\qquad
\hat{\boldsymbol x}=\mathbf W_4\tanh(\mathbf W_3\boldsymbol z+\boldsymbol b_3)+\boldsymbol b_4$$

The result depends on the random start, so we train three times. This takes about half a minute.
""")
code(r'''
def autoencoder(c, h=16, seed=0):
    torch.manual_seed(seed)
    return nn.Sequential(nn.Linear(12, h), nn.Tanh(), nn.Linear(h, c), nn.Linear(c, h), nn.Tanh(), nn.Linear(h, 12))


runs = {}
for c in (1, 2, 3):
    for seed in range(3):
        net = autoencoder(c, seed=seed)
        out = fit(net, train)
        runs[c, seed] = net, out
        print(f"{c} codes, start {seed}: training {error(out, train):.3f}   test {error(out, test):.3f}")
print("number of weights with two codes:", sum(p.numel() for p in runs[2, 0][0].parameters()))
''')
code(r'''
best = min(range(3), key=lambda s: error(runs[2, s][1], train))      # chosen by the training error, never by the test error
net, out = runs[2, best]
with torch.no_grad():
    Z = net[:3](X).numpy()                                          # the first three layers are the encoder

fig, ax = plt.subplots(1, 2, figsize=(11, 4))
k = np.arange(1, 13)
ax[0].plot(k, [100 * error(pod(j), test) for j in k], "o-", color=BLUE, label="POD")
for (c, s), (_, o) in runs.items():
    ax[0].plot(c, 100 * error(o, test), "o", ms=9, mfc="none", color=ORANGE, label="autoencoder" if (c, s) == (1, 0) else None)
ax[0].set(xlabel="numbers kept", ylabel="test error, %"); ax[0].legend()
p = ax[1].scatter(*Z.T, c=t, s=12, cmap="viridis"); ax[1].plot(*Z.T, color=GRAY, lw=0.5)
ax[1].set(xlabel="$z_1$", ylabel="$z_2$"); fig.colorbar(p, label="tU/D"); plt.tight_layout(); plt.show()
''')
md(r"""
### Is a network needed here?

The first two POD coefficients are a code as well. We write the other ten as polynomials in these two and fit them by least squares: no random start, no training loop.
""")
code(r'''
s = A[train, 0].std()
for degree in range(1, 6):
    P = np.stack([(A[:, 0] / s)**i * (A[:, 1] / s)**j for i in range(degree + 1) for j in range(degree + 1 - i)], axis=1)
    C = np.linalg.lstsq(P[train], A[train, 2:], rcond=None)[0]
    print(f"degree {degree}: test error {error(np.c_[A[:, :2], P @ C], test):.3f}")
print(f"autoencoder:  test error {error(out, test):.3f}")
''')
md(r"""
This works because every state of this flow has its own place in the plane of the first two coefficients. When different states share a place there, the polynomial fails, and a network that finds better codes is worth its cost.

The flow is a point that starts inside and spirals out to a closed loop. The loop can look stretched or turned: any invertible change of the codes gives the same loss.

## 4. One code: good in training, bad in the test

One code can only draw one curve. With enough hidden units the curve visits all training snapshots, one after the other, but the test snapshots lie beside it. The next cell shows this in the plane of the first two POD coefficients.
""")
code(r'''
one, o1 = runs[1, 0]
with torch.no_grad():
    z = one[:3](X[train]).numpy().ravel()
    curve = one[3:](torch.linspace(z.min(), z.max(), 4000)[:, None]).numpy() * scale
fig, ax = plt.subplots(figsize=(5.5, 5))
ax.plot(curve[:, 0], curve[:, 1], color=ORANGE, lw=0.8, label="all that one code can give")
ax.plot(*A[train, :2].T, ".", color="k", label="training"); ax.plot(*A[test, :2].T, ".", color=BLUE, label="test")
ax.set(xlabel="$a_1$", ylabel="$a_2$", aspect="equal"); ax.legend(fontsize=9); plt.show()
print(f"one code: training {error(o1, train):.2f}, test {error(o1, test):.2f}")
''')
md(r"""
Look at the training points on the outer loop: they form six groups. A period of shedding lasts about 6 time units and the training snapshots are 1 unit apart, so the network sees only six phases. The test snapshots lie halfway between them. This is why, even with two codes, the test error in the regular wake is several times the training error.

## 5. Graduate: no help outside the data

A test on snapshots **between** the training snapshots is easy. A harder and more honest one: train on the beginning, $tU/D<80$, and look at the rest.
""")
code(r'''
early = train[t[train] < 80]
for seed in range(2):
    o = fit(autoencoder(2, seed=seed), early)
    print(f"start {seed}: training {error(o, early):.3f}   later than 80: {error(o, np.flatnonzero(t >= 80)):.3f}")

e = np.array([error(o, [i]) for i in range(len(A))])
full = np.array([error(out, [i]) for i in range(len(A))])
plt.plot(t, 100 * e, color=RED, label="trained before 80"); plt.plot(t, 100 * full, color=ORANGE, label="trained on every second snapshot")
plt.axvline(80, color="k", ls="--", lw=1); plt.xlabel("tU/D"); plt.ylabel("error of the snapshot, %"); plt.legend(); plt.show()
''')
md(r"""
## 6. Graduate: a law for the codes

Codes become a model when we know how they move. We center the codes on the start of the spiral, scale both axes, and look at radius and angle. The simplest law with a growth and a limit is the Landau equation,

$$\dot\rho=\rho\,(g-\beta\rho^2),\qquad\dot\vartheta=\omega$$
""")
code(r'''
late = t > 120
center, half = (Z[late].max(0) + Z[late].min(0)) / 2, (Z[late].max(0) - Z[late].min(0)) / 2
C, *_ = np.linalg.lstsq(np.c_[Z[late], np.ones(late.sum())], np.c_[A[late, 0], A[late, 1]] / np.hypot(*A[late, :2].T).mean(), rcond=None)
Y = np.c_[Z, np.ones(len(Z))] @ C                                   # a linear change of the codes that makes the loop round
rho, angle = np.hypot(*Y.T), np.unwrap(np.arctan2(*Y.T[::-1]))
omega = abs(np.polyfit(t[late], angle[late], 1)[0])
print(f"period of shedding from the codes: {2 * np.pi / omega:.2f} D/U, Strouhal number {omega / 2 / np.pi:.3f}")

fig, ax = plt.subplots(1, 2, figsize=(11, 3.8))
ax[0].plot(*Y.T, color=ORANGE, lw=0.8); ax[0].set(aspect="equal", title="codes, loop made round")
ax[1].plot(t, rho, color=ORANGE); ax[1].set(xlabel="tU/D", title="radius: the strength of the shedding"); plt.tight_layout(); plt.show()
display(Math(rf"St=\frac{{\omega}}{{2\pi}}\frac DU={omega / 2 / np.pi:.3f}"))
''')
md(r"""
The angle runs with the frequency of vortex shedding, although the network has never seen a time.

## 7. Exercises

1. Use $h=4$, $8$ and $32$ hidden units. When does the test error stop falling?
2. Change the training set to every third snapshot. How many different phases does the network see now? Is the test error in the regular wake larger or smaller?
3. Add noise with the standard deviation $0.1\,s$, where $s$ is `scale`, to the input, but keep the clean data as the target. What does the network do with the noise?
4. Give the network a code that lies on a circle by construction, $\boldsymbol z=(\cos\theta,\sin\theta)$ with one number $\theta$, and train it for $tU/D>120$ only.
5. *Graduate.* Fit the Landau equation to the radius with the sparse regression of the section on governing equations. Does the law of the codes need more terms?
6. *Graduate.* Train encoder, decoder and a law $\dot{\boldsymbol z}=\boldsymbol g(\boldsymbol z)$ together, with a second term in the loss for the error of $\dot{\boldsymbol z}$.

<details><summary><b>Expected numbers</b></summary>

These numbers depend on the random start. We took the better of two or three starts, judged by the training error.

1. Test error with 4, 8, 16 and 32 units: @@one.4@@%, @@one.8@@%, @@one.16@@% and @@one.32@@%. From 16 on there is hardly any gain.
2. The period is @@two.p@@ time units, so the network sees @@two.n@@ phases in place of @@two.t@@. The test error for $tU/D>120$ rises from @@two.a@@% to @@two.b@@%.
3. In units of $s$, the error of a noisy input is @@three.in@@. After a network trained with noise it is @@three.out@@, after the one of section 3 @@three.old@@. If only the noise along the two directions of the codes were left, it would be @@three.two@@. So the network removes some of the noise, far less than one might hope.
4. The code on a circle has a test error of @@four.a@@%, a free code of one number @@four.b@@%, two POD modes @@four.c@@%. The angle has no ends, as the flow has none.
5. We averaged the radius over one period first, because the loop is not quite round. Then $\dot\rho=\rho\,(@@five.g@@-\beta\rho^2)$ ends at $\rho=@@five.end@@$. It leaves @@five.2@@% of $\dot\rho$ unexplained. With $\rho^5$ it is @@five.3@@%, with $\rho^7$ too @@five.4@@%. More terms help little.
6. There is no single number. Compare the forecast from $tU/D=60$ with that of exercise 5, at times the training has not seen.

</details>
""")
