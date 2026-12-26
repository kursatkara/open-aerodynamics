md(r"""
# A stability solver for hypersonic layers

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/mack-modes.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/mack-mode.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The mean flow
2. The stability equations as a matrix problem
3. All modes at once
4. Test against published values
5. Growth in space, and the second mode at Mach 6
6. The shape of the wave
7. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_bvp, cumulative_simpson
from scipy.interpolate import CubicSpline
from scipy.linalg import eig, lu_factor, lu_solve

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY, GREEN = "#c9450c", "#1f5fae", "#b3261e", "#7d8894", "#3b6b52"
GAMMA = 1.4
""")

md(r"""
## 1. The mean flow

The laminar layer on a flat plate, in coordinates that count mass instead of distance (see the notebook on aerodynamic heating):

$$(Cf'')'+ff''=0,\qquad\left(\frac{C}{Pr}g'\right)'+fg'+(\gamma-1)M^2Cf''^2=0$$

We need the profiles $U(y)$ and $T(y)$ with two derivatives. Lengths are in $\ell=\sqrt{\nu_ex/u_e}$, so $R=\sqrt{Re_x}$ is the Reynolds number of this length.
""")
code(r'''
class Layer:
    """Laminar layer. Te in K. cold: wall temperature / recovery temperature, or None for an insulated wall."""

    def __init__(self, M, Te=60.0, cold=None, Pr=0.72):
        self.M, self.Pr, self.s = M, Pr, 110.4 / Te
        ec = (GAMMA - 1) * M**2
        sol = self._solve(None, ec, Pr, np.sqrt(Pr) * ec / 2 + 1)
        self.Tad = sol.sol(0)[3]
        if cold is not None:
            for w in np.linspace(1, cold, 6)[1:]:                 # approach the cold wall in steps
                sol = self._solve(w * self.Tad, ec, Pr, w * self.Tad, sol)
        eta = np.linspace(0, 10, 6001)
        f, u, s, g, q = sol.sol(eta)
        C = self.mu(g) / g
        y = np.sqrt(2) * cumulative_simpson(g, x=eta, initial=0)
        self.y = y
        self.U, self.T = CubicSpline(y, u), CubicSpline(y, g)
        self.dU, self.dT = CubicSpline(y, s / C / g / np.sqrt(2)), CubicSpline(y, Pr * q / C / g / np.sqrt(2))
        self.delta = np.interp(0.99, u, y)

    def mu(self, T):
        return T**1.5 * (1 + self.s) / (T + self.s)

    def dmu(self, T):
        return self.mu(T) * (1.5 / T - 1 / (T + self.s))

    def _solve(self, wall, ec, Pr, w, start=None):
        def rhs(eta, z):
            f, u, s, g, q = z
            c = self.mu(np.maximum(g, 0.02)) / np.maximum(g, 0.02)
            return np.vstack([u, s / c, -f * s / c, Pr * q / c, -f * Pr * q / c - ec * s**2 / c])

        def bc(a, b):
            return np.array([a[0], a[1], b[1] - 1, b[3] - 1, a[4] if wall is None else a[3] - wall])

        eta = np.linspace(0, 10, 500)
        if start is None:
            u = np.tanh(0.6 * eta)
            guess = np.vstack([eta - u, u, 0.47 * (1 - u**2), w - (w - 1) * u**2, 0 * eta])
        else:
            guess = start.sol(eta)
        sol = solve_bvp(rhs, bc, eta, guess, tol=1e-8, max_nodes=60000)
        assert sol.success, sol.message
        return sol


for M in [2, 4, 6, 8]:
    L = Layer(M)
    y = np.linspace(0, 1.3 * L.delta, 200)
    plt.plot(L.dU(y) / L.T(y) / np.max(L.dU(y) / L.T(y)), y / L.delta, label=f"M = {M}")
plt.xlabel(r"$\bar\rho\,dU/dy$, scaled")
plt.ylabel(r"$y/\delta$")
plt.legend()
plt.show()
''')
md(r"""
The maximum of $\bar\rho\,dU/dy$ is the generalized inflection point. It moves toward the edge of the layer as the Mach number grows.
""")

