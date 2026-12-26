md(r"""
# The edge of a blunt cone

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/receptivity-and-nose-bluntness.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/blunt-cone.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. The sharp cone
2. The bow shock and the entropy layer
3. Swallowing: a mass balance
4. Waves: N factors along the cone
5. Transition against bluntness, compared with a published calculation
6. Noise and receptivity
7. Exercises
""")

md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(r'''
# !pip install -q "numpy==@numpy@" "scipy==@scipy@" "matplotlib==@matplotlib@"
import numpy as np
import matplotlib.pyplot as plt
from scipy.integrate import solve_ivp
from scipy.interpolate import RegularGridInterpolator
from scipy.optimize import brentq

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GRAY, GREEN = "#c9450c", "#1f5fae", "#b3261e", "#7d8894", "#3b6b52"
GAMMA = 1.4
MACH, THETA, T_INF = 6.0, np.radians(5), 63.3        # the cone of Kara, Balakumar and Kandil (2011)
T0 = T_INF * (1 + 0.2 * MACH**2)


def viscosity(T):
    """Sutherland's law, up to a constant factor."""
    return T**1.5 / (T + 110.4)


def total_pressure_ratio(Mn):
    """p02/p01 across a shock with the normal Mach number Mn."""
    m = np.maximum(np.asarray(Mn, float) ** 2, 1.0)
    return (2.4 * m / (2 + 0.4 * m)) ** 3.5 * (2.4 / (2.8 * m - 0.4)) ** 2.5


print(f"normal shock at Mach {MACH:.0f}: p02/p01 = {total_pressure_ratio(MACH):.4f}")
''')

md(r"""
## 1. The sharp cone

The flow between a conical shock and the cone depends only on the angle $\theta$ (Taylor and Maccoll). We start behind a shock of the angle $\beta$ and integrate inward until the velocity normal to the ray is zero. There lies the surface.
""")
code(r'''
def behind_conical_shock(beta):
    """Cone angle and surface Mach number for the shock angle beta."""
    Mn = MACH * np.sin(beta)
    density = 2.4 * Mn**2 / (2 + 0.4 * Mn**2)
    V = np.sqrt(0.2 * MACH**2 / (1 + 0.2 * MACH**2))              # speed / largest possible speed
    start = [V * np.cos(beta), -V * np.sin(beta) / density]

    def rhs(t, q):
        a2 = 0.2 * (1 - q[0] ** 2 - q[1] ** 2)
        return [q[1], (q[1] ** 2 * q[0] - a2 * (2 * q[0] + q[1] / np.tan(t))) / (a2 - q[1] ** 2)]

    wall = lambda t, q: q[1]
    wall.terminal = True
    s = solve_ivp(rhs, [beta, 1e-3], start, events=wall, rtol=1e-9, atol=1e-11)
    u = s.y_events[0][0][0]
    return s.t_events[0][0], np.sqrt(5 * u**2 / (1 - u**2))


beta_cone = brentq(lambda b: behind_conical_shock(b)[0] - THETA, np.arcsin(1 / MACH) + 2e-3, 0.6)
M_sharp = behind_conical_shock(beta_cone)[1]
p_cone = total_pressure_ratio(MACH * np.sin(beta_cone)) * (1 + 0.2 * M_sharp**2) ** -3.5      # / total pressure of the stream
print(f"shock at {np.degrees(beta_cone):.2f} degrees, Mach number on the cone {M_sharp:.3f}")
print(f"pressure on the cone / pressure of the stream = {p_cone * (1 + 0.2 * MACH**2) ** 3.5:.3f}")
''')

