# Cells of notebooks/flat-plate-compressible.ipynb. md() and code() come from tools/make-notebook.py.

md(r"""
# The laminar plate at high speed

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/flat-plate-compressible.html) · [playground with CSV files](https://kursatkara.github.io/open-aerodynamics/playgrounds/high-speed-plate.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

At high speed friction heats the layer, and velocity and temperature have to be found together. We solve the equations twice, by shooting and with finite differences, and then use two exact relations that every solution has to satisfy. The two test cases are those of the tutorial by F. Oz and K. Kara, [Fluids 6(11), 400](https://doi.org/10.3390/fluids6110400), 2021.

1. The equations
2. Shooting with two guesses
3. The two test cases
4. A second method: finite differences
5. Two exact checks
6. The heat flux
7. Your own data
8. Exercises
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
from scipy.optimize import root

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, GRAY, GREEN, RED = "#c9450c", "#1f5fae", "#7d8894", "#2f6f55", "#b8282e"
GAMMA, R, S = 1.4, 287.05, 110.4            # S in K, the constant of Sutherland
CP = GAMMA * R / (GAMMA - 1)
""")

md(r"""
## 1. The equations

The height is measured by the mass below it, $\eta=\sqrt{u_e/(2\nu_ex)}\int_0^y(\rho/\rho_e)\,dy$. With $f'=u/u_e$, $g=T/T_e$ and $C=\rho\mu/(\rho_e\mu_e)$

$$(Cf'')'+ff''=0,\qquad \left(\frac{C}{Pr}g'\right)'+fg'+(\gamma-1)M_e^2\,Cf''^2=0 .$$

The last term is the heat of friction. At the wall $f=f'=0$, and either $g'=0$ (insulated) or $g=T_w/T_e$. Far out $f'=g=1$.

As unknowns of a system of first order we take $f$, $f'$, the shear $A=Cf''$, $g$ and the heat flux $Q=Cg'/Pr$. The real height $Y=(y/x)\sqrt{Re_x}=\sqrt2\int g\,d\eta$ is integrated along.
""")

code(r"""
def sutherland(Te):
    # C = rho mu / (rho_e mu_e) as a function of g = T/Te at constant pressure
    return lambda g: np.sqrt(g) * (1 + S / Te) / (g + S / Te)


def rates(C, M, Pr):
    def rhs(_, q):
        f, u, A, g, Q, Y = q
        g = max(g, 0.02)                    # a trial with a bad guess must not take the root of a negative number
        c = C(g)
        d2f, dg = A / c, Pr * Q / c
        return [u, d2f, -f * d2f, dg, -f * dg - (GAMMA - 1) * M**2 * A * d2f, np.sqrt(2) * g]
    return rhs
""")

md(r"""
## 2. Shooting with two guesses

Two start values are missing: the shear $A(0)$, and the wall temperature (insulated wall) or the heat flux $Q(0)$ (given temperature). `root` changes both until $f'=g=1$ at $\eta=8$.
""")

code(r"""
def plate(M, Te, gw=None, Pr=0.72, C=None, end=8.0, points=2001):
    # gw = Tw/Te, or None for an insulated wall
    C = C or sutherland(Te)
    rhs, eta = rates(C, M, Pr), np.linspace(0, end, points)
    recovery = 1 + np.sqrt(Pr) * (GAMMA - 1) / 2 * M**2

    def shoot(z, **more):
        wall = [z[0], z[1], 0] if gw is None else [z[0], gw, z[1]]
        return solve_ivp(rhs, (0, end), [0, 0, *wall, 0], method="DOP853", rtol=1e-10, atol=1e-12, **more)

    def miss(z):
        q = shoot(z).y[:, -1]
        return [q[1] - 1, q[3] - 1]

    guess = [0.47, recovery if gw is None else 0.47 * (recovery - gw)]
    s = root(miss, guess, tol=1e-10)
    assert max(abs(np.array(miss(s.x)))) < 1e-7, s.message
    f, u, A, g, Q, Y = shoot(s.x, t_eval=eta).y
    i = np.flatnonzero(u < 0.99)[-1]
    out = dict(eta=eta, f=f, u=u, A=A, g=g, Q=Q, Y=Y, M=M, Te=Te, Pr=Pr, C=C, gw=g[0], cf=np.sqrt(2) * A[0],
               d99=np.interp(0.99, u[i:i + 2], Y[i:i + 2]), ds=np.sqrt(2) * np.trapezoid(g - u, eta),
               th=np.sqrt(2) * np.trapezoid(u * (1 - u), eta), q=Q[0] / np.sqrt(2))
    return out                              # all lengths times sqrt(Re_x)/x, cf and q times sqrt(Re_x)


slow = plate(0.01, 220)
print(f"almost at rest: c_f sqrt(Re_x) = {slow['cf']:.4f}, delta = {slow['d99']:.3f}   (Blasius: 0.6641 and 4.910)")
""")

