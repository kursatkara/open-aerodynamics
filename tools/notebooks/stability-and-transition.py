# Cells of notebooks/stability-and-transition.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# The Orr-Sommerfeld equation in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/stability-and-transition.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/boundary-layer.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

Which waves grow in a laminar layer, and how much? A linear eigenvalue problem gives the answer.

1. Derivatives with Chebyshev polynomials
2. The Orr–Sommerfeld equation as a matrix problem
3. The neutral curve
4. Waves that grow along the stream, and $N$
5. Exercises
#setup
from scipy.integrate import solve_ivp
from scipy.interpolate import CubicHermiteSpline
from scipy.linalg import eig
from scipy.optimize import brentq
#endsetup
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")

code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.interpolate import CubicHermiteSpline
from scipy.linalg import eig
from scipy.optimize import brentq

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. Derivatives with Chebyshev polynomials

**Intuition first.** A finite difference uses two or three neighbors. A spectral method passes one polynomial through **all** points and differentiates it exactly. For smooth functions the error falls faster than any power of the number of points. The points must be denser near both ends, otherwise the polynomial oscillates.
""")

code(r'''
def cheb(N):
    """Points on [-1, 1] and the matrix of the first derivative."""
    x = np.cos(np.pi * np.arange(N + 1) / N)
    c = np.r_[2, np.ones(N - 1), 2] * (-1.0) ** np.arange(N + 1)
    X = np.tile(x, (N + 1, 1)).T
    D = np.outer(c, 1 / c) / (X - X.T + np.eye(N + 1))
    return D - np.diag(D.sum(axis=1)), x


for N in (4, 8, 16, 24):
    D, z = cheb(N)
    print(f"N = {N:2d}: largest error of the derivative of exp(sin 2x) = {np.abs(D @ np.exp(np.sin(2*z)) - 2*np.cos(2*z)*np.exp(np.sin(2*z))).max():.1e}")
''')

md(r"""
The layer extends from the wall to infinity. A map $y=a\,\dfrac{1+x}{b-x}$ puts half of the points below $y=a$ and the last one at $y_{max}$.

## 2. The matrix problem

The disturbance is $v'=\phi(y)\,e^{i(\alpha x-\omega t)}$ with the wave number $\alpha$ and the frequency $\omega=\alpha c$. All lengths are divided by $\delta^*$ and all speeds by $u_e$:

