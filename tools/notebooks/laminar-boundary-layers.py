# Cells of notebooks/laminar-boundary-layers.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# Laminar boundary layers in Python: shooting, marching, Thwaites

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/laminar-boundary-layers.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/boundary-layer.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

Three ways to compute a laminar boundary layer, from the special to the general.

1. Similar solutions by shooting: the plate and the wedges
2. A solver that marches along the wall for any outer flow
3. The method of Thwaites, and how good it is
4. A cylinder: when does the layer separate?
5. Exercises
#setup
from scipy.integrate import solve_ivp
from scipy.linalg import solve_banded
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
from scipy.linalg import solve_banded
from scipy.optimize import brentq

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. Shooting

For an outer flow $u_e=Cx^m$ the partial differential equations become one ordinary equation for $f(\eta)$, with $f'=u/u_e$ and $\eta=y\sqrt{u_e/(\nu x)}$:

$$f'''+\frac{m+1}2ff''+m\,(1-f'^2)=0,\qquad f(0)=f'(0)=0,\quad f'(\infty)=1$$

**Intuition first.** Two conditions are given at the wall and one far away. We guess the missing value $f''(0)$, integrate outward, and look where $f'$ arrives. Too small a guess ends below 1, too large a guess above 1. A root finder improves the guess.
""")

code(r'''
def outward(fw, m, L=8.0, dense=False):
    rhs = lambda e, q: [q[1], q[2], -0.5 * (m + 1) * q[0] * q[2] - m * (1 - q[1] ** 2)]
    stop = lambda e, q: abs(q[1]) - 3          # a wrong guess can run away
    stop.terminal = True
    return solve_ivp(rhs, (0, L), [0, 0, fw], rtol=1e-9, atol=1e-11, dense_output=dense, events=stop)


plate = brentq(lambda s: outward(s, 0).y[1, -1] - 1, 0.1, 0.6, xtol=1e-12)
print(f"plate: f''(0) = {plate:.5f}, so c_f = {2*plate:.3f}/sqrt(Re_x)")
''')

md(r"""
With a rising pressure ($m<0$) there is an upper and a lower solution, and with a falling pressure a wrong guess runs away quickly. It helps to follow the solution from one $m$ to the next.
""")

code(r'''
def thicknesses(sol):
    e = np.linspace(0, 8, 4001)
    u = sol.sol(e)[1]
    return np.trapezoid(1 - u, e), np.trapezoid(u * (1 - u), e)


wedge = {0.0: plate}
for path in (np.arange(0, 1.0001, 0.05), -np.arange(0, 0.0901, 0.005)):
    s = plate
    for m in path[1:]:
        g = lambda s: outward(s, m).y[1, -1] - 1
        s = brentq(g, s, s + 0.12) if m > 0 else brentq(g, max(1e-4, s - 0.06), s)
        wedge[round(float(m), 3)] = s

fig, ax = plt.subplots()
eta = np.linspace(0, 6, 200)
for m, c in ((1.0, BLUE), (0.0, GRAY), (-0.09, ORANGE)):
    sol = outward(wedge[m], m, dense=True)
    d, t = thicknesses(sol)
    ax.plot(sol.sol(eta)[1], eta, color=c, lw=2.5, label=f"m = {m:g},  f''(0) = {wedge[m]:.3f},  H = {d/t:.2f}")
