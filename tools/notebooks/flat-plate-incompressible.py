# Cells of notebooks/flat-plate-incompressible.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# A laminar flat plate, and a test for your own solver

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/flat-plate-incompressible.html) · [playground with CSV files](https://kursatkara.github.io/open-aerodynamics/playgrounds/flat-plate.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

We solve the equation of Blasius, add the temperature, and then march the boundary-layer equations on a grid as a CFD code would. The exact solution tells us how large the error of the grid is.

1. The exact solution
2. Heat transfer
3. A marching solver
4. The grid study
5. A slip wall at the top
6. Your own data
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
from scipy.integrate import cumulative_simpson, solve_ivp
from scipy.interpolate import CubicSpline
from scipy.linalg import solve_banded

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55"
""")

md(r"""
## 1. The exact solution

With $\eta=y\sqrt{V_\infty/(\nu x)}$ and $u=V_\infty f'(\eta)$ the boundary-layer equations become

$$f'''+\tfrac12 ff''=0,\qquad f(0)=f'(0)=0,\quad f'(\infty)=1.$$

We do not know $f''(0)$. If $F$ solves the equation, so does $aF(a\eta)$. So we integrate once with $F''(0)=1$, read $F'(\infty)$, and scale: $f''(0)=F'(\infty)^{-3/2}$.
""")

code(r"""
def blasius(shear, end=10.0, points=2001):
    # f, f', f'' from the wall to eta = end
    eta = np.linspace(0, end, points)
    s = solve_ivp(lambda _, q: [q[1], q[2], -q[0] * q[2] / 2], (0, end), [0, 0, shear],
                  t_eval=eta, method="DOP853", rtol=1e-12, atol=1e-14)
    return eta, *s.y


F1 = blasius(1.0)[2][-1]
fw = F1**-1.5
eta, f, u, shear = blasius(fw)
v = (eta * u - f) / 2                      # v sqrt(Re_x) / V

d99 = np.interp(0.99, u[u < 0.99999], eta[u < 0.99999])
dstar = eta[-1] - f[-1]                    # the integral of 1 - f'
theta = 2 * fw                             # from the momentum equation

print(f"F'(infinity) = {F1:.6f},  f''(0) = {fw:.9f}")
print(f"delta  sqrt(Re_x)/x = {d99:.4f}")
print(f"delta* sqrt(Re_x)/x = {dstar:.4f}")
print(f"theta  sqrt(Re_x)/x = {theta:.4f},  H = {dstar / theta:.4f}")
print(f"v_e sqrt(Re_x)/V    = {v[-1]:.4f}")
assert abs(fw - 0.332057336) < 1e-8
""")

md(r"""
**Check.** We used $\theta=2f''(0)$. The definition of $\theta$ is an integral over the profile. Both must agree.
""")

code(r"""
direct = np.trapezoid(u * (1 - u), eta)
print(f"theta from its definition: {direct:.6f}, from the wall shear: {theta:.6f}")
assert abs(direct - theta) < 1e-6

plt.plot(u, eta, color=ORANGE, lw=2.5, label="$u/V_\\infty$")
plt.plot(v, eta, color=BLUE, lw=2.5, label="$v\\sqrt{Re_x}/V_\\infty$")
plt.axhline(d99, color=GRAY, ls="--")
plt.text(0.02, d99 + 0.12, "$\\delta$", color=GRAY)
plt.ylim(0, 8); plt.xlabel("share of $V_\\infty$"); plt.ylabel("$\\eta$"); plt.legend(); plt.show()
""")

md(r"""
## 2. Heat transfer

A small temperature difference is carried along by the known flow. With $\Theta=(T-T_\infty)/(T_w-T_\infty)$

$$\Theta''+\tfrac12Pr\,f\,\Theta'=0\quad\Rightarrow\quad \Theta'\propto\exp\left(-\tfrac{Pr}2\int_0^\eta f\,ds\right),$$

so two integrations give $\Theta$, and $Nu_x=-\Theta'(0)\sqrt{Re_x}$.
""")

code(r"""
def temperature(Pr, points=4001):
    # eta, Theta and -Theta'(0). For small Pr the heat reaches far beyond the velocity layer
    e, g, *_ = blasius(fw, end=max(10.0, 1.73 + 11 / np.sqrt(Pr)), points=points)
    slope = np.exp(-Pr / 2 * cumulative_simpson(g, x=e, initial=0))
    I = cumulative_simpson(slope, x=e, initial=0)
    return e, 1 - I / I[-1], 1 / I[-1]


print("   Pr     exact    0.332 Pr^(1/3)   0.564 Pr^(1/2)")
for Pr in (0.005, 0.02, 0.713, 1, 7.01, 100):
    s = temperature(Pr)[2]
    print(f"{Pr:7.3f} {s:8.4f} {0.332 * Pr**(1 / 3):12.4f} {Pr**0.5 / np.pi**0.5:15.4f}")
assert abs(temperature(1)[2] - fw) < 1e-7           # for Pr = 1 heat and momentum are the same problem
""")

md(r"""
Neither formula holds for all fluids. The power one third is for gases, water and oils, the power one half for liquid metals.

## 3. A marching solver

Now we forget the similarity and solve

$$\frac{\partial u}{\partial x}+\frac{\partial v}{\partial y}=0,\qquad u\frac{\partial u}{\partial x}+v\frac{\partial u}{\partial y}=u_e\frac{du_e}{dx}+\nu\frac{\partial^2u}{\partial y^2}$$

on equal cells of the height $h$, with the values at the centers of the cells, as in many finite-volume codes. Lengths along the plate are in units of $L$, heights in units of $L/\sqrt{Re_L}$. Then $\nu$ disappears.

* Near the leading edge the layer grows like $\sqrt x$. So we step in $s=\sqrt x$, with backward differences of second order.
* Each step is an implicit system with three diagonals. The equation is nonlinear, so we repeat the step until $u$ no longer changes.
* The first cell center is at $h/2$, and the wall shear is $u_1/(h/2)$.
""")

code(r"""
def march(N, steps=200, top=2.5, ue=lambda x: 1.0, begin=0):
    # N cells in the layer at x = 1. Returns x, c_f sqrt(Re_x), the heights and the last profile
    # begin = 0: a uniform stream at the leading edge. begin > 0: the profile of Blasius at this step
    h, m, ds = d99 / N, int(np.ceil(top * N)), 1 / steps
    y = (np.arange(m) + 0.5) * h
    start = lambda i: np.interp(y / (i * ds), eta, u) if i > 0 else np.full(m, ue(0.0))
    old, older, out = start(begin), start(begin - 1), []
    for i in range(begin + 1, steps + 1):
        s = i * ds
        k = 1 / (2 * s * ds)                                      # d/dx = d/ds / (2 s)
        c0, c1, c2 = (1.5, -2.0, 0.5) if i > 1 else (1.0, -1.0, 0.0)
        e = ue(s**2)
        force = e * k * (c0 * e + c1 * ue((s - ds)**2) + c2 * ue(max(0, s - 2 * ds)**2))
        past = c1 * old + c2 * older
        U = old.copy()
        for _ in range(1000):                                     # slow only in the first steps, at the leading edge
            flux = -h * k * np.cumsum(c0 * U + past)              # v at the upper faces, from continuity
            vn, vs = flux, np.r_[0, flux[:-1]]
            lower, upper = -1 / h**2 - vs / (2 * h), -1 / h**2 + vn / (2 * h)
            # convective form: (u du/dx + v du/dy); v differs at the two faces of a cell
            diag = c0 * k * U + 2 / h**2 + vs / (2 * h) - vn / (2 * h)
            rhs = force - k * U * past
            diag[0] = c0 * k * U[0] + 3 / h**2 - vn[0] / (2 * h)  # wall at the distance h/2
            rhs[-1] -= upper[-1] * e
            ab = np.zeros((3, m))
            ab[0, 1:], ab[1], ab[2, :-1] = upper[:-1], diag, lower[1:]
            new = solve_banded((1, 1), ab, rhs)
            change, U = np.max(abs(new - U)), new
            if change < 1e-10:
                break
        older, old = old, U
        out.append((s**2, 4 * U[0] / h * s))
    x, cf = np.array(out).T
    return x, cf, y, old


exact = 2 * fw
x, cf, y, prof = march(20)
print(f"20 cells: c_f sqrt(Re_x) = {cf[-1]:.4f}, exact {exact:.4f}, error {100 * (cf[-1] / exact - 1):.2f}%")

fig, ax = plt.subplots(1, 2, figsize=(11, 4))
ax[0].plot(u, eta, color=GRAY, label="Blasius"); ax[0].plot(prof, y, "o", color=ORANGE, ms=4, label="20 cells in the layer")
ax[0].set(xlabel="$u/V_\\infty$", ylabel="$y\\sqrt{Re_L}/L$ at $x=L$", ylim=(0, 8)); ax[0].legend()
ax[1].plot(x, cf / exact, color=ORANGE); ax[1].axhline(1, color=GRAY, ls="--")
ax[1].set(xlabel="$x/L$", ylabel="friction over the exact value", ylim=(0.8, 1.2)); plt.show()
""")

md(r"""
At the leading edge the layer is thinner than one cell, and the friction is wrong. Further back this mistake is slowly forgotten.

## 4. The grid study
""")

code(r"""
Ns = np.array([5, 10, 14, 20, 40, 60])
err = np.array([100 * (march(N)[1][-1] / exact - 1) for N in Ns])
print("cells in the layer   error of the friction, %")
for N, e in zip(Ns, err):
    print(f"{N:12d} {e:20.2f}")
order = np.log(err[3] / err[4]) / np.log(2)
print(f"observed order between 20 and 40 cells: {order:.2f}")

plt.loglog(Ns, -err, "o-", color=ORANGE)
plt.loglog(Ns, -err[3] * (Ns / 20.0)**-2, "--", color=GRAY, label="slope $-2$")
plt.xlabel("cells in the layer, $N$"); plt.ylabel("friction too small by, %"); plt.legend(); plt.show()
""")

md(r"""
**The error is local.** At $x=L/4$ the layer has half as many cells. So the error there on the grid with 20 cells should be that of 10 cells at the end.
""")

code(r"""
x, cf, *_ = march(20)
quarter = 100 * (np.interp(0.25, x, cf) / exact - 1)
print(f"20 cells at the end, error at L/4: {quarter:.2f}%.   10 cells at the end, error there: {err[1]:.2f}%")
""")

md(r"""
**Where does the error come from?** The observed order is 1.5, although every difference is of second order. The leading edge is to blame, where the layer is thinner than a cell on every grid. The test: start the same grid at $x=L/16$ with the exact profile.
""")

code(r"""
print("cells in the layer   from the leading edge   from L/16 with the exact profile")
late = {}
for N in (10, 20, 40):
    late[N] = 100 * (march(N, steps=800, begin=200)[1][-1] / exact - 1)
    print(f"{N:12d} {100 * (march(N, steps=800)[1][-1] / exact - 1):20.2f}% {late[N]:24.3f}%")
print(f"observed order between 20 and 40 cells, second column: {np.log(late[20] / late[40]) / np.log(2):.1f}")
""")

md(r"""
Now the scheme shows its order, and the error with 20 cells is about 15 times smaller. So a test that starts behind the leading edge with the exact profile says more about the scheme. A test with the leading edge says more about what you will get in practice.

## 5. A slip wall at the top

A slip wall at the height $h_\mathrm{top}$ does not let the air out. The stream speeds up by $\delta^*(x)/h_\mathrm{top}$. We give this speed to the marching solver and look at the friction at the end of the plate.
""")

code(r"""
base = march(40)[1][-1]
print("h_top/delta*   friction too large by   divided by delta*/h_top")
for ratio in (20, 50, 100):
    more = march(40, ue=lambda x: 1 + np.sqrt(x) / ratio)[1][-1] / base - 1
    print(f"{ratio:9d} {100 * more:20.1f}% {more * ratio:20.2f}")
""")

md(r"""
The friction is about $4\,\delta^*/h_\mathrm{top}$ too large. A higher speed explains 1.5 of it (since $\tau_w\propto u_e^{3/2}$), the falling pressure the rest.

## 6. Your own data

Save a profile from your solver as a text file with two columns, $y$ and $u$ in SI units. Take $V_\infty$ just above the layer. The function below needs nothing else.
""")

code(r"""
exact_u = CubicSpline(eta, u)


def compare(y, u_run, x, V, nu, name="my run"):
    # largest difference in the profile, and H and theta from the run
    e = np.asarray(y) * np.sqrt(V / (nu * x))
    q = np.asarray(u_run) / V
    ref = np.where(e < eta[-1], exact_u(np.minimum(e, eta[-1])), 1.0)
    if e[0] > 0:
        e, q, ref = np.r_[0, e], np.r_[0, q], np.r_[0, ref]
    ds, th = np.trapezoid(1 - q, e), np.trapezoid(q * (1 - q), e)
    print(f"{name}: largest difference {np.max(abs(q - ref)):.4f} V,  H = {ds / th:.3f} (exact {dstar / theta:.3f}),"
          f"  theta sqrt(Re_x)/x = {th:.4f} (exact {theta:.4f})")
    return e, q


# a stand-in for your file: the marching solver with 20 cells, in the units of Example 2
V, nu, L = 10.0, 1.506e-5, 0.5
scale = np.sqrt(nu * L / V)
compare(y * scale, prof * V, L, V, nu, "marching solver, 20 cells");

# With a file from the playground (button "Save the profile at x"):
# import pandas as pd
# d = pd.read_csv("flat-plate-profile.csv", comment="#")
# compare(d["y_m"], d["u_m_s"], x=0.25, V=10.0, nu=1.506e-5, name="playground");
""")

md(r"""
## 7. Exercises

1. **Cells near the wall.** Use cells that grow by 10% from one to the next, with 20 cells in the layer. Is the friction better than with 20 equal cells?
2. **First order.** Use $c_0,c_1,c_2=1,-1,0$ in all steps. How many steps along the plate give the same error as 200 steps of second order?
3. **Heat.** Add the temperature to `march` and compare $Nu_x$ with `temperature(0.713)`. The equation for $\Theta$ is linear, so no iteration is needed.
4. **Pressure gradient.** Set $u_e=x^m$ with $m=0.1$ and compare the friction with the solution of Falkner and Skan from [Laminar Boundary Layers](https://kursatkara.github.io/open-aerodynamics/learn/laminar-boundary-layers.html).
5. **Your solver.** Run your own code on three grids. Report the largest difference of the profile and the error of $c_f$ for each, and the observed order.
""")
