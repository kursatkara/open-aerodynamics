md(r"""
# Bayesian estimation in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/bayesian-estimation.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/pitch-damping.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. One unknown on a grid
2. The Metropolis algorithm for three unknowns
3. The linear approximation, with derivatives from PyTorch
4. How good are the intervals? A test with 200 experiments
5. Graduate: a model that is wrong
6. Exercises
""")
md(r"""
## 0. Setup and data

The commented line installs the versions this notebook was tested with. The data are synthetic: a model is released at $A=10^\circ$ and swings with $f=2$ Hz and the damping ratio $\zeta=3\%$. Its angle is measured 20 times a second with normal errors of $\sigma=0.5^\circ$. The random numbers differ from those of the notes, and so do the results, a little.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@" "torch==@torch@"
import numpy as np
import matplotlib.pyplot as plt
import torch
from scipy.integrate import solve_ivp
from scipy.optimize import least_squares
from IPython.display import Math, display

torch.set_default_dtype(torch.float64)
plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"

TRUE = np.array([10.0, 2.0, 0.03])          # amplitude (degrees), frequency (Hz), damping ratio
SIGMA, DT = 0.5, 0.05


def swing(x, t):
    """Pitch angle after a release at rest: linear damping."""
    A, f, z = x
    w, q = 2 * np.pi * f, np.sqrt(1 - z**2)
    return A * np.exp(-z * w * t) * (np.cos(w * q * t) + z / q * np.sin(w * q * t))


rng = np.random.default_rng(1)
t = DT * np.arange(40)
y = swing(TRUE, t) + SIGMA * rng.standard_normal(t.size)

s = np.linspace(0, 2, 400)
plt.plot(s, swing(TRUE, s), color=GRAY, label="truth")
plt.plot(t, y, "o", color="k", ms=4, label="measured")
plt.xlabel("time, seconds"); plt.ylabel("pitch angle, degrees"); plt.legend(); plt.show()
''')
md(r"""
## 1. One unknown on a grid

**Intuition first.** Try every value of the damping ratio. Ask of each one: how well does it explain the data, and how plausible was it before? Multiply the two answers.

$$p(\zeta\mid\boldsymbol y)\propto e^{-\chi^2/2}\,p(\zeta),\qquad\chi^2=\sum_i\frac{(y_i-g_i(\zeta))^2}{\sigma^2}$$

Amplitude and frequency are taken as known here. We subtract the smallest $\chi^2$ before the exponential, since $e^{-\chi^2/2}$ would otherwise be too small for the computer when there are many data.
""")
code(r"""
z = np.linspace(-0.02, 0.12, 2001)
dz = z[1] - z[0]
prior = np.exp(-0.5 * ((z - 0.05) / 0.01)**2)               # expected before the test: 5 +- 1 percent

fig, ax = plt.subplots(1, 3, figsize=(12, 3.4), sharey=True)
for a, n in zip(ax, [10, 20, 40]):
    chi2 = np.array([np.sum(((y[:n] - swing([10, 2, v], t[:n])) / SIGMA)**2) for v in z])
    like = np.exp(-0.5 * (chi2 - chi2.min()))
    post = like * prior
    like, pr, post = (q / (q.sum() * dz) for q in (like, prior, post))
    m = np.sum(z * post) * dz
    sd = np.sqrt(np.sum((z - m)**2 * post) * dz)
    a.plot(100 * z, pr, color=GRAY, label="prior"); a.plot(100 * z, like, "--", color=BLUE, label="likelihood")
    a.plot(100 * z, post, color=ORANGE, lw=2.5, label="posterior"); a.axvline(3, color="k", ls=":")
    a.set(title=f"{n} angles: {100*m:.2f} $\\pm$ {100*sd:.2f}%", xlabel="damping ratio, percent", xlim=(0, 10))
ax[0].legend(); plt.show()
""")
md(r"""
## 2. The Metropolis algorithm for three unknowns

A grid with 1000 values for each of three unknowns has $10^9$ points. A random walk spends its time only where the probability is.

1. Propose a step.
2. Accept it with the probability $\min(1,p'/p)$. We compare logarithms, which is safe for very small numbers.
3. If it is rejected, count the old point again. Forgetting this is the most common error.
""")
code(r'''
def log_post(x, t, y):
    A, f, z = x
    if A <= 0 or abs(z) >= 1:                                # outside of what is possible: probability zero
        return -np.inf
    return -0.5 * np.sum(((y - swing(x, t)) / SIGMA)**2)     # constant prior


def metropolis(logp, x0, step, n, rng):
    """Random walk with normal steps of the covariance step. Returns the points and the share of accepted steps."""
    L, x, lp = np.linalg.cholesky(step), np.array(x0, float), logp(x0)
    chain, accepted = np.empty((n, len(x))), 0
    for i in range(n):
        new = x + L @ rng.standard_normal(len(x))
        ln = logp(new)
        if np.log(rng.random()) < ln - lp:
            x, lp, accepted = new, ln, accepted + 1
        chain[i] = x
    return chain, accepted / n


first = np.diag([0.2, 0.003, 0.003])**2                      # a guess for the first, short walk
walk, _ = metropolis(lambda x: log_post(x, t, y), [8, 2.03, 0.08], first, 4000, rng)
step = 2.4**2 / 3 * np.cov(walk[1500:].T)                    # the shape of the posterior, found by the first walk
chain, rate = metropolis(lambda x: log_post(x, t, y), walk[-1], step, 20000, rng)
print(f"accepted: {100*rate:.0f}%")
''')
code(r'''
def correlation_time(x):
    """Sum of the autocorrelations, up to the first one below 0.02."""
    d = x - x.mean()
    n = len(d)
    F = np.fft.rfft(d, 2 * n)
    r = np.fft.irfft(F * F.conj())[:n].real
    r /= r[0]
    end = np.argmax(r < 0.02)
    return 1 + 2 * r[1:end].sum()


for name, v, unit, true in zip(["A", "f", "zeta"], (chain * [1, 1, 100]).T, ["deg", "Hz", "%"], TRUE * [1, 1, 100]):
    lo, hi = np.percentile(v, [2.5, 97.5])
    tau = correlation_time(v)
    print(f"{name:>4} = {v.mean():7.3f} +- {v.std():.4f} {unit:3}  95%: {lo:.3f} to {hi:.3f}  true {true:g}   tau = {tau:.0f}, independent samples {len(v)/tau:.0f}")
print(f"correlation of A and zeta: {np.corrcoef(chain[:, 0], chain[:, 2])[0, 1]:.2f}")

fig, ax = plt.subplots(1, 3, figsize=(12, 3.6))
ax[0].plot(100 * walk[:1000, 2], color=ORANGE, lw=0.8); ax[0].set(xlabel="step of the first walk", ylabel="damping ratio, percent")
ax[1].plot(chain[::20, 0], 100 * chain[::20, 2], ".", color=ORANGE, ms=3); ax[1].plot(10, 3, "ko"); ax[1].set(xlabel="amplitude, degrees")
ax[2].hist(100 * chain[:, 2], 40, density=True, color=ORANGE, alpha=0.6); ax[2].axvline(3, color="k", ls="--"); ax[2].set(xlabel="damping ratio, percent")
plt.tight_layout(); plt.show()
''')
md(r"""
Predictions follow in the same way: compute the angle for every sample, and look at the spread. No formula for error propagation is needed.
""")
code(r"""
s = np.linspace(0, 6, 600)
curves = np.array([swing(x, s) for x in chain[::100]])
lo, hi = np.percentile(curves, [2.5, 97.5], axis=0)
plt.fill_between(s, lo, hi, color=ORANGE, alpha=0.4, label="95% of the samples")
plt.plot(s, swing(TRUE, s), color="k", lw=0.8, label="truth"); plt.plot(t, y, "o", color="k", ms=3)
plt.xlabel("time, seconds"); plt.ylabel("pitch angle, degrees"); plt.legend(); plt.show()
""")
md(r"""
## 3. The linear approximation, with derivatives from PyTorch

Close to the best point $\hat{\boldsymbol x}$ the model is almost linear. Then the posterior is normal, with the covariance

$$\mathbf C=\left(\frac{\mathbf J^{\mathsf T}\mathbf J}{\sigma^2}\right)^{-1},\qquad J_{ij}=\frac{\partial g_i}{\partial x_j}$$

PyTorch gives the derivatives $\mathbf J$ of any model that is written with its functions. This is hundreds of times faster than the walk, but only valid if the posterior is really close to normal.
""")
code(r"""
def swing_t(x, t):
    A, f, z = x
    w, q = 2 * torch.pi * f, torch.sqrt(1 - z**2)
    return A * torch.exp(-z * w * t) * (torch.cos(w * q * t) + z / q * torch.sin(w * q * t))


tt = torch.tensor(t)


def normal_approximation(y, x0=(9.5, 2.01, 0.04)):
    jac = lambda x: torch.autograd.functional.jacobian(lambda v: swing_t(v, tt), torch.tensor(x)).numpy()
    fit = least_squares(lambda x: (swing(x, t) - y) / SIGMA, x0, jac=lambda x: jac(x) / SIGMA, x_scale=[1, 0.01, 0.01])
    return fit.x, np.linalg.inv(fit.jac.T @ fit.jac), 2 * fit.cost


best, C, chi2 = normal_approximation(y)
print("best:   ", np.round(best, 4), "  chi2 =", round(chi2, 1), "for", t.size, "angles")
print("normal: ", np.round(np.sqrt(np.diag(C)), 4))
print("walk:   ", np.round(chain.std(axis=0), 4))
""")
md(r"""
## 4. How good are the intervals? A test with 200 experiments

A 95% interval should contain the true value in 95 of 100 experiments. With synthetic data we can test it. Do this for your own estimator before you use it on real data.
""")
code(r"""
inside = 0
for k in range(200):
    yk = swing(TRUE, t) + SIGMA * rng.standard_normal(t.size)
    x, Ck, _ = normal_approximation(yk)
    inside += abs(x[2] - TRUE[2]) < 1.96 * np.sqrt(Ck[2, 2])
print(f"the 95% interval contains the true damping in {inside} of 200 experiments ({inside/2:.0f}%)")
""")
md(r"""
## 5. Graduate: a model that is wrong

Blunt capsules often amplify small oscillations and damp large ones:

$$\ddot\theta+2\omega(\zeta_0+\zeta_2\theta^2)\dot\theta+\omega^2\theta=0$$

With $\zeta_0<0$ the oscillation ends at the amplitude $2\sqrt{-\zeta_0/\zeta_2}$, not at rest. We fit it with the linear model and with the right one, and compare $\chi^2$ and $\mathrm{BIC}=\chi^2_{\min}+k\ln n$.
""")
code(r"""
def capsule(x, t):
    A, f, z0, z2 = x
    w = 2 * np.pi * f
    rhs = lambda _, u: [u[1], -2 * w * (z0 + z2 * u[0]**2) * u[1] - w**2 * u[0]]
    return solve_ivp(rhs, (0, t[-1]), [A, 0], t_eval=t, rtol=1e-8, atol=1e-8).y[0]


T = DT * np.arange(120)
odd = np.array([10, 2, -0.01, 0.0025])
Y = capsule(odd, T) + SIGMA * rng.standard_normal(T.size)

fits = {}
for name, model, x0, scale in [("linear damping", swing, [9, 2, 0.02], [1, 0.01, 0.01]), ("angle-dependent", capsule, [9, 2, 0.0, 0.001], [1, 0.01, 0.01, 0.001])]:
    fit = least_squares(lambda x: (model(x, T) - Y) / SIGMA, x0, x_scale=scale)
    sd = np.sqrt(np.diag(np.linalg.inv(fit.jac.T @ fit.jac)))
    fits[name] = (model, fit.x)
    print(f"{name:16} zeta(0) = {100*fit.x[2]:6.2f} +- {100*sd[2]:.2f} %   chi2 = {2*fit.cost:5.0f}   BIC = {2*fit.cost + len(x0)*np.log(T.size):5.0f}")
x = fits["angle-dependent"][1]
display(Math(rf"\text{{final amplitude: }}2\sqrt{{-\zeta_0/\zeta_2}}={2*np.sqrt(-x[2]/x[3]):.1f}^\circ\ \text{{(true: }}4^\circ)"))

fig, ax = plt.subplots(2, 1, figsize=(9, 5), sharex=True)
for a, (name, (model, x)), c in zip(ax, fits.items(), [RED, ORANGE]):
    a.plot(T, Y - model(x, T), "o-", ms=3, lw=0.8, color=c); a.axhspan(-2 * SIGMA, 2 * SIGMA, color=GRAY, alpha=0.2); a.set(title=name, ylabel="residual, degrees", ylim=(-3.5, 3.5))
ax[1].set_xlabel("time, seconds"); plt.tight_layout(); plt.show()
""")
md(r"""
## 6. Exercises

1. Add a normal prior of $5\pm1\%$ on $\zeta$ to `log_post`. How do the mean and the width change with 10, 20 and 40 angles?
2. Take steps that are ten times smaller, and ten times larger. Compare the share of accepted steps and the correlation time.
3. Treat the noise as unknown too: add $\sigma$ to $\boldsymbol x$ and the term $-n\ln\sigma$ to the logarithm. Is 0.5° found?
4. In section 4, replace the normal errors by errors that are correlated in time, for example a moving average of five. How often is the true value inside now? What does this say about a camera that vibrates?
5. Write the random walk for the capsule model, and plot the posterior of the final amplitude.

<details><summary><b>Expected numbers</b></summary>

1. $\zeta=@@one.10@@\%$, $@@one.20@@\%$ and $@@one.40@@\%$ with 10, 20 and 40 angles. The true value is 3%. The prior was wrong, and enough data correct it.
2. Accepted: @@two.a@@% with small steps, @@two.b@@% with those of section 2, @@two.c@@% with large ones. The correlation times are about @@two.ta@@, @@two.tb@@ and @@two.tc@@ steps. Small and large steps both waste the walk. The last number is itself uncertain, because so few steps were accepted.
3. $\sigma=@@three@@$ degrees, so 0.5° is found. The width of $\zeta$ stays at @@three.z@@% (@@three.z0@@% with known noise).
4. With a moving average of five, scaled to the same size of 0.5°, the 95% interval contains the true damping in only @@four.z@@% of 400 experiments. Errors with a memory hold less information than the formula believes. A camera that vibrates makes the interval too narrow, and nothing in the fit warns you except the pattern of the residuals.
5. $@@five@@$ degrees. The value that was put in is 4°.

</details>

**Sources:** D. S. Sivia and J. Skilling, *Data Analysis: A Bayesian Tutorial*, 2006. N. Metropolis et al., J. Chem. Phys. 21, 1953. G. O. Roberts and J. S. Rosenthal, Statistical Science 16, 2001. A. Kassem et al., Aerospace Science and Technology, 2025.
""")
