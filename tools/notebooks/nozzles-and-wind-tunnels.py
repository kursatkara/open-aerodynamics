md(r"""
# Nozzles and supersonic wind tunnels in Python

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/nozzles-and-wind-tunnels.html) · [nozzle](https://kursatkara.github.io/open-aerodynamics/playgrounds/converging-diverging-nozzle.html) · [wind tunnel](https://kursatkara.github.io/open-aerodynamics/playgrounds/supersonic-wind-tunnel.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. Area and Mach number
2. A nozzle for any back pressure
3. A nozzle solved in time: how it finds its own mass flow
4. A wind tunnel that starts, or does not
5. Through Mach 1 with friction (graduate)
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
from scipy.optimize import brentq
from IPython.display import Math, display

plt.rcParams.update({"figure.figsize": (7.5, 4), "axes.grid": True, "grid.alpha": 0.3, "font.size": 12,
                     "axes.spines.top": False, "axes.spines.right": False})
ORANGE, BLUE, RED, GREEN, GRAY = "#c9450c", "#1f5fae", "#b3261e", "#2e6f57", "#7d8894"
G = 1.4
""")

md(r"""
## 1. Area and Mach number

$$\frac{A}{A^*}=\frac1M\left(\frac{1+0.2M^2}{1.2}\right)^3\quad\text{for }\gamma=1.4$$

Each area ratio above 1 has a subsonic and a supersonic solution.
""")
code(r'''
def area_ratio(M):
    return ((1 + 0.2 * M**2) / 1.2) ** 3 / M


def mach(ratio, supersonic):
    if ratio <= 1 + 1e-12:
        return 1.0
    return brentq(lambda M: area_ratio(M) - ratio, 1.0, 50.0) if supersonic else brentq(lambda M: area_ratio(M) - ratio, 1e-6, 1.0)


def p_over_p0(M):
    return (1 + 0.2 * M**2) ** -3.5


def shock_p0(M):
    """Total pressure ratio across a normal shock."""
    p, r = 1 + 7 / 6 * (M**2 - 1), 2.4 * M**2 / (2 + 0.4 * M**2)
    return r**3.5 * p**-2.5


for a in (1.2, 2.0, 3.0):
    print(f"A/A* = {a}: M = {mach(a, False):.4f} or {mach(a, True):.4f}")
''')

md(r"""
## 2. A nozzle for any back pressure

With a shock inside, the exit is subsonic and $p_e=p_B$. Equal mass flow in throat and exit gives $M_e$ directly, and the loss of total pressure gives the strength of the shock.
""")
code(r'''
def nozzle(exit_ratio, pb):
    """State of a converging-diverging nozzle; pb = back pressure over total pressure."""
    p1 = p_over_p0(mach(exit_ratio, False))
    Md = mach(exit_ratio, True)
    p6 = p_over_p0(Md)
    p5 = p6 * (1 + 7 / 6 * (Md**2 - 1))
    if pb > p1:
        return {"state": "subsonic", "Me": np.sqrt(5 * (pb ** (-1 / 3.5) - 1)), "pe": pb}
    if pb > p5:
        k = 1.2**-3 / (pb * exit_ratio)                                # M sqrt(1 + 0.2 M^2) = k
        Me = np.sqrt((np.sqrt(1 + 0.8 * k**2) - 1) / 0.4)
        p02 = pb / p_over_p0(Me)
        Ms = brentq(lambda M: shock_p0(M) - p02, 1, 20)
        return {"state": "shock inside", "Me": Me, "pe": pb, "p02": p02, "Ms": Ms, "As": area_ratio(Ms)}
    return {"state": "overexpanded" if pb > p6 else "underexpanded", "Me": Md, "pe": p6}


for pb in (0.98, 0.8, 0.6, 0.3, 0.02):
    s = nozzle(2.5, pb)
    print(f"pB/p0 = {pb:4.2f}: " + ", ".join(f"{k} = {v:.4f}" if not isinstance(v, str) else v for k, v in s.items()))
''')

