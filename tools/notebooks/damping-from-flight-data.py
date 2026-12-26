md(r"""
# Pitch damping from flight data in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/damping-from-flight-data.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/ballistic-range.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. A synthetic shot in a ballistic range
2. Fit the equation of motion: nonlinear least squares
3. Is the stated uncertainty right? Four hundred shots
4. Two coefficients, two amplitudes
5. Samples of the posterior, and what they say about the limit cycle
6. Numerical damping of a loosely coupled simulation
7. Combine a test with a biased simulation
8. Exercises

All data are made in this notebook. No measured or simulated flow data are used.
""")
md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.optimize import least_squares

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#b3261e", "#7d8894"
""")
md(r"""
## 1. A synthetic shot

Per diameter flown the motion of the model is

$$\alpha''=\left[k(C_D-C_{L\alpha})+\tfrac\kappa2\,C(\alpha)\right]\alpha'+\kappa\,C_{m\alpha}\,\alpha,\qquad C(\alpha)=C_0+C_2\left(\frac{\alpha}{10^\circ}\right)^2$$

The model is the one of M. Schoenenberger and E. M. Queen (2008), with $k=\rho Sd/2m$ and $\kappa=\rho Sd^3/2I$. We choose $C_0=0.30$ and $C_2=-0.47$: driven at small angles, damped beyond 8°.

The integrator below follows **many flights at once** (one per row of `p`). This makes the later sections fast.
""")
code(r'''
rho, m, I, d, S = 1.2, 0.584, 1.55e-4, 0.07, 0.00385
CD, CLa = 1.58, -1.58
k, kappa = rho * S * d / (2 * m), rho * S * d**3 / (2 * I)
C_crit = -2 * I / (m * d**2) * (CD - CLa)
W0 = np.sqrt(kappa * 0.09)                          # scale for the rate at the start
LENGTH = 150 / d                                    # flight in diameters


def flight(p, length=LENGTH, stations=30, steps=12):
    """Angles in degrees at evenly spaced stations.
    p = [first angle, first rate / W0, C_m_alpha, C0, C2]; shape (5,) or (flights, 5)."""
    a0, r0, Cma, C0, C2 = np.atleast_2d(p).T
    h = length / (stations - 1) / steps
    f = lambda a, w: (k * (CD - CLa) + 0.5 * kappa * (C0 + C2 * (a / 10) ** 2)) * w + kappa * Cma * a
    a, w, out = a0.copy(), r0 * W0, [a0.copy()]
    with np.errstate(over="ignore", invalid="ignore"):  # a very bad guess may tumble; its misfit is then huge
        for _ in range(stations - 1):
            for _ in range(steps):                  # fourth-order Runge-Kutta
                k1 = f(a, w)
                w2 = w + h / 2 * k1; k2 = f(a + h / 2 * w, w2)
                w3 = w + h / 2 * k2; k3 = f(a + h / 2 * w2, w3)
                w4 = w + h * k3;     k4 = f(a + h * w3, w4)
                a = a + h / 6 * (w + 2 * w2 + 2 * w3 + w4)
                w = w + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
            out.append(np.nan_to_num(a, nan=1e6, posinf=1e6, neginf=-1e6))
    return np.squeeze(np.array(out).T)


truth = np.array([5.0, 0.0, -0.09, 0.30, -0.47])
sigma = 0.5                                         # error of one angle in degrees
rng = np.random.default_rng(4)
data = flight(truth) + sigma * rng.standard_normal(30)

x, x_fine = np.linspace(0, 150, 30), np.linspace(0, 150, 291)
fig, ax = plt.subplots()
ax.plot(x_fine, flight(truth, stations=291, steps=2), color=GRAY, lw=3, label="truth")
ax.plot(x, data, "ko", ms=5, label="measured angles")
ax.set(xlabel="distance, m", ylabel=r"$\alpha$, degrees"); ax.legend()
plt.show()
''')
md(r"""
## 2. Fit the equation of motion

**Intuition first.** We cannot measure $C$. We guess the five values in $\mathbf p$, fly the model in the computer, compare with the points, and improve the guess. `least_squares` does this with the derivatives of the angles by the parameters.