md(r"""
## 3. The two test cases

Insulated plates in tunnels with a stagnation temperature of 311 K.
""")

code(r"""
cases = {"Mach 2.8": (2.8, 121.11), "Mach 4.5": (4.5, 61.584)}
sol = {name: plate(*c) for name, c in cases.items()}
print("            Tw/Te        r    c_f     delta    delta*   theta    (all times sqrt(Re_x))")
for name, s in sol.items():
    r = (s["gw"] - 1) / (0.2 * s["M"]**2)
    print(f"{name}  {s['gw']:8.4f} {r:8.4f} {s['cf']:7.4f} {s['d99']:8.3f} {s['ds']:8.3f} {s['th']:8.4f}")

fig, ax = plt.subplots(1, 2, figsize=(11, 4), sharey=True)
for (name, s), c in zip(sol.items(), (BLUE, ORANGE)):
    ax[0].plot(s["u"], s["Y"], color=c, lw=2.5, label=name); ax[1].plot(s["g"], s["Y"], color=c, lw=2.5)
ax[0].plot(slow["u"], slow["Y"], "--", color=GRAY, label="constant density")
ax[0].set(xlabel="$u/u_e$", ylabel="$(y/x)\\sqrt{Re_x}$", ylim=(0, 16)); ax[1].set(xlabel="$T/T_e$"); ax[0].legend(); plt.show()
""")

md(r"""
$\theta$ and $c_f$ have the same number. This follows from the momentum equation and is a first check. The layer at Mach 4.5 is almost three times as thick as at constant density, and the friction is nearly the same.

## 4. A second method: finite differences

An error in the shooting code could stay unnoticed. So we solve the same equations in another way: central differences on equal steps in $\eta$. The equation for $u=f'$ is linear when $f$ and $C$ are known, and so is the equation for $g$. We solve one after the other and repeat until nothing changes.
""")

code(r"""
def by_differences(M, Te, n, gw=None, Pr=0.72, end=8.0):
    C, h = sutherland(Te), end / n
    eta = np.linspace(0, end, n + 1)
    u, g = np.tanh(eta / 2), np.ones(n + 1) * (1 + 0.1 * M**2)

    def solve(k, f, source, left):
        # (k q')' + f q' + source = 0 with q = 1 at the end; left = value at the wall, or None for q' = 0
        kn, ks = (k[1:-1] + k[2:]) / 2 / h**2, (k[1:-1] + k[:-2]) / 2 / h**2
        lo, up = np.r_[ks - f[1:-1] / (2 * h), 0], np.r_[0, kn + f[1:-1] / (2 * h)]
        di, b = np.r_[1, -kn - ks, 1], np.r_[left or 0, -source[1:-1], 1]
        if left is None:                    # half a cell at the wall: k q' at h/2 balances the source
            k0 = (k[0] + k[1]) / 2 / h
            di[0], up[0], b[0] = -k0, k0, -source[0] * h / 2
        ab = np.zeros((3, n + 1))
        ab[0, 1:], ab[1], ab[2, :-1] = up, di, lo
        return solve_banded((1, 1), ab, b)

    for it in range(500):
        f = np.r_[0, np.cumsum((u[1:] + u[:-1]) / 2)] * h
        c = C(g)
        un = solve(c, f, np.zeros(n + 1), 0.0)
        gn = solve(c / Pr, f, (GAMMA - 1) * M**2 * c * np.gradient(un, h, edge_order=2)**2, gw)
        change = max(np.max(abs(un - u)), np.max(abs(gn - g)))
        u, g = (u + un) / 2, (g + gn) / 2
        if change < 1e-11:
            break
    f = np.r_[0, np.cumsum((u[1:] + u[:-1]) / 2)] * h
    shear = C((g[0] + g[1]) / 2) * (u[1] - u[0]) / h      # at h/2; f u' is of the order h^2 there
    return dict(gw=g[0], cf=np.sqrt(2) * shear, ds=np.sqrt(2) * np.trapezoid(g - u, eta), rounds=it)


for name, (M, Te) in cases.items():
    print(name, " exact by shooting: ", *(f"{k} = {sol[name][k]:.5f} " for k in ("gw", "cf", "ds")))
    last = None
    for n in (200, 400, 800):
        s = by_differences(M, Te, n)
        print(f"   {n:4d} steps, {s['rounds']:3d} rounds:  gw = {s['gw']:.5f}   cf = {s['cf']:.5f}   ds = {s['ds']:.5f}")
        # errors fall by four when the step is halved, so two grids together give a better value
        best = None if last is None else {k: s[k] + (s[k] - last[k]) / 3 for k in ("gw", "cf", "ds")}
        last = s
    print("   from the last two:     gw = {gw:.5f}   cf = {cf:.5f}   ds = {ds:.5f}".format(**best))
    assert all(abs(best[k] / sol[name][k] - 1) < 2e-5 for k in best)
""")

