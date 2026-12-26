md(r"""
# The full bill of a quantum computation, in NumPy

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/quantum-advantage.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/race-to-advantage.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

A circuit is only the middle of a computation. We add up loading, computing, reading and repeating, and look for the point where a quantum computer would win.

1. Loading a field as a sum of products
2. Compressing a field on an ordinary computer
3. Reading
4. Break-even
5. The whole bill
6. Reynolds numbers
7. Exercises
""")
md(r"""
## 0. Setup

The commented line installs the versions this notebook was tested with.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#c0262d", "#7d8894"
YEAR = 365.25 * 86400
''')
md(r"""
## 1. Loading a field as a sum of products

We write 1024 values as a matrix with 32 rows. The row says in which block a point lies, the column where in the block. The singular values tell how many products a good approximation needs:

$$u(x_1,x_2)=\sum_{j=1}^{\chi}\sigma_j\,a_j(x_1)\,b_j(x_2)$$
""")
code(r'''
rng = np.random.default_rng(1); M = 1024; x = (np.arange(M) + 0.5) / M; r = 10 * (x - 0.5)


def turbulent(M=1024, waves=500):
    """Random phases and a spectrum k^(-5/3)."""
    k = np.arange(1, waves + 1); a = (rng.normal(size=waves) + 1j * rng.normal(size=waves)) * k**(-5 / 6)
    return np.real(np.exp(2j * np.pi * np.outer(np.arange(M), k) / M) @ a)


def lost(u):
    """Relative error if only the first 1, 2, 3, ... products are kept."""
    m = int(np.sqrt(len(u))); s2 = np.linalg.svd(u.reshape(m, m), compute_uv=False)**2
    return np.sqrt(np.clip(1 - np.cumsum(s2) / s2.sum(), 0, None))


vortex = (1 - np.exp(-r**2)) / r; E = np.array([lost(turbulent()) for _ in range(20)])
for name, e in (("shear layer", lost(np.tanh(3 * x))), ("vortex", lost(vortex)), ("jet", lost(np.exp(-(4 * (x - 0.5))**2))), ("turbulent, median of 20", np.median(E, axis=0)), ("noise", lost(rng.normal(size=M)))):
    print(f"{name:25s} products for 10%: {np.argmax(e < 0.1) + 1:3d}    for 1%: {np.argmax(e < 0.01) + 1:3d}"); plt.semilogy(np.arange(1, 33), np.maximum(e, 1e-6), "o-", ms=3, label=name)
plt.axhline(0.01, color="k", ls=":", lw=1); plt.ylim(1e-5, 2); plt.xlabel("products"); plt.ylabel("relative error"); plt.legend(fontsize=10); plt.show()
''')
md(r"""
## 2. Compressing a field on an ordinary computer

We can split again and again, one binary digit after the other. The result is a **tensor train**. It needs few numbers for a smooth field, and an ordinary computer can store it as well as a quantum computer can load it.
""")
code(r'''
def tensor_train(u, tol):
    """Cut after every binary digit. Returns the cores."""
    n = int(np.log2(len(u))); cores, C, left = [], u.reshape(1, -1), 1; cutoff = tol * np.linalg.norm(u) / np.sqrt(n - 1)
    for _ in range(n - 1):
        U, s, V = np.linalg.svd(C.reshape(left * 2, -1), full_matrices=False); tail = np.sqrt(np.cumsum(s[::-1]**2))[::-1]; keep = max(1, int(np.sum(tail > cutoff)))
        cores.append(U[:, :keep].reshape(left, 2, keep)); C = s[:keep, None] * V[:keep]; left = keep
    return cores + [C.reshape(left, 2, 1)]


def expand(cores):
    A = cores[0]
    for c in cores[1:]: A = np.tensordot(A, c, 1).reshape(1, -1, c.shape[2])
    return A.ravel()


for name, u in (("vortex", vortex), ("turbulent", turbulent())):
    T = tensor_train(u, 0.01); print(f"{name:10s} {M} values -> {sum(c.size for c in T)} numbers, largest number of products {max(c.shape[2] for c in T)}, error {np.linalg.norm(expand(T) - u) / np.linalg.norm(u):.2%}")
''')
md(r"""
For the turbulent signal the "compressed" form is larger than the data.

## 3. Reading

The whole field needs about $M/(4\varepsilon^2)$ runs for a relative error $\varepsilon$. One mean value needs at most $1/\varepsilon^2$.
""")
code(r'''
for M_ in (64, 1024, 16384):
    a = 1.5 + np.sin(2 * np.pi * (np.arange(M_) + 0.5) / M_); norm = np.linalg.norm(a); R = int(M_ / 4 / 0.02**2)
    est = norm * np.sqrt(rng.multinomial(R, a**2 / norm**2) / R); print(f"M = {M_:6d}: {R:10d} runs, error of the field {np.linalg.norm(est - a) / norm:.2%}   (wanted: 2%)")
''')
md(r"""
## 4. Break-even

A quantum method needs $N^{1/p}$ calls where the ordinary one needs $N$ evaluations:

$$t^*=t_q\left(\frac{t_q}{t_c}\right)^{\frac1{p-1}}$$
""")
code(r'''
tq, tc = 100 * 170e-6, 1 / 3e7                       # Babbush et al. 2021: 100 Toffoli gates per call, 33 ns per evaluation
print("  power   1 core          1000 cores      1 000 000 cores")
for p in (2, 3, 4): print(f"  {p}     " + "".join(f"{tq * (tq * c / tc)**(1 / (p - 1)):12.3g} s  " for c in (1, 1e3, 1e6)))
N = np.logspace(0, 20, 200); plt.loglog(N, N * tc, "k", lw=3, label="ordinary, 1 core"); plt.loglog(N, N * tc / 1000, "k--", label="ordinary, 1000 cores")
for p, c in ((2, ORANGE), (3, BLUE), (4, RED)): plt.loglog(N, N**(1 / p) * tq, color=c, lw=3, label=f"quantum, power {p}")
for t, s in ((86400, "1 day"), (YEAR, "1 year")): plt.axhline(t, color=GRAY, lw=1); plt.text(1.5, 1.5 * t, s, color=GRAY)
plt.ylim(1e-8, 1e12); plt.xlabel("evaluations N"); plt.ylabel("time, s"); plt.legend(fontsize=10); plt.show()
''')
md(r"""
## 5. The whole bill

$$t=\frac RP\left(t_{\text{load}}+t_{\text{compute}}\right)$$

A friendly example: drift and diffusion of a scalar on $2^n$ points for 1000 steps, with a gate time of 10 µs. The ordinary computer does $10^{12}$ operations per second.
""")
code(r'''
def bill(n, steps=1000, gate=1e-5, eps=0.01, P=0.5, products=2, answer="number"):
    load = n * products**2 * gate if products else 2.0**n * gate          # smooth field, or no structure at all
    runs = 1 / eps**2 if answer == "number" else 2.0**n / 4 / eps**2
    return runs / P * (load + 2 * n * steps * gate), 3 * 2.0**n * steps / 1e12


print("  n    ordinary       one number     no structure   whole field   (seconds)")
for n in (20, 30, 40, 50): print(f" {n}  {bill(n)[1]:12.3g} {bill(n)[0]:14.3g} {bill(n, products=0)[0]:14.3g} {bill(n, answer='field')[0]:14.3g}")
''')
md(r"""
Only the case with a smooth start **and** a single number has a break-even, on a grid with more than $10^{12}$ points.

## 6. Reynolds numbers

Two published studies give the growth of the cost with the Reynolds number. We set all constant factors to 1, which is far too friendly.
""")
code(r'''
Re = np.logspace(2, 10, 50); slow = 1e7
plt.loglog(Re, Re**0.31, color=ORANGE, lw=3, label="estimate with gates, $Re^{0.31}$"); plt.loglog(Re, Re**1.125, color=BLUE, lw=3, label="upper bound, $Re^{9/8}$")
plt.axhline(slow, color=RED, ls="--", label="a gate is slower by this factor"); plt.xlabel("Reynolds number"); plt.ylabel("fewer operations by the factor"); plt.legend(fontsize=10); plt.show()
print(f"bound: Re = {slow**(1 / 1.125):.2g}     estimate: Re = 10^{np.log10(slow) / 0.31:.1f}")
''')
md(r"""
## 7. Exercises

1. In part 1, change the spectrum to $k^{-3}$, as in two-dimensional turbulence. How many products are needed now?
2. In part 2, use $2^{14}$ points for the vortex. How does the number of stored values grow?
3. In part 4, add $10^4$ runs for reading. By which factor does the break-even time grow for each power?
4. Look up the gate time and the error rate of a present quantum computer, and enter them in part 5.
5. *Graduate.* Amplitude estimation replaces $1/\varepsilon^2$ runs by $1/\varepsilon$ calls. Put this into `bill`. How many gates does the longest circuit have, and which error per gate does it allow?
6. *Graduate.* Choose a paper that claims a quantum advantage for a flow problem. Fill in every term of the bill. Which one is missing in the paper?
""")
