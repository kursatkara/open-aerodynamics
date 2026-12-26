md(r"""
# Normal shock waves in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/normal-shock-waves.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/shock-tube.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The state behind a shock, straight from the three conservation laws
2. A Pitot tube in supersonic flow
3. The shock tube: exact solution
4. The shock tube on a grid, and what happens when the equations are not in conservative form
5. Inside the shock (graduate)
6. Exercises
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
from scipy.optimize import brentq, fsolve
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY = "#c9450c", "#1f5fae", "#b3261e", "#7d8894"
G, R = 1.4, 287.0                        # air
CP = G * R / (G - 1)
""")

md(r"""
## 1. Three conservation laws

**Intuition first.** We do not know what happens inside the shock, and we do not need to. Whatever flows in has to flow out: mass, momentum and energy.

$$\rho_1u_1=\rho_2u_2,\qquad p_1+\rho_1u_1^2=p_2+\rho_2u_2^2,\qquad c_pT_1+\tfrac12u_1^2=c_pT_2+\tfrac12u_2^2$$

Here a root finder solves them. The start value decides which solution it finds, because "nothing happens" is a solution too.
""")
code(r'''
def shock(M1, g=G):
    """Ratios across a normal shock from the closed formulas."""
    p = 1 + 2 * g / (g + 1) * (M1**2 - 1)
    r = (g + 1) * M1**2 / (2 + (g - 1) * M1**2)
    M2 = np.sqrt((1 + (g - 1) / 2 * M1**2) / (g * M1**2 - (g - 1) / 2))
    p0 = r ** (g / (g - 1)) * p ** (-1 / (g - 1))
    return {"p": p, "rho": r, "T": p / r, "M2": M2, "p0": p0}


def shock_from_laws(M1, p1, T1):
    """The same from the conservation laws, without the formulas."""
    rho1, u1 = p1 / (R * T1), M1 * np.sqrt(G * R * T1)

    def laws(q):
        p, T, u = q * np.array([p1, T1, u1])
        rho = p / (R * T)
        return [rho * u / (rho1 * u1) - 1, (p + rho * u**2) / (p1 + rho1 * u1**2) - 1, (CP * T + u**2 / 2) / (CP * T1 + u1**2 / 2) - 1]
    p, T, u = fsolve(laws, [M1**2, 1 + 0.2 * M1**2, 0.3]) * np.array([p1, T1, u1])
    return p, T, u, u / np.sqrt(G * R * T)


p2, T2, u2, M2 = shock_from_laws(2.4, 20e3, 220.0)
s = shock(2.4)
print(f"laws:     p2 = {p2 / 1e3:.1f} kPa, T2 = {T2:.0f} K, u2 = {u2:.0f} m/s, M2 = {M2:.4f}")
print(f"formulas: p2 = {20 * s['p']:.1f} kPa, T2 = {220 * s['T']:.0f} K,             M2 = {s['M2']:.4f},  p02/p01 = {s['p0']:.4f}")
''')

md(r"""
## 2. A supersonic Pitot tube

The tube reads the total pressure behind its own shock. The formula gives $p_{0,2}/p_1$ for a Mach number, and we need the inverse.
""")
code(r'''
def pitot(M):
    """Pitot pressure over static pressure, subsonic or supersonic."""
    if M <= 1:
        return (1 + (G - 1) / 2 * M**2) ** (G / (G - 1))
    s = shock(M)
    return s["p"] * (1 + (G - 1) / 2 * s["M2"] ** 2) ** (G / (G - 1))


def mach_from_pitot(ratio):
    return brentq(lambda M: pitot(M) - ratio, 0, 50)


for ratio in (1.5, 110 / 12, 8.0):
    print(f"p_Pitot/p1 = {ratio:6.3f}  ->  M = {mach_from_pitot(ratio):.3f}")
''')