md(r"""
## 2. The bow shock and the entropy layer

For a sphere with a cone behind it we take the hyperbola of F. S. Billig (1967). Gas that enters at the height $y$ crosses the shock where it has the slope $\beta(y)$. Along the cone it has the pressure of the cone, and its lost total pressure gives its Mach number.
""")
code(r'''
Rc = 1.143 * np.exp(0.54 / (MACH - 1) ** 1.2)                     # radius of the shock on the axis, in nose radii
gap = 0.143 * np.exp(3.24 / MACH**2)                              # distance of the shock from the nose


def shock_x(y):
    return -gap + Rc / np.tan(beta_cone) ** 2 * (np.sqrt(1 + (y * np.tan(beta_cone) / Rc) ** 2) - 1)


def shock_angle(y):
    return np.arctan(Rc * np.sqrt(1 + (y * np.tan(beta_cone) / Rc) ** 2) / np.maximum(y, 1e-9))


def edge(y):
    """State of the gas from the height y at the pressure of the cone; velocity, density and unit Reynolds number / stream."""
    loss = total_pressure_ratio(MACH * np.sin(shock_angle(y)))
    M = np.sqrt(5 * ((loss / p_cone) ** (1 / 3.5) - 1))
    T = T0 / (1 + 0.2 * M**2)
    u = M * np.sqrt(T) / (MACH * np.sqrt(T_INF))
    rho = p_cone * (1 + 0.2 * MACH**2) ** 3.5 * T_INF / T
    return M, T, u, rho, rho * u * viscosity(T_INF) / viscosity(T)


y = np.linspace(0, 8, 300)
fig, ax = plt.subplots(1, 2, figsize=(10, 3.8))
a = np.linspace(0, np.pi / 2 - THETA, 60)
xb, yb = 1 - np.cos(a), np.sin(a)
ax[0].fill_between(np.append(xb, 14), np.append(yb, yb[-1] + (14 - xb[-1]) * np.tan(THETA)), color="#25303b")
ax[0].plot(shock_x(y), y, color=RED, lw=2.5)
ax[0].set(xlim=(-1, 14), ylim=(0, 6), xlabel="x / r", ylabel="y / r", title="bow shock and blunt cone")
ax[1].plot(edge(y)[0], y, color=BLUE, lw=2.5, label="Mach number")
ax[1].plot(10 * edge(y)[4], y, color=ORANGE, lw=2.5, label="10 × unit Reynolds number / stream")
ax[1].set(xlabel="value along the cone", ylabel="height in the stream, y / r")
ax[1].legend(fontsize=10)
plt.tight_layout()
plt.show()
print(f"on the axis: M = {edge(0.0)[0]:.2f}, unit Reynolds number {edge(0.0)[4]:.3f} of the stream")
''')

md(r"""
The gas near the axis is slow, hot and thin. This is the **entropy layer**.

## 3. Swallowing: a mass balance

At the distance $x$ the boundary layer carries the gas of a stream tube with the radius $y$:

$$\rho_\infty u_\infty\,\pi y^2=2\pi r_c\,m\,\rho_eu_e\,\ell,\qquad\ell=\sqrt{\frac{\nu_ex}{3u_e}}$$

The number $m\approx4.3$ is the mass in a laminar layer in units of $\rho_eu_e\ell$. The unknown $y$ also fixes the state at the edge, so we solve for it at each place.
""")
code(r'''
MASS = 4.32


def along(Re_nose, Re_x):
    """Height y of the gas that has just entered the layer, at the places Re_x (free stream)."""
    out = []
    for X in Re_x:
        x = X / Re_nose

        def balance(y):
            M, T, u, rho, re = edge(y)
            return y**2 - 2 * (np.cos(THETA) + x * np.sin(THETA)) * MASS * rho * u * np.sqrt(x / (3 * Re_nose * re))

        out.append(brentq(balance, 1e-3, 500))
    return np.array(out)


X = np.geomspace(2e5, 6e7, 160)
print("nose Reynolds number   Re_x where the edge reaches Mach 4.8    x / r")
for Rn in (32500, 65000, 130000):
    M = edge(along(Rn, X))[0]
    Xs = np.interp(4.8, M, X)
    print(f"{Rn:12d} {Xs / 1e6:24.1f} million {Xs / Rn:20.0f}")
    plt.plot(X / 1e6, M, lw=2.5, label=f"nose Reynolds number {Rn}")
plt.axhline(M_sharp, color=GRAY, ls="--", label="sharp cone")
plt.xlabel("Reynolds number along the cone, millions")
plt.ylabel("Mach number at the edge")
plt.legend(fontsize=10)
plt.show()
''')