md(r"""
## 2. The stability equations as a matrix problem

Each quantity is its mean value plus a small wave $\hat q(y)\,e^{i(\alpha x+\beta z-\omega t)}$. With $\Lambda=i(\alpha U-\omega)$, the divergence $\hat d=i\alpha\hat u+\hat v'+i\beta\hat w$, $k^2=\alpha^2+\beta^2$ and $\hat\mu=\mu_T\hat T$ the linear equations are

$$\begin{aligned}
\Lambda\left(\gamma M^2\hat p-\hat T/T\right)-\frac{T'}{T}\hat v+\hat d&=0\\
\frac1T\left(\Lambda\hat u+U'\hat v\right)&=-i\alpha\hat p+\frac1R\left[\mu(\hat u''-k^2\hat u)+\tfrac13\mu\,i\alpha\hat d+\mu'(\hat u'+i\alpha\hat v)+(\hat\mu U')'\right]\\
\frac1T\Lambda\hat v&=-\hat p'+\frac1R\left[\mu(\hat v''-k^2\hat v)+\tfrac13\mu\hat d'+2\mu'\hat v'-\tfrac23\mu'\hat d+i\alpha\hat\mu U'\right]\\
\frac1T\left(\Lambda\hat T+T'\hat v\right)&=(\gamma-1)M^2\left(\Lambda\hat p+\frac1R\left[2\mu U'(\hat u'+i\alpha\hat v)+\hat\mu U'^2\right]\right)+\frac1{R\,Pr}\left[(\mu\hat T'+\hat\mu T')'-k^2\mu\hat T\right]
\end{aligned}$$

and the momentum equation along $z$ in the same way. All terms are linear in $\omega$, so with values at Chebyshev points they become $\mathbf L\hat{\mathbf q}=\omega\,\mathbf M\hat{\mathbf q}$.
""")
code(r'''
def chebyshev(n):
    """Points and differentiation matrix on [-1, 1]."""
    x = np.cos(np.pi * np.arange(n + 1) / n)
    c = np.r_[2, np.ones(n - 1), 2] * (-1) ** np.arange(n + 1)
    dx = x[:, None] - x[None, :] + np.eye(n + 1)
    D = np.outer(c, 1 / c) / dx
    return x, D - np.diag(D.sum(axis=1))


class Problem:
    def __init__(self, layer, n=120, top=None, middle=None, bulk=0.0):
        self.L, self.n, self.bulk = layer, n + 1, bulk            # bulk viscosity / mu; 0 is the hypothesis of Stokes
        top = top or 9 * layer.delta
        middle = middle or 1.0 * layer.delta                      # half of the points lie below this height
        a = middle * top / (top - 2 * middle)
        b = 1 + 2 * a / top
        x, D = chebyshev(n)
        self.y = a * (1 + x) / (b - x)
        self.D = np.diag((b - x) ** 2 / (a * (1 + b))) @ D

    def matrices(self, R, alpha, beta=0.0):
        L, n, y, D, one = self.L, self.n, self.y, self.D, np.eye(self.n)
        inside = y < L.y[-1]
        yy = np.minimum(y, L.y[-1])
        U, T = np.where(inside, L.U(yy), 1.0), np.where(inside, L.T(yy), 1.0)
        dU, dT = np.where(inside, L.dU(yy), 0.0), np.where(inside, L.dT(yy), 0.0)
        mu, mT, M, Pr = L.mu(T), L.dmu(T), L.M, L.Pr
        d, dmu, D2, k2 = np.diag, mT * dT, D @ D, alpha**2 + beta**2
        gm, ec, ia, ib = GAMMA * M**2, (GAMMA - 1) * M**2, 1j * alpha, 1j * beta
        parts = ["u", "v", "p", "T", "w"] if beta else ["u", "v", "p", "T"]
        m = len(parts)
        A, B = np.zeros((m * n, m * n), complex), np.zeros((m * n, m * n), complex)     # A q = omega B q
        at = {q: slice(i * n, (i + 1) * n) for i, q in enumerate(parts)}

        def put(row, col, value, time=None):
            A[at[row], at[col]] += value
            if time is not None:
                B[at[row], at[col]] += time

        adv = 1j * alpha * U                                          # advection; the part with -i omega goes to B
        div = {"u": ia * one, "v": D, **({"w": ib * one} if beta else {})}
        # continuity, stored in the rows of p
        put("p", "p", d(gm * adv), d(1j * gm * np.ones(n)))
        put("p", "T", d(-adv / T), d(-1j / T))
        put("p", "v", d(-dT / T))
        for q, op in div.items():
            put("p", q, op)
        # momentum along x
        put("u", "u", d(adv / T) - (d(mu) @ (D2 - k2 * one) + d(dmu) @ D) / R, d(1j / T))
        put("u", "v", d(dU / T) - ia * d(dmu) / R)
        put("u", "p", ia * one)
        put("u", "T", -D @ d(mT * dU) / R)
        for q, op in div.items():
            put("u", q, -ia * (1 / 3 + self.bulk) * d(mu) @ op / R)
        # momentum along y
        put("v", "v", d(adv / T) - (d(mu) @ (D2 - k2 * one) + 2 * d(dmu) @ D) / R, d(1j / T))
        put("v", "p", D)
        put("v", "T", -ia * d(mT * dU) / R)
        for q, op in div.items():
            put("v", q, -((1 / 3 + self.bulk) * d(mu) @ D @ op + (self.bulk - 2 / 3) * d(dmu) @ op) / R)
        # energy
        put("T", "T", d(adv / T) - ec * d(mT * dU**2) / R - (D @ d(mu) @ D + D @ d(mT * dT) - k2 * d(mu)) / (R * Pr), d(1j / T))
        put("T", "v", d(dT / T) - 2 * ec * ia * d(mu * dU) / R)
        put("T", "u", -2 * ec * d(mu * dU) @ D / R)
        put("T", "p", -ec * d(adv), -1j * ec * one)
        if beta:                                                      # momentum along z
            put("w", "w", d(adv / T) - (d(mu) @ (D2 - k2 * one) + d(dmu) @ D) / R, d(1j / T))
            put("w", "p", ib * one)
            put("w", "v", -ib * d(dmu) / R)
            for q, op in div.items():
                put("w", q, -ib * (1 / 3 + self.bulk) * d(mu) @ op / R)
        # no disturbance at the wall (last point) and far away (first point)
        for q in parts:
            if q != "p":
                for i in (at[q].start, at[q].stop - 1):
                    A[i], B[i] = 0, 0
                    A[i, i] = 1
        return A, B

    def all_modes(self, R, alpha, beta=0.0):
        w = eig(*self.matrices(R, alpha, beta), right=False)
        return w[np.isfinite(w) & (abs(w) < 5)]

    def mode(self, R, alpha, guess, beta=0.0, shape=False):
        """The omega nearest to a guess, by inverse iteration."""
        A, B = self.matrices(R, alpha, beta)
        lu = lu_factor(A - guess * B)
        rng = np.random.default_rng(1)
        q, w = rng.standard_normal(len(A)) + 0j, guess
        for _ in range(40):
            z = lu_solve(lu, B @ q)
            j = np.argmax(abs(z))
            new = guess + q[j] / z[j]
            q = z / z[j]
            if abs(new - w) < 1e-12:
                break
            w = new
        return (new, q) if shape else new

    def spatial(self, R, omega, guess):
        """The complex alpha of a wave with a real frequency, by the secant method on omega(alpha)."""
        a0, a1 = guess, guess * 1.002
        w = omega
        f0 = self.mode(R, a0, w) - omega
        for _ in range(20):
            f1 = self.mode(R, a1, w) - omega
            a0, a1, f0 = a1, a1 - f1 * (a1 - a0) / (f1 - f0), f1
            if abs(a1 - a0) < 1e-10:
                break
        return a1
''')