The covariance is $\sigma^2(\mathbf J^{\mathsf T}\mathbf J)^{-1}$. We begin with several values of $C_{m\alpha}$, because a wrong frequency can end in a wrong minimum.
""")
code(r'''
def jacobian(p, stations=30):
    """Central differences: ten flights at once."""
    h = np.array([1e-4, 1e-4, 1e-6, 1e-4, 1e-4])
    both = flight(np.vstack([p + np.diag(h), p - np.diag(h)]), stations=stations)
    return ((both[:5] - both[5:]) / (2 * h[:, None])).T


def fit(data, sigma):
    n = len(data)
    runs = [least_squares(lambda p: (flight(p, stations=n) - data) / sigma, [data[0], 0, c, 0, 0],
                          jac=lambda p: jacobian(p, n) / sigma, x_scale=[1, 1, 0.01, 0.1, 0.3])
            for c in (-0.08, -0.09, -0.10)]
    best = min(runs, key=lambda r: r.cost)
    return best.x, np.linalg.inv(best.jac.T @ best.jac), 2 * best.cost


p, cov, chi2 = fit(data, sigma)
for name, v, s, t in zip(("first angle", "first rate", "C_m_alpha", "C0", "C2"), p, np.sqrt(np.diag(cov)), truth):
    print(f"{name:12s} {v:9.4f} +- {s:.4f}   true {t:7.4f}")
print(f"chi^2 = {chi2:.1f}, expected {len(data) - 5} +- {np.sqrt(2 * (len(data) - 5)):.0f}")
print(f"correlation of C0 and C2: {cov[3, 4] / np.sqrt(cov[3, 3] * cov[4, 4]):.2f}")
''')
md(r"""
## 3. Is the stated uncertainty right?

A stated uncertainty is a prediction. We test it: repeat the shot 400 times with new errors and look at the scatter of the estimates. For speed we use one Gauss–Newton step from the truth, and iterate it five times for all shots together.
""")
code(r'''
def fit_many(p_true, n, sigma, rng, stations=30, iterations=5):
    clean = flight(p_true, stations=stations)
    y = clean + sigma * rng.standard_normal((n, stations))
    P = np.tile(p_true, (n, 1))
    h = np.array([1e-4, 1e-4, 1e-6, 1e-4, 1e-4])
    for _ in range(iterations):
        r = y - flight(P, stations=stations)
        J = np.stack([(flight(P + e, stations=stations) - flight(P - e, stations=stations)) / (2 * e.max())
                      for e in np.diag(h)], axis=2)
        A, b = np.einsum("nij,nik->njk", J, J), np.einsum("nij,ni->nj", J, r)
        P = P + np.linalg.solve(A, b[..., None])[..., 0]
    return P


many = fit_many(truth, 400, sigma, rng)
J = jacobian(truth)
plan = sigma**2 * np.linalg.inv(J.T @ J)
print("          mean     scatter   predicted")
for name, i in (("C_m_alpha", 2), ("C0", 3), ("C2", 4)):
    print(f"{name:10s}{many[:, i].mean():7.4f}  {many[:, i].std():8.4f}  {np.sqrt(plan[i, i]):8.4f}")


def ellipse(center, C, q=0.95):
    t = np.linspace(0, 2 * np.pi, 200)
    return center[:, None] + np.sqrt(-2 * np.log(1 - q)) * np.linalg.cholesky(C) @ np.array([np.cos(t), np.sin(t)])


fig, ax = plt.subplots(figsize=(6, 4.5))
ax.plot(many[:, 3], many[:, 4], ".", color=BLUE, ms=4, label="400 shots")
ax.plot(*ellipse(truth[3:], plan[3:, 3:]), color=ORANGE, lw=2.5, label="predicted, 95%")
ax.plot(*truth[3:], "ko", label="truth")
ax.set(xlabel="$C_0$", ylabel="$C_2$"); ax.legend(fontsize=10)
plt.show()

constant = 4 / kappa * np.sqrt(24 / 30) * sigma / (8 * LENGTH)
print(f"for a constant C and an amplitude of 8 degrees the simple formula gives +-{constant:.3f}")
''')
md(r"""
## 4. Two amplitudes