md(r"""
Two methods, one result. This shows that the equations are solved correctly. It does not show that air behaves like the model.

## 5. Two exact checks

**Check 1, $Pr=1$.** The temperature is then a function of the velocity alone, for every viscosity law (A. Busemann and L. Crocco):

$$g=g_w+\left(1+\tfrac{\gamma-1}2M_e^2-g_w\right)f'-\tfrac{\gamma-1}2M_e^2f'^2 .$$

**Check 2, any $Pr$.** What the wall takes is missing in the stream. In our variables, with $h=g+\frac{\gamma-1}2M_e^2f'^2$ and its value $h_e$ outside,

$$\int_0^\infty f'(h-h_e)\,d\eta=-Q(0).$$

For an insulated wall the integral is zero.
""")

code(r"""
def total(s):
    return s["g"] + 0.2 * s["M"]**2 * s["u"]**2


for gw in (None, 1.5):
    s = plate(4.5, 61.584, gw, Pr=1.0)
    E = 0.2 * 4.5**2
    crocco = s["gw"] + (1 + E - s["gw"]) * s["u"] - E * s["u"]**2
    print(f"Pr = 1,    Tw/Te = {s['gw']:.4f}: largest difference from the relation {np.max(abs(s['g'] - crocco)):.1e}")
for gw in (None, 1.5):
    s = plate(4.5, 61.584, gw)
    left = np.trapezoid(s["u"] * (total(s) - 1 - 0.2 * 4.5**2), s["eta"])
    print(f"Pr = 0.72, Tw/Te = {s['gw']:.4f}: integral {left:9.5f},  -Q(0) = {-s['Q'][0]:9.5f}")
    assert abs(left + s["Q"][0]) < 1e-4

s = sol["Mach 4.5"]
t = total(s) / (1 + 0.2 * 4.5**2)
k = np.argmax(t)
print(f"\ninsulated, Mach 4.5: total temperature {t[0]:.4f} at the wall, largest {t[k]:.4f} at y = {s['Y'][k] / s['d99']:.2f} delta")
plt.plot(t, s["Y"] / s["d99"], color=ORANGE, lw=2.5); plt.axvline(1, color=BLUE, ls="--")
plt.xlabel("total temperature over that of the stream"); plt.ylabel("$y/\\delta$"); plt.ylim(0, 1.4); plt.show()
""")

md(r"""
The total temperature is above that of the stream near the edge. This is no error. Heat moved outward, and the integral is still zero.

## 6. The heat flux

What drives the heat is $T_{aw}-T_w$. The plate of Example 3: Mach 6, 220 K, $5\times10^6$ per meter, $x=0.20$ m.
""")