md(r"""
The published simulation reports that the entropy layer is swallowed at about 8 inches for the first nose and 20 inches for the second. With $7.8\times10^6$ per foot this is $5.2$ and $13$ million.

## 4. Waves: N factors along the cone

The table holds the growth $-\alpha_i\delta$ (times $10^4$) of waves along the stream on an insulated plate, from the stability solver of the notebook on Mack modes. Rows: $R=600$, 1000, 1600 and 3000. Columns: $\omega\delta/u_e$ from 1.6 to 3.4 in steps of 0.1. The first number is $\delta/\ell$.
""")
code(r'''
TABLE = {
    3: (9.01, [[-478, -541, -607, -673, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800],
               [-438, -501, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800],
               [-415, -477, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -664, -709, -703],
               [-800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800, -800]]),
    4: (11.96, [[-147, -174, -202, -231, -259, -285, -307, -318, -308, -245, -104, 34, 95, 68, -42, -227, -446, -630, -760],
               [-102, -129, -157, -187, -217, -247, -276, -300, -314, -293, -157, 79, 215, 239, 162, -21, -297, -547, -654],
               [-75, -102, -131, -161, -192, -224, -257, -288, -314, -325, -253, 77, 285, 352, 307, 143, -165, -506, -800],
               [-54, -81, -110, -140, -173, -206, -242, -278, -314, -346, -800, 37, 341, 455, 446, 315, 15, -800, -800]]),
    5: (15.51, [[-30, -37, -40, -36, -15, 45, 162, 299, 387, 408, 363, 267, 145, 27, -72, -152, -217, -273, -323],
               [18, 9, 0, -6, -3, 26, 124, 311, 464, 531, 515, 424, 283, 137, 19, -69, -136, -192, -241],
               [49, 38, 26, 16, 9, 16, 76, 285, 500, 609, 620, 541, 387, 212, 74, -21, -90, -145, -193],
               [74, 62, 48, 34, 20, 11, 27, 213, 517, 675, 718, 659, 499, 287, 120, 16, -55, -109, -155]]),
    6: (19.54, [[12, 24, 53, 118, 231, 355, 439, 466, 439, 375, 294, 216, 147, 91, 43, 2, -34, -67, -98],
               [57, 60, 72, 107, 205, 372, 512, 580, 577, 515, 421, 325, 244, 181, 131, 89, 54, 22, -7],
               [90, 88, 90, 105, 170, 353, 546, 652, 673, 618, 514, 400, 306, 237, 184, 142, 107, 76, 47],
               [118, 113, 109, 109, 134, 298, 561, 712, 763, 722, 609, 471, 360, 282, 227, 185, 150, -800, -800]]),
    3.5: (10.41, [[-271, -313, -356, -401, -447, -495, -542, -589, -635, -682, -800, -800, -800, -800, -800, -800, -800, -800, -800],
               [-228, -269, -312, -357, -403, -451, -498, -541, -800, -800, -800, -800, -800, -800, -331, -148, -113, -195, -406],
               [-203, -244, -287, -331, -378, -424, -466, -800, -800, -800, -800, -800, -680, -781, -329, -54, 28, -11, -174],
               [-184, -224, -267, -312, -359, -800, -800, -800, -800, -800, -800, -800, -441, -471, -277, 36, 160, 161, 51]]),
    4.5: (13.67, [[-73, -89, -105, -118, -127, -124, -96, -14, 126, 250, 303, 281, 190, 47, -112, -250, -357, -441, -510],
               [-26, -43, -61, -79, -94, -105, -101, -56, 98, 297, 413, 434, 364, 214, 19, -155, -277, -365, -434],
               [3, -15, -34, -54, -73, -91, -101, -88, 32, 304, 477, 534, 490, 344, 118, -96, -234, -324, -391],
               [26, 8, -12, -33, -56, -78, -100, -113, -71, 279, 526, 625, 611, 483, 232, -46, -205, -295, -361]]),
    5.5: (17.47, [[-4, -2, 9, 39, 108, 230, 357, 436, 453, 412, 330, 231, 137, 57, -8, -63, -110, -152, -191],
               [44, 40, 41, 51, 89, 201, 380, 517, 575, 557, 475, 359, 244, 150, 78, 22, -26, -67, -104],
               [75, 69, 64, 64, 80, 157, 366, 557, 653, 658, 583, 453, 316, 208, 130, 71, 24, -16, -52],
               [102, 94, 86, 78, 76, 106, 314, 580, 720, 754, 693, 551, 385, 257, 172, 111, 64, 24, -11]]),
}
TABLE = dict(sorted(TABLE.items()))
MACHS, RS, S = np.array(list(TABLE)), np.array([600, 1000, 1600, 3000]), np.linspace(1.6, 3.4, 19)
thickness = np.array([TABLE[M][0] for M in TABLE])
# the peak of the second mode moves with the Mach number, so each table is stored against the distance from its peak
peak = np.array([S[np.argmax(TABLE[M][1][2])] if M >= 4 else 2.9 for M in TABLE])
Q = np.linspace(-1.3, 1.1, 97)
shifted = np.array([[np.interp(p + Q, S, row, left=0, right=-800) for row in TABLE[M][1]] for M, p in zip(TABLE, peak)]) / 1e4
growth = RegularGridInterpolator((MACHS, np.log(RS), Q), shifted)


def n_factors(X, state, F):
    """N of the frequencies F = omega nu/u² (free stream) along X. state = M, T, u, rho, re at the edge."""
    M, T, u, rho, re = state
    R = np.sqrt(X * re / 3)
    d = np.interp(M, MACHS, thickness)
    N = np.zeros((len(F), len(X)))
    for i, f in enumerate(F):
        s = f * viscosity(T) / viscosity(T_INF) / rho / u**2 * R * d
        q = np.clip(s - np.interp(M, MACHS, peak), Q[0], Q[-1])
        g = growth(np.column_stack([np.clip(M, 3, 6), np.log(np.clip(R, 600, 3000)), q])) / d
        g[s < 1.6] = 0                                            # below the second mode: hardly any growth
        step = np.diff(np.log(X)) * (3 * R * g)[1:]
        for j, dN in enumerate(step):
            N[i, j + 1] = max(0, N[i, j] + dN)
    return N


F = np.geomspace(0.25e-4, 3e-4, 60)
sharp = [np.full(X.size, v) for v in edge(1e4)]
for state, color, name in ((sharp, GRAY, "sharp"), (edge(along(65000, X)), ORANGE, "nose Reynolds number 65000")):
    N = n_factors(X, state, F)
    plt.plot(X / 1e6, N[::6].T, color=color, lw=0.7, alpha=0.6)
    plt.plot(X / 1e6, N.max(axis=0), color=color, lw=2.8, label=name)
plt.xlim(0, 40)
plt.ylim(0, 20)
plt.xlabel("Reynolds number along the cone, millions")
plt.ylabel("N factor")
plt.legend(fontsize=10)
plt.show()
''')