ax.set(xlabel="$u/u_e$", ylabel=r"$\eta$")
ax.legend()
plt.show()
''')

md(r"""
## 2. Marching along the wall

Real outer flows are not powers of $x$. We keep the variable $\eta$, because the layer then has nearly the same thickness everywhere on the grid, and let $f$ depend on $x$ as well:

$$f'''+\frac{m+1}2ff''+m(1-f'^2)=x\left(f'\frac{\partial f'}{\partial x}-f''\frac{\partial f}{\partial x}\right),\qquad m(x)=\frac x{u_e}\frac{du_e}{dx}$$

**Why marching works.** The equation has a first derivative in $x$, like the heat equation has in time. The solution at one station needs only the stations upstream. This is true as long as $u>0$, because $u$ carries the information.

At every station the unknown is $U=f'$. The products are linearized and the linear system with three diagonals is solved until nothing changes.
""")

code(r'''
def march(ue, x, eta_max=9.0, n=360):
    """Laminar layer for the outer flow ue(x). Returns station, f''(0), delta*, theta (in units of sqrt(nu x/ue))."""
    e = np.linspace(0, eta_max, n + 1)
    h = e[1]
    F = lambda U: np.concatenate([[0], np.cumsum(0.5 * h * (U[1:] + U[:-1]))])
    base = outward(plate, 0, L=eta_max, dense=True).sol(e)
    U, f, out, hist = base[1].copy(), base[0].copy(), [], []
    due = lambda s: (ue(s + 1e-6) - ue(s - 1e-6)) / 2e-6
    for k, s in enumerate(x):
        m = s * due(s) / ue(s)
        # second-order backward difference in x (first order at the second station)
        if k == 0:
            a0, Ux, fx = 0.0, 0 * U, 0 * f
        elif k == 1:
            a0 = s / (s - x[0])
            Ux, fx = -a0 * hist[-1][0], -a0 * hist[-1][1]
        else:
            h1, h2 = s - x[k - 1], s - x[k - 2]
            a0, a1, a2 = s * (1 / h1 + 1 / h2), -s * h2 / (h1 * (h2 - h1)), s * h1 / (h2 * (h2 - h1))
            Ux, fx = a1 * hist[-1][0] + a2 * hist[-2][0], a1 * hist[-1][1] + a2 * hist[-2][1]
        for it in range(200):
            b = 0.5 * (m + 1) * f + a0 * f + fx              # factor of U'
            c = -(2 * m + 2 * a0) * U - Ux                   # U^2 linearized
            r = -m - (m + a0) * U**2
            A = np.zeros((3, n + 1))
            A[1, 0] = A[1, n] = 1
            A[0, 2:] = 1 / h**2 + b[1:n] / (2 * h)
            A[2, : n - 1] = 1 / h**2 - b[1:n] / (2 * h)
            A[1, 1:n] = -2 / h**2 + c[1:n]
            rhs = r.copy()
            rhs[0], rhs[n] = 0, 1
            new = solve_banded((1, 1), A, rhs)
            change = np.abs(new - U).max()
            U = U + 0.7 * (new - U)
            f = F(U)
            if change < 1e-8:
                break
            if not np.isfinite(change) or change > 1:
                return np.array(out).T
        fw = (4 * U[1] - U[2]) / (2 * h)
        if fw < 0.004 or it == 199:                          # no friction: separation
            return np.array(out).T
        out.append([s, fw, np.trapezoid(1 - U, e), np.trapezoid(U * (1 - U), e)])
        hist = (hist + [(U.copy(), f.copy())])[-2:]
    return np.array(out).T


x, fw, d, t = march(lambda s: 1.0 + 0 * s, np.linspace(0.01, 1, 20))
print(f"test, plate: f''(0) = {fw[-1]:.5f}, shooting gives {plate:.5f}")
''')

md(r"""
**A test with a known answer.** L. Howarth (1938) computed the flow $u_e=1-x$. The friction vanishes at $x\approx0.120$.
""")

code(r'''
howarth = lambda s: 1 - s
stations = np.concatenate([np.linspace(0.002, 0.11, 55), np.linspace(0.11, 0.1215, 60)[1:]])
xh, fwh, dh, th = march(howarth, stations)
# near separation the friction falls like the square root of the distance: extrapolate its square
p = np.polyfit(xh[-8:], fwh[-8:] ** 2, 1)
x_sep = -p[1] / p[0]
print(f"last station: x = {xh[-1]:.4f}, extrapolated separation: x = {x_sep:.4f}")
''')

md(r"""
The steep fall of $f''(0)$ like $\sqrt{x_s-x}$ is the **Goldstein singularity**. The boundary-layer equations with a given outer flow cannot be continued beyond this point. The real flow has no singularity, because the thick layer changes the outer flow.

## 3. Thwaites' method

One integral replaces the whole field:

$$\theta^2=\frac{0.45\,\nu}{u_e^6}\int_0^xu_e^5\,dx,\qquad\lambda=\frac{\theta^2}\nu\frac{du_e}{dx},\qquad\text{separation at }\lambda=-0.09$$
""")

code(r'''
def thwaites(ue, x):
    u = ue(x)
    I = np.concatenate([[0], np.cumsum(0.5 * np.diff(x) * (u[1:] ** 5 + u[:-1] ** 5))])
    t2 = 0.45 * I / np.maximum(u, 1e-9) ** 6
    if u[0] < 1e-6:                                       # a stagnation point at the start
        t2[0] = 0.075 / np.gradient(u, x)[0]
    return np.sqrt(t2), t2 * np.gradient(u, x, edge_order=2)


s = np.linspace(0, 0.2, 2001)
theta, lam = thwaites(howarth, s)
x_thw = np.interp(0.09, -lam, s)
print(f"separation: Thwaites {x_thw:.4f}, marching {x_sep:.4f}")

fig, ax = plt.subplots(1, 2, figsize=(10, 4))
ax[0].plot(xh, th * np.sqrt(xh / howarth(xh)), color=BLUE, lw=2.5, label="marching")
ax[0].plot(s[s < 0.125], theta[s < 0.125], "--", color=ORANGE, lw=2.5, label="Thwaites")
ax[0].set(xlabel="$x$", ylabel=r"$\theta/\sqrt{\nu}$")
ax[0].legend()
ax[1].plot(xh, fwh * np.sqrt(howarth(xh) ** 3 / xh), color=BLUE, lw=2.5)
ax[1].set(xlabel="$x$", ylabel=r"$\tau_w/(\rho\sqrt{\nu})$", ylim=(0, 6))
plt.tight_layout()
plt.show()
''')

md(r"""
The thickness from one integral is right within a few percent up to separation. This is why the method is still used in design.

## 4. A cylinder

In potential flow $u_e=2\sin\phi$ around a cylinder of radius 1. Near the stagnation point $u_e\approx2x$, so $m=1$: the march starts with this profile by itself. Real cylinders have another pressure, as K. Hiemenz measured in 1911. His fit is used in many books: with $x$ in cm, $u_e=7.151x-0.04497x^3-0.00033x^5$ in cm/s for a cylinder with a diameter of 9.75 cm.
""")

code(r'''
flows = {"potential flow": lambda s: 2 * np.sin(s),
         "measured by Hiemenz": lambda s: 7.151 * (4.875 * s) - 0.04497 * (4.875 * s) ** 3 - 0.00033 * (4.875 * s) ** 5}
fig, ax = plt.subplots()
for (name, ue), c in zip(flows.items(), (BLUE, ORANGE)):
    r = march(ue, np.linspace(0.02, 2.0, 400))
    q = np.linspace(0, 2.2, 4001)
    _, lam = thwaites(ue, q)
    i = np.argmax(lam < -0.09)
    print(f"{name:20s} separation: marching {np.degrees(r[0,-1]):6.1f} deg, Thwaites {np.degrees(q[i]):6.1f} deg")
    ax.plot(np.degrees(r[0]), r[1] * np.sqrt(ue(r[0]) ** 3 / r[0]) / ue(np.array([1.0]))[0] ** 1.5, color=c, lw=2.5, label=name)
ax.set(xlabel="angle from the stagnation point, degrees", ylabel="wall friction (scaled)", ylim=(0, None))
ax.legend()
plt.show()
''')

md(r"""
The layer computed with the potential flow separates at about 104°, with the measured pressure at about 80°, as in the experiment. The boundary-layer equations are right. The outer flow has to be right as well.

## 5. Exercises

**1. Order of accuracy.** Compute the plate with `n = 45, 90, 180, 360`. How fast does the error of $f''(0)$ fall?

**2. A flat roof.** Take $u_e$ constant up to $x=0.5$, then falling linearly with the slope $-k$. How far after the corner does the layer separate for $k=1$ and $k=2$? Compare with $u_e=1-kx$ from the start.

**3. Suction.** The wall condition becomes $f(0)=-\frac{v_w}{u_e}\sqrt{\frac{u_ex}{\nu}}\cdot\frac{2}{m+1}$ for a similar flow. Find $f(0)$ that moves the similar flow with $m=-0.09$ far away from separation, to $H=2.6$.
""")