md(r"""
## 3. The shock tube, exactly

The gas behind the shock and the gas behind the expansion have the same pressure and the same speed $u_p$:

$$u_p=a_1\,\frac{2}{\gamma+1}\left(M_s-\frac1{M_s}\right),\qquad \frac{p_2}{p_4}=\left(1-\frac{\gamma-1}2\frac{u_p}{a_4}\right)^{2\gamma/(\gamma-1)}$$
""")
code(r'''
def shock_tube(p4, T4, p1, T1):
    """Exact solution as a function of x/t: density, speed, pressure. Diaphragm at x = 0."""
    a1, a4 = np.sqrt(G * R * T1), np.sqrt(G * R * T4)
    up = lambda Ms: 2 * a1 / (G + 1) * (Ms - 1 / Ms)
    behind_fan = lambda u: p4 * max(1 - (G - 1) / 2 * u / a4, 0) ** (2 * G / (G - 1))
    Ms = brentq(lambda M: p1 * shock(M)["p"] - behind_fan(up(M)), 1, 20)
    s, u = shock(Ms), up(Ms)
    p2, rho2 = p1 * s["p"], p1 / (R * T1) * s["rho"]
    a3 = a4 - (G - 1) / 2 * u

    def solution(xi):
        xi = np.asarray(xi, dtype=float)
        a = np.clip(2 / (G + 1) * (a4 - (G - 1) / 2 * xi), a3, a4)            # in the fan u - a = x/t
        p = p4 * (a / a4) ** (2 * G / (G - 1))
        rho, v = G * p / a**2, 2 / (G - 1) * (a4 - a)
        right, ahead = xi > u, xi > Ms * a1
        rho = np.where(ahead, p1 / (R * T1), np.where(right, rho2, rho))
        return rho, np.where(ahead, 0.0, v), np.where(ahead, p1, np.where(right, p2, p))
    return {"Ms": Ms, "up": u, "p2": p2, "T2": T1 * s["T"], "T3": a3**2 / (G * R), "W": Ms * a1, "at": solution}


tube = shock_tube(10e5, 300.0, 1e5, 300.0)
print(f"Ms = {tube['Ms']:.3f}, W = {tube['W']:.0f} m/s, up = {tube['up']:.0f} m/s, p2/p1 = {tube['p2'] / 1e5:.3f}, T2 = {tube['T2']:.0f} K, T3 = {tube['T3']:.0f} K")
''')

md(r"""
## 4. The shock tube on a grid

First a finite-volume method of first order for the conserved quantities $(\rho,\rho u,\rho E)$ with HLL fluxes. Then the same equations in the variables $(\rho,u,p)$,

$$\rho_t+u\rho_x+\rho u_x=0,\qquad u_t+uu_x+\frac1\rho p_x=0,\qquad p_t+up_x+\gamma pu_x=0,$$

with the same kind of dissipation (Rusanov). For smooth flow both are correct.
""")
code(r'''
def run(p4, T4, p1, T1, t_end, n, conservative=True, length=2.0):
    x = (np.arange(n) + 0.5) * length / n - length / 2
    dx = length / n
    p = np.where(x < 0, p4, p1)
    rho, u = p / (R * np.where(x < 0, T4, T1)), np.zeros(n)
    t = 0.0
    while t < t_end * (1 - 1e-12):
        a = np.sqrt(G * p / rho)
        dt = min(0.45 * dx / np.max(abs(u) + a), t_end - t)
        if conservative:
            U = np.array([rho, rho * u, p / (G - 1) + rho * u**2 / 2])
            F = np.array([rho * u, rho * u**2 + p, (U[2] + p) * u])
            sL, sR = np.minimum(u - a, np.roll(u - a, -1)), np.maximum(u + a, np.roll(u + a, -1))
            sL, sR = np.minimum(sL, 0), np.maximum(sR, 0)
            face = (sR * F - sL * np.roll(F, -1, 1) + sL * sR * (np.roll(U, -1, 1) - U)) / (sR - sL)
            face[:, -1] = F[:, -1]
            left = np.concatenate([F[:, :1], face[:, :-1]], axis=1)
            U = U - dt / dx * (face - left)
            rho, u = U[0], U[1] / U[0]
            p = (G - 1) * (U[2] - rho * u**2 / 2)
        else:
            W = np.pad(np.array([rho, u, p]), ((0, 0), (1, 1)), mode="edge")
            D = (W[:, 2:] - W[:, :-2]) / (2 * dx)
            smax = np.pad(abs(u) + a, 1, mode="edge")
            sf = np.maximum(smax[1:], smax[:-1]) / (2 * dx)
            visc = sf[1:] * (W[:, 2:] - W[:, 1:-1]) - sf[:-1] * (W[:, 1:-1] - W[:, :-2])
            rho, u, p = (np.array([rho, u, p]) + dt * (visc - np.array([u * D[0] + rho * D[1], u * D[1] + D[2] / rho, u * D[2] + G * p * D[1]])))
        t += dt
    return x, rho, u, p


t_end = 1.2e-3
x, rho, u, p = run(10e5, 300.0, 1e5, 300.0, t_end, 1600)
xn, rhon, un, pn = run(10e5, 300.0, 1e5, 300.0, t_end, 1600, conservative=False)
r_ex, u_ex, p_ex = tube["at"](x / t_end)

fig, axes = plt.subplots(1, 2, figsize=(10, 4))
for ax, ex, c, nc, scale, name in [(axes[0], p_ex, p, pn, 1e5, "p, bar"), (axes[1], r_ex, rho, rhon, 1, r"$\rho$, kg/m³")]:
    ax.plot(x, ex / scale, color="k", lw=1, label="exact")
    ax.plot(x, c / scale, color=ORANGE, label="conservative")
    ax.plot(xn, nc / scale, color=BLUE, ls="--", label="primitive variables")
    ax.set(xlabel="x, m", ylabel=name)
axes[0].legend(fontsize=10)
plt.tight_layout()
plt.show()


def shock_position(x, p, p_mid):
    i = np.where(p > p_mid)[0][-1]
    return x[i] + (p[i] - p_mid) / (p[i] - p[i + 1]) * (x[i + 1] - x[i])


for n in (400, 800, 1600):
    out = [shock_position(q[0], q[3], 1.9e5) / t_end for q in (run(10e5, 300.0, 1e5, 300.0, t_end, n, c) for c in (True, False))]
    print(f"{n:5d} cells: shock speed {out[0]:6.1f} m/s conservative, {out[1]:6.1f} m/s primitive, exact {tube['W']:.1f} m/s")
''')
md(r"""
With more cells the conservative method goes to the exact speed. The other one also settles, with a sharp and stable shock, but at a different speed: about 532 m/s with 6400 cells. It looks convincing and is wrong. Lax and Wendroff's theorem explains the first case; no theorem protects the second.
""")