md(r"""
## 5. Transition against bluntness

We read off where the envelope reaches $N=4.5$ and $N=10$ and divide by the value of the sharp cone. The published values come from the full flow and the parabolized stability equations.
""")
code(r'''
def reach(X, N, level):
    return np.interp(level, np.maximum.accumulate(N.max(axis=0)), X)


published = {6500: (1.13, 1.08), 32500: (2.23, 1.37), 65000: (4.11, 1.97), 130000: (8.25, 3.48)}
base = n_factors(X, sharp, F)
print("nose Re      N = 4.5: here  published      N = 10: here  published")
here = []
for Rn, (a, b) in published.items():
    N = n_factors(X, edge(along(Rn, X)), F)
    here.append([reach(X, N, c) / reach(X, base, c) for c in (4.5, 10)])
    print(f"{Rn:7d} {here[-1][0]:18.2f} {a:10.2f} {here[-1][1]:18.2f} {b:10.2f}")
here, ref = np.array(here), np.array(list(published.values()))
for k, (color, name) in enumerate(((BLUE, "N = 4.5"), (ORANGE, "N = 10"))):
    plt.semilogx(list(published), here[:, k], color=color, lw=2.5, label=name + ", this model")
    plt.semilogx(list(published), ref[:, k], "o", color=color, label=name + ", published")
plt.xlabel("nose Reynolds number")
plt.ylabel("transition Reynolds number / sharp cone")
plt.legend(fontsize=10)
plt.show()
''')

md(r"""
A mass balance and local growth rates give the main part of the trend. They cannot give the **reversal** that experiments find at larger bluntness.

## 6. Noise and receptivity

The wave starts with the amplitude $A_0=C\varepsilon$ and must reach $A_{tr}$: $N_{tr}=\ln[A_{tr}/(C\varepsilon)]$. The receptivity coefficients for slow sound are published values.
""")
code(r'''
eps = np.geomspace(1e-7, 1e-3, 50)
for C, color, name in ((4.23, GRAY, "nearly sharp, C = 4.23"), (1.85e-3, ORANGE, "nose Reynolds number 32500, C = 0.00185")):
    plt.semilogx(eps, np.log(0.1 / (C * eps)), color=color, lw=2.5, label=name)
plt.axhspan(5, 11, color=BLUE, alpha=0.12, label="often found on sharp cones")
plt.xlabel("amplitude of the sound in the stream at the frequency of the wave")
plt.ylabel("N needed for an amplitude of 0.1")
plt.legend(fontsize=10)
plt.show()
''')

md(r"""
Plane sound would need a very large $N$ on the blunt cone. Something else must start transition there.

## 7. Exercises

1. Compute $x_s/r$ for nose Reynolds numbers from $10^4$ to $2\times10^5$ and fit the exponent. Compare with 1/3.
2. Change the Mach number to 8 and the cone angle to 7°. The table ends at Mach 6. What has to be added?
3. Let $\varepsilon$ fall with frequency as $F^{-2}$. Which frequency reaches the amplitude 0.1 first on the sharp cone?
4. Replace the mass 4.32 by 3 and by 6. How much does the shift of transition at $Re_r=65\,000$ change?
""")
