md(r"""
# A quantum lattice Boltzmann method in NumPy

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/quantum-lattice-boltzmann.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/drift-and-spread.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

We build the circuit for a warm spot in a steady wind, gate by gate. Then we look at a flow, where the velocity squared makes trouble. Everything runs on an ordinary computer, for perfect qubits.

1. Moving a field with gates
2. One step with an extra qubit
3. The probability of success
4. What a measurement shows
5. A flow, and its linear system
6. Exercises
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
''')
md(r"""
## 1. Moving a field with gates

The field sits in the amplitudes of $n$ qubits. Qubit 0 is the last binary digit of the index. A gate acts on one qubit, and only where all its control qubits are 1. Adding 1 to the index takes $n$ such gates, from the highest digit to the lowest.
""")
code(r'''
def gate(state, m, q, controls=()):
    """Apply the 2x2 matrix m to qubit q where all controls are 1."""
    i = np.arange(len(state)); on = np.ones(len(state), bool)
    for c in controls: on &= (i >> c) & 1 == 1
    lo = i[on & ((i >> q) & 1 == 0)]; hi = lo | (1 << q); out = state.copy()
    out[lo] = m[0, 0] * state[lo] + m[0, 1] * state[hi]; out[hi] = m[1, 0] * state[lo] + m[1, 1] * state[hi]
    return out


X = np.array([[0, 1], [1, 0]])
turn = lambda t: np.array([[np.cos(t / 2), -np.sin(t / 2)], [np.sin(t / 2), np.cos(t / 2)]])


def shift(state, n, sign, extra=()):
    order = range(n - 1, -1, -1) if sign > 0 else range(n)
    for q in order: state = gate(state, X, q, tuple(range(q)) + tuple(extra))
    return state


a = np.random.default_rng(1).normal(size=32)
assert np.allclose(shift(a, 5, +1), np.roll(a, 1)) and np.allclose(shift(a, 5, -1), np.roll(a, -1)); print("The shift circuits are correct.")
''')
md(r"""
## 2. One step with an extra qubit

$$\varphi(x,t+1)=k_+\varphi(x-1,t)+k_-\varphi(x+1,t),\qquad k_\pm=\frac{1\pm u}{2},\qquad\cos^2\frac\theta2=k_+$$

The ancilla is qubit $n$. We turn it, move the field to the right if it is 0 and to the left if it is 1, and turn it back.
""")
code(r'''
def step(a, n, u):
    """One step: returns the new amplitudes if the ancilla gives 0, and the probability of this."""
    th = 2 * np.arccos(np.sqrt((1 + u) / 2)); s = np.r_[a, np.zeros(2**n)]
    s = gate(s, turn(th), n); s = gate(s, X, n); s = shift(s, n, +1, (n,)); s = gate(s, X, n); s = shift(s, n, -1, (n,)); s = gate(s, turn(-th), n)
    good = s[:2**n]; p = good @ good
    return good / np.sqrt(p), p


phi = np.array([0, 1.0, 0, 0]); a, p = step(phi, 2, 0.2); print("Example 1: field", np.round(a * np.sqrt(p), 3), " probability", round(p, 3))
''')
md(r"""
## 3. The probability of success

After $T$ steps all measurements must have given 0. The product of the probabilities is

$$P=\frac{\sum\varphi(T)^2}{\sum\varphi(0)^2}\approx\frac{\sigma_0}{\sqrt{\sigma_0^2+(1-u^2)\,T}}$$
""")
code(r'''
n, u, s0, T = 7, 0.2, 4, 100; x = np.arange(2**n)
fig, ax = plt.subplots(1, 2, figsize=(11, 3.8))
for back, c in ((0, ORANGE), (1, BLUE)):
    phi = back + np.exp(-((x - 40) / s0)**2 / 2); v = phi.copy(); a = phi / np.linalg.norm(phi); P = [1.0]
    for t in range(T): a, p = step(a, n, u); P.append(P[-1] * p); v = (1 + u) / 2 * np.roll(v, 1) + (1 - u) / 2 * np.roll(v, -1)
    assert np.allclose(a, v / np.linalg.norm(v)) and np.isclose(P[-1], (v @ v) / (phi @ phi))
    print(f"background {back}: success {P[-1]:.3f}"); ax[1].plot(P, color=c, lw=3, label=f"background {back}")
    if back == 0: ax[0].plot(x, phi, color=GRAY, label="start"); ax[0].plot(x, v, color=ORANGE, lw=3, label="after 100 steps")
print("Gaussian formula:", s0 / np.sqrt(s0**2 + (1 - u**2) * T))
ax[1].plot(s0 / np.sqrt(s0**2 + (1 - u**2) * np.arange(T + 1)), "k:", label="formula"); ax[1].set_ylim(0, 1.05); ax[1].set_xlabel("steps"); ax[1].legend(); ax[0].legend(); ax[0].set_xlabel("grid point"); ax[1].set_title("probability of success"); plt.show()
''')
md(r"""
## 4. What a measurement shows

We only get counts. We start many runs, keep those that succeed, and compute the field from the shares of the results.
""")
code(r'''
rng = np.random.default_rng(3); phi = np.exp(-((x - 40) / s0)**2 / 2); norm = np.linalg.norm(phi); a = phi / norm; P = 1
for t in range(T): a, p = step(a, n, u); P *= p
exact = a * np.sqrt(P) * norm; plt.plot(x, exact, "k", lw=3, label="exact")
for runs, c in ((1000, GRAY), (100_000, ORANGE)):
    good = rng.binomial(runs, P); h = rng.multinomial(good, a**2 / np.sum(a**2)); est = norm * np.sqrt(h / runs)
    print(f"{runs:7d} runs, {good} good, error {np.sqrt(np.mean((est - exact)**2)) / exact.max():.1%} of the peak"); plt.plot(x, est, ".", color=c, label=f"{runs} runs")
plt.xlabel("grid point"); plt.legend(); plt.show()
''')
md(r"""
## 5. A flow, and its linear system

Three directions, $c_i=0,+1,-1$, and the velocity squared in the equilibrium:

$$f_i^{\text{eq}}=w_i\left[\rho+3c_iu+\left(\tfrac92c_i^2-\tfrac32\right)u^2\right]$$

Written with one vector $\boldsymbol f$ of all numbers, a step is $\boldsymbol f'=\mathbf L\boldsymbol f+\mathbf Q(\boldsymbol f\otimes\boldsymbol f)$. Order 1 drops $\mathbf Q$. Order 2 also follows the products $\mathbf Y=\boldsymbol f\boldsymbol f^{\mathsf T}$, with $\mathbf Y'=\mathbf L\mathbf Y\mathbf L^{\mathsf T}$.
""")
code(r'''
c = np.array([0, 1, -1]); w = np.array([2 / 3, 1 / 6, 1 / 6]); g = w * (4.5 * c**2 - 1.5)


def flow(tau, amp, T, N=16):
    X_ = np.arange(N); roll = lambda f: np.stack([np.roll(f[i], c[i], axis=0) for i in range(3)])
    lin = lambda f: roll((1 - 1 / tau) * f + (np.multiply.outer(w, f.sum(0)) + 3 * np.multiply.outer(w * c, np.tensordot(c, f, 1))) / tau)
    sq = lambda uu: roll(np.multiply.outer(g, uu) / tau); vel = lambda f: c @ f
    u0 = amp * np.sin(2 * np.pi * X_ / N); f = w[:, None] * (1 + 3 * c[:, None] * u0 + (4.5 * c[:, None]**2 - 1.5) * u0**2)
    one = f.copy(); two = f.copy(); Y = np.multiply.outer(f, f); E = []                 # Y[i, x, j, y]
    for t in range(T):
        d = np.einsum("i,j,ixjx->x", c, c, Y); two = lin(two) + sq(d)
        Y = lin(Y); Y = np.moveaxis(lin(np.moveaxis(Y, (2, 3), (0, 1))), (0, 1), (2, 3))
        one = lin(one); f = lin(f) + sq(vel(f)**2)
        E.append([np.linalg.norm(vel(q) - vel(f)) / np.linalg.norm(u0) for q in (one, two)])
    return np.maximum.accumulate(np.array(E))


fig, ax = plt.subplots(1, 2, figsize=(11, 3.8)); A = np.array([0.01, 0.02, 0.05, 0.1, 0.2]); E = np.array([flow(0.8, a, 40)[-1] for a in A])
ax[0].loglog(A, E[:, 0], "o-", color=GRAY, label="order 1"); ax[0].loglog(A, E[:, 1], "o-", color=ORANGE, label="order 2"); ax[0].set_xlabel("velocity, cells per step"); ax[0].set_ylabel("largest error in 40 steps"); ax[0].legend()
for tau, col in ((0.8, BLUE), (0.55, ORANGE), (0.51, RED)): e = flow(tau, 0.05, 200)[:, 1]; Re = 0.05 * 16 * 3 / (tau - 0.5); ax[1].semilogy(e, color=col, lw=2.5, label=f"Re = {Re:.0f}: {e[-1]:.1%}")
ax[1].set_xlabel("steps"); ax[1].set_title("order 2, velocity 0.05"); ax[1].legend(); plt.show()
print("slopes on the left:", np.round(np.polyfit(np.log(A[:3]), np.log(E[:3]), 1)[0], 2))
''')
md(r"""
The errors grow with the velocity (order 1) and with its square (order 2). But they also grow with time when the viscosity is small.

## 6. Exercises

1. In part 3, change the width of the spot to 1 and to 12. Compare $P$ with the formula. When does the formula fail?
2. How many of the runs in part 4 are needed for an error of 1% of the peak? Compare with the number of operations of the loop that computes `v`.
3. Count the gates of `shift` for $n=5$ to 10. Each gate with many controls has to be built from gates with one control. Look up how many this takes.
4. *Graduate.* Extend `step` to two dimensions with four directions. How many ancillas do you need?
5. *Graduate.* In part 5, compute the largest singular value of the order 2 system. If it is larger than 1, a circuit has to divide by it in every step. What does this mean for the probability of success after 100 steps?
""")
