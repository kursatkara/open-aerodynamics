md(r"""
# Quantum solvers in NumPy

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/quantum-pde-solvers.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/linearize-burgers.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

We compute what perfect quantum computers would return, on an ordinary one. So we see the errors and the probabilities of the methods, not their speed.

1. The condition number of the pressure equation
2. A step of diffusion with an extra qubit
3. Burgers' equation as a linear system
4. Where does it converge?
5. Amplitude estimation
6. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
from scipy.linalg import expm, sqrtm
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
''')
md(r"""
## 1. The condition number of the pressure equation

$$\kappa\approx\frac{4(n_x+1)^2}{\pi^2},\qquad\text{calls}\approx\kappa\ln\frac1\varepsilon$$
""")
code(r'''
print("  n_x      kappa    formula    calls for 1e-6    points in 3D")
for n in (8, 16, 32, 64, 128):
    A = 2 * np.eye(n) - np.eye(n, k=1) - np.eye(n, k=-1); l = np.linalg.eigvalsh(A); k = l[-1] / l[0]
    print(f"{n:5d} {k:10.1f} {4 * (n + 1)**2 / np.pi**2:10.1f} {k * np.log(1e6):14.0f} {n**3:14d}")
''')
md(r"""
## 2. A step of diffusion with an extra qubit

The matrix $\mathbf B$ of a diffusion step makes the state shorter, so it is not a gate. But it is the upper left part of a larger matrix that **is** one. The extra dimension is the ancilla:

$$\mathbf G=\begin{pmatrix}\mathbf B&-\sqrt{\mathbf 1-\mathbf B^2}\\\sqrt{\mathbf 1-\mathbf B^2}&\mathbf B\end{pmatrix}$$
""")
code(r'''
n = 32; x = np.arange(n) / n; S = np.roll(np.eye(n), 1, axis=0); B = 0.5 * np.eye(n) + 0.25 * (S + S.T)
C = np.real(sqrtm(np.eye(n) - B @ B + 1e-14 * np.eye(n))); G = np.block([[B, -C], [C, B]])
print("G is a gate:", np.allclose(G @ G.T, np.eye(2 * n), atol=1e-6))

u = np.exp(-(10 * (x - 0.5))**2); a = u / np.linalg.norm(u); P = [1.0]; v = u.copy()
for step in range(40):
    big = G @ np.r_[a, np.zeros(n)]; good = big[:n]; p = good @ good; P.append(P[-1] * p); a = good / np.sqrt(p); v = B @ v
print("best possible:", (v @ v) / (u @ u), "  this circuit:", P[-1]); assert np.isclose(P[-1], (v @ v) / (u @ u))
fig, ax = plt.subplots(1, 2, figsize=(11, 3.6)); ax[0].plot(x, u, color=GRAY, label="start"); ax[0].plot(x, v, color=ORANGE, lw=3, label="after 40 steps"); ax[0].legend(); ax[0].set_xlabel("x"); ax[1].plot(P, color=BLUE, lw=3); ax[1].set_xlabel("steps"); ax[1].set_ylabel("probability that all steps succeed"); ax[1].set_ylim(0, 1); plt.show()
''')
md(r"""
The probability is the share of $\|\boldsymbol u\|^2$ that is left. No circuit can do better with this way of storing the flow.

## 3. Burgers' equation as a linear system

We take sine waves, $u=\sum a_k\sin kx$, and build $\dot{\boldsymbol a}=\mathbf F_1\boldsymbol a+\mathbf F_2(\boldsymbol a\otimes\boldsymbol a)$. Then we write the equations for the products with Kronecker products.
""")
code(r'''
def burgers(K, Re):
    F1 = -np.diag(np.arange(1, K + 1)**2) / Re; F2 = np.zeros((K, K * K))
    for i in range(1, K + 1):
        for j in range(1, K + 1):                      # -sin(ix) j cos(jx) = -j/2 [sin((i+j)x) + sin((i-j)x)]
            if i + j <= K: F2[i + j - 1, (i - 1) * K + j - 1] -= j / 2
            if i != j: F2[abs(i - j) - 1, (i - 1) * K + j - 1] -= np.sign(i - j) * j / 2
    return F1, F2


def carleman(F1, F2, order):
    K = len(F1); I = [np.eye(K**m) for m in range(order + 1)]; size = [K**(m + 1) for m in range(order)]; at = np.r_[0, np.cumsum(size)]; M = np.zeros((at[-1], at[-1]))
    for m in range(1, order + 1):
        r = slice(at[m - 1], at[m]); M[r, r] = sum(np.kron(np.kron(I[p], F1), I[m - 1 - p]) for p in range(m))
        if m < order: M[r, at[m]:at[m + 1]] = sum(np.kron(np.kron(I[p], F2), I[m - 1 - p]) for p in range(m))
    return M


def exact(F1, F2, a, T, n=2000):
    f = lambda a: F1 @ a + F2 @ np.kron(a, a); h = T / n
    for _ in range(n): k = f(a); l = f(a + h / 2 * k); m = f(a + h / 2 * l); q = f(a + h * m); a = a + h / 6 * (k + 2 * l + 2 * m + q)
    return a


def linear(F1, F2, a, T, order):
    y = [a]
    for _ in range(order - 1): y.append(np.kron(y[-1], a))
    return (expm(T * carleman(F1, F2, order)) @ np.concatenate(y))[:len(a)]


K = 6; a0 = np.eye(K)[0]; s = np.linspace(0, 2 * np.pi, 200); W = np.sin(np.outer(s, np.arange(1, K + 1)))
fig, ax = plt.subplots(1, 2, figsize=(11, 3.8), sharey=True)
for b, (Re, T) in zip(ax, ((2, 1), (10, 3))):
    F = burgers(K, Re); e = exact(*F, a0, T)
    for o, c in zip((1, 2, 3), (GRAY, BLUE, RED)): l = linear(*F, a0, T, o); b.plot(s, W @ l, color=c, lw=2, label=f"order {o}: {np.linalg.norm(l - e) / np.linalg.norm(e):.1%}")
    b.plot(s, W @ e, "k--", lw=2.5, label="nonlinear"); b.set_title(f"Re = {Re}, time {T}"); b.legend(fontsize=9); b.set_xlabel("x")
plt.show()
''')
md(r"""
## 4. Where does it converge?

The matrix has only the eigenvalues of $\mathbf F_1$ and their sums. All are negative, whatever the Reynolds number is. So stability does not tell us that the method fails. We have to look at the error.
""")
code(r'''
RE = np.array([1, 1.5, 2, 3, 4, 5, 7, 10, 14, 20]); K = 5; a0 = np.eye(K)[0]
for o, c in zip((1, 2, 3, 4), (GRAY, BLUE, RED, ORANGE)):
    E = []
    for Re in RE: F = burgers(K, Re); e = exact(*F, a0, 2.0); E.append(np.linalg.norm(linear(*F, a0, 2.0, o) - e) / np.linalg.norm(e))
    plt.loglog(RE, E, "o-", color=c, label=f"order {o}")
plt.axhline(0.05, color="k", lw=1, ls=":"); plt.xlabel("Reynolds number"); plt.ylabel("error at time 2"); plt.legend(); plt.show()
''')
md(r"""
## 5. Amplitude estimation

A circuit gives the result 1 with the probability $p=\sin^2\vartheta$. Phase estimation with $M$ calls returns $\sin^2(\pi j/M)$. We draw from its exact probabilities, and compare with counting the same number of runs.
""")
code(r'''
rng = np.random.default_rng(1); p = 0.3; th = np.arcsin(np.sqrt(p)); calls = 2 ** np.arange(3, 13); A, B = [], []
for M in calls:
    j = np.arange(M); m = np.arange(M)
    P = sum(np.abs(np.exp(1j * np.outer(j, m) * -2 * np.pi / M) @ np.exp(1j * m * 2 * g * th) / M)**2 for g in (1, -1)) / 2
    A.append(np.median(np.abs(np.sin(np.pi * rng.choice(M, 2000, p=P / P.sum()) / M)**2 - p))); B.append(np.median(np.abs(rng.binomial(M, p, 2000) / M - p)))
plt.loglog(calls, B, "o-", color=RED, label="counting"); plt.loglog(calls, A, "o-", color=ORANGE, label="amplitude estimation"); plt.loglog(calls, 0.3 / np.sqrt(calls), ":", color=RED); plt.loglog(calls, 1 / calls, ":", color=ORANGE)
plt.xlabel("calls of the circuit"); plt.ylabel("median error"); plt.legend(); plt.show()
''')
md(r"""
The orange points jump, because the possible answers lie on a grid that sometimes contains a value close to $p$.

## 6. Exercises

1. Add a mean velocity to `u` in part 2. What happens to the probability of success?
2. Change the step of diffusion to $\mathbf B/1.05$, which a careless construction of the circuit could give. How large is the probability after 40 steps?
3. In part 3, start with a smaller amplitude and a larger Reynolds number, so that their product stays the same. What do you observe?
4. Find for each order the largest Reynolds number with an error below 5% at the times 0.5, 1, 2 and 4.
5. *Graduate.* Add a steady force to Burgers' equation, so that the flow does not decay. The linear system then needs one more block. Where does it converge now?
6. *Graduate.* Compute the condition number of the matrix of one implicit Euler step for `carleman(...)`. How does it depend on the time step and on the order?
""")