One shot knows mainly the mean $\overline C(A)=C_0+\tfrac14C_2(A/10^\circ)^2$. Shots with different amplitudes give different combinations. Each shot has its own first angle and rate, so we remove these two from its normal matrix (a Schur complement) and add what is left.
""")
code(r'''
def information(first_angle, sigma=0.5):
    """What one shot tells about (C_m_alpha, C0, C2)."""
    J = jacobian(np.r_[first_angle, truth[1:]])
    H = J.T @ J / sigma**2
    return H[2:, 2:] - H[2:, :2] @ np.linalg.solve(H[:2, :2], H[:2, 2:])


small, large = information(4.0), information(20.0)
fig, ax = plt.subplots(figsize=(6.5, 4.5))
for name, info, c in (("4° twice", 2 * small, BLUE), ("20° twice", 2 * large, GRAY), ("4° and 20°", small + large, ORANGE)):
    C = np.linalg.inv(info)[1:, 1:]
    ax.plot(*ellipse(truth[3:], C), color=c, lw=2.5, label=name)
    print(f"{name:12s} C0 +- {np.sqrt(C[0, 0]):.3f}   C2 +- {np.sqrt(C[1, 1]):.3f}")
ax.set(xlabel="$C_0$", ylabel="$C_2$", xlim=(-0.1, 0.7), ylim=(-1.1, 0.2)); ax.legend(fontsize=10)
plt.show()
''')
md(r"""
## 5. Samples of the posterior

Bayes' rule: $p(\mathbf p\,|\,\text{data})\propto e^{-\chi^2(\mathbf p)/2}\,p(\mathbf p)$. We draw samples with the Metropolis algorithm. **Forty chains** run side by side, started at random around the best fit. If all of them agree, they have forgotten their start. The statistic $\hat R$ compares the scatter between the chains with the scatter inside: it should be close to 1.

The prior is flat for $|C_0|<2$ and $-5<C_2<3$.
""")
code(r'''
def log_posterior(P, data, sigma):
    r = (flight(P, stations=len(data)) - data) / sigma
    ok = (np.abs(P[:, 3]) < 2) & (P[:, 4] > -5) & (P[:, 4] < 3)
    return np.where(ok, -0.5 * (r**2).sum(1), -np.inf)


def metropolis(data, sigma, rng, chains=40, steps=600, burn=150):
    best, cov, _ = fit(data, sigma)
    L = np.linalg.cholesky(cov)
    P = best + rng.standard_normal((chains, 5)) @ L.T
    logp, kept, accepted = log_posterior(P, data, sigma), [], 0
    for i in range(steps):
        Q = P + 2.38 / np.sqrt(5) * rng.standard_normal((chains, 5)) @ L.T
        new = log_posterior(Q, data, sigma)
        yes = np.log(rng.random(chains)) < new - logp
        P, logp = np.where(yes[:, None], Q, P), np.where(yes, new, logp)
        accepted += yes.mean()
        if i >= burn:
            kept.append(P)
    return np.array(kept), accepted / steps


few = flight(truth, stations=20) + sigma * rng.standard_normal(20)
samples, rate = metropolis(few, sigma, rng)
n = len(samples)
within, between = samples.var(axis=0, ddof=1).mean(0), samples.mean(0).var(axis=0, ddof=1)
print(f"accepted: {rate:.0%},  R-hat of C0 and C2:", np.round(np.sqrt((n - 1) / n + between / within), 3)[3:])

C0, C2 = samples[..., 3].ravel(), samples[..., 4].ravel()
with np.errstate(divide="ignore", invalid="ignore"):
    A = np.where(C2 < 0, 20 * np.sqrt(np.maximum(C0 - C_crit, 0) / np.abs(C2)), np.inf)
A_true = 20 * np.sqrt((truth[3] - C_crit) / -truth[4])

fig, (left, right) = plt.subplots(1, 2, figsize=(10, 4))
left.plot(C0[::15], C2[::15], ".", color=BLUE, ms=3); left.plot(*truth[3:], "ko")
left.set(xlabel="$C_0$", ylabel="$C_2$")
right.hist(A[np.isfinite(A)], bins=np.arange(14, 50, 1.5), color=BLUE)
right.axvline(A_true, color="k", ls="--")
right.set(xlabel="amplitude of the limit cycle, degrees", ylabel="samples")
plt.tight_layout(); plt.show()
print("limit cycle: 2.5%, 50%, 97.5% =", np.round(np.sort(A)[(np.array([0.025, 0.5, 0.975]) * len(A)).astype(int)], 1), f" true {A_true:.1f}")
print(f"samples without a limit cycle: {np.isinf(A).mean():.1%}")
''')
md(r"""
The coefficients are nearly normally distributed. The limit cycle is not: its lower limit is firm, its upper limit is not.
""")
md(r"""
## 6. Numerical damping of a loosely coupled simulation