md(r"""
## 5. Inside the shock (graduate)

For the Prandtl number 3/4 the total enthalpy is constant through the shock, and the velocity satisfies

$$\frac43\mu\frac{du}{dx}=\frac{\gamma+1}{2\gamma}\rho_1u_1\frac{(u-u_1)(u-u_2)}{u}$$

We integrate it with a viscosity that depends on the temperature (Sutherland's law), which has no closed solution.
""")
code(r'''
def profile(M1, T1=288.0, p1=101325.0, sutherland=True):
    rho1, u1 = p1 / (R * T1), M1 * np.sqrt(G * R * T1)
    u2, h0 = u1 / shock(M1)["rho"], CP * T1 + u1**2 / 2
    T = lambda u: (h0 - u**2 / 2) / CP
    mu = lambda t: 1.716e-5 * (t / 273.15) ** 1.5 * (273.15 + 110.4) / (t + 110.4)
    m1 = mu(T1)

    def slope(x, u):
        u = np.clip(u, u2, u1)               # a trial step of the solver may leave the shock
        return (G + 1) / (2 * G) * rho1 * u1 * (u - u1) * (u - u2) / u / (4 / 3 * (mu(T(u)) if sutherland else m1))
    lam = m1 / p1 * np.sqrt(np.pi * R * T1 / 2)
    x = np.linspace(0, 12 * lam, 400)
    mid = [(u1 + u2) / 2]
    fwd = solve_ivp(slope, (0, x[-1]), mid, t_eval=x, rtol=1e-9, atol=1e-9).y[0]
    back = solve_ivp(slope, (0, -x[-1]), mid, t_eval=-x, rtol=1e-9, atol=1e-9).y[0]
    x, u = np.concatenate([-x[:0:-1], x]) / lam, np.concatenate([back[:0:-1], fwd])
    s = (CP - R) * np.log(T(u) / T1) + R * np.log(u / u1)
    thickness = (u1 - u2) / np.max(-np.gradient(u, x))
    return x, (u - u2) / (u1 - u2), s / R, thickness


fig, axes = plt.subplots(1, 2, figsize=(10, 4))
for M1, c in [(1.2, BLUE), (1.5, ORANGE), (2.0, RED)]:
    x, w, s, d = profile(M1)
    axes[0].plot(x, w, color=c, label=f"$M_1$ = {M1}")
    axes[1].plot(x, s, color=c)
    print(f"M1 = {M1}: thickness {d:5.1f} mean free paths (constant viscosity: {profile(M1, sutherland=False)[3]:5.1f}),  s2 - s1 = {-np.log(shock(M1)['p0']):.3f} R")
axes[0].set(xlabel="x / mean free path", ylabel=r"$(u-u_2)/(u_1-u_2)$")
axes[1].set(xlabel="x / mean free path", ylabel=r"$(s-s_1)/R$")
axes[0].legend()
plt.tight_layout()
plt.show()
''')

md(r"""
## 6. Exercises

1. **Several shocks.** Air at $M=2.4$ passes a normal shock. Compare the loss with that of an imaginary isentropic deceleration to $M=1.3$ followed by a normal shock.
2. **Driver gas.** Extend `shock_tube` to a different gas in the driver (helium: $\gamma=5/3$, $R=2077$ J/(kg K)). Which $p_4/p_1$ gives $M_s=3$ with air, and which with helium?
3. **How strong does the shock have to be?** Repeat section 4 for $p_4/p_1=2$ and 100. How does the error of the primitive form grow?
4. **Graduate.** Compute the largest entropy inside the shock for $1.05\le M_1\le2$. Of which order in $M_1-1$ is it, compared with the third order of $s_2-s_1$?

Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