md(r"""
## 3. A nozzle solved in time

Now we forget all of this and solve the unsteady quasi-one-dimensional Euler equations,

$$\frac{\partial}{\partial t}\begin{pmatrix}\rho A\\\rho uA\\\rho EA\end{pmatrix}+\frac{\partial}{\partial x}\begin{pmatrix}\rho uA\\(\rho u^2+p)A\\(\rho E+p)uA\end{pmatrix}=\begin{pmatrix}0\\p\,dA/dx\\0\end{pmatrix}$$

with a finite-volume method of first order until nothing changes. At the inlet total pressure and total temperature are given, at the exit the pressure if the flow is subsonic. Units: $p_0=1$, $\rho_0=1$.
""")
code(r'''
def solve_nozzle(area, x, pb, start=None, cfl=0.8, steps=20000, tol=1e-9):
    """Time-marching with HLL fluxes. area and x are given at the faces of the cells."""
    n, dx, vol = len(x) - 1, np.diff(x), 0.5 * (area[1:] + area[:-1]) * np.diff(x)
    if start is None:
        p = np.linspace(1.0, pb, n); rho = p ** (1 / G); u = np.full(n, 0.1)
    else:
        rho, u, p = start
    U = np.array([rho, rho * u, p / (G - 1) + rho * u**2 / 2])
    for step in range(steps):
        rho, u = U[0], U[1] / U[0]
        p = (G - 1) * (U[2] - rho * u**2 / 2)
        # inlet: total state 1, 1 and the outgoing wave of the first cell; exit: pressure if subsonic
        a = np.sqrt(G * p / rho)
        J = u[0] - 2 * a[0] / (G - 1)
        ai = (-5 * J + np.sqrt(210 - 5 * J**2)) / 30                     # from (J + 5a)^2/2 + 2.5 a^2 = 3.5, the total enthalpy
        ri = (ai**2 / G) ** (1 / (G - 1))
        first = (ri, J + 2 * ai / (G - 1), ri * ai**2 / G)
        last = (rho[-1], u[-1], p[-1]) if u[-1] > a[-1] else (rho[-1] * (pb / p[-1]) ** (1 / G), u[-1] + 2 / (G - 1) * (a[-1] - a[-1] * (pb / p[-1]) ** ((G - 1) / (2 * G))), pb)
        r, v, q = (np.concatenate([[first[i]], w, [last[i]]]) for i, w in enumerate((rho, u, p)))
        c, E = np.sqrt(G * q / r), q / (G - 1) + r * v**2 / 2
        W, F = np.array([r, r * v, E]), np.array([r * v, r * v**2 + q, (E + q) * v])
        sL = np.minimum(np.minimum(v[:-1] - c[:-1], v[1:] - c[1:]), 0)
        sR = np.maximum(np.maximum(v[:-1] + c[:-1], v[1:] + c[1:]), 0)
        H = (sR * F[:, :-1] - sL * F[:, 1:] + sL * sR * (W[:, 1:] - W[:, :-1])) / (sR - sL)
        rate = -(H[:, 1:] * area[1:] - H[:, :-1] * area[:-1])
        rate[1] += p * np.diff(area)
        dt = cfl * dx / (abs(u) + a)                                   # each cell with its own step: only the end counts
        change = dt / vol * rate
        U = U + change
        if np.max(abs(change)) < tol:
            break
    rho, u = U[0], U[1] / U[0]
    p = (G - 1) * (U[2] - rho * u**2 / 2)
    return rho, u, p, step


face = np.linspace(0, 1, 301)
throat = 0.35
area = np.where(face < throat, 1 + 1.4 * ((throat - face) / throat) ** 2, 1 + 1.5 * (1 - np.cos(np.pi * (face - throat) / (1 - throat))) / 2)
xc, Ac = (face[1:] + face[:-1]) / 2, (area[1:] + area[:-1]) / 2
fig, ax = plt.subplots()
state = None
for pb, c in [(0.8, BLUE), (0.6, ORANGE), (0.3, GREEN)]:
    rho, u, p, steps = solve_nozzle(area, face, pb, state)
    state = (rho, u, p)
    ref = nozzle(2.5, pb)
    ax.plot(xc, p, color=c, label=f"$p_B/p_0$ = {pb}")
    if "As" in ref:
        i = np.argmax(np.diff(p))
        print(f"pB/p0 = {pb}: shock at A/At = {Ac[i]:.3f} (theory {ref['As']:.3f}), mass flow / choked = {np.median(rho * u * Ac) / (np.sqrt(G) / 1.2**3):.4f}, {steps} steps")
    else:
        print(f"pB/p0 = {pb}: exit Mach number {(u / np.sqrt(G * p / rho))[-1]:.3f} (theory {ref['Me']:.3f}), mass flow / choked = {np.median(rho * u * Ac) / (np.sqrt(G) / 1.2**3):.4f}, {steps} steps")
exact = [p_over_p0(mach(A, x > throat)) for A, x in zip(Ac, xc)]
ax.plot(xc, exact, "k:", lw=1.2, label="isentropic")
ax.set(xlabel="x", ylabel="$p/p_0$")
ax.legend(fontsize=10)
plt.show()
''')
md(r"""
Nobody told the program that the nozzle is choked, or where the shock is. The mass flow comes out within a fraction of a percent. The shock is smeared over a few cells, and it stands where the theory puts it.
""")

