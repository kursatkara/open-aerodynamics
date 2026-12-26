md(r"""
# A quantum computer in NumPy

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/qubits-and-measurement.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/read-the-flow.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

A quantum computer with a few perfect qubits fits into twenty lines of Python. We use no quantum library, so that nothing is hidden.

1. States and gates
2. A circuit that moves a flow
3. Measurements
4. How many runs for the whole field?
5. One number in place of a field
6. Gates with errors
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
rng = np.random.default_rng(0)
''')
md(r"""
## 1. States and gates

The state of $n$ qubits is a vector with $2^n$ entries. A gate is a $2\times2$ matrix that acts on pairs of entries whose binary numbers differ in one digit. Controls select the entries in which other digits are 1.
""")
code(r'''
X = np.array([[0, 1], [1, 0]]); H = np.array([[1, 1], [1, -1]]) / np.sqrt(2)


def Ry(t):
    return np.array([[np.cos(t / 2), -np.sin(t / 2)], [np.sin(t / 2), np.cos(t / 2)]])


def gate(psi, U, target, controls=()):
    j = np.arange(psi.size)
    low = j[((j >> target) & 1 == 0) & np.all([(j >> c) & 1 == 1 for c in controls], axis=0)] if controls else j[(j >> target) & 1 == 0]
    high = low | (1 << target); out = psi.copy()
    out[low], out[high] = U[0, 0] * psi[low] + U[0, 1] * psi[high], U[1, 0] * psi[low] + U[1, 1] * psi[high]
    return out


zero = np.array([1.0, 0.0]); a = gate(zero, Ry(2 * np.arccos(0.6)), 0)
print("example 1, amplitudes:", a.round(3), " probabilities:", (a**2).round(3))
print("after H:", gate(a, H, 0).round(3), " twice H:", gate(gate(a, H, 0), H, 0).round(3))
''')
md(r"""
Two times $\mathbf H$ gives the first state back. Every gate can be undone.

## 2. A circuit that moves a flow

$j\to j+1$ in binary numbers: flip the highest digit if all lower ones are 1, then the next, and so on.
""")
code(r'''
n, M = 6, 64; x = (np.arange(M) + 0.5) / M; u = np.exp(-(8 * (x - 0.35))**2); norm = np.linalg.norm(u)


def shift(psi, n):
    for k in reversed(range(n)):
        psi = gate(psi, X, k, tuple(range(k)))
    return psi


psi = u / norm
for _ in range(20): psi = shift(psi, n)
assert np.allclose(psi, np.roll(u, 20) / norm)
plt.plot(x, u, color=BLUE, lw=3, label="start"); plt.plot(x, norm * psi, color=ORANGE, lw=3, label=f"after 20 steps of {n} gates"); plt.xlabel("x"); plt.ylabel("u"); plt.legend(); plt.show()
''')
md(r"""
## 3. Measurements

One run returns one number $j$ with the probability $a_j^2$. NumPy draws many runs at once.
""")
code(r'''
def measure(psi, runs):
    p = np.abs(psi)**2; return rng.multinomial(runs, p / p.sum())


fig, ax = plt.subplots(1, 3, figsize=(11, 3), sharey=True)
for b, N in zip(ax, (100, 10_000, 1_000_000)):
    v = norm * np.sqrt(measure(psi, N) / N); b.bar(x, v, 1 / M, color=ORANGE); b.plot(x, norm * psi, "k", lw=2); b.set_title(f"N = {N}, error {np.linalg.norm(v - norm * psi) / norm:.1%}", fontsize=11)
plt.show()
''')
md(r"""
## 4. How many runs for the whole field?

The rule is $\varepsilon=\frac12\sqrt{M/N}$. We test it on grids of different size, all with 100 000 runs.
""")
code(r'''
N = 100_000; sizes = 2 ** np.arange(3, 13); E = []
for m in sizes:
    s = (np.arange(m) + 0.5) / m; w = 1.5 + np.sin(2 * np.pi * s); w /= np.linalg.norm(w)
    E.append(np.mean([np.linalg.norm(np.sqrt(measure(w, N) / N) - w) for _ in range(20)]))
plt.loglog(sizes, E, "o", color=ORANGE, label="counted"); plt.loglog(sizes, 0.5 * np.sqrt(sizes / N), color=BLUE, label="rule"); plt.xlabel("grid points M"); plt.ylabel("error of the field"); plt.legend(); plt.show()
assert np.allclose(E[:8], 0.5 * np.sqrt(sizes[:8] / N), rtol=0.2)
''')
md(r"""
## 5. One number in place of a field

$\mathbf H$ on every qubit collects the sum of all amplitudes in the state $00\ldots0$, so $P(0)=(\bar u/u_\text{rms})^2$. Now the error does not depend on the grid.
""")
code(r'''
for n in (4, 8, 12):
    m = 2**n; s = (np.arange(m) + 0.5) / m; w = 1.5 + np.sin(2 * np.pi * s); rms = np.sqrt(np.mean(w**2)); psi = w / np.linalg.norm(w)
    for q in range(n): psi = gate(psi, H, q)
    L = [rms * np.sqrt(measure(psi, 10_000)[0] / 10_000) for _ in range(200)]
    print(f"{m:5d} points: mean velocity {np.mean(L):.4f} ± {np.std(L):.4f}   (exact {w.mean():.4f})")
''')
md(r"""
## 6. Gates with errors

After each gate, one of its qubits is flipped with a small probability. We repeat the shift circuit and average over many runs.
""")
code(r'''
def noisy(psi, n, steps, p):
    for _ in range(steps):
        for k in reversed(range(n)):
            psi = gate(psi, X, k, tuple(range(k)))
            if rng.random() < p: psi = gate(psi, X, int(rng.integers(0, k + 1)))
    return psi


n = 6; good = np.roll(u, 20) / norm
for p, c in ((0.0005, BLUE), (0.005, ORANGE), (0.02, RED)):
    P = np.mean([noisy(u / norm, n, 20, p)**2 for _ in range(400)], axis=0); plt.plot(x, norm * np.sqrt(P), color=c, lw=2.5, label=f"error per gate {p:.2%}, no failure in {(1 - p)**(20 * n):.0%}")
plt.plot(x, norm * good, "k--", lw=1.5, label="perfect"); plt.xlabel("x"); plt.ylabel("u"); plt.legend(fontsize=10); plt.show()
''')
md(r"""
120 gates are a very short program. With an error of 2% per gate a large part of the profile is already lost, although only bits were flipped here and no phases.

## 7. Exercises

1. Write the circuit that moves the flow to the **left**. Which gates, in which order?
2. Reverse the order of the gates in `shift`. Where does the amplitude of 011 go now?
3. Two jets with opposite directions have the same measurements. Find a circuit of one gate that tells $(1,1)$ from $(1,-1)$ for each pair of neighbors.
4. How many qubits can this notebook simulate? Measure time and memory for $n=10,\ldots,24$, and predict when your computer is full.
5. *Graduate.* Build the matrix of one step of diffusion on 8 points. Show that it is not unitary, and that the length of the state shrinks. Why can no circuit without a measurement do this?
6. *Graduate.* Replace the random flips by random phase errors ($\mathbf Z$ gates). Which results change, those of part 3 or those of part 5?
""")
