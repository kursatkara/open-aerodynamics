md(r"""
# Surrogate models in PyTorch

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/surrogate-models.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/fool-the-surrogate.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The data: runs of a flow solver
2. A polynomial and a network, compared on test runs
3. Outside the data
4. The best airfoil, and the solver's answer
5. Graduate: a test that is too easy
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with. A CPU is enough.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "torch==@torch@" "matplotlib==@matplotlib@"
import itertools, os, re, json, urllib.request
import numpy as np
import torch
from torch import nn
import matplotlib.pyplot as plt

torch.set_default_dtype(torch.float64)
torch.set_num_threads(1)
plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
''')
md(r"""
## 1. The data: runs of a flow solver

NACA 4-digit airfoils at $Re=3\cdot10^6$, transition fixed at 5% of the chord. The solver couples a panel method with integral boundary layers. Each row holds the angle of attack in degrees, the camber $m$, the thickness $t$, the lift coefficient, and the drag in counts ($10^{-4}$).

The training runs fill the box $0\le\alpha\le10°$, $0\le m\le0.06$, $0.09\le t\le0.18$.
""")
code(r'''
FILE = "surrogates.js"                                              # the file that the web page uses
path = "src/shared/" + FILE if os.path.exists("src/shared/" + FILE) else FILE
if not os.path.exists(path):
    path, _ = urllib.request.urlretrieve("https://raw.githubusercontent.com/kursatkara/open-aerodynamics/master/src/shared/" + FILE, FILE)
text = open(path, encoding="utf8").read()
text = text[text.index("const SURR = ") + len("const SURR = "):]
text = re.sub(r"\n(train|test|lost|family|foils|nets|optima|loop): ", r'\n"\1": ', text)       # names in quotes, as JSON wants them
S = json.JSONDecoder().raw_decode(text)[0]

train, test, family = (np.array(S[k]) for k in ("train", "test", "family"))
print(len(train), "training runs,", len(test), "test runs,", len(S["lost"]), "runs without a solution")
fig, ax = plt.subplots(1, 2, figsize=(11, 3.6))
for a, k, name in ((ax[0], 3, "$c_l$"), (ax[1], 4, "drag, counts")):
    p = a.scatter(train[:, 0], train[:, k], c=100 * train[:, 1], s=14, cmap="viridis"); a.set(xlabel="angle of attack, degrees", ylabel=name)
fig.colorbar(p, label="camber, %"); plt.tight_layout(); plt.show()
''')
md(r"""
## 2. A polynomial and a network, compared on test runs

**Intuition first.** The lift is almost a plane in $(\alpha,m)$. The drag has a gentle bucket. Neither needs a large model, so a polynomial fitted by least squares is a serious competitor.
""")
code(r'''
def scale(q):
    """Inputs to -1..1 in the box of the training runs."""
    return (np.atleast_2d(q)[:, :3] - [5, 0.03, 0.135]) / [5, 0.03, 0.045]


def polynomial(T, k, degree):
    powers = [p for p in itertools.product(range(degree + 1), repeat=3) if sum(p) <= degree]
    row = lambda q: np.stack([np.prod(scale(q)**np.array(p), axis=1) for p in powers], axis=1)
    c = np.linalg.lstsq(row(T), T[:, k], rcond=None)[0]
    return lambda q: row(q) @ c


def network(T, k, seed=0, h=8, decay=1e-5, steps=1500):
    """One hidden layer with tanh, trained with L-BFGS on all runs together."""
    torch.manual_seed(seed)
    net = nn.Sequential(nn.Linear(3, h), nn.Tanh(), nn.Linear(h, 1))
    m, s = T[:, k].mean(), T[:, k].std()
    X, Y = torch.tensor(scale(T)), torch.tensor((T[:, k] - m) / s)[:, None]
    opt = torch.optim.LBFGS(net.parameters(), max_iter=steps, history_size=50, line_search_fn="strong_wolfe",
                            tolerance_grad=1e-9, tolerance_change=1e-13)

    def closure():
        opt.zero_grad()
        loss = ((net(X) - Y)**2).mean() + decay * sum((p**2).sum() for p in net.parameters())
        loss.backward()
        return loss

    opt.step(closure)
    return lambda q: net(torch.tensor(scale(q))).detach().numpy().ravel() * s + m


rms = lambda model, T, k: np.sqrt(np.mean((model(T) - T[:, k])**2))
sizes, table = [20, 40, 80, 160, len(train)], []
for n in sizes:
    T = train[:n]
    row = [rms(polynomial(T, 4, 2), test, 4), rms(polynomial(T, 4, 3), test, 4) if n > 20 else np.nan,
           np.median([rms(network(T, 4, s), test, 4) for s in range(3)])]
    table.append(row); print(f"{n:3d} runs: error in drag, counts: quadratic {row[0]:.2f}, cubic {'left out (20 coefficients for 20 runs)' if n <= 20 else format(row[1], '.2f')}, network {row[2]:.2f}")
for y, name, c in zip(np.array(table).T, ("quadratic, 10 coefficients", "cubic, 20 coefficients", "network, 41 weights"), (GRAY, BLUE, ORANGE)):
    plt.loglog(sizes, y, "o-", color=c, label=name)
plt.xlabel("training runs"); plt.ylabel("error in drag, counts"); plt.legend(); plt.show()
''')
md(r"""
## 3. Outside the data

Now the same networks for the NACA 2412 from $-6°$ to beyond $10°$, against the solver.
""")
code(r'''
foil = np.array(S["foils"]["2412"])
a = np.linspace(-6, foil[:, 0].max(), 200)
nets = [network(train, 4, s) for s in range(4)]
q = np.c_[a, np.full_like(a, 0.02), np.full_like(a, 0.12)]
plt.axvspan(0, 10, color="#f3efe9", label="angles of the training runs")
for net in nets:
    plt.plot(a, net(q), color=ORANGE, lw=1.3)
cubic = polynomial(train, 4, 3); plt.plot(a, cubic(q), "--", color=BLUE, label="cubic")
plt.plot(foil[:, 0], foil[:, 2], "ko", ms=4, label="solver"); plt.xlabel("angle of attack, degrees"); plt.ylabel("drag, counts"); plt.legend(); plt.show()
last = foil[-1]; at = [last[0], 0.02, 0.12]
print(f"at {last[0]:.0f}°: solver {last[2]:.0f} counts, networks {', '.join(f'{net(at)[0]:.0f}' for net in nets)}, cubic {cubic(at)[0]:.0f}")
''')
md(r"""
## 4. The best airfoil, and the solver's answer

We search for the largest lift-to-drag ratio with a surrogate, first inside the box, then in a wider one. The solver is not part of this notebook, so we compare with the solutions stored in the file: the closest run we have, and the table of optima from the web page.
""")
code(r'''
def best(L, D, box, n=41):
    grid = np.stack(np.meshgrid(*[np.linspace(*b, n) for b in box], indexing="ij"), -1).reshape(-1, 3)
    d = D(grid); ratio = np.where(d > 20, 1e4 * L(grid) / d, 0)
    i = ratio.argmax()
    return ratio[i], grid[i]


inside, wide = [(0, 10), (0, 0.06), (0.09, 0.18)], [(0, 14), (0, 0.09), (0.06, 0.21)]
for n in (20, 80, len(train)):
    L, D = network(train[:n], 3), network(train[:n], 4)
    for name, box in (("inside", inside), ("wide  ", wide)):
        r, p = best(L, D, box); print(f"{n:3d} runs, {name}: promised {r:5.1f} at {p[0]:5.2f}°, m = {p[1]:.3f}, t = {p[2]:.3f}")
print("\nFrom the web page (its own networks): runs, box, promised, angle, m, t, solver")
for o in S["optima"]:
    print("  ", *o)
''')
md(r"""
The winners sit at the **edges** of the box. This is typical: it says that the box was too small, or that the surrogate is wrong outside. Only the solver can decide which.

## 5. Graduate: a test that is too easy

Eight airfoils with eleven angles each. We test in four rounds, once with single runs kept at random and once with whole airfoils.
""")
code(r'''
rng = np.random.default_rng(3)
names = np.unique(family[:, 1:3], axis=0, return_inverse=True)[1].ravel()
rounds = {"single runs": rng.permutation(len(family)) % 4, "whole airfoils": names % 4}
for name, r in rounds.items():
    errors = []
    for seed in range(3):
        e2 = [rms(network(family[r != i], 4, seed, decay=1e-6), family[r == i], 4)**2 for i in range(4)]
        errors.append(np.sqrt(np.mean(e2)))
    print(f"{name:15s}: error in drag {np.round(errors, 1)} counts")
''')
md(r"""
The random split promises an accuracy that a new airfoil does not get.

## 6. Exercises

1. Use $h=2$, 4 and 16 hidden units. When does the test error stop falling?
2. Fit the ratio $c_l/c_d$ directly instead of lift and drag. Is the search for the best airfoil more or less reliable?
3. Remove all runs with $\alpha>7°$. How large is the error at 10°?
4. Train ten networks and plot the error of their mean against their spread at the test runs. Is the spread a good warning?
5. *Graduate.* Replace the network by the Gaussian process of the section on Gaussian processes, and compare its standard deviation outside the box with the true error.
6. *Graduate.* Let the networks also predict the pressure distribution, and compute the lift from it. Is this lift better than the direct prediction?
""")
