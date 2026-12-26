# The solver is the one of the notebook on Mack modes: its cells are taken from there, so that both stay the same.
_shared = []
exec((ROOT / "tools/notebooks/mack-modes.py").read_text(encoding="utf-8"), {"md": lambda t: None, "code": _shared.append})
_setup = next(c for c in _shared if "plt.rcParams.update" in c)
_layer = next(c for c in _shared if "class Layer" in c).split("\n\n\nfor M in")[0]
_problem = next(c for c in _shared if "class Problem" in c)

md(r"""
# Cooled strips and walls with pores

**Open Aerodynamics** · [notes and slides](https://kursatkara.github.io/open-aerodynamics/learn/delaying-high-speed-transition.html) · [playground](https://kursatkara.github.io/open-aerodynamics/playgrounds/quiet-wall.html)

Kursat Kara, Oklahoma State University. Text and figures: CC BY 4.0. Code: MIT.

1. What a pore does to sound
2. The solver, with a new condition at the wall
3. Growth over smooth, cold and porous walls
4. One wave along a cone with a strip
5. Exercises
""")
md(r"""
## 0. Setup

Colab already has these packages. The commented line installs the versions this notebook was tested with.
""")
code(_setup + "\nfrom scipy.special import iv\n")
md(r"""
## The laminar layer

This cell and the solver below come from the [notebook on Mack modes](https://kursatkara.github.io/open-aerodynamics/learn/mack-modes.html), where they are explained and tested.
""")
code(_layer.replace("\n\nfor M in", "") + r'''

M = 6
INSULATED, COOLED, COLD = Layer(M), Layer(M, cold=0.6), Layer(M, cold=0.2)
for name, L, w in (("insulated", INSULATED, 1), ("cooled", COOLED, 0.6), ("cold", COLD, 0.2)):
    L.wall = w * L.Tad                                                # wall temperature / edge temperature
    print(f"{name:10s} wall {L.wall:.2f} T_e, thickness {L.delta:.2f} l")
''')
md(r"""
## 1. What a pore does to sound

A pore is a narrow tube with a closed end. For the time factor $e^{-i\omega t}$ friction and heat exchange with its wall give

$$Z=-\frac{i\omega\rho_w}{1-f(k_v)},\quad Y=-i\omega M^2\left[1+(\gamma-1)f(k_t)\right],\quad f(k)=\frac{2I_1(k)}{kI_0(k)},\quad k_v=r\sqrt{\frac{-i\omega\rho_wR}{\mu_w}},\quad k_t=k_v\sqrt{Pr}$$

in units of the edge of the layer. A wall with the open share $\varphi$ then has $\hat v=A_p\hat p$ with

$$A_p=-\varphi\sqrt{Y/Z}\,\tanh\left(h\sqrt{ZY}\right)$$

Sound that meets this wall head-on comes back with the amplitude $|1+Z_wA_p|/|1-Z_wA_p|$, where $Z_w=\rho_wa_w$ belongs to the gas at the wall.
""")
code(r'''
def admittance(L, R, omega, phi, r, h):
    """phi: open share; r, h: radius and depth of the pores in units of l."""
    rho, mu = 1 / L.wall, L.mu(L.wall)
    f = lambda k: 2 * iv(1, k) / (k * iv(0, k))
    kv = r * np.sqrt(-1j * omega * rho * R / mu)
    Z = -1j * omega * rho / (1 - f(kv))
    Y = -1j * omega * L.M**2 * (1 + (GAMMA - 1) * f(kv * np.sqrt(L.Pr)))
    return -phi * np.sqrt(Y / Z) * np.tanh(h * np.sqrt(Z * Y))


def reflected(L, R, omega, phi, r, h):
    z = np.sqrt(1 / L.wall) / L.M                                     # rho a at the wall
    A = admittance(L, R, omega, phi, r, h)
    return abs(1 + z * A) / abs(1 - z * A)


R = 2000
radius = np.linspace(20, 2000, 120)                                   # u_e r / nu_e
for L, s, color, name in ((INSULATED, 2.4, GRAY, "insulated"), (COLD, 1.8, ORANGE, "cold")):
    for phi, style in ((0.2, "--"), (0.4, "-")):
        plt.plot(radius, [reflected(L, R, s / L.delta, phi, q / R, 10000 / R) for q in radius], style, color=color, label=f"{name}, {phi}")
plt.xlabel(r"pore radius $u_er/\nu_e$")
plt.ylabel("reflected amplitude")
plt.ylim(0, 1)
plt.legend(fontsize=10)
plt.show()
for L, s, name in ((INSULATED, 2.4, "insulated"), (COLD, 1.8, "cold")):
    print(f"{name:10s} radius 1000, open share 0.2: {reflected(L, R, s / L.delta, 0.2, 1000 / R, 10000 / R):.3f} comes back")
''')
md(r"""
The gas in the pores of a cold wall is denser. It carries more sound into the pores.

## 2. The solver, with a new condition at the wall
""")
code(_problem.rstrip() + r'''


class PorousProblem(Problem):
    """The same equations with v = A p instead of v = 0 at the wall."""

    A = 0.0

    def matrices(self, R, alpha, beta=0.0):
        A, B = super().matrices(R, alpha, beta)
        wall_v, wall_p = 2 * self.n - 1, 3 * self.n - 1
        A[wall_v, wall_p] = -self.A
        return A, B


def growth(P, R, s, phi=0.0, guess=None, r=1000.0, h=10000.0):
    """-alpha_i delta at the frequency s = omega delta / u_e. The pores have a fixed size, u_e r / nu_e and u_e h / nu_e."""
    om = s / P.L.delta
    P.A = 0.0
    a = P.spatial(R, om, om / 0.925 - 0.003j if guess is None else guess)
    smooth = a
    for q in np.arange(0.1, phi + 0.01, 0.1):                         # open the pores in steps
        P.A = admittance(P.L, R, om, q, r / R, h / R)
        a = P.spatial(R, om, a)
    return -a.imag * P.L.delta, a, smooth
''')
md(r"""
## 3. Growth over smooth, cold and porous walls
""")
code(r'''
problems = {"insulated": PorousProblem(INSULATED, n=100), "cold": PorousProblem(COLD, n=100)}
fig, axes = plt.subplots(1, 2, figsize=(10, 4), sharey=True)
reference = {}
for ax, (name, P), S in zip(axes, problems.items(), (np.arange(1.6, 3.01, 0.1), np.arange(1.3, 2.01, 0.05))):
    for phi, color in ((0.0, GRAY), (0.2, ORANGE)):
        g = []
        guess = None
        for s in S:
            value, a, smooth = growth(P, 2000, s, phi, guess)
            guess = smooth * (s + S[1] - S[0]) / s
            g.append(value)
        reference[name, phi] = np.array(g)
        ax.plot(S, g, "o-", ms=3, color=color, label="smooth" if phi == 0 else "20% pores")
        print(f"{name:10s} open share {phi}: largest growth {max(g):.4f} at {S[int(np.argmax(g))]:.2f}")
    ax.set(title=name, xlabel=r"$\omega\delta/u_e$", ylim=(-0.02, 0.09))
axes[0].set_ylabel(r"growth $-\alpha_i\delta$")
axes[0].legend(fontsize=10)
plt.tight_layout()
plt.show()
''')
md(r"""
On the insulated wall the peak is lower but broader. On the cold wall the pores take away more than half of the growth.

## 4. One wave along a cone with a strip

On a sharp cone the layer is thinner than on a plate, so that $R=\sqrt{Re_x/3}$ and

$$N=6\int-\alpha_i\ell\,dR$$

The wave has the fixed frequency $F=\omega/R$. At each place we take the layer that belongs to the wall there. First we tabulate the growth of this one wave on three walls: insulated, cooled to 60%, and insulated with 30% pores.
""")
code(r'''
F = 1e-4
problems["cooled"] = PorousProblem(COOLED, n=100)
walls = {"insulated": ("insulated", 0.0), "cooled to 60%": ("cooled", 0.0), "30% pores": ("insulated", 0.3)}
RS = np.arange(600, 1801, 50)
table = {}
for wall, (name, phi) in walls.items():
    P, guess, g = problems[name], None, []
    for R in RS:
        value, a, smooth = growth(P, R, F * R * P.L.delta, phi, guess)
        guess = smooth * (R + 50) / R
        g.append(value / P.L.delta)                                   # growth per l
    table[wall] = np.array(g)
    plt.plot(3 * RS**2 / 1e6, g, "o-", ms=3, color={"insulated": GRAY, "cooled to 60%": BLUE, "30% pores": ORANGE}[wall], label=wall)
plt.axhline(0, color="k", lw=1)
plt.ylim(-0.006, 0.006)
plt.xlabel(r"$Re_x$ along the cone, millions")
plt.ylabel(r"growth $-\alpha_i\ell$")
plt.legend()
plt.show()
''')
md(r"""
The peak of the cooled wall lies further back, because its layer is thinner. A cooled strip exchanges the gray curve for the blue one. Ahead of the crossing this lowers $N$, behind it $N$ rises.
""")
code(r'''
def largest_N(wall=None, a=0.0, b=0.0):
    """Largest N of the wave with a strip between Re_x = a and b, in millions."""
    R = np.linspace(RS[0], RS[-1], 2401)
    g = np.interp(R, RS, table["insulated"])
    if wall:
        g = np.where((3 * R**2 / 1e6 >= a) & (3 * R**2 / 1e6 < b), np.interp(R, RS, table[wall]), g)
    N = top = 0.0
    for q in 6 * (g[1:] + g[:-1]) / 2 * np.diff(R):
        N = max(0.0, N + q)
        top = max(top, N)
    return top


middle = np.linspace(2, 8.5, 60)
plain = largest_N()
plt.axhline(plain, color=GRAY, ls="--", label="no strip")
plt.plot(middle, [largest_N("cooled to 60%", c - 0.75, c + 0.75) for c in middle], color=BLUE, label="cooled strip")
plt.plot(middle, [largest_N("30% pores", c - 0.75, c + 0.75) for c in middle], color=ORANGE, label="porous strip")
plt.xlabel(r"middle of the strip, $Re_x$ in millions")
plt.ylabel("largest N of the wave")
plt.legend()
plt.show()
print(f"no strip                    N = {plain:.2f}")
for wall, c in (("cooled to 60%", 3.5), ("cooled to 60%", 6.0), ("30% pores", 4.5), ("30% pores", 2.0)):
    print(f"{wall:14s} at {c} million  N = {largest_N(wall, c - 0.75, c + 0.75):.2f}")
''')
md(r"""
This table begins at $Re_x=1.1$ million, where the wave hardly grows. The web page finds 8.0 instead of 8.2 without a strip, because it reads the growth from a coarser table. In a real layer the thickness needs some distance to follow the wall, and the ends of the strip scatter the wave. Both are left out.

## 5. Exercises

1. Give the strip 60% of the wall temperature **and** a length of 3 million. Where is its best place now?
2. Repeat section 4 with $F=1.6\times10^{-4}$. Does the strip at 3.5 million help this wave?
3. Change the depth of the pores between 1000 and 10 000. From which depth on does it no longer matter?
4. Multiply the admittance by $e^{i\theta}$. Which phase is best, and which makes the wave grow more?
""")