md(r"""
## 3. All modes at once

A library finds all eigenvalues of the matrix pair. Most of them belong to waves outside the layer that decay. We plot the phase speed $c_r=\omega_r/\alpha$ and the growth $\omega_i$ for Mach 6, a wavelength of 2.4 δ and $R=2000$.
""")
code(r"""
M6 = Layer(6)
P6 = Problem(M6, n=110)
alpha = 2 * np.pi / (2.4 * M6.delta)
w = P6.all_modes(2000, alpha)
plt.plot(w.real / alpha, w.imag, "o", color=GRAY, ms=4)
top = w[np.argmax(np.where(abs(w.real / alpha - 0.9) < 0.1, w.imag, -9))]
plt.plot(top.real / alpha, top.imag, "o", color=ORANGE)
plt.axhline(0, color="k", lw=1)
for c in (1 - 1 / 6, 1, 1 + 1 / 6):
    plt.axvline(c, color=BLUE, ls=":", lw=1)
plt.xlim(0.6, 1.4)
plt.ylim(-0.03, 0.01)
plt.xlabel("phase speed $c_r/u_e$")
plt.ylabel(r"growth $\omega_i\ell/u_e$")
plt.show()
print(f"the growing wave: c = {top.real / alpha:.4f}, omega = {top:.6f}")
""")
md(r"""
One wave grows: the second mode. The dotted lines are the speeds of the slow sound waves, of vorticity and entropy, and of the fast sound waves. Near them lie the many decaying waves of the free stream.
""")

