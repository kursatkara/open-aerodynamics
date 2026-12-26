md(r"""
# Aerodynamic heating in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/aerodynamic-heating.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/hot-skin.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The laminar layer at high Mach number, solved in full
2. The reference temperature against the full solution
3. A skin that radiates
4. The nose
5. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_bvp, trapezoid, cumulative_trapezoid
from scipy.optimize import brentq

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY, GREEN = "#c9450c", "#1f5fae", "#b3261e", "#7d8894", "#3b6b52"
GAMMA, R_AIR, PR, SIGMA = 1.4, 287.053, 0.72, 5.670374e-8
CP = 3.5 * R_AIR


def viscosity(T):
    """Dynamic viscosity by the law of Sutherland, Pa s."""
    return 1.458e-6 * T**1.5 / (T + 110.4)
''')

md(r"""
## 1. The full laminar layer

**Intuition first.** Friction heats the air near the wall. Hot air is thin, so the same mass needs more space. A coordinate that counts mass instead of distance removes this stretching, and the equations look almost like those of Blasius:

$$(Cf'')'+ff''=0,\qquad \left(\frac{C}{Pr}\,g'\right)'+fg'+(\gamma-1)M_e^2\,C f''^2=0$$

Here $f'=u/u_e$, $g=T/T_e$ and $C=\rho\mu/(\rho_e\mu_e)$. The coordinate is $\eta=\sqrt{\dfrac{u_e}{2\nu_ex}}\displaystyle\int_0^y\frac{\rho}{\rho_e}\,dy$. The last term is the heat made by friction.

The unknown functions are solved for together as a boundary value problem.
""")
code(r'''
def layer(M, Te=220.0, wall=None, Pr=PR):
    """Laminar flat-plate layer. wall = Tw/Te, or None for an insulated wall."""
    S = 110.4 / Te

    def C(g):
        return np.sqrt(g) * (1 + S) / (g + S)

    ec = (GAMMA - 1) * M**2
    Tad = 1 + np.sqrt(Pr) * ec / 2

    def rhs(eta, y):                                   # f, u, shear C f'', g, flux C g'/Pr
        f, u, s, g, q = y
        c = C(np.maximum(g, 0.02))
        return np.vstack([u, s / c, -f * s / c, Pr * q / c, -f * Pr * q / c - ec * s**2 / c])

    def bc(a, b):
        return np.array([a[0], a[1], b[1] - 1, b[3] - 1, a[4] if wall is None else a[3] - wall])

    eta = np.linspace(0, 8, 400)
    u = np.tanh(0.6 * eta)
    w = Tad if wall is None else wall
    guess = np.vstack([eta - u, u, 0.47 * (1 - u**2), w + (Tad - w) * u - (Tad - 1) * u**2, 0 * eta])
    sol = solve_bvp(rhs, bc, eta, guess, tol=1e-6, max_nodes=20000)
    assert sol.success, sol.message
    eta = np.linspace(0, 8, 1200)
    f, u, s, g, q = sol.sol(eta)
    y = np.sqrt(2) * cumulative_trapezoid(g, eta, initial=0)              # in units of sqrt(nu x / u)
    return {"y": y, "u": u, "T": g, "Tw": g[0], "cf": np.sqrt(2) * s[0], "st": q[0] / np.sqrt(2),
            "dstar": np.sqrt(2) * trapezoid(g - u, eta), "delta": np.interp(0.99, u, y)}


low = layer(0.01)
print(f"low speed: cf sqrt(Re) = {low['cf']:.4f}, delta* = {low['dstar']:.4f}   (Blasius: 0.6641, 1.7208)")
''')
code(r"""
fig, (a, b) = plt.subplots(1, 2, sharey=True)
for M, color in [(2, BLUE), (6, ORANGE), (10, RED)]:
    for wall, style in [(None, "-"), (0.2, "--")]:
        free = layer(M)
        q = free if wall is None else layer(M, wall=wall * free["Tw"])
        a.plot(q["u"], q["y"], style, color=color, label=f"M = {M}" if wall is None else None)
        b.plot(q["T"], q["y"], style, color=color)
a.set(xlabel=r"$u/u_e$", ylabel=r"$y\sqrt{u_e/\nu_ex}$", ylim=(0, 35))
b.set(xlabel=r"$T/T_e$", title="solid: insulated, dashed: cold wall")
a.legend()
plt.tight_layout()
plt.show()
""")
md(r"""
With an insulated wall the hottest air lies at the wall. With a cold wall it lies inside the layer, and the layer is only about half as thick.
""")

md(r"""
## 2. The reference temperature

$$T^*=\tfrac12(T_e+T_w)+0.22\,(T_{aw}-T_e)$$

The formula of Blasius with density and viscosity at $T^*$ gives $c_f\sqrt{Re_x}=0.664\sqrt{\rho^*\mu^*/(\rho_e\mu_e)}$. How far is this from the full solution?
""")
code(r'''
def reference(M, Te, Tw, Pr=PR):
    Taw = Te * (1 + np.sqrt(Pr) * (GAMMA - 1) / 2 * M**2)
    Ts = 0.5 * (Te + Tw) + 0.22 * (Taw - Te)
    return 0.664 * np.sqrt(Te / Ts * viscosity(Ts) / viscosity(Te))


print("  M    wall     full    reference   difference")
for M, cold in [(3, None), (6, None), (6, 0.3), (10, None), (10, 0.3), (10, 0.1)]:
    free = layer(M)
    q = free if cold is None else layer(M, wall=cold * free["Tw"])
    ref = reference(M, 220.0, 220.0 * q["Tw"])
    print(f"{M:3d}  {'insul.' if cold is None else f'{cold:.1f} Taw'}  {q['cf']:7.4f}  {ref:7.4f}  {100 * (ref / q['cf'] - 1):9.1f}%")
''')
md(r"""
The heat flux follows from the friction by the Reynolds analogy, $St=\tfrac12c_f\,Pr^{-2/3}$. The full solution lets us test this too.
""")
code(r"""
for M in [3, 6, 10]:
    free = layer(M)
    q = layer(M, wall=0.3 * free["Tw"])
    # q["st"] is the heat flux divided by rho_e u_e cp Te, times sqrt(Re)
    St = q["st"] / (free["Tw"] - q["Tw"])
    print(f"M = {M:2d}: 2 St/cf = {2 * St / q['cf']:.3f}    Pr^(-2/3) = {PR ** (-2 / 3):.3f}")