md(r"""
## 4. A wind tunnel that starts, or does not

A test section for $M=2.2$ follows a throat of area 1. The second throat has to be at least $p_{0,1}/p_{0,2}=1.59$. We try 1.75 and 1.45 and lower the back pressure.
""")
code(r'''
At = area_ratio(2.2)
xf = np.linspace(0, 1, 301)


def tunnel(second):
    knots, values = [0, 0.15, 0.4, 0.6, 0.75, 1.0], [2.2, 1.0, At, At, second, 2.8]
    out = np.empty_like(xf)
    for a, b, u, v in zip(knots[:-1], knots[1:], values[:-1], values[1:]):
        m = (xf >= a) & (xf <= b)
        out[m] = u + (v - u) * (1 - np.cos(np.pi * (xf[m] - a) / (b - a))) / 2
    return out


test = np.argmin(abs(xf - 0.5))
print(f"theory: second throat at least {1 / shock_p0(2.2):.3f}, pressure ratio to start {1 / shock_p0(2.2):.2f}")
for second in (1.75, 1.45):
    state, line = None, []
    for pb in (0.75, 0.68, 0.62, 0.55, 0.4):
        rho, u, p, steps = solve_nozzle(tunnel(second), xf, pb, state, steps=6000, tol=1e-7)
        state = (rho, u, p)
        line.append(f"p0/pB = {1 / pb:.2f}: M = {(u / np.sqrt(G * p / rho))[test]:.2f}")
    print(f"second throat {second}:  " + ",  ".join(line))
''')
md(r"""
The wide second throat lets the shock pass, and the test section reaches Mach 2.2. It needs more than 1.59 here, because the air still has speed at the exit, and the pressure there is lower than the total pressure. The narrow one chokes. The flow in the test section stays subsonic at any pressure ratio, because the second throat now limits the mass flow.
""")

md(r"""
## 5. Through Mach 1 with friction (graduate)

With friction the bracket in

$$\frac{1-M^2}M\frac{dM}{dx}=\frac{T_0}T\left[-\frac1A\frac{dA}{dx}+\frac{\gamma M^2}2\frac{4f}D\right]$$

vanishes at $M=1$ where $\frac1A\frac{dA}{dx}=\frac\gamma2\frac{4f}D$, a little behind the throat. We start on both sides of this point with the slope from l'Hôpital's rule and integrate away from it.
""")
code(r'''
def transonic(f4, L=3.0, span=1.5):
    """A/At = 1 + (x/L)^2, x in throat diameters; the change of the diameter is neglected in the friction term."""
    dlnA = lambda x: 2 * x / L**2 / (1 + (x / L) ** 2)
    xs = brentq(lambda x: dlnA(x) - G / 2 * f4, -1e-9, L / 2)
    rhs = lambda x, M: M * (1 + 0.2 * M**2) / (1 - M**2) * (-dlnA(x) + G * M**2 / 2 * f4)
    # -2 s^2 = 1.2 (-(ln A)'' + gamma 4f s) at the sonic point, s = dM/dx > 0
    curv = (dlnA(xs + 1e-5) - dlnA(xs - 1e-5)) / 2e-5
    s = np.roots([2, 1.2 * G * f4, -1.2 * curv]).max()
    e = 1e-3
    right = solve_ivp(rhs, (xs + e, span), [1 + s * e], rtol=1e-9, atol=1e-10, dense_output=True)
    left = solve_ivp(rhs, (xs - e, -span), [1 - s * e], rtol=1e-9, atol=1e-10, dense_output=True)
    return xs, s, left, right


for f4 in (0.0, 0.02, 0.1):
    xs, s, left, right = transonic(f4)
    print(f"4f = {f4:4.2f}: sonic point at x = {xs:.3f} D, slope dM/dx = {s:.4f} per D, M = {left.y[0, -1]:.3f} at x = -1.5 D and {right.y[0, -1]:.3f} at x = 1.5 D")
print(f"without friction: slope {np.sqrt(0.6 * 2 / 9):.4f}, M = {mach(1.25, False):.3f} and {mach(1.25, True):.3f}")
''')

md(r"""
## 6. Exercises

1. **Best nozzle.** Compute the thrust $F/(p_0A_t)$ for $p_B/p_0=0.02$ and exit ratios from 1 to 15. Where is it largest, and what is $p_e$ there?
2. **Emptying a tank.** Air leaves a tank of 1 m³ through a throat of 1 cm². Start at 1 MPa and 300 K, let the air in the tank expand isentropically, and find the time until the throat is no longer choked.
3. **Hysteresis.** Take the tunnel with the second throat of 1.75 after it has started. Raise the back pressure in small steps. At which $p_0/p_B$ does the shock return?
4. **Graduate.** Add the diameter $D\propto\sqrt A$ to the friction term, and heat with $dT_0/dx$ constant. How far does the sonic point move?

Questions and corrections: [open an issue](https://github.com/kursatkara/open-aerodynamics/issues).
""")