A simulation that hands the attitude to the flow solver one step late has a delayed moment. We build the simplest case: a moment $C_{m\alpha}\alpha$ **without any damping**, taken from the old step. Every growth is then an error of the coupling. The prediction is $C_{num}=-2(V\Delta t/d)\,C_{m\alpha}$.
""")
code(r'''
def coupled(step, late=True, Cma=-0.09, swings=12):
    """Swing with the moment of the old (late) or the new step. step = diameters flown per time step. Returns C_num."""
    w = np.sqrt(-kappa * Cma)
    n = int(swings * 2 * np.pi / w / step)
    a = np.empty(n + 2); a[:2] = 1.0, 1.0 - 0.5 * (w * step) ** 2
    for i in range(1, n + 1):
        moment = kappa * Cma * (a[i - 1] if late else a[i])
        a[i + 1] = 2 * a[i] - a[i - 1] + step**2 * moment
    peaks = np.where((np.abs(a[1:-1]) > np.abs(a[:-2])) & (np.abs(a[1:-1]) >= np.abs(a[2:])))[0] + 1
    return 4 / kappa * np.polyfit(peaks * step, np.log(np.abs(a[peaks])), 1)[0]


steps = np.array([0.1, 0.2, 0.5, 1.0, 2.0])
late = [coupled(s) for s in steps]
new = [coupled(s, late=False) for s in steps]
fig, ax = plt.subplots()
ax.loglog(steps, late, "o", color=RED, label="moment one step late")
ax.loglog(steps, 2 * steps * 0.09, "--", color=GRAY, label=r"$-2(V\Delta t/d)C_{m\alpha}$")
ax.set(xlabel=r"$V\Delta t/d$", ylabel="numerical damping coefficient"); ax.legend()
plt.show()
print("late:", np.round(late, 4)); print("new: ", np.round(new, 4))
''')
md(r"""
## 7. A test and a biased simulation

The test gives $\hat C_r=C+e_r$, the simulation $\hat C_s=C+b+e_s$. We compare three ways to use both, for a simulation whose bias is drawn from $\mathcal N(0,\sigma_b^2)$ again and again.
""")
code(r'''
s_r, s_s, s_b, C_true, n = 0.08, 0.01, 0.06, 0.3, 200_000
range_test = C_true + s_r * rng.standard_normal(n)
simulation = C_true + s_b * rng.standard_normal(n) + s_s * rng.standard_normal(n)


def combine(variance):
    w = (1 / variance) / (1 / s_r**2 + 1 / variance)
    return (1 - w) * range_test + w * simulation, np.sqrt(1 / (1 / s_r**2 + 1 / variance))


print("                        actual error   stated error")
for name, (estimate, stated) in {"test alone": (range_test, s_r), "bias ignored": combine(s_s**2),
                                 "bias allowed for": combine(s_s**2 + s_b**2)}.items():
    print(f"{name:22s} {np.sqrt(np.mean((estimate - C_true)**2)):12.3f} {stated:14.3f}")
''')
md(r"""
The average that ignores the bias is not much worse here. But it **states** an error six times too small. An uncertainty that is wrong is worse than one that is large.
""")
md(r"""
## 8. Exercises

1. **Where to put the stations.** Move the 30 stations: all at the end, half at each end, evenly, at random. Which plan gives the smallest error of $C_0$?
2. **A wrong model.** Create data with $C=C_0$ for $|\alpha|<8^\circ$ and $C=-C_0$ outside, and fit the parabola. Does $\chi^2$ reveal it? With how many stations?
3. **An informative prior.** Add the prior $C_2\sim\mathcal N(-0.5,\,0.2^2)$ to section 5. How does the upper limit of the limit cycle change? How would you defend such a prior?
4. **The bias as a parameter.** Suppose that three Mach numbers have both a test and a simulation, and a fourth has a simulation only. Write a model with a common $\sigma_b$, and estimate $C$ and its uncertainty at the fourth.
5. **A memory.** Replace the damping by a moment with a delay of four diameters, as in the section on dynamic stability, with the same mean damping. Can the fit of section 2 tell the two apart from one shot?

Solutions are left out on purpose. Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