$$(U-c)(\phi''-\alpha^2\phi)-U''\phi=\frac1{i\alpha Re}\left(\phi''''-2\alpha^2\phi''+\alpha^4\phi\right),\qquad\phi=\phi'=0\ \text{at the wall and far away}$$

The base flow is the layer on a plate, from shooting.
""")

code(r'''
sol = solve_ivp(lambda e, q: [q[1], q[2], -0.5 * q[0] * q[2]], (0, 30), [0, 0, 0.332057336], rtol=1e-11, atol=1e-13, dense_output=True)
DISP = 1.7207876                                   # delta* in units of sqrt(nu x/ue)

N, ymax, a = 64, 18.0, 2.0
D, z = cheb(N)
b = 1 + 2 * a / ymax
y = a * (1 + z) / (b - z)
D1 = np.diag((b - z) ** 2 / (a * (1 + b))) @ D
D2 = D1 @ D1
D4 = D2 @ D2
I = np.eye(N + 1)
q = sol.sol(np.minimum(y * DISP, 30))
U, Upp = q[1], -0.5 * q[0] * q[2] * DISP**2        # U'' from the Blasius equation


def modes(alpha, Re, vectors=False):
    """All eigenvalues omega for a given wave number, the most unstable first."""
    L = D2 - alpha**2 * I
    A = alpha * (np.diag(U) @ L - np.diag(Upp)) - (D4 - 2 * alpha**2 * D2 + alpha**4 * I) / (1j * Re)
    B = L.astype(complex)
    for row, cond in ((0, I[0]), (1, D1[0]), (N - 1, D1[N]), (N, I[N])):
        A[row], B[row] = cond, 0
    size = np.abs(A).max(axis=1)[:, None]          # the rows differ by many powers of ten: scale them
    A, B = A / size, B / size
    if vectors:
        w, v = eig(A, B)
    else:
        w = eig(A, B, right=False)
    # drop infinite values from the four conditions, artifacts that grow much too fast, and the waves that
    # travel with the outer flow (c near 1): they always decay
    good = np.isfinite(w) & (w.imag < 0.3 * abs(alpha)) & (np.abs(w.real) < 0.85 * abs(alpha))
    order = np.argsort(-w[good].imag)
    return (w[good][order], v[:, good][:, order]) if vectors else w[good][order]


w = modes(0.308, 998)
print(f"alpha = 0.308, Re = 998: c = {w[0].real/0.308:.4f} {w[0].imag/0.308:+.4f}i   (Jordinson 1970: 0.3641 +0.0080i)")
''')

md(r"""
The value of R. Jordinson is a standard test. (He used the length $\sqrt{\nu x/u_e}$, and his numbers were $\alpha=0.179$ and $Re=580$. Both have to be multiplied by 1.7208.) The wave travels with 36% of the speed of the outer flow and grows slowly. Now we look at it.
""")

code(r'''
w, v = modes(0.308, 998, vectors=True)
phi = v[:, 0]
u = 1j * D1 @ phi / 0.308                          # from continuity
u, phi = u / np.abs(u).max(), phi / np.abs(u).max()
fig, ax = plt.subplots(1, 2, figsize=(10, 4))
ax[0].plot(np.abs(u), y, color=ORANGE, lw=2.5, label="$|u'|$")
ax[0].plot(np.abs(phi), y, color=BLUE, lw=2.5, label="$|v'|$")
ax[0].plot(U, y, "--", color=GRAY, label="$U$")
ax[0].set(ylim=(0, 8), xlabel="amplitude", ylabel=r"$y/\delta^*$")
ax[0].legend()
xx = np.linspace(0, 4 * np.pi / 0.308, 160)
field = np.real(u[:, None] * np.exp(1j * 0.308 * xx))
m = ax[1].contourf(xx, y, field, 21, cmap="RdBu_r")
ax[1].set(ylim=(0, 8), xlabel=r"$x/\delta^*$", title="$u'$ of the wave")
ax[1].grid(False)
plt.tight_layout()
plt.show()
''')

md(r"""
The largest $u'$ lies close to the wall, near the height where the wave travels as fast as the flow. A second, weaker maximum with the opposite sign lies farther out.

## 3. The neutral curve

The curve $\omega_i=0$ separates waves that grow from waves that decay. Inside of it the layer is unstable.
""")

code(r'''
Re = np.geomspace(350, 5000, 26)
al = np.linspace(0.04, 0.40, 28)
wi = np.array([[modes(k, r)[0].imag for r in Re] for k in al])

fig, ax = plt.subplots()
m = ax.contourf(Re, al, wi * 1000, np.arange(0, 5.1, 0.5), cmap="Oranges", extend="max")
ax.contour(Re, al, wi, [0], colors=[ORANGE], linewidths=2.5)
fig.colorbar(m, label=r"growth in time $\omega_i\times1000$")
ax.set(xscale="log", xlabel=r"$Re_{\delta^*}$", ylabel=r"$\alpha\delta^*$")
plt.show()

best = lambda r: max(modes(k, r)[0].imag for k in np.linspace(0.27, 0.33, 25))
print(f"critical Reynolds number: {brentq(best, 480, 560, xtol=0.05):.0f}")
''')

md(r"""
## 4. Growth along the stream

In a wind tunnel a wave has a fixed frequency and grows with $x$. Then $\omega$ is real and $\alpha=\alpha_r+i\alpha_i$ is complex, with the growth rate $-\alpha_i$. We search the complex $\alpha$ for which the eigenvalue $\omega(\alpha)$ equals the given real one, with the secant method.

On a plate $F=\omega_{dim}\nu/u_e^2$ stays constant for one wave, and $\omega=F\,Re_{\delta^*}$. The amplitude follows from

$$N=\ln\frac A{A_0}=\int-\alpha_i\,\frac{dx}{\delta^*}=\frac2{1.7208^2}\int-\alpha_i\,dRe_{\delta^*}$$
""")

code(r'''
def spatial(omega, Re, guess, tol=1e-9):
    def f(k):
        w = modes(k, Re)
        return w[np.argmin(np.abs(w - omega))] - omega
    k0, k1 = guess, guess * 1.002
    f0, f1 = f(k0), f(k1)
    for _ in range(15):
        k0, k1, f0 = k1, k1 - f1 * (k1 - k0) / (f1 - f0), f1
        f1 = f(k1)
        if abs(f1) < tol:
            return k1
    return np.nan


print("omega = 0.112 at Re = 998: alpha =", np.round(spatial(0.112, 998, 0.31 + 0j), 4))


def wave(F, R0, R1, dR=40):
    """alpha along the plate for one frequency, followed from station to station."""
    R = np.arange(R0, R1, dR, dtype=float)
    k, out = F * R0 / 0.36 + 0j, []
    for r in R:
        k = spatial(F * r, r, k * (1 + (0 if not out else dR / r)))
        out.append(k)
    growth = np.maximum(-np.array(out).imag, 0)
    n = 2 / DISP**2 * np.concatenate([[0], np.cumsum(0.5 * dR * (growth[1:] + growth[:-1]))])
    return R, growth, n


fig, ax = plt.subplots(1, 2, figsize=(10, 4))
for F, R0, R1, c in ((60, 600, 1700, GRAY), (40, 700, 2300, BLUE), (30, 850, 2900, GREEN), (25, 950, 3300, ORANGE)):
    R, g, n = wave(F * 1e-6, R0, R1)
    ax[0].plot(R, g * 1000, color=c, lw=2, label=f"F = {F}e-6")
    ax[1].plot((R / DISP) ** 2 / 1e6, n, color=c, lw=2.5)
    print(f"F = {F}e-6: largest N = {n.max():5.2f}")
ax[0].set(xlabel=r"$Re_{\delta^*}$", ylabel=r"growth rate $-\alpha_i\delta^*\times1000$")
ax[0].legend()
ax[1].axhline(9, color="k", ls=":", lw=1.5)
ax[1].set(xlabel="$Re_x$ / million", ylabel="$N$")
plt.tight_layout()
plt.show()
''')

md(r"""
Low frequencies start later and reach a larger $N$. The first wave that reaches $N=9$ marks the place of transition in a quiet stream. The computed values agree with those of the notes, which were found with another method.

**What the calculation does not know:** the amplitude $A_0$ at the start. It depends on noise, turbulence and roughness, and this is why $N$ at transition is not the same in all tunnels.

## 5. Exercises

**1. Resolution.** Change $N$ to 32, 48 and 96 and watch the value of $c$ for Jordinson's case. When does it stop to improve? Why does it get slightly worse for very large $N$?

**2. Rising pressure.** Replace the base flow by a similar layer with $m=-0.05$ ($f''(0)=0.2135$, and $\delta^*$ from integration). Do not forget $U''$. The critical value falls to about 200.

**3. No viscosity.** Drop the right side of the equation. Is there still an unstable wave on the plate? And for a layer with a point of inflection?
""")