md(r"""
## 4. Test against published values

M. R. Malik (1990) published test cases. Prandtl number 0.70, total temperatures as given.
""")
code(r"""
def malik(M, T0, cold=None):
    return Layer(M, T0 / (1 + 0.2 * M**2), cold, Pr=0.7)


cases = [(0.5, 277.78, None, 2000, 0.10, 0.0, 0.0291 + 0.0022j), (2.5, 333.33, None, 3000, 0.06, 0.1, 0.0367 + 0.0006j),
         (10, 2333.3, None, 1000, 0.12, 0.0, 0.1159 + 0.0002j), (10, 2333.3, 0.1, 2000, 0.105, 0.0, 0.0975 + 0.0020j)]
print("   M      R   alpha  beta       Malik            this solver")
for M, T0, cold, R, a, b, ref in cases:
    P = Problem(malik(M, T0, cold), n=130)
    w = P.mode(R, a, ref, b)
    print(f"{M:5.1f} {R:6d} {a:7.3f} {b:5.1f}   {ref.real:.4f} {ref.imag:+.4f}i   {w.real:.6f} {w.imag:+.6f}i")
P45 = Problem(malik(4.5, 611.11), n=130)
a = P45.spatial(1500, 0.23, 0.2534 - 0.0025j)
print(f"\nM = 4.5, R = 1500, omega = 0.23: Malik 0.2534 -0.0025i, this solver {a.real:.6f} {a.imag:+.6f}i")
b = Problem(malik(4.5, 611.11), n=130, bulk=0.8).spatial(1500, 0.23, 0.2534 - 0.0025j)
print(f"the same with a bulk viscosity of 0.8 mu:                       {b.real:.6f} {b.imag:+.6f}i")
""")
md(r"""
The first four agree. In the last case the wavelength agrees, but the growth is 11% higher here. The solver of the web page uses another method and gives the same value as this one, so the difference is not an error of the discretization. With a bulk viscosity of $0.8\,\mu$ the published value comes out in all its digits. So Malik's calculation probably contained one, while here the hypothesis of Stokes is used, no bulk viscosity. We conclude this from the numbers alone.
""")

md(r"""
## 5. The second mode at Mach 6

A source at a fixed place makes waves with a real frequency that grow along $x$. So we ask for the complex $\alpha$ that belongs to a real $\omega$.
""")
code(r"""
s = np.arange(1.8, 3.01, 0.1)                                         # omega delta / u_e
growth, speed, guess = [], [], None
for x in s:
    om = x / M6.delta
    guess = P6.spatial(2000, om, om / 0.93 - 0.001j if guess is None else guess * om / last)
    last = om
    growth.append(-guess.imag * M6.delta)
    speed.append(om / guess.real)
plt.plot(s, growth, "o-", color=ORANGE)
plt.xlabel(r"frequency $\omega\delta/u_e$")
plt.ylabel(r"growth $-\alpha_i\delta$")
plt.show()
i = int(np.argmax(growth))
print(f"largest growth {growth[i]:.4f} at omega delta/u_e = {s[i]:.1f}, phase speed {speed[i]:.3f} u_e")
""")

md(r"""
## 6. The shape of the wave
""")
code(r"""
om = 2.4 / M6.delta
a = P6.spatial(2000, om, om / 0.927 - 0.0037j)
_, q = P6.mode(2000, a, om, shape=True)
u, v, p, T = q.reshape(4, -1)
c = om / a.real
fig, (left, right) = plt.subplots(1, 2, sharey=True)
left.plot(abs(p) / abs(p).max(), P6.y / M6.delta, color=BLUE, label="pressure")
left.plot(abs(T) / abs(T).max(), P6.y / M6.delta, color=ORANGE, label="temperature")
left.set(ylim=(0, 1.4), xlabel="amplitude, scaled", ylabel=r"$y/\delta$")
left.legend(fontsize=10)
y = np.linspace(0, 1.4 * M6.delta, 300)
Mr = (M6.U(y) - c) * 6 / np.sqrt(M6.T(y))
right.plot(Mr, y / M6.delta, color="k")
right.axvline(-1, color=RED, ls="--")
right.set(xlabel="Mach number relative to the wave")
plt.tight_layout()
plt.show()

inside = Mr < -1
phase = a.real * np.trapezoid(np.sqrt(np.maximum(Mr**2 - 1, 0)) * inside, y)
print(f"phase of the trapped sound between wall and sonic line: {phase / np.pi:.2f} pi")
""")
md(r"""
Between the wall and the relative sonic line fits about a quarter of a wave, a phase of $\pi/2$. The pressure is largest at the wall and passes through a minimum near the sonic line.
""")

md(r"""
## 7. Exercises

1. **Convergence.** Repeat the Mach 6 case with 60, 80, 100 and 140 points. How many digits of the growth can be trusted?
2. **The first mode.** At Mach 3 and $R=1500$, scan the angle of the wave with $\beta\neq0$ and find the angle of largest growth.
3. **A cold wall.** Repeat section 5 with `Layer(6, cold=0.2)`. Compare the growth per thickness and the growth per length.
4. **An N factor.** Follow the frequency $F=0.7\times10^{-4}$ along a sharp cone: $N=6\int-\alpha_i\ell\,dR$ with $\omega\ell/u_e=FR$. Compare with the figure in the notes.
5. **The open question.** Look for the cause of the difference at Mach 4.5: vary the total temperature, the Prandtl number and the viscosity law.

Solutions are left out on purpose. Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
