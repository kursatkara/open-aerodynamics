md(r"""
# Hypersonic flow in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/hypersonic-flow.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/cones-and-wedges.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The similarity law of slender wedges
2. The best glide of a flat plate
3. Air in chemical equilibrium
4. A normal shock in reacting air
5. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r"""
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.optimize import brentq, minimize_scalar, root
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY, GREEN = "#c9450c", "#1f5fae", "#b3261e", "#7d8894", "#3b6b52"
GAMMA, R_AIR = 1.4, 287.053
""")

md(r"""
## 1. The similarity law

**Intuition first.** At high Mach number the shock lies close to a slender wedge. What counts is how strongly the shock compresses the air, and this depends on the normal Mach number $M_\infty\sin\beta\approx M_\infty\beta$. So Mach number and angle should appear only as a product, $K=M_\infty\theta$:

$$\frac{C_p}{\theta^2}=2\left[\frac{\gamma+1}{4}+\sqrt{\left(\frac{\gamma+1}{4}\right)^2+\frac{1}{K^2}}\right]$$

We compare it with the exact oblique shock.
""")
code(r'''
def deflection(M, beta, g=GAMMA):
    """Angle through which an oblique shock of angle beta turns the flow."""
    s = (M * np.sin(beta)) ** 2
    return np.arctan(2 / np.tan(beta) * (s - 1) / (M**2 * (g + np.cos(2 * beta)) + 2))


def wedge_cp(M, theta, g=GAMMA):
    """Exact pressure coefficient of a wedge (weak shock)."""
    b = np.linspace(np.arcsin(1 / M) + 1e-9, np.pi / 2, 2000)
    top = b[deflection(M, b).argmax()]                                  # the shock detaches beyond this angle
    beta = brentq(lambda x: deflection(M, x, g) - theta, np.arcsin(1 / M) + 1e-12, top)
    return 4 / (g + 1) * (np.sin(beta) ** 2 - 1 / M**2)


def similarity_cp(K, g=GAMMA):
    a = (g + 1) / 4
    return 2 * (a + np.sqrt(a**2 + 1 / K**2))


K = np.linspace(0.3, 5, 200)
fig, ax = plt.subplots()
ax.plot(K, similarity_cp(K), color=ORANGE, label="similarity law")
ax.plot(K, 2 / K, ":", color=GRAY, label=r"linear theory, $M\gg1$")
for deg, mark in [(5, "o"), (10, "s"), (20, "x")]:
    M = np.array([4, 5, 6, 8, 10, 15, 20, 30])
    th = np.radians(deg)
    ax.plot(M * th, [wedge_cp(m, th) / th**2 for m in M], mark, color="k", mfc="none", label=rf"exact, $\theta={deg}^\circ$")
ax.set(xlabel=r"$K=M_\infty\theta$", ylabel=r"$C_p/\theta^2$", xlim=(0, 5), ylim=(0, 7))
ax.legend()
plt.show()
''')

md(r"""
## 2. The best glide of a flat plate

With Newton's formula for the lower side and a constant friction $C_{D0}$, theory gives $\alpha=C_{D0}^{1/3}$ and $(L/D)_{\max}=\tfrac23C_{D0}^{-1/3}$ for small angles. We check this, and add the exact pressures on both sides.
""")
code(r'''
def nu(M, g=GAMMA):
    a = np.sqrt((g + 1) / (g - 1))
    return a * np.arctan(np.sqrt(M**2 - 1) / a) - np.arctan(np.sqrt(M**2 - 1))


def fan_cp(M, theta, g=GAMMA):
    """Pressure coefficient behind an expansion through theta; vacuum if the turn is too large."""
    target = nu(M) + theta
    if target >= np.pi / 2 * (np.sqrt((g + 1) / (g - 1)) - 1):
        return -2 / (g * M**2)
    M2 = brentq(lambda m: nu(m) - target, M, 1e6)
    p = ((1 + (g - 1) / 2 * M**2) / (1 + (g - 1) / 2 * M2**2)) ** (g / (g - 1))
    return 2 / (g * M**2) * (p - 1)


def glide(alpha, cd0, M=None):
    """L/D of a flat plate: Newton's formula if M is None, else exact shock and expansion."""
    cn = 2 * np.sin(alpha) ** 2 if M is None else wedge_cp(M, alpha) - fan_cp(M, alpha)
    return cn * np.cos(alpha) / (cn * np.sin(alpha) + cd0)


cd0 = 0.003
print(f"formula    alpha = {np.degrees(cd0 ** (1 / 3)):.1f} deg   L/D = {2 / 3 * cd0 ** (-1 / 3):.2f}")
for name, M in [("Newton", None), ("Mach 10", 10), ("Mach 20", 20)]:
    best = minimize_scalar(lambda a: -glide(a, cd0, M), bounds=(np.radians(2), np.radians(20)), method="bounded")
    print(f"{name:10s} alpha = {np.degrees(best.x):.1f} deg   L/D = {-best.fun:.2f}")
''')

md(r"""
## 3. Air in chemical equilibrium

Five species: N₂, O₂, NO, N and O. For each we need two functions of the temperature, and both follow from its energy levels:

- the **partition function** $Q$, a count of the states that the molecule can reach at the temperature $T$,
- the **enthalpy** per mole, with the energy that it took to form the species.

The equilibrium constants are ratios of the partition functions, for example

$$\frac{p_{\mathrm O}^2}{p_{\mathrm O_2}}=\frac{q_{\mathrm O}^2}{q_{\mathrm O_2}}\,e^{-59\,500/T},\qquad q=\left(\frac{2\pi mkT}{h^2}\right)^{3/2}kT\;Q_{\text{rot}}Q_{\text{vib}}Q_{\text{el}}$$

The constants are those of Vincenti and Kruger (1965). Ions are left out, so stay below about 9000 K.
""")
code(r'''
k_B, h_P, N_A = 1.380649e-23, 6.62607015e-34, 6.02214076e23
R_U = k_B * N_A
#            molar mass   rotation (theta_r, sigma)  vibration  electronic levels (g, theta)                          formation, K
SPECIES = {
    "N2": (28.0134e-3, (2.88, 2), 3390, [(1, 0)], 0.0),
    "O2": (31.9988e-3, (2.07, 2), 2270, [(3, 0), (2, 11390), (1, 18990)], 0.0),
    "NO": (30.0061e-3, (2.44, 1), 2740, [(2, 0), (2, 174)], (59500 + 113000) / 2 - 75500),
    "N": (14.0067e-3, None, None, [(4, 0), (10, 27700), (6, 41500)], 113000 / 2),
    "O": (15.9994e-3, None, None, [(5, 0), (3, 228), (1, 326), (5, 22800), (1, 48600)], 59500 / 2),
}


def q(name, T):
    """Partition function times the pressure, Pa."""
    m, rot, vib, levels, _ = SPECIES[name]
    out = (2 * np.pi * m / N_A * k_B * T / h_P**2) ** 1.5 * k_B * T * sum(g * np.exp(-t / T) for g, t in levels)
    if rot:
        out *= T / (rot[0] * rot[1]) / (1 - np.exp(-vib / T))
    return out


def enthalpy(name, T):
    """J/mol, counted from N2 and O2 at 0 K."""
    _, rot, vib, levels, formation = SPECIES[name]
    w = np.array([g * np.exp(-t / T) for g, t in levels])
    e = 2.5 * T + (w * [t for _, t in levels]).sum() / w.sum() + formation
    if rot:
        e += T + vib / np.expm1(vib / T)
    return R_U * e


def equilibrium(T, p, oxygen=0.21):
    """Composition (mole fractions), enthalpy (J/kg) and density of air at T and p."""
    K1 = q("O", T) ** 2 / q("O2", T) * np.exp(-59500 / T)
    K2 = q("N", T) ** 2 / q("N2", T) * np.exp(-113000 / T)
    K3 = q("N", T) * q("O", T) / q("NO", T) * np.exp(-75500 / T)

    def parts(z):                                       # unknowns: logarithms of the pressures of O2 and N2
        a, b = np.exp(z)
        return {"O2": a, "N2": b, "O": np.sqrt(K1 * a), "N": np.sqrt(K2 * b), "NO": np.sqrt(K1 * a * K2 * b) / K3}

    def residual(z):
        P = parts(z)
        o, n = 2 * P["O2"] + P["O"] + P["NO"], 2 * P["N2"] + P["N"] + P["NO"]
        return [np.log(o / n) - np.log(oxygen / (1 - oxygen)), np.log(sum(P.values()) / p)]

    # good first guess: undissociated, or the pressures that belong to full dissociation
    guess = [np.log(min(0.21 * p, (0.3 * p) ** 2 / K1 + 1e-300)), np.log(min(0.78 * p, (0.7 * p) ** 2 / K2 + 1e-300))]
    P = parts(root(residual, guess, tol=1e-12).x)
    x = {n: P[n] / p for n in P}
    W = sum(x[n] * SPECIES[n][0] for n in x)
    return {"x": x, "h": sum(x[n] * enthalpy(n, T) for n in x) / W, "rho": p * W / (R_U * T)}


T = np.linspace(1500, 9000, 90)
for p, style in [(101325, "-"), (1013.25, "--")]:
    X = [equilibrium(t, p)["x"] for t in T]
    for name, color in [("O", RED), ("N", BLUE), ("O2", GREEN), ("N2", "k"), ("NO", GRAY)]:
        plt.plot(T, [x[name] for x in X], style, color=color, label=name if style == "-" else None)
plt.xlabel("temperature, K")
plt.ylabel("mole fraction")
plt.title("solid: 1 atm, dashed: 0.01 atm", fontsize=11)
plt.legend()
plt.show()
''')
md(r"""
Oxygen breaks up first, then nitrogen. At the lower pressure both happen at a lower temperature: the atoms meet less often, so fewer of them recombine.
""")

md(r"""
## 4. A normal shock in reacting air

Mass, momentum and energy are conserved whatever the gas does. With $\varepsilon=\rho_1/\rho_2$:

$$p_2=p_1+\rho_1u_1^2(1-\varepsilon),\qquad h_2=h_1+\tfrac12u_1^2(1-\varepsilon^2)$$

One unknown is left. We find it by root finding.
""")
code(r'''
def shock(u, T1, p1):
    s1 = equilibrium(T1, p1)

    def state(eps):
        p2 = p1 + s1["rho"] * u**2 * (1 - eps)
        h2 = s1["h"] + u**2 / 2 * (1 - eps**2)
        T2 = brentq(lambda t: equilibrium(t, p2)["h"] - h2, 400, 14000, xtol=1e-6)
        return T2, p2, equilibrium(T2, p2)

    eps = brentq(lambda e: e - s1["rho"] / state(e)[2]["rho"], 0.04, 0.2, xtol=1e-7)
    T2, p2, s2 = state(eps)
    return {"T": T2, "p": p2, "ratio": 1 / eps, "x": s2["x"]}


T1, p1 = 245.45, 20.314                     # standard atmosphere at 60 km
a1 = np.sqrt(GAMMA * R_AIR * T1)
print(" km/s   Mach   T2 simple  T2 reacting  density ratio    O      N")
for u in [2000, 3000, 4000, 5000, 6000, 7000, 7800]:
    M = u / a1
    T_simple = T1 * (1 + 2 * GAMMA / (GAMMA + 1) * (M**2 - 1)) * (2 + (GAMMA - 1) * M**2) / ((GAMMA + 1) * M**2)
    s = shock(u, T1, p1)
    print(f"{u / 1e3:5.1f} {M:6.1f} {T_simple:10.0f} {s['T']:11.0f} {s['ratio']:13.1f} {s['x']['O']:9.2f} {s['x']['N']:6.2f}")
''')
md(r"""
At 6 km/s the simple gas is wrong by a factor of three in temperature and of more than two in density. The pressure is almost the same. This is why forces can be computed with a simple gas, and heating and shock shape cannot.
""")

md(r"""
## 5. Exercises

1. **A cone.** Integrate the Taylor–Maccoll equation at Mach 20 and add the pressure coefficient of cones to the comparison with Newton's formula. Why is it closer than the wedge?
2. **Exact glide.** Plot the share of the upper side in the lift against the Mach number, at the best angle of attack.
3. **Another altitude.** Repeat the shock at 6 km/s for altitudes of 30 and 75 km. Explain the direction in which temperature and density ratio change.
4. **Graduate.** Write an oblique shock in reacting air: the same relations hold for the normal velocity. Find the shock angle of a wedge of 40° at 6 km/s, and compare with $\gamma=1.4$, for which the shock may be detached.

Solutions are left out on purpose. Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