""")

md(r"""
## 3. A skin that radiates

In equilibrium the heat that the air brings equals the heat radiated: $\dot q_w(T_w)=\varepsilon\sigma T_w^4$. One equation, one unknown.
""")
code(r'''
def heat_flux(M, T, p, x, Tw, turbulent=False):
    """Heat flux to a flat plate, W/m2, by the reference temperature."""
    u = M * np.sqrt(GAMMA * R_AIR * T)
    r = PR ** (1 / 3) if turbulent else np.sqrt(PR)
    Taw = T * (1 + r * 0.2 * M**2)
    Ts = 0.5 * (T + Tw) + 0.22 * (Taw - T)
    rho = p / (R_AIR * Ts)
    Re = rho * u * x / viscosity(Ts)
    St = (0.0296 * Re**-0.2 if turbulent else 0.332 * Re**-0.5) * PR ** (-2 / 3)
    return St * rho * u * CP * (Taw - Tw)


def skin(M, T, p, x, turbulent=False, eps=0.85):
    return brentq(lambda Tw: heat_flux(M, T, p, x, Tw, turbulent) - eps * SIGMA * Tw**4, 50, 20 * T * (1 + 0.2 * M**2))


T25, p25 = 221.65, 2511.0                              # standard atmosphere at 25 km
print("Example 1:", *[f"{heat_flux(6, T25, p25, 2, 800, t) / 1e3:.1f} kW/m2" for t in (False, True)])
print("Example 2:", *[f"{skin(6, T25, p25, 2, t):.0f} K" for t in (False, True)])

x = np.geomspace(0.05, 10, 80)
for M, color in [(4, BLUE), (6, GREEN), (8, ORANGE), (10, RED)]:
    plt.semilogx(x, [skin(M, T25, p25, s) for s in x], color=color, label=f"M = {M}")
    plt.semilogx(x, [skin(M, T25, p25, s, True) for s in x], "--", color=color)
plt.xlabel("distance from the leading edge, m")
plt.ylabel("skin temperature, K")
plt.title("25 km. Solid: laminar, dashed: turbulent", fontsize=11)
plt.legend()
plt.show()
''')

md(r"""
## 4. The nose

$$\dot q_0=1.74\times10^{-4}\sqrt{\frac{\rho_\infty}{R}}\;V_\infty^3\left(1-\frac{h_w}{h_0}\right)$$

with SI units (Sutton and Graves). The balance with radiation gives $T_w\sim R^{-1/8}$ as long as $h_w\ll h_0$.
""")
code(r'''
def nose(V, T, rho, radius, eps=0.85):
    h0 = CP * T + V**2 / 2
    return brentq(lambda Tw: 1.7415e-4 * np.sqrt(rho / radius) * V**3 * (1 - CP * Tw / h0) - eps * SIGMA * Tw**4, 50, 9000)


T28, p28 = 224.65, 1586.3                              # standard atmosphere at 28 km
rho28, a28 = p28 / (R_AIR * T28), np.sqrt(GAMMA * R_AIR * T28)
R = np.geomspace(1e-3, 0.2, 60)
for M, color in [(5, BLUE), (7, ORANGE), (10, RED)]:
    T = np.array([nose(M * a28, T28, rho28, r) for r in R])
    plt.loglog(1e3 * R, T, color=color, label=f"M = {M}")
    plt.loglog(1e3 * R, T[-1] * (R / R[-1]) ** (-1 / 8), ":", color=GRAY)
    print(f"M = {M:2d}: exponent at 1 cm {np.gradient(np.log(T), np.log(R))[np.argmin(abs(R - 0.01))]:.3f}")
plt.xlabel("nose radius, mm")
plt.ylabel("temperature, K")
plt.title("28 km. Dotted: power law with the exponent -1/8", fontsize=11)
plt.legend()
plt.show()
''')
md(r"""
The exponent is weaker than $-1/8=-0.125$, at Mach 7 only about half of it. A hot nose takes less heat, because $h_w/h_0$ is not small. The limit is approached at high speed.

Above about 2500 K oxygen begins to dissociate, and the relation $h=c_pT$ used here becomes inaccurate.
""")

md(r"""
## 5. Exercises

1. **Prandtl number.** Solve the layer with $Pr=1$ and show that the recovery temperature equals the total temperature. Compare the temperature profile with the relation of Crocco and Busemann.
2. **Transition.** For Mach 7 at 28 km, plot the total heat to a plate of 5 m length against the point of transition.
3. **Emissivity.** How much hotter does the skin become, if $\varepsilon$ falls from 0.85 to 0.5? First estimate, then compute.
4. **Graduate.** Add viscous interaction: compute $\delta^*$ from section 1, the slope of the displaced stream, and the pressure of a wedge with this slope. Find the constant $a$ in $p/p_\infty=1+a\bar\chi$ for insulated and cold walls.

Solutions are left out on purpose. Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
