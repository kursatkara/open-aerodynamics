md(r"""
# Gaussian processes and multifidelity models in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/gaussian-processes.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/next-run.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. A Gaussian process in twenty lines
2. The likelihood, maximized with PyTorch
3. Averaging over the length scale
4. The best angle of attack in a few runs
5. Graduate: two levels of data
6. Graduate: two dimensions
7. Exercises
""")
md(r"""
## 0. Setup and data

The commented line installs the versions this notebook was tested with. The data are lift-to-drag ratios of the NACA 4412 with free transition, computed by us with a panel method coupled to boundary layers. $Re=6$ million plays the expensive source, $Re=3$ million the cheap one.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@" "torch==@torch@"
import numpy as np
import matplotlib.pyplot as plt
import torch
from scipy.interpolate import CubicSpline
from scipy.linalg import cho_factor, cho_solve
from scipy.stats import norm
from IPython.display import Math, display

torch.set_default_dtype(torch.float64)
plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"

alpha = np.arange(-6, 13)                                       # degrees
dear = np.array([-29.4, -12.6, 5.5, 24.4, 43.8, 63.6, 83.9, 104, 122.9, 141.4, 155.5, 151.4, 139.5, 132.9, 129.7, 127, 124, 120.5, 116.4])
alpha_c = np.arange(-8, 16)
cheap = np.array([-49.8, -38.7, -25.9, -11, 5.5, 22.8, 40.6, 58.9, 77, 97.4, 118.6, 147.1, 153.4, 146.6, 133.5, 121, 114.7, 111.3, 107.9, 104.2, 100, 93.3, 89.3, 81])
low = CubicSpline(alpha_c, cheap)                               # the cheap source as a function
SIGMA = 1.0                                                     # scatter of the runs
""")
md(r"""
## 1. A Gaussian process in twenty lines

**Intuition first.** Nearby points have similar values. The covariance $k(x,x')=s^2e^{-(x-x')^2/2l^2}$ says how similar. The estimate is then a weighted sum of the data, and the variance tells how far away they are:

$$m(x)=m_0+\boldsymbol k^{\mathsf T}\mathbf K^{-1}(\boldsymbol y-m_0),\qquad v(x)=s^2-\boldsymbol k^{\mathsf T}\mathbf K^{-1}\boldsymbol k$$
""")
code(r'''
def kernel(a, b, l, s):
    return s**2 * np.exp(-(np.subtract.outer(a, b))**2 / (2 * l**2))


def gp(x, y, t, l, s, sigma=SIGMA, m0=None):
    """Mean and standard deviation at the points t."""
    m0 = np.mean(y) if m0 is None else m0
    K = cho_factor(kernel(x, x, l, s) + sigma**2 * np.eye(len(x)))
    k = kernel(x, t, l, s)
    return m0 + k.T @ cho_solve(K, y - m0), np.sqrt(np.maximum(s**2 - np.sum(k * cho_solve(K, k), axis=0), 0))


m, sd = gp(np.array([0.0]), np.array([6.0]), np.array([2.0]), 2, 10, 0, 0)      # example 1
print(f"example 1: {m[0]:.2f} +- {sd[0]:.2f}")

y_of = dict(zip(alpha, dear))
X = np.array([-4, 1, 7, 11]); Y = np.array([y_of[a] for a in X])
t = np.linspace(-6, 12, 200)


def picture(ax, X, m, sd, title=""):
    ax.fill_between(t, m - 2 * sd, m + 2 * sd, color=ORANGE, alpha=0.2); ax.plot(t, m, color=ORANGE)
    ax.plot(alpha, dear, "o", mfc="white", mec=GRAY, ms=5); ax.plot(X, [y_of[a] for a in X], "ko", ms=7)
    ax.set(xlabel=r"$\alpha$, degrees", ylabel="$L/D$", ylim=(-80, 200), title=title)


fig, axes = plt.subplots(1, 3, figsize=(15, 3.8), sharey=True)
for ax, l in zip(axes, (1.5, 4.6, 15)): picture(ax, X, *gp(X, Y, t, l, 59), f"l = {l}°")
plt.show()
''')
md(r"""
## 2. The likelihood, maximized with PyTorch

$$\ln p(\boldsymbol y)=-\tfrac12\boldsymbol d^{\mathsf T}\mathbf K^{-1}\boldsymbol d-\tfrac12\ln\det\mathbf K-\tfrac n2\ln2\pi$$

PyTorch differentiates through the Cholesky factorization, so no gradient has to be derived by hand. The logarithms of $l$ and $s$ are the unknowns, which keeps both positive.
""")
code(r"""
def log_likelihood(p, x, d, sigma=SIGMA):
    l, s = torch.exp(p[0]), torch.exp(p[1])
    K = s**2 * torch.exp(-(x[:, None] - x[None, :])**2 / (2 * l**2)) + (sigma**2 + 1e-10) * torch.eye(len(x))
    L = torch.linalg.cholesky(K)
    w = torch.cholesky_solve(d[:, None], L)[:, 0]
    return -0.5 * d @ w - torch.log(torch.diag(L)).sum() - 0.5 * len(x) * np.log(2 * np.pi)


def fit(X, Y, bounds=((1.5, 15), (10, 200))):
    x, d = torch.tensor(np.array(X, float)), torch.tensor(np.array(Y) - np.mean(Y))
    lo, hi = torch.log(torch.tensor(bounds, dtype=torch.float64)).T
    best = None
    for start in (0.3, 0.7):                                    # two starts, since there can be two maxima
        q = torch.logit(torch.tensor([start, start])).requires_grad_()
        opt = torch.optim.LBFGS([q], lr=0.5, max_iter=100, line_search_fn="strong_wolfe")

        def loss():
            opt.zero_grad(); L = -log_likelihood(lo + (hi - lo) * torch.sigmoid(q), x, d); L.backward(); return L
        opt.step(loss)
        with torch.no_grad():
            p = lo + (hi - lo) * torch.sigmoid(q); v = log_likelihood(p, x, d).item()
        if best is None or v > best[2]: best = (*torch.exp(p).tolist(), v)
    return best


l, s, top = fit(X, Y)
print(f"l = {l:.2f} degrees, s = {s:.0f}, log likelihood {top:.2f}")
assert abs(l - 4.6) < 0.2
""")
md(r"""
## 3. Averaging over the length scale

Four runs do not fix $l$. In place of the best value we can take all values, each weighted with its likelihood. The mixture has the mean $\sum w_im_i$ and the variance $\sum w_i(v_i+m_i^2)-m^2$. The band becomes wider, and it now depends on what we thought possible before the runs: here $l$ from 1.5° to 15° and $s$ from 10 to 200, evenly in their logarithms.
""")
code(r"""
grid = [(a, b) for a in np.geomspace(1.5, 15, 40) for b in np.geomspace(10, 200, 40)]     # all equally likely before the data
d = torch.tensor(Y - Y.mean()); x = torch.tensor(X.astype(float))
logp = np.array([log_likelihood(torch.log(torch.tensor(q)), x, d).item() for q in grid])
w = np.exp(logp - logp.max()); w /= w.sum()
M = np.array([gp(X, Y, t, *q) for q in grid])                   # (1600, 2, 200)
mean = w @ M[:, 0]
sd = np.sqrt(w @ (M[:, 1]**2 + M[:, 0]**2) - mean**2)
fig, axes = plt.subplots(1, 2, figsize=(13, 4), sharey=True)
picture(axes[0], X, *gp(X, Y, t, l, s), "best l and s"); picture(axes[1], X, mean, sd, "average over l and s"); plt.show()
print(f"mean width of the band: {np.mean(gp(X, Y, t, l, s)[1]):.1f} and {sd.mean():.1f}")
""")
md(r"""
## 4. The best angle of attack in a few runs

The expected improvement over the best value $y^*$ is $G=(m-y^*)\,\Phi(z)+\sqrt v\,\varphi(z)$ with $z=(m-y^*)/\sqrt v$. We run where it is largest, fit again, and repeat.
""")
code(r"""
def expected_gain(m, sd, best):
    z = (m - best) / np.maximum(sd, 1e-9)
    return (m - best) * norm.cdf(z) + sd * norm.pdf(z)


runs = [-4, 1, 7, 11]
for k in range(4):
    values = [y_of[a] for a in runs]
    l, s, _ = fit(runs, values)
    free = np.array([a for a in alpha if a not in runs])
    G = expected_gain(*gp(np.array(runs), np.array(values), free, l, s), max(values))
    print(f"{len(runs)} runs, best {max(values):.1f}; next {free[G.argmax()]:3d} deg with expected gain {G.max():.2f}")
    if G.max() < 0.1: break
    runs.append(int(free[G.argmax()]))
print("best angle:", max(runs, key=y_of.get), " maximum of all runs at", alpha[dear.argmax()])
assert max(runs, key=y_of.get) == alpha[dear.argmax()]
""")
md(r"""
## 5. Graduate: two levels of data

$$y_{\text{exp}}(x)=\rho\,y_{\text{cheap}}(x)+d(x)$$

With a very uncertain $\rho$ this is again one Gaussian process, with the covariance $B\,y_{\text{cheap}}(x)\,y_{\text{cheap}}(x')+k_d(x,x')$ and a large $B$. So the code of section 1 needs one more term.
""")
code(r"""
def gp_two(x, y, t, l, s, sigma=SIGMA, B=1e3):
    cov = lambda a, b: B * np.outer(low(a), low(b)) + kernel(a, b, l, s)
    K = cov(x, x) + sigma**2 * np.eye(len(x)); k = cov(x, t)
    w = np.linalg.solve(K, k)
    v = np.diag(cov(t, t)) - np.sum(k * w, axis=0)
    return w.T @ y, np.sqrt(np.maximum(v, 0)), -0.5 * y @ np.linalg.solve(K, y) - 0.5 * np.linalg.slogdet(K)[1]


def test(X, m, sd):
    keep = ~np.isin(alpha, X)
    e, r = m[keep] - dear[keep], np.sqrt(sd[keep]**2 + SIGMA**2)
    return f"error {np.sqrt(np.mean(e**2)):.1f}, {np.sum(np.abs(e) < 2 * r)} of {keep.sum()} inside the band"


X5 = np.array([-6, -1, 4, 8, 12]); Y5 = np.array([y_of[a] for a in X5])
l1, s1, _ = fit(X5, Y5)
l2, s2 = max(((a, b) for a in np.geomspace(1.5, 15, 30) for b in np.geomspace(2, 40, 30)), key=lambda q: gp_two(X5, Y5, t[:1], *q)[2])
rho = np.linalg.solve(kernel(X5, X5, l2, s2) + np.eye(5), low(X5)) @ Y5 / (np.linalg.solve(kernel(X5, X5, l2, s2) + np.eye(5), low(X5)) @ low(X5))
print("expensive runs alone:", test(X5, *gp(X5, Y5, alpha, l1, s1)))
print("with the cheap curve:", test(X5, *gp_two(X5, Y5, alpha, l2, s2)[:2]), f"   rho = {rho:.2f}, l = {l2:.1f}, s = {s2:.1f}")
fig, axes = plt.subplots(1, 2, figsize=(13, 4), sharey=True)
picture(axes[0], X5, *gp(X5, Y5, t, l1, s1), "five expensive runs"); picture(axes[1], X5, *gp_two(X5, Y5, t, l2, s2)[:2], "with the cheap curve")
axes[1].plot(t, low(t), "--", color=BLUE); plt.show()
""")
md(r"""
## 6. Graduate: two dimensions

The covariance of two inputs is a product with one length scale for each. A long length scale means that the output hardly depends on this input, so the likelihood also tells which inputs matter. The test function is the lift slope of an elliptic wing with the Prandtl–Glauert correction, $a=2\pi\Lambda/(2+\Lambda\sqrt{1-M^2})$, in the aspect ratio $\Lambda$ and the Mach number $M$.
""")
code(r"""
rng = np.random.default_rng(0)
f = lambda u: 2 * np.pi * u[:, 0] / (2 + u[:, 0] * np.sqrt(1 - u[:, 1]**2))
box = np.array([[3, 15], [0, 0.7]])
U = box[:, 0] + np.ptp(box, axis=1) * (np.stack([rng.permutation(16), rng.permutation(16)], axis=1) + 0.5) / 16      # Latin hypercube
Z = torch.tensor((U - box[:, 0]) / np.ptp(box, axis=1)); d = torch.tensor(f(U)); mu = d.mean()
q = torch.zeros(3, requires_grad=True)
cov = lambda a, b: torch.exp(2 * q[2]) * torch.exp(-0.5 * (((a[:, None] - b[None]) / torch.exp(q[:2]))**2).sum(-1))
opt = torch.optim.LBFGS([q], lr=0.5, max_iter=200, line_search_fn="strong_wolfe")


def loss():
    opt.zero_grad()
    L = torch.linalg.cholesky(cov(Z, Z) + 1e-6 * torch.eye(16))
    v = torch.linalg.solve_triangular(L, (d - mu)[:, None], upper=False)
    J = 0.5 * (v**2).sum() + torch.log(torch.diag(L)).sum(); J.backward(); return J


opt.step(loss)
T = rng.uniform(size=(2000, 2))
with torch.no_grad():
    pred = mu + cov(torch.tensor(T), Z) @ torch.linalg.solve(cov(Z, Z) + 1e-6 * torch.eye(16), d - mu)
err = pred.numpy() - f(box[:, 0] + np.ptp(box, axis=1) * T)
print(f"16 runs: length scales {np.exp(q.detach().numpy()[:2]).round(2)} of the range, error {np.sqrt(np.mean(err**2)):.3f} (spread of the function {f(U).std():.2f})")
assert np.sqrt(np.mean(err**2)) < 0.1 * f(U).std()
""")
md(r"""
## 7. Exercises

**1.** Replace the covariance by the Matérn covariance $s^2(1+\sqrt3\,r/l)\,e^{-\sqrt3\,r/l}$, $r=|x-x'|$. How do the band and the likelihood change?

**2.** Write a loop that leaves out each of the five runs in turn, and compare with the formula in the notes.

**3.** Start the search of section 4 from only two runs, −6° and 12°. How many runs does it need? Can you find a start for which it fails?

**4. Graduate.** Use the cheap curve in the search of section 4. Where does the first new run go?

**5. Graduate.** Give the cheap source gaps: use only every third point of it. Then both levels are Gaussian processes. Build the covariance matrix of all data together and fit it.

<details><summary><b>Expected numbers</b></summary>

1. For the four runs of section 1, with $l$ and $s$ fitted to each: mean width of the band @@one.aw@@ with the Gaussian covariance and @@one.bw@@ with Matérn. The likelihood is nearly the same, $\ln p=@@one.av@@$ and $@@one.bv@@$. So four runs cannot tell which one is right, but the band depends on it.
2. The errors at the five runs are $@@two@@$, with the standard deviations $@@two.s@@$. We kept $l$, $s$ and the mean of all five runs. Then the loop and the formula agree to rounding.
3. From −6° and 12° the search @@three.ok@@ the maximum at 4° with @@three.n@@ runs in all. We tried all @@three.all@@ pairs of even angles: it fails for @@three.f@@ of them. It stops at 5°, where $L/D$ is 151.4 and not 155.5, because the smooth curve expects no gain at 4°.
4. To @@four@@°, where $L/D=@@four.y@@$. This is already the maximum.
5. Error at the runs left out: @@five.one@@ from the five expensive runs alone, @@five.full@@ with the whole cheap curve, @@five.gaps@@ with every third point of it.

</details>
""")
code("# Your work")