code(r"""
def viscosity(T):
    return 1.458e-6 * T**1.5 / (T + S)


M, Te, unit, x = 6.0, 220.0, 5e6, 0.20
ue = M * np.sqrt(GAMMA * R * Te)
rho = unit * viscosity(Te) / ue
Taw = plate(M, Te)["gw"] * Te
walls = np.array([250, 300, 400, 600, 900, 1200, 1500, 1700, 2000])
flux = np.array([plate(M, Te, T / Te)["q"] * rho * ue * CP * Te / np.sqrt(unit * x) for T in walls]) / 1000
print(f"u_e = {ue:.0f} m/s, density {rho:.5f} kg/m3, recovery temperature {Taw:.0f} K")
print("wall, K        ", *(f"{T:7d}" for T in walls))
print("flux in, kW/m2 ", *(f"{q:7.1f}" for q in flux))
plt.plot(walls, flux, "o-", color=RED); plt.axhline(0, color=GRAY); plt.axvline(Taw, color=GRAY, ls="--")
plt.xlabel("wall temperature, K"); plt.ylabel("heat flux into the wall, kW/m²"); plt.show()
""")

md(r"""
The air has 220 K, and still a wall of 600 K takes up heat.

## 7. Your own data

This function compares a profile from your solver with the similar solution. The heights are in meters, the temperatures in kelvin. $u_e$, $T_e$ and $\rho_e$ are the values just above the layer, not those of the inlet.
""")

code(r"""
def compare(y, u_run, T_run, x, ue, Te, rho_e, gw=None, Pr=0.72):
    s = plate(ue / np.sqrt(GAMMA * R * Te), Te, gw, Pr)
    Rex = rho_e * ue * x / viscosity(Te)
    Y = np.asarray(y) / x * np.sqrt(Rex)
    du = np.asarray(u_run) / ue - np.interp(Y, s["Y"], s["u"], right=1)
    dT = np.asarray(T_run) / Te - np.interp(Y, s["Y"], s["g"], right=1)
    print(f"M = {s['M']:.3f}, Re_x = {Rex:.3e}: largest differences {np.max(abs(du)):.4f} u_e and {np.max(abs(dT)):.4f} T_e")


# a stand-in for your file: a solver that uses mu ~ T^0.76 in place of Sutherland's formula, on 40 heights
x, ue, Te, rho_e = 0.20, 4.5 * np.sqrt(GAMMA * R * 61.584), 61.584, 0.02894
other = plate(4.5, Te, C=lambda g: g**-0.24)
Y = np.linspace(0, 15, 40)
y = Y * x / np.sqrt(rho_e * ue * x / viscosity(Te))
compare(y, np.interp(Y, other["Y"], other["u"]) * ue, np.interp(Y, other["Y"], other["g"]) * Te, x, ue, Te, rho_e)

# With a file from the playground (button "Save the profile at x"). Its lines with # hold ue, Te and the density:
# import pandas as pd
# d = pd.read_csv("high-speed-plate-profile.csv", comment="#")
# compare(d["y_m"], d["u_m_s"], d["T_K"], x, ue, Te, rho_e)
""")

md(r"""
Such a difference looks like a coarse grid, but it does not fall on finer grids. It is the gas model.

## 8. Exercises

1. **Gas model.** Use $C=g^{-0.24}$ (that is $\mu\propto T^{0.76}$) in the Mach 4.5 case. How much do $T_w$ and $c_f$ change? Then use $C=1$.
2. **Stream temperature.** Repeat the Mach 4.5 case with $T_e=220$ K. Which results change?
3. **Reynolds analogy.** Compute $2St/c_f$ for walls from $0.2\,T_{aw}$ to $0.9\,T_{aw}$ and compare it with $Pr^{-2/3}$.
4. **Pressure.** Compute $\delta^*$ along the plate and the pressure rise from the linear theory. Where is it above 5%?
5. **Generalized inflection point.** Find the height where $\rho\,du/dy$ is largest. In the variables here it is the maximum of $f''/g^2$. How does it move from Mach 2 to Mach 6?
6. **Your solver.** Compute the insulated plate at Mach 4.5 and compare it with the profile of the playground. Which part of the difference is the pressure that the layer makes?
""")
